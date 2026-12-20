/**
 * Gemini Flash, checking answers (lib/checker.ts says when it is asked).
 *
 * Called over REST (generateContent) rather than through an SDK: one request
 * shape, no extra dependency. The key is GEMINI_API_KEY (or GOOGLE_API_KEY).
 *
 * Gemini 3 models think before they answer. Their thinking is billed as output
 * and counts towards maxOutputTokens, and its depth is the thinking level
 * (GEMINI_CHECKER_THINKING: low, medium or high; the model's own default,
 * medium, unless set). Gemini 3 takes no temperature.
 */
import * as Sentry from "@sentry/nextjs";
import type { CheckerInput, CheckerReply } from "./checker-types";
import { recordAiCall } from "./ai-call-log";

const API = "https://generativelanguage.googleapis.com/v1beta/models";
const THINKING = process.env.GEMINI_CHECKER_THINKING?.toUpperCase();

/** The key, under Google's usual names. */
export function geminiKey(): string | undefined {
  return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || undefined;
}

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

function part(input: CheckerInput): Part | null {
  if (input.type === "text") return { text: input.text };
  if (input.type === "pdf") return { inlineData: { mimeType: "application/pdf", data: input.data } };
  const match = input.dataUrl.match(/^data:(image\/(?:png|jpeg|gif|webp));base64,(.+)$/);
  return match ? { inlineData: { mimeType: match[1], data: match[2] } } : null;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string; thought?: boolean }> };
    finishReason?: string;
  }>;
  promptFeedback?: { blockReason?: string };
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
    cachedContentTokenCount?: number;
  };
}

/** Busy or briefly down: worth one more try. */
const RETRYABLE = new Set([429, 500, 502, 503, 504]);

async function post(model: string, key: string, body: unknown): Promise<GeminiResponse> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${API}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(body),
      // A whole paper and its mark scheme can take a few minutes to check.
      signal: AbortSignal.timeout(300_000),
    });
    if (res.ok) return (await res.json()) as GeminiResponse;
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    if (attempt === 0 && RETRYABLE.has(res.status)) {
      await new Promise((r) => setTimeout(r, 2000));
      continue;
    }
    throw new Error(`${model} returned ${res.status}: ${detail}`);
  }
}

/** One check by Gemini. Throws when Gemini cannot be asked, is blocked or is cut off. */
export async function geminiCheck(
  model: string,
  opts: { system: string; input: CheckerInput[]; maxTokens?: number; json?: boolean },
): Promise<CheckerReply> {
  const key = geminiKey();
  if (!key) throw new Error("No Gemini key: set GEMINI_API_KEY");
  const body = {
    systemInstruction: { parts: [{ text: opts.system }] },
    contents: [{ role: "user", parts: opts.input.map(part).filter((p): p is Part => p !== null) }],
    generationConfig: {
      // Thinking counts towards this, so leave it the same room Claude had.
      maxOutputTokens: opts.maxTokens ?? 16000,
      // A reply that must be JSON (a past paper's worked solutions) is asked for as JSON.
      ...(opts.json ? { responseMimeType: "application/json" } : {}),
      ...(THINKING ? { thinkingConfig: { thinkingLevel: THINKING } } : {}),
    },
  };
  try {
    const data = await post(model, key, body);
    if (data.promptFeedback?.blockReason) throw new Error(`${model} blocked the check (${data.promptFeedback.blockReason})`);
    const candidate = data.candidates?.[0];
    const reason = candidate?.finishReason;
    // Anything but a natural stop (cut off, safety) leaves a reply that cannot be trusted.
    if (reason && reason !== "STOP") throw new Error(`${model} stopped early (${reason})`);
    const text = (candidate?.content?.parts ?? [])
      .filter((p) => !p.thought && typeof p.text === "string")
      .map((p) => p.text)
      .join("");
    if (!text.trim()) throw new Error(`${model} gave no answer (${reason ?? "no candidate"})`);
    const usage = data.usageMetadata ?? {};
    recordAiCall({
      provider: "google",
      model,
      inputTokens: usage.promptTokenCount ?? 0,
      outputTokens: (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0),
      cachedInputTokens: usage.cachedContentTokenCount ?? 0,
    });
    return {
      text,
      // The name asked for, which is the one priced in lib/ai-cost.ts.
      model,
      usage: {
        inputTokens: usage.promptTokenCount ?? 0,
        // Thinking is billed as output.
        outputTokens: (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0),
        cachedInputTokens: usage.cachedContentTokenCount ?? 0,
      },
    };
  } catch (error) {
    console.error(`[GeminiChecker] ${model} check failed:`, (error as Error).message);
    Sentry.captureException(error, { tags: { component: "gemini-checker", model } });
    throw error;
  }
}

/**
 * Claude, checking answers: the verification pass in the chat (the critic),
 * the question-sheet checks and the past-paper checks (lib/ai-models.ts says
 * which model does what).
 *
 * The model is CLAUDE_CHECKER_MODEL, Claude Opus 5.5 unless set. Opus 5.5
 * always thinks: there is no thinking budget to set, and its depth is the
 * "effort" (CLAUDE_CHECKER_EFFORT, "high" unless set, as checking maths is
 * work where a missed mistake reaches a pupil). Its refusals are retried on a
 * fallback model by the API itself ("fallbacks": "default").
 *
 * Every caller has Sol to fall back on, so a missing key, an outage or a
 * refusal never stops an answer being checked: the error is thrown, reported
 * once here, and the caller asks Sol instead.
 */
import Anthropic from "@anthropic-ai/sdk";
import * as Sentry from "@sentry/nextjs";

export const CLAUDE_CHECKER_MODEL = process.env.CLAUDE_CHECKER_MODEL || "claude-opus-5-5";
const EFFORT = (process.env.CLAUDE_CHECKER_EFFORT || "high") as "low" | "medium" | "high" | "xhigh" | "max";

/** The key, under the SDK's usual name or CLAUDE_API_KEY (as set in Vercel). */
function claudeKey(): string | undefined {
  return process.env.ANTHROPIC_API_KEY || process.env.CLAUDE_API_KEY || undefined;
}

let client: Anthropic | null = null;
function anthropic(): Anthropic {
  if (!client) client = new Anthropic({ apiKey: claudeKey() });
  return client;
}

/** Whether Claude can be asked at all: without a key, callers go straight to Sol. */
export function claudeCheckerAvailable(): boolean {
  return Boolean(claudeKey());
}

/** Models the API can rescue from a refusal with "fallbacks": "default". */
const HAS_SERVER_FALLBACK = /^claude-(opus-5|sonnet-5-5|fable-5)/;

export type CheckerInput =
  | { type: "text"; text: string }
  /** A photo, as the data: URL the chat already holds. */
  | { type: "image"; dataUrl: string }
  /** A PDF, base64. */
  | { type: "pdf"; data: string };

export interface CheckerReply {
  text: string;
  model: string;
  usage: { inputTokens: number; outputTokens: number; cachedInputTokens: number };
}

function block(part: CheckerInput): Anthropic.Beta.BetaContentBlockParam | null {
  if (part.type === "text") return { type: "text", text: part.text };
  if (part.type === "pdf") {
    return { type: "document", source: { type: "base64", media_type: "application/pdf", data: part.data } };
  }
  const match = part.dataUrl.match(/^data:(image\/(?:png|jpeg|gif|webp));base64,(.+)$/);
  if (!match) return null;
  return {
    type: "image",
    source: { type: "base64", media_type: match[1] as "image/png" | "image/jpeg" | "image/gif" | "image/webp", data: match[2] },
  };
}

/** One check by Claude. Throws when Claude cannot be asked or declines. */
export async function claudeCheck(opts: { system: string; input: CheckerInput[]; maxTokens?: number }): Promise<CheckerReply> {
  if (!claudeCheckerAvailable()) throw new Error("No Claude key: set ANTHROPIC_API_KEY or CLAUDE_API_KEY");
  const content = opts.input.map(block).filter((b): b is Anthropic.Beta.BetaContentBlockParam => b !== null);
  const fallback = HAS_SERVER_FALLBACK.test(CLAUDE_CHECKER_MODEL);
  const params = {
    model: CLAUDE_CHECKER_MODEL,
    max_tokens: opts.maxTokens ?? 16000,
    system: opts.system,
    messages: [{ role: "user" as const, content }],
    // Opus 5.5 always thinks; effort sets how hard.
    output_config: { effort: EFFORT },
    ...(fallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" } : {}),
  };
  try {
    const response = (await anthropic().beta.messages.create(
      params as unknown as Anthropic.Beta.MessageCreateParamsNonStreaming,
    )) as Anthropic.Beta.BetaMessage;
    if (response.stop_reason === "refusal") throw new Error(`${CLAUDE_CHECKER_MODEL} declined to check this`);
    const text = response.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");
    if (!text.trim()) throw new Error(`${CLAUDE_CHECKER_MODEL} gave no answer (${response.stop_reason})`);
    return {
      text,
      model: response.model || CLAUDE_CHECKER_MODEL,
      usage: {
        inputTokens:
          (response.usage?.input_tokens ?? 0) +
          (response.usage?.cache_read_input_tokens ?? 0) +
          (response.usage?.cache_creation_input_tokens ?? 0),
        outputTokens: response.usage?.output_tokens ?? 0,
        cachedInputTokens: response.usage?.cache_read_input_tokens ?? 0,
      },
    };
  } catch (error) {
    // Callers fall back to Sol without a word, which is how a broken Claude
    // setup once went unnoticed for months: report it here first.
    console.error(`[ClaudeChecker] ${CLAUDE_CHECKER_MODEL} check failed:`, (error as Error).message);
    Sentry.captureException(error, { tags: { component: "claude-checker", model: CLAUDE_CHECKER_MODEL } });
    throw error;
  }
}

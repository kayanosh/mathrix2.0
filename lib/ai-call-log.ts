/**
 * One row per paid API call, for the admin dashboard: which provider and
 * model, for which feature and pupil, how many tokens or characters, and what
 * it cost. Written to `ai_call_log` (scripts/sql/ai-call-log.sql).
 *
 * Fire and forget: it never throws and never slows a pupil's answer. If the
 * table has not been made yet it stops trying after the first failure.
 * Server only.
 */
import { supabaseAdmin } from "./supabase/admin";
import { estimateCost, isKnownModel, ttsCost } from "./ai-cost";
import { currentUsage } from "./usage-context";

export type Provider = "openai" | "anthropic" | "google" | "elevenlabs";

export interface AiCall {
  provider: Provider;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
  cachedInputTokens?: number;
  /** For speech: the characters read aloud. */
  characters?: number;
}

let tableMissing = false;

/** The cost of one call, and whether its price is known. */
export function priceCall(call: AiCall): { costUsd: number; known: boolean } {
  if (call.characters && !call.inputTokens && !call.outputTokens) {
    const cost = ttsCost(call.provider, call.model, call.characters);
    return { costUsd: cost ?? 0, known: cost !== null };
  }
  return {
    costUsd: estimateCost(call.model, call.inputTokens ?? 0, call.outputTokens ?? 0, call.cachedInputTokens ?? 0),
    known: isKnownModel(call.model),
  };
}

export function recordAiCall(call: AiCall): void {
  // Tests run without a database; batch runs and requests log as normal.
  if (tableMissing || process.env.JEST_WORKER_ID) return;
  const context = currentUsage();
  const { costUsd, known } = priceCall(call);
  try {
    void Promise.resolve(
      supabaseAdmin.from("ai_call_log").insert({
        provider: call.provider,
        model: call.model,
        feature: context?.feature ?? "unattributed",
        user_id: context?.userId ?? null,
        input_tokens: Math.max(0, Math.round(call.inputTokens ?? 0)),
        output_tokens: Math.max(0, Math.round(call.outputTokens ?? 0)),
        cached_tokens: Math.max(0, Math.round(call.cachedInputTokens ?? 0)),
        characters: Math.max(0, Math.round(call.characters ?? 0)),
        cost_usd: Math.round(costUsd * 1_000_000) / 1_000_000,
        cost_known: known,
      }),
    ).then(
      ({ error }) => {
        if (!error) return;
        if (/does not exist|schema cache|relation/i.test(error.message)) {
          tableMissing = true;
          console.warn("[AiCallLog] ai_call_log table missing: run scripts/sql/ai-call-log.sql. Not logging calls until then.");
        } else {
          console.warn("[AiCallLog] Insert failed:", error.message);
        }
      },
      (err: Error) => console.warn("[AiCallLog] Insert threw:", err.message),
    );
  } catch (err) {
    console.warn("[AiCallLog] Insert threw:", (err as Error).message);
  }
}

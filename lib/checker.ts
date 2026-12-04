/**
 * The second opinion on every answer: the verification pass in the chat (the
 * critic), the question-sheet checks and the past-paper checks.
 *
 * CHECKER_MODEL says which model checks: Gemini 3.8 Flash unless set, as it
 * costs a fraction of Claude and catches the same mistakes in GCSE maths. Any
 * "claude-…" model (CLAUDE_API_KEY) or "gemini-…" model (GEMINI_API_KEY)
 * works without a code change.
 *
 * Every caller has Sol to fall back on, so a missing key, an outage or a
 * refusal never stops an answer being checked: the error is thrown, reported
 * once by the checker itself, and the caller asks Sol instead.
 */
import { claudeCheck, claudeCheckerAvailable } from "./claude-checker";
import { geminiCheck, geminiKey } from "./gemini-checker";
import type { CheckerReply, CheckRequest } from "./checker-types";

export type { CheckerInput, CheckerReply, CheckRequest } from "./checker-types";

export const CHECKER_MODEL = process.env.CHECKER_MODEL || "gemini-3.8-flash";

const isClaude = (model: string) => model.startsWith("claude-");

/** Whether the checker can be asked at all: without its key, callers go straight to Sol. */
export function checkerAvailable(model = CHECKER_MODEL): boolean {
  return isClaude(model) ? claudeCheckerAvailable() : Boolean(geminiKey());
}

/** One check. Throws when the checker cannot be asked or declines. */
export function check(opts: CheckRequest, model = CHECKER_MODEL): Promise<CheckerReply> {
  return isClaude(model) ? claudeCheck({ ...opts, model }) : geminiCheck(model, opts);
}

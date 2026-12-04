/**
 * Which AI does which job, in one place.
 *
 *   Luna (OpenAI, gpt-6-luna)      everyday writing: answers, lessons, question sheets
 *   Sol  (OpenAI, gpt-6.2-sol)     hard questions (lib/question-difficulty.ts), photos,
 *                                   and putting right an answer the checker rejected
 *   Claude (Anthropic)             checking answers (lib/claude-checker.ts)
 *
 * Each can be changed without a code change, with OPENAI_LUNA_MODEL,
 * OPENAI_SOL_MODEL and CLAUDE_CHECKER_MODEL.
 *
 * Luna and Sol are reasoning models and are asked differently from GPT-4o:
 * "max_completion_tokens", which also covers their hidden reasoning, in
 * place of "max_tokens"; no temperature, except on Luna with its reasoning
 * turned off; and Sol cannot turn its reasoning off. askOpenAI() deals with all
 * of that, so callers only say which model and how much room.
 */
import type OpenAI from "openai";
import { getOpenAI } from "./openai";
import { withTransientOpenAIRetry } from "./openai-retry";

export const LUNA_MODEL = process.env.OPENAI_LUNA_MODEL || "gpt-6-luna";
export const SOL_MODEL = process.env.OPENAI_SOL_MODEL || "gpt-6.2-sol";

export type Effort = "none" | "low" | "medium" | "high";

/**
 * How hard each model thinks unless a caller says otherwise. Measured on GCSE
 * questions: Luna at its default took 24s for a typical answer, at "low" 8s
 * and at "none" 5s, all correct; GPT-4o took about 6s. "low" keeps a little
 * thinking for the maths. Sol, which gets only the hard questions, keeps its
 * default (about 16s). OPENAI_LUNA_EFFORT and OPENAI_SOL_EFFORT change them.
 */
export function defaultEffort(model: string): Effort | undefined {
  if (model === LUNA_MODEL) return (process.env.OPENAI_LUNA_EFFORT as Effort | undefined) || "low";
  if (model === SOL_MODEL) return (process.env.OPENAI_SOL_EFFORT as Effort | undefined) || undefined;
  return undefined;
}

export interface OpenAIReply {
  content: string;
  model: string;
  usage: { inputTokens: number; outputTokens: number; cachedInputTokens: number };
  /** The reply ran out of room (the reasoning can use it all up). */
  truncated: boolean;
}

/** Whether a model can have its reasoning turned off ("none"). Sol cannot. */
export function canSkipReasoning(model: string): boolean {
  return !/sol/i.test(model);
}

/** The request body for one of these models, with only the settings it takes. */
export function openAIRequest(opts: {
  model: string;
  messages: OpenAI.Chat.ChatCompletionMessageParam[];
  json?: boolean;
  maxTokens: number;
  effort?: Effort;
  temperature?: number;
}): OpenAI.Chat.ChatCompletionCreateParamsNonStreaming {
  const effort = opts.effort === "none" && !canSkipReasoning(opts.model) ? "low" : opts.effort;
  return {
    model: opts.model,
    messages: opts.messages,
    max_completion_tokens: opts.maxTokens,
    ...(opts.json ? { response_format: { type: "json_object" as const } } : {}),
    ...(effort ? { reasoning_effort: effort as OpenAI.Chat.ChatCompletionCreateParams["reasoning_effort"] } : {}),
    // Only the default temperature is allowed while the model reasons.
    ...(effort === "none" && opts.temperature !== undefined ? { temperature: opts.temperature } : {}),
  };
}

/** One request to Luna or Sol. */
export async function askOpenAI(opts: {
  model: string;
  /** Put first, as a system message. */
  system?: string;
  messages: OpenAI.Chat.ChatCompletionMessageParam[];
  json?: boolean;
  maxTokens: number;
  effort?: Effort;
  temperature?: number;
}): Promise<OpenAIReply> {
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = opts.system
    ? [{ role: "system", content: opts.system }, ...opts.messages]
    : opts.messages;
  const effort = opts.effort ?? defaultEffort(opts.model);
  const completion = await withTransientOpenAIRetry(() =>
    getOpenAI().chat.completions.create(openAIRequest({ ...opts, effort, messages })),
  );
  const choice = completion.choices[0];
  return {
    content: choice?.message?.content || "",
    model: opts.model,
    usage: {
      inputTokens: completion.usage?.prompt_tokens ?? 0,
      outputTokens: completion.usage?.completion_tokens ?? 0,
      cachedInputTokens: completion.usage?.prompt_tokens_details?.cached_tokens ?? 0,
    },
    truncated: choice?.finish_reason === "length",
  };
}

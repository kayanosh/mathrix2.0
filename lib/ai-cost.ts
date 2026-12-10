/**
 * Pure cost-estimation helpers for AI usage telemetry.
 *
 * Prices are approximate USD per 1,000,000 tokens and are easy to update in one
 * place. Unknown models estimate as 0 and are flagged via `isKnownModel` so the
 * telemetry can record "cost unknown" rather than a misleading number.
 *
 * No side effects / no external deps — fully unit-testable.
 */

export interface ModelPrice {
  /** USD per 1,000,000 input tokens. */
  inputPerM: number;
  /** USD per 1,000,000 output tokens. */
  outputPerM: number;
  /**
   * USD per 1,000,000 input tokens read from the provider's prompt cache: the
   * start of a request that matches a recent one (lib/prompts/system.ts puts
   * the fixed instructions first for this). Missing: charged as normal input.
   */
  cachedInputPerM?: number;
}

/** Prices per 1M tokens. Keep in sync with provider pricing pages. */
export const MODEL_PRICING: Record<string, ModelPrice> = {
  // Anthropic
  "claude-sonnet-4-6": { inputPerM: 3, outputPerM: 15, cachedInputPerM: 0.3 },
  "claude-sonnet-4": { inputPerM: 3, outputPerM: 15, cachedInputPerM: 0.3 },
  "claude-opus-5-5": { inputPerM: 4, outputPerM: 20, cachedInputPerM: 0.2 },
  "claude-sonnet-5-5": { inputPerM: 2, outputPerM: 10, cachedInputPerM: 0.1 },
  "claude-haiku-5-5": { inputPerM: 0.1, outputPerM: 0.5 },
  // Google Gemini, the checker (lib/checker.ts). Output includes its thinking.
  // Half these prices until 31 December 2026.
  "gemini-3.8-flash": { inputPerM: 1.5, outputPerM: 7.5, cachedInputPerM: 0.15 },
  "gemini-3.5-flash-lite": { inputPerM: 0.3, outputPerM: 2.5, cachedInputPerM: 0.03 },
  // OpenAI Luna and Sol (lib/ai-models.ts). Output includes their hidden reasoning.
  "gpt-6-luna": { inputPerM: 0.1, outputPerM: 0.5, cachedInputPerM: 0.01 },
  "gpt-6.2-sol": { inputPerM: 1, outputPerM: 5, cachedInputPerM: 0.05 },
  // OpenAI: cached input is half price.
  "gpt-4o": { inputPerM: 2.5, outputPerM: 10, cachedInputPerM: 1.25 },
  "gpt-4o-mini": { inputPerM: 0.15, outputPerM: 0.6, cachedInputPerM: 0.075 },
  // OpenAI embeddings (lib/rag.ts): input only.
  "text-embedding-3-small": { inputPerM: 0.02, outputPerM: 0 },
  "text-embedding-3-large": { inputPerM: 0.13, outputPerM: 0 },
};

/**
 * Speech, priced per million characters read aloud. OpenAI's are its list
 * prices; ElevenLabs bills by plan, so its rate is ELEVENLABS_USD_PER_1K_CHARS
 * (what the plan costs divided by its characters), $0.22 per 1,000 unless set.
 */
const TTS_PER_M_CHARS: Record<string, number> = {
  "tts-1": 15,
  "tts-1-hd": 30,
  "gpt-4o-mini-tts": 15,
};

/** Google voices are priced by kind, named in the voice: en-GB-Wavenet-B, en-GB-Neural2-D … */
const GOOGLE_TTS_PER_M_CHARS: Array<[RegExp, number]> = [
  [/chirp3?-hd|chirp/i, 30],
  [/studio/i, 160],
  [/neural2|polyglot/i, 16],
  [/wavenet|standard/i, 4],
];

/** The cost of reading `characters` aloud, or null when the price is not known. */
export function ttsCost(provider: string, model: string, characters: number): number | null {
  // Google's free allowance (4M WaveNet characters a month) is not taken off
  // here: the dashboard shows the list price, an upper figure.
  if (provider === "google") {
    const perM = GOOGLE_TTS_PER_M_CHARS.find(([re]) => re.test(model))?.[1];
    return perM === undefined ? null : (characters / 1_000_000) * perM;
  }
  if (provider === "elevenlabs") {
    const perThousand = Number(process.env.ELEVENLABS_USD_PER_1K_CHARS || 0.22);
    return (characters / 1000) * (Number.isFinite(perThousand) ? perThousand : 0.22);
  }
  const perM = TTS_PER_M_CHARS[model];
  return perM === undefined ? null : (characters / 1_000_000) * perM;
}

export function isKnownModel(model: string): boolean {
  return Object.prototype.hasOwnProperty.call(MODEL_PRICING, model);
}

/**
 * Estimate the USD cost of a single model call. Returns 0 for unknown models
 * (check isKnownModel to distinguish "free" from "unpriced").
 */
export function estimateCost(
  model: string,
  inputTokens: number,
  outputTokens: number,
  /** How many of `inputTokens` were read from the prompt cache. */
  cachedInputTokens = 0,
): number {
  const price = MODEL_PRICING[model];
  if (!price) return 0;
  const inTok = Math.max(0, inputTokens || 0);
  const outTok = Math.max(0, outputTokens || 0);
  const cached = Math.min(inTok, Math.max(0, cachedInputTokens || 0));
  const cachedPrice = price.cachedInputPerM ?? price.inputPerM;
  const cost =
    ((inTok - cached) / 1_000_000) * price.inputPerM +
    (cached / 1_000_000) * cachedPrice +
    (outTok / 1_000_000) * price.outputPerM;
  // Round to 6 dp (micro-dollars) to avoid float noise.
  return Math.round(cost * 1_000_000) / 1_000_000;
}

export interface CallUsage {
  model: string;
  /** All input tokens, cached ones included. */
  inputTokens: number;
  outputTokens: number;
  /** Input tokens read from the prompt cache, charged at the cached price. */
  cachedInputTokens?: number;
}

export interface AggregatedUsage {
  inputTokens: number;
  outputTokens: number;
  estCostUsd: number;
  /** True if every priced-in call used a known model. */
  allModelsKnown: boolean;
}

/**
 * Sum token counts and estimated cost across all the model calls made while
 * serving one request (solver + retries + critic, etc.).
 */
export function aggregateUsage(calls: CallUsage[]): AggregatedUsage {
  let inputTokens = 0;
  let outputTokens = 0;
  let estCostUsd = 0;
  let allModelsKnown = true;

  for (const call of calls) {
    inputTokens += Math.max(0, call.inputTokens || 0);
    outputTokens += Math.max(0, call.outputTokens || 0);
    estCostUsd += estimateCost(call.model, call.inputTokens, call.outputTokens, call.cachedInputTokens);
    if (!isKnownModel(call.model)) allModelsKnown = false;
  }

  return {
    inputTokens,
    outputTokens,
    estCostUsd: Math.round(estCostUsd * 1_000_000) / 1_000_000,
    allModelsKnown,
  };
}

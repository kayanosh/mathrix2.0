import OpenAI from "openai";
import { recordAiCall } from "./ai-call-log";

// Shared lazy client. Instantiating OpenAI at module top level throws when
// OPENAI_API_KEY is absent, which crashes `next build` page-data collection
// and any test that imports a route. Defer construction to first use so a
// missing key fails the request, not the build.
let client: OpenAI | null = null;

type Usage = { prompt_tokens?: number; completion_tokens?: number; prompt_tokens_details?: { cached_tokens?: number } | null };

/**
 * Every call made through the shared client is logged for the admin dashboard
 * (lib/ai-call-log.ts): chat completions and embeddings by their tokens,
 * speech by its characters. The caller gets the SDK's own promise back,
 * untouched; the logging only watches it.
 */
function watch(openai: OpenAI): OpenAI {
  const completions = openai.chat.completions;
  const create = completions.create.bind(completions);
  completions.create = ((body: { model: string }, options?: unknown) => {
    const result = (create as (b: unknown, o?: unknown) => Promise<{ usage?: Usage | null }>)(body, options);
    result.then(
      (reply) => {
        // A streamed reply has no usage on it.
        if (!reply?.usage) return;
        recordAiCall({
          provider: "openai",
          model: body.model,
          inputTokens: reply.usage.prompt_tokens ?? 0,
          outputTokens: reply.usage.completion_tokens ?? 0,
          cachedInputTokens: reply.usage.prompt_tokens_details?.cached_tokens ?? 0,
        });
      },
      () => {},
    );
    return result;
  }) as unknown as typeof completions.create;

  const embeddings = openai.embeddings;
  const embed = embeddings.create.bind(embeddings);
  embeddings.create = ((body: { model: string }, options?: unknown) => {
    const result = (embed as (b: unknown, o?: unknown) => Promise<{ usage?: Usage | null }>)(body, options);
    result.then(
      (reply) => recordAiCall({ provider: "openai", model: body.model, inputTokens: reply?.usage?.prompt_tokens ?? 0 }),
      () => {},
    );
    return result;
  }) as unknown as typeof embeddings.create;

  const speech = openai.audio.speech;
  const speak = speech.create.bind(speech);
  speech.create = ((body: { model: string; input: string }, options?: unknown) => {
    const result = (speak as (b: unknown, o?: unknown) => Promise<unknown>)(body, options);
    result.then(
      () => recordAiCall({ provider: "openai", model: body.model, characters: String(body.input ?? "").length }),
      () => {},
    );
    return result;
  }) as unknown as typeof speech.create;

  return openai;
}

export function getOpenAI(): OpenAI {
  if (!client) {
    client = watch(new OpenAI({ apiKey: process.env.OPENAI_API_KEY }));
  }
  return client;
}

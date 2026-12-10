/**
 * Persistence for generated TTS narration audio.
 *
 * Narration is spoken many times (every replay, every student who opens the
 * same cached lesson), yet the same text + voice + speed always yields the
 * same audio. Regenerating it each time wastes latency and money, so
 * we cache the mp3 bytes in Supabase Storage keyed by a text+voice+speed hash.
 *
 * All operations fail soft: if the bucket/DB is missing or misconfigured, the
 * caller simply falls back to live generation (and ultimately browser TTS on
 * the client), so audio never breaks because of a cache problem.
 */
import { supabaseAdmin } from "./supabase/admin";
import { getOpenAI } from "./openai";
import { normalizeTtsText, normalizeSpeed, hashTtsKey } from "./tts-cache-key";
import { ELEVENLABS_MODEL, elevenLabsSpeech, elevenLabsSpeechStream, elevenLabsVoice } from "./elevenlabs";
import { AlignmentCollector, wordStartTimes } from "./speech-timing";
import { GOOGLE_TTS_VOICE, googleSpeech, googleTtsKey } from "./google-tts";
import {
  TTS_FALLBACK_MODEL,
  TTS_INSTRUCTIONS,
  TTS_MODEL,
  acceptsInstructions,
} from "./tts-voice";

// Re-export the pure key helpers so callers can import everything from here.
export { normalizeTtsText, normalizeSpeed, hashTtsKey };

export const TTS_BUCKET = "tts-cache";
let storageAvailable = true;

const memoryTtsCache = new Map<string, Buffer>();

/** After a voice is refused, go straight to the next one for a while. */
const RETRY_AFTER_MS = 10 * 60_000;
const refusedAt = new Map<string, number>();

/** One way of making a clip: whose voice, and which model. */
export interface VoiceChoice {
  provider: "google" | "elevenlabs" | "openai";
  voice: string;
  model: string;
  /** What the model is filed under in the cache, so two providers never share a clip. */
  keyModel: string;
}

/**
 * The voices to try, first choice first: the Google WaveNet voice when its key
 * is set (Mr Mathrix's voice, and a tenth of the price), then ElevenLabs when
 * it is set up, then the OpenAI voice, then the older OpenAI model that has
 * always worked.
 */
export async function voiceChoices(openAiVoice: string): Promise<VoiceChoice[]> {
  const choices: VoiceChoice[] = [];
  if (googleTtsKey()) {
    choices.push({ provider: "google", voice: GOOGLE_TTS_VOICE, model: GOOGLE_TTS_VOICE, keyModel: `google:${GOOGLE_TTS_VOICE}` });
  }
  const eleven = await elevenLabsVoice().catch(() => null);
  if (eleven) {
    choices.push({ provider: "elevenlabs", voice: eleven.id, model: ELEVENLABS_MODEL, keyModel: `elevenlabs:${ELEVENLABS_MODEL}` });
  }
  choices.push({ provider: "openai", voice: openAiVoice, model: TTS_MODEL, keyModel: TTS_MODEL });
  if (TTS_MODEL !== TTS_FALLBACK_MODEL) {
    choices.push({ provider: "openai", voice: openAiVoice, model: TTS_FALLBACK_MODEL, keyModel: TTS_FALLBACK_MODEL });
  }
  return choices;
}

export type TtsSource = "memory" | "persisted" | "generated";

/** What a streamed clip sends, in order: audio pieces, word times as they become known, then done. */
export type TtsStreamEvent =
  | { type: "audio"; data: Buffer }
  | { type: "words"; words: number[] }
  | { type: "done"; hash: string; source: TtsSource; spokenBy: string };

/** Word start times (ms) of clips made in this server's lifetime, beside the audio. */
const memoryWordTimes = new Map<string, number[]>();

/**
 * Narration audio for a sentence, streamed: from the cache when it has been
 * spoken before (with its word times, when they were kept), otherwise from
 * the voice as it speaks, so the first sound arrives before the sentence is
 * finished. A new clip is cached with the time each word starts, which is
 * what lets the board's highlight and pen follow the voice word for word.
 *
 * Each voice in turn is looked for in the cache and, failing that, asked to
 * speak. A voice that is refused (a wrong key, a used-up allowance, a model
 * the account cannot use) is passed over for ten minutes, cached clips and
 * all, so one lesson is not spoken in two voices. The last choice is never
 * passed over: a setting can never silence the tutor. Once a voice has
 * started speaking a sentence, a failure is thrown rather than finishing the
 * sentence in another voice.
 */
export async function* streamTtsAudio(text: string, voice: string, speed: number): AsyncGenerator<TtsStreamEvent> {
  const choices = await voiceChoices(voice);
  let lastError: unknown = new Error("no voice available");

  for (let i = 0; i < choices.length; i++) {
    const choice = choices[i];
    const last = i === choices.length - 1;
    const name = `${choice.provider}:${choice.model}`;
    if (!last && Date.now() - (refusedAt.get(name) ?? 0) < RETRY_AFTER_MS) continue;

    const hash = hashTtsKey(text, choice.voice, speed, choice.keyModel);
    const spokenBy = `${choice.provider}:${choice.voice}`;
    const memoryCached = memoryTtsCache.get(hash);
    const persisted = memoryCached ? null : await lookupTtsAudio(hash);
    const cached = memoryCached ?? persisted;
    if (cached) {
      if (persisted) remember(hash, persisted);
      yield { type: "audio", data: cached };
      const words = memoryWordTimes.get(hash) ?? (await lookupTtsWordTimes(hash));
      if (words) yield { type: "words", words };
      yield { type: "done", hash, source: memoryCached ? "memory" : "persisted", spokenBy };
      return;
    }

    let started = false;
    try {
      if (choice.provider === "google") {
        // Comes back whole, usually in well under a second, with its word times.
        const { audio, words } = await googleSpeech(text, choice.voice);
        remember(hash, audio);
        memoryWordTimes.set(hash, words);
        writeTtsAudio({ hash, audio, text, voice: choice.voice, speed, wordTimes: words }).catch((err) =>
          console.warn("[TTSCache] Cache write failed:", (err as Error).message),
        );
        started = true;
        yield { type: "audio", data: audio };
        yield { type: "words", words };
      } else if (choice.provider === "elevenlabs") {
        const collector = new AlignmentCollector();
        const parts: Buffer[] = [];
        for await (const piece of elevenLabsSpeechStream(text, choice.voice, choice.model)) {
          if (piece.audio.length > 0) {
            parts.push(piece.audio);
            started = true;
            yield { type: "audio", data: piece.audio };
          }
          if (piece.alignment) {
            collector.add(piece.alignment);
            yield { type: "words", words: wordStartTimes(text, collector.chars, collector.starts) };
          }
        }
        const buffer = Buffer.concat(parts);
        const words = collector.chars.length > 0 ? wordStartTimes(text, collector.chars, collector.starts) : null;
        remember(hash, buffer);
        if (words) memoryWordTimes.set(hash, words);
        writeTtsAudio({ hash, audio: buffer, text, voice: choice.voice, speed, wordTimes: words ?? undefined }).catch((err) =>
          console.warn("[TTSCache] Cache write failed:", (err as Error).message),
        );
      } else {
        const buffer = await synthesise(text, choice, speed);
        remember(hash, buffer);
        writeTtsAudio({ hash, audio: buffer, text, voice: choice.voice, speed }).catch((err) =>
          console.warn("[TTSCache] Cache write failed:", (err as Error).message),
        );
        started = true;
        yield { type: "audio", data: buffer };
      }
      yield { type: "done", hash, source: "generated", spokenBy };
      return;
    } catch (err) {
      if (started) throw err;
      lastError = err;
      refusedAt.set(name, Date.now());
      if (!last) console.warn(`[TTS] ${name} failed, trying the next voice:`, (err as Error).message);
    }
  }
  throw lastError;
}

/**
 * Get narration audio for a sentence, whole, generating it only on a full
 * miss: the streamed clip above, collected. Shared by /api/tts and
 * /api/tts-timing so the timing endpoint never pays for (or waits on) a
 * second call for audio the other route already has.
 */
export async function getOrGenerateTtsAudio(
  text: string,
  voice: string,
  speed: number,
): Promise<{ buffer: Buffer; hash: string; source: TtsSource; spokenBy: string; words: number[] | null }> {
  const parts: Buffer[] = [];
  let words: number[] | null = null;
  for await (const event of streamTtsAudio(text, voice, speed)) {
    if (event.type === "audio") parts.push(event.data);
    else if (event.type === "words") words = event.words;
    else return { buffer: Buffer.concat(parts), hash: event.hash, source: event.source, spokenBy: event.spokenBy, words };
  }
  throw new Error("narration ended without finishing");
}

function remember(hash: string, buffer: Buffer): void {
  if (memoryTtsCache.size >= 200) {
    const oldest = memoryTtsCache.keys().next().value;
    if (oldest) memoryTtsCache.delete(oldest);
  }
  memoryTtsCache.set(hash, buffer);
}

async function synthesise(text: string, choice: VoiceChoice, speed: number): Promise<Buffer> {
  if (choice.provider === "elevenlabs") return elevenLabsSpeech(text, choice.voice, choice.model);
  const response = await getOpenAI().audio.speech.create({
    model: choice.model,
    voice: choice.voice,
    input: text,
    response_format: "mp3",
    // The gpt-4o voices take directions instead of a speed.
    ...(acceptsInstructions(choice.model) ? { instructions: TTS_INSTRUCTIONS } : { speed }),
  });
  return Buffer.from(await response.arrayBuffer());
}

function objectPath(hash: string): string {
  return `${hash}.mp3`;
}

/**
 * Look up cached narration audio. Returns the mp3 bytes on a hit, or null on a
 * miss / any error.
 */
export async function lookupTtsAudio(hash: string): Promise<Buffer | null> {
  if (!storageAvailable) return null;
  try {
    const { data, error } = await supabaseAdmin.storage
      .from(TTS_BUCKET)
      .download(objectPath(hash));

    if (error || !data) {
      if (error && /bucket not found/i.test(error.message)) storageAvailable = false;
      return null;
    }

    const buffer = Buffer.from(await data.arrayBuffer());
    if (buffer.length === 0) return null;

    // Best-effort hit telemetry — never blocks the response.
    supabaseAdmin.rpc("increment_tts_hit", { p_hash: hash }).then(
      () => {},
      () => {},
    );

    return buffer;
  } catch (err) {
    console.warn("[TTSCache] Lookup failed:", (err as Error).message);
    return null;
  }
}

/**
 * Persist generated narration audio. Uploads the mp3 to Storage and records
 * lightweight metadata. Uses upsert-without-overwrite so concurrent writes of
 * the same clip don't error.
 */
export async function writeTtsAudio(entry: {
  hash: string;
  audio: Buffer;
  text: string;
  voice: string;
  speed: number;
  /** When each word starts, in ms, kept with the clip for the board to follow. */
  wordTimes?: number[];
}): Promise<void> {
  if (!storageAvailable) return;
  try {
    const { error: uploadError } = await supabaseAdmin.storage
      .from(TTS_BUCKET)
      .upload(objectPath(entry.hash), entry.audio, {
        contentType: "audio/mpeg",
        upsert: false,
      });

    // "already exists" is fine (another request cached it first).
    if (uploadError && !/exists|duplicate/i.test(uploadError.message)) {
      if (/bucket not found/i.test(uploadError.message)) storageAvailable = false;
      console.warn("[TTSCache] Upload failed:", uploadError.message);
      return;
    }

    // Metadata row is best-effort; the audio in Storage is the source of truth.
    supabaseAdmin
      .from("tts_cache")
      .upsert(
        {
          tts_hash: entry.hash,
          text_preview: normalizeTtsText(entry.text).slice(0, 200),
          voice: entry.voice,
          speed: normalizeSpeed(entry.speed),
          byte_size: entry.audio.length,
          hit_count: 0,
          ...(entry.wordTimes ? { segments: { words: entry.wordTimes } } : {}),
        },
        { onConflict: "tts_hash", ignoreDuplicates: true },
      )
      .then(
        () => {},
        () => {},
      );
  } catch (err) {
    console.warn("[TTSCache] Write threw:", (err as Error).message);
  }
}

export interface CachedTtsSegment {
  text: string;
  start: number;
  end: number;
}

/**
 * Look up cached per-sentence timestamps for a clip (DEF-002). Returns null
 * on a miss, a schema-not-migrated project (see
 * supabase-tts-segments-migration.sql), or any error — callers fall back to
 * whole-clip linear estimation, same fail-soft pattern as the audio cache.
 */
export async function lookupTtsSegments(
  hash: string,
): Promise<CachedTtsSegment[] | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from("tts_cache")
      .select("segments")
      .eq("tts_hash", hash)
      .single();
    // A clip from a voice that gives its own timings keeps word times here
    // instead ({ words }), which lookupTtsWordTimes reads.
    if (error || !Array.isArray(data?.segments)) return null;
    return data.segments as CachedTtsSegment[];
  } catch (err) {
    console.warn("[TTSCache] Segment lookup failed:", (err as Error).message);
    return null;
  }
}

/**
 * Persist per-sentence timestamps for a clip whose audio is already cached
 * under the same hash. Best-effort — a failure here just means the next
 * request re-transcribes instead of losing narration audio.
 */
export async function writeTtsSegments(
  hash: string,
  segments: CachedTtsSegment[],
): Promise<void> {
  try {
    const { error } = await supabaseAdmin
      .from("tts_cache")
      .update({ segments })
      .eq("tts_hash", hash);
    if (error) {
      console.warn("[TTSCache] Segment write failed:", error.message);
    }
  } catch (err) {
    console.warn("[TTSCache] Segment write threw:", (err as Error).message);
  }
}

/**
 * The start time (ms) of each word of a clip, kept when the clip was made by
 * a voice that reports its own timings. Null for older clips and for the
 * OpenAI voice, which the board then follows by estimate.
 */
export async function lookupTtsWordTimes(hash: string): Promise<number[] | null> {
  try {
    const { data, error } = await supabaseAdmin.from("tts_cache").select("segments").eq("tts_hash", hash).maybeSingle();
    const words = (data?.segments as { words?: unknown } | null)?.words;
    if (error || !Array.isArray(words) || !words.every((w) => typeof w === "number")) return null;
    return words as number[];
  } catch (err) {
    console.warn("[TTSCache] Word time lookup failed:", (err as Error).message);
    return null;
  }
}

/** Keep a clip's word times (ms), worked out after it was made, with it. */
export async function writeTtsWordTimes(hash: string, words: number[]): Promise<void> {
  const { error } = await supabaseAdmin.from("tts_cache").update({ segments: { words } }).eq("tts_hash", hash);
  if (error) console.warn("[TTSCache] Word time write failed:", error.message);
}

/**
 * The tutor's voice from ElevenLabs.
 *
 * Used when a key is set (see `elevenLabsKey`). Without one, or whenever
 * ElevenLabs refuses or is slow, narration is made by OpenAI as before, so the
 * tutor is never silent because of this service.
 *
 * API reference: https://elevenlabs.io/docs/api-reference/text-to-speech/convert
 */
import { recordAiCall } from "./ai-call-log";
import { JsonObjectSplitter, type CharacterAlignment } from "./speech-timing";

const API = "https://api.elevenlabs.io";

/** The tutor's voice: "Brady J - Engaging E-Learning Tutor". An id is not a secret. */
export const BRADY_J_VOICE_ID = "eVbXsk380msCd98VvvmQ";
const BRADY_J_VOICE_NAME = "Brady J - Engaging E-Learning Tutor";

/**
 * Set ELEVENLABS_VOICE_NAME to use another voice and have it found by name.
 * That needs a key allowed to list voices; the key in use at first was not,
 * which is why Brady's id is written down above instead of looked up.
 */
const NAMED_IN_SETTINGS = process.env.ELEVENLABS_VOICE_NAME?.trim() || "";
export const ELEVENLABS_VOICE_NAME = NAMED_IN_SETTINGS || BRADY_J_VOICE_NAME;

/**
 * The model the clips are made with. Multilingual v2 is ElevenLabs's own
 * default and the one it recommends for narration. Override with
 * ELEVENLABS_MODEL.
 */
export const ELEVENLABS_MODEL = process.env.ELEVENLABS_MODEL?.trim() || "eleven_multilingual_v2";

/** The key, under the name it was saved with in Vercel or the usual names. */
export function elevenLabsKey(): string | null {
  const key =
    process.env.ELEVENLABS_API_KEY || process.env.ELEVENLABS_KEY || process.env.Elevenlabs_KEY || process.env.XI_API_KEY;
  return key?.trim() || null;
}

export interface NamedVoice {
  voice_id: string;
  name: string;
}

const plain = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * The voice from a list that is the one asked for.
 *
 * The exact name wins. Failing that, a voice whose name starts with the
 * speaker's part of it ("Brady J"), since a copy saved to an account can be
 * renamed after the dash. A voice that only shares a first name ("Brady",
 * "Brady K") is never chosen: the wrong voice is worse than the fallback.
 */
export function pickVoiceByName(voices: NamedVoice[], wanted: string): NamedVoice | null {
  const usable = voices.filter((v) => v && typeof v.voice_id === "string" && v.voice_id && typeof v.name === "string");
  const full = plain(wanted);
  const exact = usable.find((v) => plain(v.name) === full);
  if (exact) return exact;

  const speaker = plain(wanted.split(/\s[-–—|:]\s/)[0] ?? wanted);
  if (!speaker) return null;
  const speakerWords = speaker.split(" ");
  const sameSpeaker = usable.filter((v) => {
    const words = plain(v.name).split(" ");
    return speakerWords.every((word, i) => words[i] === word);
  });
  if (sameSpeaker.length === 0) return null;
  // Of several, the one sharing the most words with the full name.
  const wantedWords = new Set(full.split(" "));
  const shared = (v: NamedVoice) => plain(v.name).split(" ").filter((w) => wantedWords.has(w)).length;
  return [...sameSpeaker].sort((a, b) => shared(b) - shared(a))[0];
}

async function getJson(path: string, key: string): Promise<unknown> {
  const res = await fetch(`${API}${path}`, { headers: { "xi-api-key": key }, signal: AbortSignal.timeout(8_000) });
  if (!res.ok) throw new Error(`ElevenLabs ${path.split("?")[0]} answered ${res.status}${await reasonGiven(res)}`);
  return res.json();
}

/**
 * ElevenLabs's own short name for why it refused: "invalid_api_key",
 * "missing_permissions", "quota_exceeded". Only that name is kept, never the
 * rest of the reply, so nothing about the account ends up in the logs.
 */
async function reasonGiven(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { detail?: { status?: unknown } | string };
    const status = typeof body.detail === "object" && body.detail ? body.detail.status : null;
    return typeof status === "string" && /^[a-z0-9_]{1,60}$/i.test(status) ? ` (${status})` : "";
  } catch {
    return "";
  }
}

let resolved: { id: string; name: string; from: "setting" | "account" | "library" } | null = null;
let lookedUpAt = 0;
/** After a failed look-up, how long before asking again. */
const LOOK_UP_AGAIN_AFTER_MS = 5 * 60_000;

/**
 * The id of the voice to use, or null when there is no key or the voice cannot
 * be found.
 *
 * ELEVENLABS_VOICE_ID, when set, is used as it is. With no settings at all it
 * is Brady J, by the id above, and nothing is looked up. Only when another
 * voice is named in ELEVENLABS_VOICE_NAME is it found by name: first among the
 * account's own voices (a library voice the owner has added is there), then in
 * the public library, once for each running copy of the server.
 */
export async function elevenLabsVoice(): Promise<{ id: string; name: string; from: string } | null> {
  const key = elevenLabsKey();
  if (!key) return null;
  if (resolved) return resolved;

  const fixed = process.env.ELEVENLABS_VOICE_ID?.trim() || (NAMED_IN_SETTINGS ? "" : BRADY_J_VOICE_ID);
  if (fixed) {
    resolved = { id: fixed, name: ELEVENLABS_VOICE_NAME, from: "setting" };
    return resolved;
  }
  if (Date.now() - lookedUpAt < LOOK_UP_AGAIN_AFTER_MS) return null;
  lookedUpAt = Date.now();

  const search = encodeURIComponent(ELEVENLABS_VOICE_NAME.split(/\s[-–—|:]\s/)[0] ?? ELEVENLABS_VOICE_NAME);
  const sources: Array<["account" | "library", string]> = [
    ["account", `/v2/voices?search=${search}&page_size=100`],
    ["library", `/v1/shared-voices?search=${search}&page_size=100`],
  ];
  for (const [from, path] of sources) {
    try {
      const body = (await getJson(path, key)) as { voices?: NamedVoice[] };
      const voice = pickVoiceByName(Array.isArray(body.voices) ? body.voices : [], ELEVENLABS_VOICE_NAME);
      if (voice) {
        resolved = { id: voice.voice_id, name: voice.name, from };
        console.log(`[TTS] ElevenLabs voice "${voice.name}" (${voice.voice_id}) found in the ${from}`);
        return resolved;
      }
    } catch (err) {
      console.warn("[TTS] ElevenLabs voice look-up failed:", (err as Error).message);
    }
  }
  console.warn(`[TTS] ElevenLabs voice "${ELEVENLABS_VOICE_NAME}" was not found; using the OpenAI voice`);
  return null;
}

/** One sentence spoken by the given voice, as mp3 bytes. Throws with the reason when refused. */
export async function elevenLabsSpeech(text: string, voiceId: string, model: string): Promise<Buffer> {
  const key = elevenLabsKey();
  if (!key) throw new Error("no ElevenLabs key");
  const res = await fetch(`${API}/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    // The voice's own settings are left as its maker set them.
    body: JSON.stringify({ text, model_id: model }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`ElevenLabs answered ${res.status}${await reasonGiven(res)}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length < 200) throw new Error("ElevenLabs sent back no audio");
  recordAiCall({ provider: "elevenlabs", model, characters: text.length });
  return buffer;
}

/**
 * One sentence spoken by the given voice, streamed: each piece of audio as
 * ElevenLabs makes it, with the time each character in it is spoken. The
 * first audio arrives well before the sentence is finished, so the pupil hears
 * the tutor start straight away. Throws with the reason when refused.
 */
export async function* elevenLabsSpeechStream(
  text: string,
  voiceId: string,
  model: string,
): AsyncGenerator<{ audio: Buffer; alignment: CharacterAlignment | null }> {
  const key = elevenLabsKey();
  if (!key) throw new Error("no ElevenLabs key");
  const res = await fetch(
    `${API}/v1/text-to-speech/${encodeURIComponent(voiceId)}/stream/with-timestamps?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({ text, model_id: model }),
      signal: AbortSignal.timeout(40_000),
    },
  );
  if (!res.ok || !res.body) throw new Error(`ElevenLabs answered ${res.status}${await reasonGiven(res)}`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const splitter = new JsonObjectSplitter();
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    for (const chunk of splitter.push(decoder.decode(value, { stream: true })) as Array<{
      audio_base64?: string;
      alignment?: CharacterAlignment | null;
    }>) {
      const audio = chunk.audio_base64 ? Buffer.from(chunk.audio_base64, "base64") : Buffer.alloc(0);
      bytes += audio.length;
      yield { audio, alignment: chunk.alignment ?? null };
    }
  }
  if (bytes < 200) throw new Error("ElevenLabs sent back no audio");
  recordAiCall({ provider: "elevenlabs", model, characters: text.length });
}

/** For tests: forget the voice that was looked up. */
export function forgetElevenLabsVoice(): void {
  resolved = null;
  lookedUpAt = 0;
}

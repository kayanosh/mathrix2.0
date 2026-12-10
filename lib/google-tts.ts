/**
 * Mr Mathrix's voice from Google Cloud Text-to-Speech: a British WaveNet
 * voice, en-GB-Wavenet-B unless GOOGLE_TTS_VOICE says otherwise.
 *
 * WaveNet costs $4 per million characters after Google's free 4 million a
 * month, a tenth of ElevenLabs. It also says exactly when each word is spoken:
 * the text is sent as SSML with a <mark> before every word, and Google reports
 * the time it reached each mark. Marks are not counted as characters, so the
 * word times that keep the board's pen in step with the voice cost nothing.
 *
 * The key is GOOGLE_TTS_API_KEY (or GOOGLE_CLOUD_API_KEY): an API key from a
 * Google Cloud project with the Cloud Text-to-Speech API turned on, separate
 * from the Gemini key. Server only.
 */
import { recordAiCall } from "./ai-call-log";
import { forVoice } from "./speech-text";
import { fillWordTimes, narrationWords } from "./speech-timing";

// v1beta1: the version that reports when each <mark> is reached.
const API = "https://texttospeech.googleapis.com/v1beta1/text:synthesize";

export const GOOGLE_TTS_VOICE = process.env.GOOGLE_TTS_VOICE?.trim() || "en-GB-Wavenet-B";

/** The voice's own key, kept apart from the Gemini key (GEMINI_API_KEY). */
export function googleTtsKey(): string | undefined {
  return process.env.GOOGLE_TTS_API_KEY?.trim() || process.env.GOOGLE_CLOUD_API_KEY?.trim() || undefined;
}

const escape = (word: string) =>
  word.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/**
 * The text the voice is given, as SSML with a mark before each word: <mark
 * name="w3"/> is the fourth word. The words are the caption's words, so a
 * mark's number is the word the highlight and the pen are on.
 */
export function markedSsml(text: string): string {
  const spoken = forVoice(text);
  const parts: string[] = [];
  let word = 0;
  for (const piece of spoken.split(/(\s+)/)) {
    if (!piece) continue;
    if (/^\s+$/.test(piece)) parts.push(" ");
    else parts.push(`<mark name="w${word++}"/>${escape(piece)}`);
  }
  return `<speak>${parts.join("")}</speak>`;
}

/** "en-GB-Wavenet-B" → "en-GB". */
const languageOf = (voice: string) => voice.split("-").slice(0, 2).join("-");

/**
 * One sentence spoken by the Google voice, as mp3 bytes, with the start time
 * (ms) of each word. Throws with Google's reason when refused.
 */
export async function googleSpeech(text: string, voice: string = GOOGLE_TTS_VOICE): Promise<{ audio: Buffer; words: number[] }> {
  const key = googleTtsKey();
  if (!key) throw new Error("no Google Text-to-Speech key");
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      input: { ssml: markedSsml(text) },
      voice: { languageCode: languageOf(voice), name: voice },
      audioConfig: { audioEncoding: "MP3" },
      enableTimePointing: ["SSML_MARK"],
    }),
    signal: AbortSignal.timeout(25_000),
  });
  const data = (await res.json().catch(() => ({}))) as {
    audioContent?: string;
    timepoints?: Array<{ markName?: string; timeSeconds?: number }>;
    error?: { status?: string; message?: string };
  };
  if (!res.ok || !data.audioContent) {
    // Google's own name for the refusal (PERMISSION_DENIED, RESOURCE_EXHAUSTED …), not the whole reply.
    throw new Error(`Google Text-to-Speech answered ${res.status}${data.error?.status ? ` (${data.error.status})` : ""}`);
  }
  const audio = Buffer.from(data.audioContent, "base64");
  if (audio.length < 200) throw new Error("Google Text-to-Speech sent back no audio");

  const times: Array<number | undefined> = narrationWords(text).map(() => undefined);
  for (const point of data.timepoints ?? []) {
    const index = Number(/^w(\d+)$/.exec(point.markName ?? "")?.[1]);
    if (Number.isInteger(index) && index < times.length && typeof point.timeSeconds === "number") {
      times[index] = point.timeSeconds * 1000;
    }
  }
  recordAiCall({ provider: "google", model: voice, characters: forVoice(text).length });
  return { audio, words: fillWordTimes(times) };
}

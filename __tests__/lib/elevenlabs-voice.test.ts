/**
 * @jest-environment node
 *
 * The tutor speaks with an ElevenLabs voice when a key is set, and with the
 * OpenAI voice whenever ElevenLabs is missing, refuses, or does not have the
 * voice: the tutor must never go silent, or speak in the wrong voice.
 */
import { pickVoiceByName } from "@/lib/elevenlabs";
import { hashTtsKey } from "@/lib/tts-cache-key";
import { TTS_MODEL } from "@/lib/tts-voice";

jest.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: {
    storage: {
      from: () => ({
        download: async () => ({ data: null, error: { message: "not found" } }),
        upload: async () => ({ error: null }),
      }),
    },
    from: () => ({ upsert: () => Promise.resolve() }),
    rpc: () => Promise.resolve(),
  },
}));

const openAiSpeech = jest.fn(async (request: { model: string }) => ({
  arrayBuffer: async () => new TextEncoder().encode(`openai audio from ${request.model}`).buffer,
}));
jest.mock("@/lib/openai", () => ({
  getOpenAI: () => ({ audio: { speech: { create: (request: never) => openAiSpeech(request) } } }),
}));

const BRADY = { voice_id: "brady-id-123", name: "Brady J - Engaging E-Learning Tutor" };
const AUDIO = "x".repeat(400);

interface Setup {
  account?: unknown[];
  library?: unknown[];
  speechStatus?: number;
}
let calls: Array<{ url: string; init?: RequestInit }> = [];
function elevenLabsAnswers({ account = [], library = [], speechStatus = 200 }: Setup) {
  calls = [];
  global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.includes("/v2/voices")) return new Response(JSON.stringify({ voices: account }), { status: 200 });
    if (url.includes("/v1/shared-voices")) return new Response(JSON.stringify({ voices: library }), { status: 200 });
    if (url.includes("/v1/text-to-speech/")) {
      return speechStatus === 200
        ? new Response(AUDIO, { status: 200 })
        : new Response(JSON.stringify({ detail: { status: "quota_exceeded" } }), { status: speechStatus });
    }
    return new Response("not found", { status: 404 });
  }) as unknown as typeof fetch;
}
const speechCalls = () => calls.filter((c) => c.url.includes("/v1/text-to-speech/"));
const lookUps = () => calls.filter((c) => c.url.includes("voices"));

const NAME = "Brady J - Engaging E-Learning Tutor";

/** `named` sets ELEVENLABS_VOICE_NAME, which is what makes the voice be found by name. */
async function freshCache(key: string | null, named: string | null = NAME) {
  jest.resetModules();
  for (const name of ["ELEVENLABS_API_KEY", "ELEVENLABS_KEY", "Elevenlabs_KEY", "XI_API_KEY", "ELEVENLABS_VOICE_ID", "ELEVENLABS_VOICE_NAME"]) delete process.env[name];
  // The name it was saved under in Vercel.
  if (key) process.env.Elevenlabs_KEY = key;
  if (named) process.env.ELEVENLABS_VOICE_NAME = named;
  return import("@/lib/tts-cache");
}

beforeEach(() => {
  openAiSpeech.mockClear();
  jest.spyOn(console, "warn").mockImplementation(() => {});
  jest.spyOn(console, "log").mockImplementation(() => {});
});

describe("choosing the voice by its name", () => {
  const wanted = "Brady J - Engaging E-Learning Tutor";

  it("takes the voice with exactly that name", () => {
    expect(pickVoiceByName([{ voice_id: "a", name: "Brady" }, BRADY, { voice_id: "c", name: "Sarah" }], wanted)).toBe(BRADY);
  });

  it("takes a saved copy that was renamed after the dash", () => {
    const copy = { voice_id: "copy", name: "Brady J" };
    expect(pickVoiceByName([{ voice_id: "a", name: "Bradley J" }, copy], wanted)).toBe(copy);
  });

  it("never takes a different Brady", () => {
    expect(
      pickVoiceByName(
        [
          { voice_id: "a", name: "Brady" },
          { voice_id: "b", name: "Brady K - Engaging E-Learning Tutor" },
          { voice_id: "c", name: "Tom Brady J" },
        ],
        wanted,
      ),
    ).toBeNull();
  });

  it("of two by the same speaker, takes the one closest to the name", () => {
    const tutor = { voice_id: "t", name: "Brady J - E-Learning Tutor" };
    expect(pickVoiceByName([{ voice_id: "n", name: "Brady J - Late Night Radio" }, tutor], wanted)).toBe(tutor);
  });

  it("is not thrown by rows with no id or name", () => {
    expect(pickVoiceByName([{ voice_id: "", name: wanted }, { name: wanted } as never, null as never], wanted)).toBeNull();
  });
});

describe("with only the key set, as it is on the live site", () => {
  it("speaks as Brady J by his id, and never asks to list voices", async () => {
    const { getOrGenerateTtsAudio } = await freshCache("test-key", null);
    // A key allowed text to speech and nothing else: listing voices is refused.
    calls = [];
    global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      return url.includes("/v1/text-to-speech/")
        ? new Response(AUDIO, { status: 200 })
        : new Response(JSON.stringify({ detail: { status: "missing_permissions" } }), { status: 401 });
    }) as unknown as typeof fetch;

    const out = await getOrGenerateTtsAudio("So x equals 6. Easy W.", "onyx", 1);
    expect(out.spokenBy).toBe("elevenlabs:eVbXsk380msCd98VvvmQ");
    expect(lookUps()).toHaveLength(0);
    expect(speechCalls()[0].url).toBe("https://api.elevenlabs.io/v1/text-to-speech/eVbXsk380msCd98VvvmQ?output_format=mp3_44100_128");
    expect(openAiSpeech).not.toHaveBeenCalled();
  });

  it("lets ELEVENLABS_VOICE_ID choose another voice", async () => {
    const { getOrGenerateTtsAudio } = await freshCache("test-key", null);
    process.env.ELEVENLABS_VOICE_ID = "another-id";
    elevenLabsAnswers({});
    expect((await getOrGenerateTtsAudio("Another voice.", "onyx", 1)).spokenBy).toBe("elevenlabs:another-id");
  });
});

describe("speaking with a voice found by its name", () => {
  it("uses the voice from the account, with the key under the name it was saved as", async () => {
    const { getOrGenerateTtsAudio } = await freshCache("test-key");
    elevenLabsAnswers({ account: [BRADY] });
    const out = await getOrGenerateTtsAudio("Three x equals eighteen.", "onyx", 1);

    expect(out.spokenBy).toBe("elevenlabs:brady-id-123");
    expect(out.buffer.toString()).toBe(AUDIO);
    expect(openAiSpeech).not.toHaveBeenCalled();
    const [call] = speechCalls();
    expect(call.url).toBe("https://api.elevenlabs.io/v1/text-to-speech/brady-id-123?output_format=mp3_44100_128");
    expect((call.init?.headers as Record<string, string>)["xi-api-key"]).toBe("test-key");
    expect(JSON.parse(String(call.init?.body))).toEqual({ text: "Three x equals eighteen.", model_id: "eleven_multilingual_v2" });
  });

  it("files its clips apart from the OpenAI voice's", async () => {
    const { getOrGenerateTtsAudio } = await freshCache("test-key");
    elevenLabsAnswers({ account: [BRADY] });
    const { hash } = await getOrGenerateTtsAudio("Filed apart.", "onyx", 1);
    expect(hash).toBe(hashTtsKey("Filed apart.", "brady-id-123", 1, "elevenlabs:eleven_multilingual_v2"));
    expect(hash).not.toBe(hashTtsKey("Filed apart.", "onyx", 1, TTS_MODEL));
  });

  it("finds the voice in the public library when the account has not added it", async () => {
    const { getOrGenerateTtsAudio } = await freshCache("test-key");
    elevenLabsAnswers({ account: [{ voice_id: "x", name: "Rachel" }], library: [BRADY] });
    const out = await getOrGenerateTtsAudio("From the library.", "onyx", 1);
    expect(out.spokenBy).toBe("elevenlabs:brady-id-123");
  });

  it("looks the voice up once, not for every sentence, and does not make a sentence twice", async () => {
    const { getOrGenerateTtsAudio } = await freshCache("test-key");
    elevenLabsAnswers({ account: [BRADY] });
    await getOrGenerateTtsAudio("Sentence one.", "onyx", 1);
    await getOrGenerateTtsAudio("Sentence two.", "onyx", 1);
    const again = await getOrGenerateTtsAudio("Sentence one.", "onyx", 1);
    expect(lookUps()).toHaveLength(1);
    expect(speechCalls()).toHaveLength(2);
    expect(again.source).toBe("memory");
  });

  it("uses ELEVENLABS_VOICE_ID as it is, without looking anything up", async () => {
    const { getOrGenerateTtsAudio } = await freshCache("test-key");
    process.env.ELEVENLABS_VOICE_ID = "fixed-id";
    elevenLabsAnswers({});
    const out = await getOrGenerateTtsAudio("Fixed.", "onyx", 1);
    expect(out.spokenBy).toBe("elevenlabs:fixed-id");
    expect(lookUps()).toHaveLength(0);
  });
});

describe("when ElevenLabs cannot be used", () => {
  it("speaks with the OpenAI voice and asks ElevenLabs for nothing when there is no key", async () => {
    const { getOrGenerateTtsAudio } = await freshCache(null);
    elevenLabsAnswers({ account: [BRADY] });
    const out = await getOrGenerateTtsAudio("No key.", "onyx", 1);
    expect(out.spokenBy).toBe("openai:onyx");
    expect(calls).toHaveLength(0);
  });

  it("falls back when ElevenLabs refuses, and does not ask again for every sentence", async () => {
    const { getOrGenerateTtsAudio } = await freshCache("test-key");
    elevenLabsAnswers({ account: [BRADY], speechStatus: 401 });
    const out = await getOrGenerateTtsAudio("Refused.", "onyx", 1);
    expect(out.spokenBy).toBe("openai:onyx");
    expect(out.buffer.toString()).toBe(`openai audio from ${TTS_MODEL}`);

    await getOrGenerateTtsAudio("Next sentence.", "onyx", 1);
    expect(speechCalls()).toHaveLength(1);
    expect(openAiSpeech).toHaveBeenCalledTimes(2);
  });

  it("logs ElevenLabs's own name for the refusal, and nothing else from its reply", async () => {
    const { getOrGenerateTtsAudio } = await freshCache("test-key");
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    global.fetch = jest.fn(
      async () =>
        new Response(JSON.stringify({ detail: { status: "missing_permissions", message: "The key sk_secret lacks voices_read" } }), { status: 401 }),
    ) as unknown as typeof fetch;
    const out = await getOrGenerateTtsAudio("Refused at the look-up.", "onyx", 1);
    expect(out.spokenBy).toBe("openai:onyx");
    const logged = warn.mock.calls.map((c) => c.join(" ")).join("\n");
    expect(logged).toContain("answered 401 (missing_permissions)");
    expect(logged).not.toContain("sk_secret");
  });

  it("falls back when the voice is not in the account or the library, without searching again each sentence", async () => {
    const { getOrGenerateTtsAudio } = await freshCache("test-key");
    elevenLabsAnswers({ account: [{ voice_id: "a", name: "Brady" }], library: [{ voice_id: "b", name: "Brady K" }] });
    const out = await getOrGenerateTtsAudio("Not found.", "onyx", 1);
    await getOrGenerateTtsAudio("Still not found.", "onyx", 1);
    expect(out.spokenBy).toBe("openai:onyx");
    expect(speechCalls()).toHaveLength(0);
    expect(lookUps()).toHaveLength(2); // the account, then the library, once
  });

  it("falls back when ElevenLabs cannot be reached at all", async () => {
    const { getOrGenerateTtsAudio } = await freshCache("test-key");
    global.fetch = jest.fn(async () => {
      throw new Error("network down");
    }) as unknown as typeof fetch;
    const out = await getOrGenerateTtsAudio("Offline.", "onyx", 1);
    expect(out.spokenBy).toBe("openai:onyx");
  });
});

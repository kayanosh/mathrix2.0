/**
 * @jest-environment node
 *
 * Mr Mathrix speaks with Google's WaveNet voice (en-GB-Wavenet-B) when its key
 * is set, with the time each word is spoken from Google's own marks, and falls
 * back to ElevenLabs or OpenAI when Google refuses: never silent.
 */
import { markedSsml } from "@/lib/google-tts";
import { ttsCost } from "@/lib/ai-cost";
import { SAID_AS_A_LETTER } from "@/lib/speech-text";

jest.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: {
    storage: {
      from: () => ({
        download: async () => ({ data: null, error: { message: "not found" } }),
        upload: async () => ({ error: null }),
      }),
    },
    from: () => ({
      upsert: () => Promise.resolve(),
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }),
    }),
    rpc: () => Promise.resolve(),
  },
}));

const openAiSpeech = jest.fn(async () => ({ arrayBuffer: async () => new TextEncoder().encode("o".repeat(400)).buffer }));
jest.mock("@/lib/openai", () => ({
  getOpenAI: () => ({ audio: { speech: { create: () => openAiSpeech() } } }),
}));

const AUDIO = Buffer.from("g".repeat(400));
let googleStatus = 200;
let sent: Array<{ url: string; body: Record<string, unknown>; headers: Record<string, string> }> = [];

function googleAnswers() {
  sent = [];
  global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes("texttospeech.googleapis.com")) {
      const body = JSON.parse(String(init?.body));
      sent.push({ url, body, headers: init?.headers as Record<string, string> });
      if (googleStatus !== 200) {
        return new Response(JSON.stringify({ error: { status: "PERMISSION_DENIED", message: "API not enabled for project 123" } }), {
          status: googleStatus,
        });
      }
      // A mark every 250 ms, as Google reports them.
      const marks = [...String(body.input.ssml).matchAll(/<mark name="(w\d+)"\/>/g)].map((m, i) => ({ markName: m[1], timeSeconds: i * 0.25 }));
      return new Response(JSON.stringify({ audioContent: AUDIO.toString("base64"), timepoints: marks }), { status: 200 });
    }
    return new Response("not found", { status: 404 });
  }) as unknown as typeof fetch;
}

async function freshCache(googleKey: string | null, voice?: string) {
  jest.resetModules();
  for (const name of ["GOOGLE_TTS_API_KEY", "GOOGLE_CLOUD_API_KEY", "GEMINI_API_KEY", "GOOGLE_TTS_VOICE", "ELEVENLABS_API_KEY", "ELEVENLABS_KEY", "Elevenlabs_KEY", "XI_API_KEY"]) {
    delete process.env[name];
  }
  if (googleKey) process.env.GOOGLE_TTS_API_KEY = googleKey;
  if (voice) process.env.GOOGLE_TTS_VOICE = voice;
  return import("@/lib/tts-cache");
}

beforeEach(() => {
  googleStatus = 200;
  openAiSpeech.mockClear();
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

describe("the text Google is given", () => {
  it("has a mark before every word, numbered as the caption counts them", () => {
    expect(markedSsml("Subtract 7 from both sides.")).toBe(
      '<speak><mark name="w0"/>Subtract <mark name="w1"/>7 <mark name="w2"/>from <mark name="w3"/>both <mark name="w4"/>sides.</speak>',
    );
  });

  it("escapes what SSML would read as markup, and keeps the letter A said as a letter", () => {
    expect(markedSsml("x < 5 & y > 2")).toContain("&lt;");
    expect(markedSsml("x < 5 & y > 2")).toContain("&amp;");
    expect(markedSsml(`Point a${SAID_AS_A_LETTER} is here.`)).toContain('<mark name="w1"/>A ');
  });
});

describe("speaking as en-GB-Wavenet-B", () => {
  it("is the first choice when the Google key is set, with word times from Google's marks", async () => {
    const { getOrGenerateTtsAudio } = await freshCache("google-key");
    googleAnswers();
    const out = await getOrGenerateTtsAudio("Add 7 and 8 to make 15.", "onyx", 1);
    expect(out.spokenBy).toBe("google:en-GB-Wavenet-B");
    expect(out.buffer.equals(AUDIO)).toBe(true);
    expect(out.words).toEqual([0, 250, 500, 750, 1000, 1250, 1500]);
    expect(openAiSpeech).not.toHaveBeenCalled();

    const [call] = sent;
    // The key goes in a header, never in the address.
    expect(call.url).not.toContain("google-key");
    expect(call.headers["x-goog-api-key"]).toBe("google-key");
    expect(call.body.voice).toEqual({ languageCode: "en-GB", name: "en-GB-Wavenet-B" });
    expect(call.body.audioConfig).toEqual({ audioEncoding: "MP3" });
    expect(call.body.enableTimePointing).toEqual(["SSML_MARK"]);
  });

  it("lets GOOGLE_TTS_VOICE choose another Google voice", async () => {
    const { getOrGenerateTtsAudio } = await freshCache("google-key", "en-GB-Neural2-D");
    googleAnswers();
    expect((await getOrGenerateTtsAudio("Another voice.", "onyx", 1)).spokenBy).toBe("google:en-GB-Neural2-D");
  });

  it("falls back to the next voice when Google refuses, and logs Google's reason only", async () => {
    const { getOrGenerateTtsAudio } = await freshCache("google-key");
    googleStatus = 403;
    googleAnswers();
    const out = await getOrGenerateTtsAudio("Google said no.", "onyx", 1);
    expect(out.spokenBy).toMatch(/^openai:/);
    const logged = (console.warn as jest.Mock).mock.calls.map((c) => c.join(" ")).join("\n");
    expect(logged).toContain("PERMISSION_DENIED");
    expect(logged).not.toContain("project 123");
  });

  it("uses its own key, never the Gemini key", async () => {
    const { getOrGenerateTtsAudio } = await freshCache(null);
    process.env.GEMINI_API_KEY = "gemini-key";
    googleAnswers();
    await getOrGenerateTtsAudio("Not with the Gemini key.", "onyx", 1);
    expect(sent).toHaveLength(0);
    delete process.env.GEMINI_API_KEY;
  });

  it("is not used, and nothing is sent to Google, without a key", async () => {
    const { getOrGenerateTtsAudio } = await freshCache(null);
    googleAnswers();
    await getOrGenerateTtsAudio("No Google key.", "onyx", 1);
    expect(sent).toHaveLength(0);
  });
});

describe("the price of a Google voice", () => {
  it("is by the kind of voice, per million characters", () => {
    expect(ttsCost("google", "en-GB-Wavenet-B", 1_000_000)).toBeCloseTo(4);
    expect(ttsCost("google", "en-GB-Neural2-D", 1_000_000)).toBeCloseTo(16);
    expect(ttsCost("google", "en-GB-Chirp3-HD-Charon", 1_000_000)).toBeCloseTo(30);
    expect(ttsCost("google", "something-new", 1000)).toBeNull();
  });
});

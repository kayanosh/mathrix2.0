jest.mock("@sentry/nextjs", () => ({ captureException: jest.fn() }));

import { geminiCheck } from "@/lib/gemini-checker";
import { CHECKER_MODEL, checkerAvailable } from "@/lib/checker";

const saved = { g: process.env.GEMINI_API_KEY, o: process.env.GOOGLE_API_KEY };
const realFetch = global.fetch;
let calls: Array<{ url: string; init: RequestInit }> = [];

function reply(status: number, body: unknown) {
  global.fetch = jest.fn(async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
}

beforeEach(() => {
  calls = [];
  process.env.GEMINI_API_KEY = "test-key";
  jest.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  global.fetch = realFetch;
  if (saved.g === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = saved.g;
  if (saved.o === undefined) delete process.env.GOOGLE_API_KEY;
  else process.env.GOOGLE_API_KEY = saved.o;
  jest.restoreAllMocks();
});

const ok = {
  candidates: [
    {
      content: { parts: [{ text: "Let me think…", thought: true }, { text: '{"verdict":' }, { text: '"PASS"}' }] },
      finishReason: "STOP",
    },
  ],
  usageMetadata: { promptTokenCount: 1200, candidatesTokenCount: 40, thoughtsTokenCount: 900, cachedContentTokenCount: 200 },
};

describe("checking with Gemini", () => {
  it("is the checker unless CHECKER_MODEL says otherwise, and needs only the Gemini key", () => {
    expect(CHECKER_MODEL).toBe("gemini-3.8-flash");
    expect(checkerAvailable()).toBe(true);
    delete process.env.GEMINI_API_KEY;
    expect(checkerAvailable()).toBe(false);
  });

  it("sends the instructions, the photo and the PDF, and keeps the key out of the URL", async () => {
    reply(200, ok);
    await geminiCheck("gemini-3.8-flash", {
      system: "You are an examiner.",
      input: [
        { type: "image", dataUrl: "data:image/png;base64,AAAA" },
        { type: "pdf", data: "JVBE" },
        { type: "text", text: "Check this." },
      ],
      maxTokens: 9000,
    });
    const { url, init } = calls[0];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent");
    expect(url).not.toContain("test-key");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-key");
    const body = JSON.parse(init.body as string);
    expect(body.systemInstruction).toEqual({ parts: [{ text: "You are an examiner." }] });
    expect(body.contents[0].parts).toEqual([
      { inlineData: { mimeType: "image/png", data: "AAAA" } },
      { inlineData: { mimeType: "application/pdf", data: "JVBE" } },
      { text: "Check this." },
    ]);
    expect(body.generationConfig.maxOutputTokens).toBe(9000);
    expect(body.generationConfig.temperature).toBeUndefined();
  });

  it("returns the answer without the thinking, and bills the thinking as output", async () => {
    reply(200, ok);
    const r = await geminiCheck("gemini-3.8-flash", { system: "s", input: [{ type: "text", text: "t" }] });
    expect(r.text).toBe('{"verdict":"PASS"}');
    expect(r.model).toBe("gemini-3.8-flash");
    expect(r.usage).toEqual({ inputTokens: 1200, outputTokens: 940, cachedInputTokens: 200 });
  });

  it("throws, so Sol checks instead, when cut off, blocked, refused or without a key", async () => {
    const input = { system: "s", input: [{ type: "text" as const, text: "t" }] };
    reply(200, { candidates: [{ content: { parts: [{ text: '{"verd' }] }, finishReason: "MAX_TOKENS" }] });
    await expect(geminiCheck("gemini-3.8-flash", input)).rejects.toThrow("MAX_TOKENS");
    reply(200, { promptFeedback: { blockReason: "SAFETY" } });
    await expect(geminiCheck("gemini-3.8-flash", input)).rejects.toThrow("SAFETY");
    reply(400, { error: { message: "bad request" } });
    await expect(geminiCheck("gemini-3.8-flash", input)).rejects.toThrow("400");
    delete process.env.GEMINI_API_KEY;
    await expect(geminiCheck("gemini-3.8-flash", input)).rejects.toThrow("No Gemini key");
  });

  it("tries once more when Gemini is busy", async () => {
    let n = 0;
    global.fetch = jest.fn(async () =>
      n++ === 0 ? new Response("busy", { status: 503 }) : new Response(JSON.stringify(ok), { status: 200 }),
    ) as unknown as typeof fetch;
    jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate"] });
    const pending = geminiCheck("gemini-3.8-flash", { system: "s", input: [{ type: "text", text: "t" }] });
    await jest.advanceTimersByTimeAsync(2000);
    await expect(pending).resolves.toMatchObject({ text: '{"verdict":"PASS"}' });
    jest.useRealTimers();
    expect(n).toBe(2);
  });
});

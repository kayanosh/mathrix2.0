/**
 * @jest-environment node
 *
 * The whiteboard's highlight and pen follow the voice by the time each word
 * starts, worked out from the voice's character timings. What matters: the
 * right word at the right moment, even when the voice's text and the caption
 * differ a little, and a streamed reply read correctly however it is cut up.
 */
import { NextRequest } from "next/server";
import {
  AlignmentCollector,
  JsonObjectSplitter,
  matchSpokenToShown,
  shownWordFor,
  wordAtTime,
  wordStartTimes,
  wordTimesFromTranscript,
} from "@/lib/speech-timing";
import { SAID_AS_A_LETTER } from "@/lib/speech-text";

const align = (text: string, perChar = 0.05) => ({
  chars: [...text],
  starts: [...text].map((_, i) => i * perChar),
});

describe("when each word starts", () => {
  it("is the time of its first character", () => {
    const { chars, starts } = align("Write 6 and carry 5.");
    expect(wordStartTimes("Write 6 and carry 5.", chars, starts)).toEqual([0, 300, 400, 600, 900]);
  });

  it("matches the caption's words when the voice was given the letter-marked text", () => {
    // forVoice turns "a⁠" into "A"; the caption keeps the marker. Same words.
    const caption = `Point a${SAID_AS_A_LETTER} is on the line.`;
    const voice = "Point A is on the line.";
    const { chars, starts } = align(voice);
    expect(wordStartTimes(caption, chars, starts)).toEqual([0, 300, 400, 550, 700, 900]);
  });

  it("is not thrown out by a character the voice changed or dropped", () => {
    const text = "x equals 4, so y is 9.";
    // The voice's text lost the comma.
    const voice = text.replace(",", "");
    const { chars, starts } = align(voice);
    const words = wordStartTimes(text, chars, starts);
    expect(words).toHaveLength(7);
    // The words after the missing comma keep their own times.
    expect(words[3]).toBe(voice.indexOf("so") * 50);
    expect(words[6]).toBe(voice.indexOf("9") * 50);
    for (let i = 1; i < words.length; i++) expect(words[i]).toBeGreaterThanOrEqual(words[i - 1]);
  });

  it("fills in words it heard nothing for, in order", () => {
    // Only the first half of the text has arrived so far.
    const text = "one two three four";
    const words = wordStartTimes(text, [..."one two"], [..."one two"].map((_, i) => i * 0.1));
    expect(words.slice(0, 2)).toEqual([0, 400]);
    expect(words[2]).toBeGreaterThan(words[1]);
    expect(words[3]).toBeGreaterThan(words[2]);
  });
});

describe("word times from a transcription, for clips with none of their own", () => {
  it("keeps step after a number heard in pieces", () => {
    // "62,403" is heard as "62" and "403": every later word used to slip by one.
    const heard = [
      { word: "The", start: 0 },
      { word: "total", start: 0.2 },
      { word: "is", start: 0.5 },
      { word: "62", start: 0.7 },
      { word: "403", start: 1.1 },
      { word: "people.", start: 1.6 },
    ];
    expect(wordTimesFromTranscript("The total is 62,403 people.", heard)).toEqual([0, 200, 500, 700, 1600]);
  });

  it("matches digits heard as words, and fills a misheard word between its neighbours", () => {
    const heard = [
      { word: "Write", start: 0 },
      { word: "six", start: 0.4 },
      { word: "and", start: 0.6 },
      { word: "Kerry", start: 0.8 },
      { word: "five.", start: 1.2 },
    ];
    expect(wordTimesFromTranscript("Write 6 and carry 5.", heard)).toEqual([0, 400, 600, 900, 1200]);
  });
});

describe("which written word the pen goes under", () => {
  const shown = "Where a digit sits tells its value.".split(" ");

  it("is the same word when the voice reads the board's sentence", () => {
    const spoken = "Where a digit sits tells its value.".split(" ");
    expect(matchSpokenToShown(spoken, shown)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("stays on the last written word while the voice says words that are not on the board", () => {
    const spoken = "Where a digit sits tells its value. This is called place value.".split(" ");
    const matches = matchSpokenToShown(spoken, shown);
    expect(matches.slice(0, 7)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(shownWordFor(matches, 9)).toBe(6);
  });

  it("skips a word the voice leaves out, without slipping", () => {
    const spoken = "Where a digit sits tells value.".split(" ");
    expect(matchSpokenToShown(spoken, shown)).toEqual([0, 1, 2, 3, 4, 6]);
  });

  it("points nowhere before the first written word is said", () => {
    expect(shownWordFor([null, null, 0], 1)).toBeNull();
  });
});

describe("the word being said", () => {
  const starts = [0, 300, 400, 600, 900];
  it("is the last whose start has passed", () => {
    expect(wordAtTime(starts, 0)).toBe(0);
    expect(wordAtTime(starts, 350)).toBe(1);
    expect(wordAtTime(starts, 650)).toBe(3);
    expect(wordAtTime(starts, 5000)).toBe(4);
    expect(wordAtTime([], 100)).toBe(-1);
  });

  it("is taken a little early, so the pen arrives with the word", () => {
    expect(wordAtTime(starts, 820)).toBe(3);
    expect(wordAtTime(starts, 820, 120)).toBe(4);
  });
});

describe("collecting a streamed clip's timings", () => {
  it("adds a piece whose times count from its own start to the time already spoken", () => {
    const c = new AlignmentCollector();
    c.add({ characters: ["a", "b"], character_start_times_seconds: [0, 0.1], character_end_times_seconds: [0.1, 0.2] });
    c.add({ characters: ["c"], character_start_times_seconds: [0], character_end_times_seconds: [0.1] });
    expect(c.starts).toEqual([0, 0.1, 0.2]);
  });

  it("keeps times that already count from the start of the clip", () => {
    const c = new AlignmentCollector();
    c.add({ characters: ["a", "b"], character_start_times_seconds: [0, 0.1], character_end_times_seconds: [0.1, 0.2] });
    c.add({ characters: ["c"], character_start_times_seconds: [0.2], character_end_times_seconds: [0.3] });
    c.add(null);
    expect(c.starts).toEqual([0, 0.1, 0.2]);
  });
});

describe("reading a stream of JSON objects", () => {
  it("whether they come one per line or run together, cut anywhere", () => {
    const text = '{"a":1}\n{"b":"x}{y"}{"c":{"d":[1,2]}}';
    for (let cut = 1; cut < text.length; cut++) {
      const splitter = new JsonObjectSplitter();
      const got = [...splitter.push(text.slice(0, cut)), ...splitter.push(text.slice(cut))];
      expect(got).toEqual([{ a: 1 }, { b: "x}{y" }, { c: { d: [1, 2] } }]);
    }
  });
});

// ── The endpoint ────────────────────────────────────────────────────────────

jest.mock("@/lib/tts-cache", () => ({
  streamTtsAudio: async function* (text: string) {
    if (text === "fails") throw new Error("no voice");
    yield { type: "audio", data: Buffer.from("first") };
    yield { type: "words", words: [0, 250] };
    yield { type: "audio", data: Buffer.from("second") };
    yield { type: "done", hash: "h", source: "generated", spokenBy: "elevenlabs:brady" };
  },
}));

async function lines(text: string) {
  const { POST } = await import("@/app/api/tts/stream/route");
  const res = await POST(new NextRequest("http://localhost/api/tts/stream", { method: "POST", body: JSON.stringify({ text }) }));
  return { res, lines: (await res.text()).trim().split("\n").map((l) => JSON.parse(l)) };
}

describe("/api/tts/stream", () => {
  beforeEach(() => jest.spyOn(console, "error").mockImplementation(() => {}));

  it("sends each piece of audio and the word times as they come, one JSON object a line", async () => {
    const { res, lines: got } = await lines("Add 7 and 8.");
    expect(res.headers.get("content-type")).toContain("ndjson");
    expect(got).toEqual([
      { audio: Buffer.from("first").toString("base64") },
      { words: [0, 250] },
      { audio: Buffer.from("second").toString("base64") },
      { done: true, voice: "elevenlabs:brady", cache: "generated" },
    ]);
  });

  it("says so when the voice fails, so the browser can speak instead", async () => {
    const { lines: got } = await lines("fails");
    expect(got).toEqual([{ error: "TTS failed" }]);
  });

  it("refuses text that is missing or too long", async () => {
    const { POST } = await import("@/app/api/tts/stream/route");
    const res = await POST(new NextRequest("http://localhost/api/tts/stream", { method: "POST", body: JSON.stringify({ text: "x".repeat(5000) }) }));
    expect(res.status).toBe(400);
  });
});

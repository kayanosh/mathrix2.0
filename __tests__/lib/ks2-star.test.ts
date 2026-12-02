/**
 * @jest-environment jsdom
 *
 * A star is for passing the mastery quiz. It used to be worked out from the
 * attempt counts, so guided or practice questions could award one, and a real
 * one could vanish when the counts came back from the server.
 */
import { getSkillData, hasStar, markTopicMastered, recordCorrect, recordIncorrect, syncSkillsFromServer } from "@/lib/skills";

const KEY = "Fractions — Equivalent fractions";

beforeEach(() => {
  localStorage.clear();
  // Not signed in, unless a test says otherwise. (This environment has no Response to build one from.)
  global.fetch = jest.fn(async () => ({ ok: false, status: 401, json: async () => ({}) })) as unknown as typeof fetch;
});

describe("earning a star", () => {
  it("is not done by getting practice questions right, however many", () => {
    for (let i = 0; i < 12; i++) recordCorrect(KEY);
    expect(getSkillData()[KEY]).toMatchObject({ attempts: 12, correct: 12 });
    expect(hasStar(getSkillData()[KEY])).toBe(false);
  });

  it("is done by passing the quiz", () => {
    recordCorrect(KEY);
    markTopicMastered(KEY);
    expect(hasStar(getSkillData()[KEY])).toBe(true);
  });

  it("is kept when more attempts are recorded afterwards, right or wrong", () => {
    markTopicMastered(KEY);
    for (let i = 0; i < 6; i++) recordIncorrect(KEY);
    recordCorrect(KEY);
    expect(hasStar(getSkillData()[KEY])).toBe(true);
  });

  it("does not ask the server for a star: the server gives it when it marks the quiz", () => {
    markTopicMastered(KEY);
    const calls = (global.fetch as jest.Mock).mock.calls.map(([, init]) => String((init as RequestInit)?.body ?? ""));
    expect(calls.some((body) => body.includes("mastered"))).toBe(false);
  });
});

describe("a star seen before stars were kept separately", () => {
  it("is still shown, by the old rule", () => {
    localStorage.setItem("mathrix_skills", JSON.stringify({ [KEY]: { attempts: 5, correct: 5, lastSeen: 1 } }));
    expect(hasStar(getSkillData()[KEY])).toBe(true);
  });

  it("is not lost when another attempt is recorded", () => {
    localStorage.setItem("mathrix_skills", JSON.stringify({ [KEY]: { attempts: 5, correct: 5, lastSeen: 1 } }));
    recordCorrect(KEY);
    expect(hasStar(getSkillData()[KEY])).toBe(true);
  });

  it("was never there for a skill only started", () => {
    localStorage.setItem("mathrix_skills", JSON.stringify({ [KEY]: { attempts: 2, correct: 2, lastSeen: 1 } }));
    expect(hasStar(getSkillData()[KEY])).toBe(false);
    expect(hasStar(undefined)).toBe(false);
  });
});

describe("a signed-in pupil's stars come from the server", () => {
  const serverSays = (rows: unknown[]) => {
    global.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({ progress: rows }) })) as unknown as typeof fetch;
  };
  const row = (over: Record<string, unknown>) => ({ skill_key: KEY, attempts: 5, correct: 3, last_seen: "2026-12-01T10:00:00Z", mastered_at: null, ...over });

  it("shows a star the server has, on a device that has never seen it", async () => {
    // Three right of four passes the quiz: 60% right, which the old rule did not count as a star.
    serverSays([row({ mastered_at: "2026-12-01T10:00:00Z" })]);
    const merged = await syncSkillsFromServer();
    expect(hasStar(merged?.[KEY])).toBe(true);
  });

  it("shows no star for a skill practised a lot but never passed", async () => {
    serverSays([row({ attempts: 20, correct: 19 })]);
    const merged = await syncSkillsFromServer();
    expect(hasStar(merged?.[KEY])).toBe(false);
  });

  it("takes the server's word over this device's", async () => {
    markTopicMastered(KEY);
    serverSays([row({ attempts: 9, correct: 9 })]);
    expect(hasStar((await syncSkillsFromServer())?.[KEY])).toBe(false);
  });

  it("leaves a visitor who is not signed in with what this device has", async () => {
    markTopicMastered(KEY);
    expect(await syncSkillsFromServer()).toBeNull();
    expect(hasStar(getSkillData()[KEY])).toBe(true);
  });
});

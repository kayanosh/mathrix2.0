import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { cleanLocal, findMistakes, questionHistory } from "@/lib/alevel/mistakes";
import type { LearningEvent } from "@/lib/learning-record";

const [a, b, c, d] = ALEVEL_QUESTIONS.filter((q) => q.topic === "differentiation-y12");
const early = ALEVEL_QUESTIONS.find((q) => q.topic === "indices-surds")!;
const ev = (q: { id: string; topic: string }, correct: boolean, at: string): LearningEvent => ({
  topicKey: `alevel:${q.topic}`,
  source: "alevel_practice",
  correct,
  questionRef: q.id,
  at,
});

describe("redo my mistakes", () => {
  it("counts a question as a mistake when its latest answer was wrong", () => {
    const history = questionHistory([
      ev(a, false, "2026-12-01T10:00:00Z"),
      ev(a, true, "2026-12-02T10:00:00Z"), // fixed since
      ev(b, true, "2026-12-01T10:00:00Z"),
      ev(b, false, "2026-12-03T10:00:00Z"), // wrong last time
      ev(c, false, "2026-12-01T10:00:00Z"),
      ev(c, false, "2026-12-04T10:00:00Z"),
      { ...ev(d, false, "2026-12-01T10:00:00Z"), topicKey: "gcse:fractions" }, // not A-level
    ]);
    const mistakes = findMistakes(ALEVEL_QUESTIONS, history, { right: [], tried: [] });
    expect(mistakes.map((m) => m.id)).toEqual([b.id, c.id]);
    expect(mistakes[1]).toMatchObject({ wrong: 2, lastAt: "2026-12-04T10:00:00Z" });
  });

  it("adds this browser's questions tried and never right, where the record has none", () => {
    const history = questionHistory([ev(a, true, "2026-12-02T10:00:00Z")]);
    const local = { tried: [a.id, d.id, early.id, "no-such-question"], right: [] };
    // The record says a is right, so this browser's old wrong answer doesn't count.
    expect(findMistakes(ALEVEL_QUESTIONS, history, local).map((m) => m.id)).toEqual([early.id, d.id]);
    expect(findMistakes(ALEVEL_QUESTIONS, null, { tried: [a.id, d.id], right: [d.id] }).map((m) => m.id)).toEqual([a.id]);
  });

  it("lists them in teaching order", () => {
    const mistakes = findMistakes(ALEVEL_QUESTIONS, null, { tried: [d.id, early.id], right: [] });
    expect(mistakes.map((m) => m.topic)).toEqual(["indices-surds", "differentiation-y12"]);
  });

  it("tidies what a page sends", () => {
    expect(cleanLocal({ right: ["x", 3, "y".repeat(200)], tried: "nope" })).toEqual({ right: ["x"], tried: [] });
    expect(cleanLocal(null)).toEqual({ right: [], tried: [] });
  });
});

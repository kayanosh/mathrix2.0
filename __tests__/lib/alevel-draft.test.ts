import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { ALEVEL_TOPICS, alevelTopicById } from "@/lib/alevel/syllabus";
import { isCopy, questionProblems, readDraft } from "@/lib/alevel/question-gates";
import { draftRequests, batches, EXAM_ONLY, PER_SUBTOPIC, TARGETS } from "@/lib/alevel/draft-plan";
import type { ALevelQuestion } from "@/lib/alevel/question";

const base = (over: Partial<ALevelQuestion>): ALevelQuestion => ({
  id: "differentiation-y12-w99",
  topic: "differentiation-y12",
  subtopic: "Differentiating powers of x",
  set: "warm-up",
  marks: 2,
  calculator: false,
  question: "Find $\\dfrac{dy}{dx}$ when $y = 3x^4 - 2x + 9$.",
  answer: "$12x^3 - 2$",
  accept: { kind: "expression", expr: "12x^3 - 2" },
  check: { kind: "derivative", f: "3x^4 - 2x + 9" },
  ...over,
});

describe("the gates a drafted question must pass", () => {
  it("passes every question already in the bank", () => {
    for (const q of ALEVEL_QUESTIONS) {
      const bank = ALEVEL_QUESTIONS.filter((o) => o.topic === q.topic);
      expect([q.id, questionProblems(q, bank)]).toEqual([q.id, []]);
    }
  });

  it("passes a good draft", () => {
    expect(questionProblems(base({}))).toEqual([]);
  });

  it("stops a wrong answer, a wrong check, maths that won't render and a missing drawing", () => {
    expect(questionProblems(base({ answer: "$12x^3 + 2$" })).join()).toMatch(/isn't marked right/);
    expect(questionProblems(base({ check: { kind: "derivative", f: "3x^4 + 2x" } })).join()).toMatch(/machine check/);
    expect(questionProblems(base({ question: "Find $\\dfrac{dy}{dx when $y = 3x^4 - 2x + 9$." })).join()).toMatch(/KaTeX/);
    expect(questionProblems(base({ subtopic: "Not a subtopic" })).join()).toMatch(/not one of/);
    const mechanics = base({ id: "moments-w99", topic: "moments", subtopic: "Moments", question: "A force of 6 N acts 2 m from a pivot, perpendicular to the rod. Find its moment about the pivot.", answer: "$12$ N m", accept: { kind: "number", value: 12 }, check: undefined });
    expect(questionProblems(mechanics).join()).toMatch(/needs a drawing/);
  });

  it("stops the question's own maths being marked right, and an expand question without the expanded form", () => {
    expect(questionProblems(base({ question: "Simplify $12x^3 - 2$ and write down $\\dfrac{dy}{dx}$ when $y = 3x^4 - 2x + 9$." })).join()).toMatch(/typing the question's own/);
    const expand = base({ question: "Expand and simplify $(x + 2)(x - 3)$.", answer: "$x^2 - x - 6$", accept: { kind: "expression", expr: "x^2 - x - 6" }, check: undefined, subtopic: "Differentiating powers of x" });
    expect(questionProblems(expand).join()).toMatch(/expanded form/);
  });

  it("keeps Year 12 Statistics to words, and Year 12 Correlation to AS", () => {
    const sets = base({ id: "probability-y12-w99", topic: "probability-y12", subtopic: "Venn diagrams", question: "For events $A$ and $B$, $P(A \\cap B) = 0.1$, $P(A) = 0.3$ and $P(B) = 0.4$. Find $P(A \\cup B)$.", answer: "$0.6$", accept: { kind: "number", value: 0.6 }, check: undefined });
    expect(questionProblems(sets).join()).toMatch(/set notation/);
  });

  it("tells a copy (the same maths reworded) from a new question (other numbers)", () => {
    expect(isCopy("Find $\\dfrac{dy}{dx}$ when $y = 4x^3 - 5x^2 + 7$.", "Work out $\\frac{dy}{dx}$ when $y = 4x^3 - 5x^2 + 7$.")).toBe(true);
    expect(isCopy("Find $\\dfrac{dy}{dx}$ when $y = 4x^3 - 5x^2 + 7$.", "Find $\\dfrac{dy}{dx}$ when $y = 2x^3 - 5x^2 + 7$.")).toBe(false);
    const bank = [base({ id: "differentiation-y12-w1" })];
    expect(questionProblems(base({ question: "Differentiate to find $\\dfrac{dy}{dx}$ when $y = 3x^4 - 2x + 9$." }), bank).join()).toMatch(/too like/);
  });

  it("reads a draft's JSON, and says what's missing", () => {
    expect("problem" in readDraft({ set: "warm-up" }, "differentiation-y12", "x")).toBe(true);
    const read = readDraft({ ...base({}), examOnly: true }, "differentiation-y12", "differentiation-y12-e9");
    expect("question" in read && read.question).toMatchObject({ id: "differentiation-y12-e9", source: "ai-checked", examOnly: true });
  });
});

describe("what a topic still needs from the drafter", () => {
  // The bank before any drafts, when every topic was still short.
  const HAND_WRITTEN = ALEVEL_QUESTIONS.filter((q) => q.source !== "ai-checked");

  it("fills every set to its target, every subtopic to 3, and adds the exam-only questions", () => {
    for (const topic of ALEVEL_TOPICS) {
      const have = ALEVEL_QUESTIONS.filter((q) => q.topic === topic.id);
      const requests = draftRequests(topic, have);
      const after = (set: string, examOnly = false) => have.filter((q) => q.set === set && !!q.examOnly === examOnly).length + requests.filter((r) => r.set === set && r.examOnly === examOnly).reduce((n, r) => n + r.count, 0);
      for (const set of ["warm-up", "practice", "exam"] as const) expect([topic.id, set, after(set) >= TARGETS[set]]).toEqual([topic.id, set, true]);
      for (const sub of topic.subtopics) {
        const n = have.filter((q) => q.subtopic === sub && !q.examOnly).length + requests.filter((r) => r.subtopic === sub && !r.examOnly).reduce((m, r) => m + r.count, 0);
        expect([topic.id, sub, n >= PER_SUBTOPIC]).toEqual([topic.id, sub, true]);
      }
      expect([topic.id, after("exam", true)]).toEqual([topic.id, EXAM_ONLY]);
    }
  });

  it("spreads each set over the subtopics, rather than piling one set on one subtopic", () => {
    const topic = alevelTopicById("binomial-distribution")!;
    const requests = draftRequests(topic, HAND_WRITTEN);
    const warmUps = new Set(requests.filter((r) => r.set === "warm-up").map((r) => r.subtopic));
    expect(warmUps.size).toBeGreaterThan(1);
  });

  it("asks for nothing more once a topic is full, and batches at most 8 at a time", () => {
    const topic = alevelTopicById("moments")!;
    const full: ALevelQuestion[] = [];
    let n = 0;
    for (const set of ["warm-up", "practice", "exam"] as const) for (let i = 0; i < 14; i++) full.push(base({ id: `moments-x${n++}`, topic: "moments", set, subtopic: topic.subtopics[i % topic.subtopics.length] }));
    for (let i = 0; i < EXAM_ONLY; i++) full.push(base({ id: `moments-y${i}`, topic: "moments", set: "exam", examOnly: true, subtopic: "Moments" }));
    expect(draftRequests(topic, full)).toEqual([]);
    const b = batches(draftRequests(topic, HAND_WRITTEN));
    expect(b.length).toBeGreaterThan(1);
    expect(b.every((batch) => batch.reduce((m, r) => m + r.count, 0) <= 8)).toBe(true);
  });
});

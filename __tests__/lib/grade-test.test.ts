/**
 * The grade test: 25 questions that place a pupil on the 9–1 scale, and the
 * study plan from there to their target. What matters is that every grade is
 * measured, that only answers a computer can mark get into the test, that the
 * grade follows the marks the way it says, and that the plan starts with the
 * pupil's gaps and climbs to the target.
 */
import { GRADE_TOPICS, topicsInGrade } from "@/lib/grade-topics";
import {
  GRADE_TEST_QUESTIONS,
  TEST_BANDS,
  assembleGradeTest,
  buildGradeTestPrompt,
  buildStudyPlan,
  estimateGrade,
  gradeText,
  markTest,
  markableAnswer,
  planGradeTest,
  resolveGradeTest,
  targetGrades,
  type GradeTest,
  type MarkedQuestion,
} from "@/lib/grade-test";
import type { SheetQuestion } from "@/lib/topic-sheets";

describe("planning the test", () => {
  it.each(["foundation", "higher"] as const)("asks %s pupils 5 questions at each of their grades", (tier) => {
    const plan = planGradeTest(tier);
    expect(plan).toHaveLength(GRADE_TEST_QUESTIONS);
    for (const grade of TEST_BANDS[tier]) expect(plan.filter((s) => s.grade === grade)).toHaveLength(5);
    expect(new Set(plan.map((s) => s.topicId)).size).toBe(GRADE_TEST_QUESTIONS);
    for (const slot of plan) expect(GRADE_TOPICS.some((t) => t.id === slot.topicId && t.grade === slot.grade)).toBe(true);
  });

  it("spreads each grade's questions across the strands", () => {
    for (const slot of planGradeTest("foundation").filter((s) => s.grade === 2)) {
      expect(slot.topicId).not.toBe("writing-expressions");
    }
    const grade5 = planGradeTest("higher").filter((s) => s.grade === 5);
    const strands = new Set(grade5.map((s) => GRADE_TOPICS.find((t) => t.id === s.topicId)!.strand));
    expect(strands.size).toBeGreaterThanOrEqual(4);
  });

  it("leaves out proofs, which a typed number cannot answer", () => {
    const ids = [...planGradeTest("foundation"), ...planGradeTest("higher")].map((s) => s.topicId);
    expect(ids).not.toContain("algebraic-proof");
    expect(ids).not.toContain("vector-proof");
  });

  it("tells the writer each question's grade and topic, and that a computer marks it", () => {
    const plan = planGradeTest("higher");
    const prompt = buildGradeTestPrompt("Eduqas", "higher", plan);
    expect(prompt).toContain("Eduqas Higher");
    expect(prompt).toContain("[grade 8–9] Completing the square");
    expect(prompt).toContain("MARKED BY A COMPUTER");
  });

  it("only accepts a real board and tier", () => {
    expect(resolveGradeTest({ board: "eduqas", tier: "foundation" })).toEqual({ board: "Eduqas", tier: "foundation" });
    expect(resolveGradeTest({ board: "WJEC", tier: "higher" })).toBeNull();
    expect(resolveGradeTest({ board: "AQA", tier: "hard" })).toBeNull();
  });
});

describe("answers a computer can mark", () => {
  it.each(["24", "$\\frac{3}{5}$", "$x = 4$", "$x = 2$ or $x = -5$", "$(3, -1)$", "£4.50", "12 cm", "3:1", "$2\\sqrt{3}$", "36%"])(
    "accepts %s",
    (answer) => expect(markableAnswer(answer)).toBe(true),
  );
  it.each(["$12ab$", "$a^4$", "$3x(x+2)$", "Positive correlation", "$x > 3$", ""])("rejects %s", (answer) =>
    expect(markableAnswer(answer)).toBe(false),
  );
});

// A test whose every answer is "1", so a pupil's marks can be set question by question.
function testFor(tier: "foundation" | "higher"): GradeTest {
  const plan = planGradeTest(tier);
  const questions = new Map<number, SheetQuestion>(
    plan.map((s) => [
      s.slot,
      { id: s.slot, question: `Q${s.slot}`, answer: "1", marks: 1, difficulty: s.difficulty, method: [], markScheme: [] },
    ]),
  );
  return assembleGradeTest("AQA", tier, plan, questions, true);
}

/** Right on these grades: how many of each band's five. */
function sit(tier: "foundation" | "higher", rightPerGrade: Record<number, number>): MarkedQuestion[] {
  const test = testFor(tier);
  const seen: Record<number, number> = {};
  return markTest(
    test,
    test.questions.map((q) => {
      seen[q.grade] = (seen[q.grade] ?? 0) + 1;
      return { questionId: q.id, given: seen[q.grade] <= (rightPerGrade[q.grade] ?? 0) ? "1" : "" };
    }),
  );
}

describe("the grade", () => {
  it("marks a typed answer, and a skipped one as wrong", () => {
    const test = testFor("foundation");
    const marked = markTest(test, [
      { questionId: 1, given: "1" },
      { questionId: 2, given: "2" },
      { questionId: 3, given: " " },
    ]);
    expect(marked.slice(0, 4).map((q) => q.correct)).toEqual([true, false, false, false]);
  });

  it("is the highest grade with half its questions right and 60% of everything up to it", () => {
    expect(estimateGrade("foundation", sit("foundation", { 1: 5, 2: 5, 3: 4, 4: 2, 5: 1 })).grade).toBe(3);
    expect(estimateGrade("foundation", sit("foundation", { 1: 5, 2: 4, 3: 3, 4: 3, 5: 0 })).grade).toBe(4);
    expect(estimateGrade("higher", sit("higher", { 4: 5, 5: 5, 6: 4, 7: 3, 8: 1 })).grade).toBe(7);
  });

  it("does not let lucky marks high up outweigh missing the basics", () => {
    // Half of grade 5, but only 1 of grades 1–4 each: nowhere near 60% overall.
    expect(estimateGrade("foundation", sit("foundation", { 1: 1, 2: 1, 3: 1, 4: 1, 5: 3 })).grade).toBe(0);
    expect(gradeText(0)).toBe("Working towards grade 1");
  });

  it("gives a 9 for strong marks on the 8–9 questions", () => {
    expect(estimateGrade("higher", sit("higher", { 4: 5, 5: 5, 6: 5, 7: 5, 8: 3 })).grade).toBe(8);
    expect(estimateGrade("higher", sit("higher", { 4: 5, 5: 5, 6: 5, 7: 5, 8: 4 })).grade).toBe(9);
  });

  it("suggests the other tier when the result is outside this one", () => {
    const low = estimateGrade("higher", sit("higher", { 4: 1, 5: 0 }));
    expect(low.grade).toBe(3);
    expect(low.tierAdvice).toMatch(/Foundation/);
    const top = estimateGrade("foundation", sit("foundation", { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5 }));
    expect(top.grade).toBe(5);
    expect(top.tierAdvice).toMatch(/Higher/);
  });

  it("offers targets above the pupil's grade, up to 9", () => {
    expect(targetGrades(0)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(targetGrades(6)).toEqual([7, 8, 9]);
    expect(targetGrades(9)).toEqual([9]);
  });
});

describe("the study plan", () => {
  const marked = sit("foundation", { 1: 5, 2: 3, 3: 2, 4: 1, 5: 0 });
  const grade = estimateGrade("foundation", marked).grade;

  it("starts with the topics the pupil got wrong at or below their grade", () => {
    const plan = buildStudyPlan("foundation", marked, grade, 5);
    expect(grade).toBe(2);
    const first = plan.stages[0];
    expect(first.title).toMatch(/gaps/);
    expect(first.topics.length).toBeGreaterThan(0);
    expect(first.topics.every((t) => t.status === "missed" && t.grade <= 2)).toBe(true);
  });

  it("then works through every topic of each grade up to the target, gaps first", () => {
    const plan = buildStudyPlan("foundation", marked, grade, 5);
    const titles = plan.stages.map((s) => s.title);
    expect(titles).toEqual(["Start here: close your gaps", "Grade 3 topics", "Grade 4 topics", "Grade 5 topics"]);
    const grade3 = plan.stages[1];
    expect(grade3.topics).toHaveLength(topicsInGrade(3).length);
    const order = grade3.topics.map((t) => t.status);
    expect(order.indexOf("missed")).toBeLessThan(order.lastIndexOf("new"));
    expect(plan.weeks).toBe(Math.ceil(plan.toLearn / 3));
  });

  it("says when the target needs Higher, and adds exam practice for a 9", () => {
    const plan = buildStudyPlan("foundation", marked, grade, 9);
    expect(plan.tierNote).toMatch(/Higher/);
    expect(plan.stages[plan.stages.length - 1].title).toBe("Polish for a 9");
    expect(plan.stages.some((s) => s.title === "Grade 8–9 topics")).toBe(true);
  });

  it("keeps a pupil already at their target sharp", () => {
    const strong = sit("higher", { 4: 5, 5: 5, 6: 5, 7: 5, 8: 5 });
    const plan = buildStudyPlan("higher", strong, 9, 9);
    expect(plan.stages.map((s) => s.title)).toEqual(["Polish for a 9", "Keep your grade"]);
  });
});

describe("taking the grade test again", () => {
  const { formForAttempt, gradeTestKey, planGradeTest, GRADE_TEST_FORMS } = jest.requireActual("@/lib/grade-test") as typeof import("@/lib/grade-test");

  it("gives each attempt the next version, round and round", () => {
    expect([0, 1, 2, 3, 4].map(formForAttempt)).toEqual([0, 1, 2, 0, 1]);
    expect(formForAttempt(-1)).toBe(GRADE_TEST_FORMS - 1);
    expect(formForAttempt(Number.NaN)).toBe(0);
  });

  it("keeps the first version's saved key, and gives the others their own", () => {
    expect(gradeTestKey("AQA", "higher")).toBe("grade-test:v1:aqa:higher");
    expect(gradeTestKey("AQA", "higher", 0)).toBe("grade-test:v1:aqa:higher");
    expect(gradeTestKey("AQA", "higher", 2)).toBe("grade-test:v1:aqa:higher:f2");
  });

  it("asks about other topics in a retake, still five at each grade", () => {
    for (const tier of ["foundation", "higher"] as const) {
      const first = planGradeTest(tier, 0).map((s) => s.topicId);
      expect(planGradeTest(tier).map((s) => s.topicId)).toEqual(first);
      for (const form of [1, 2]) {
        const plan = planGradeTest(tier, form);
        expect(plan).toHaveLength(25);
        expect(new Set(plan.map((s) => s.topicId)).size).toBe(25);
        // At most about half its topics are the first version's (and every question is new).
        expect(plan.filter((s) => first.includes(s.topicId)).length).toBeLessThanOrEqual(13);
        // Nothing a typed number cannot answer.
        expect(plan.some((s) => ["transformations", "graph-transformations", "box-plots"].includes(s.topicId))).toBe(false);
        for (const grade of new Set(plan.map((s) => s.grade))) expect(plan.filter((s) => s.grade === grade)).toHaveLength(5);
      }
    }
  });
});

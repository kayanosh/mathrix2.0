import { applyAnswerChecks, buildKS2CheckPrompt, lessonAnswers } from "@/lib/ks2-answer-check";

const lesson = {
  workedExample: { question: "Estimate 48 × 21.", answer: "about 1,000" },
  guidedPractice: [
    { question: "2 layers of 4 cubes: volume?", answer: "8 cubic units" },
    { question: "Round 9.95 to the nearest tenth.", answer: "9.9" },
  ],
  independentPractice: [{ question: "Which is smaller: -4 or -1?", answer: "-4" }],
  quickCheck: { question: "3/4 = ?/12", answer: "9/12" },
  tryThis: { question: "4,800 ÷ 100", answer: "8" },
};

describe("checking a KS2 lesson's answers", () => {
  it("numbers every answer and says where it is", () => {
    const answers = lessonAnswers(lesson);
    expect(answers.map((a) => `${a.id}:${a.where}${a.index}`)).toEqual(["1:worked0", "2:guided0", "3:guided1", "4:independent0", "5:quick0", "6:try0"]);
  });

  it("takes out practice the checker disagreed with, and flags a wrong worked example", () => {
    const answers = lessonAnswers(lesson);
    const verdict = applyAnswerChecks(lesson, answers, new Set([2, 4, 5]));
    expect(verdict.workedWrong).toBe(true);
    expect(verdict.quickWrong).toBe(false);
    expect(verdict.lesson.guidedPractice?.map((p) => p.answer)).toEqual(["8 cubic units"]);
    expect(verdict.lesson.tryThis).toBeUndefined();
    expect(verdict.removed.map((r) => r.where)).toEqual(["guided", "try"]);
  });

  it("never empties a practice list, and changes nothing when no check could be made", () => {
    const answers = lessonAnswers(lesson);
    expect(applyAnswerChecks(lesson, answers, new Set([1, 2, 3, 5, 6])).lesson.independentPractice).toHaveLength(1);
    const unchecked = applyAnswerChecks(lesson, answers, null);
    expect(unchecked.lesson).toBe(lesson);
    expect(unchecked.workedWrong).toBe(false);
  });

  it("asks for a primary teacher's judgement, generous about wording", () => {
    expect(buildKS2CheckPrompt()).toMatch(/Key Stage 2/);
    expect(buildKS2CheckPrompt()).toMatch(/estimate made by sensible rounding/);
  });
});

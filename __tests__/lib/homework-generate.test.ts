/**
 * @jest-environment node
 */
import { buildQuestionPrompt, flagDisagreements } from "@/lib/homework/generate";
import { topicMastered } from "@/lib/homework/topic-progress";
import type { HomeworkQuestion } from "@/lib/homework/marking";

const q = (id: string, question: string, answer: string, accept?: string[]): HomeworkQuestion => ({ id, question, answer, accept });

describe("checking drafted homework with a second, blind answer", () => {
  it("leaves a question alone when the two answers agree", () => {
    const out = flagDisagreements([q("a", "What is 7 × 8?", "56")], ["56"]);
    expect(out[0].check).toBeUndefined();
  });

  it("agrees when the same value is written another way", () => {
    const out = flagDisagreements(
      [q("a", "What is half of 1?", "0.5"), q("b", "How many centimetres in 3 metres?", "300 cm"), q("c", "Round 47,382 to the nearest thousand.", "47,000")],
      ["1/2", "300 centimetres", "47000"],
    );
    expect(out.map((o) => o.check)).toEqual([undefined, undefined, undefined]);
  });

  it("flags a question whose second answer is different, and says what it was", () => {
    const out = flagDisagreements([q("a", "What is 12 × 12?", "124"), q("b", "What is 9 × 9?", "81")], ["144", "81"]);
    expect(out[0].check).toBe("144");
    expect(out[1].check).toBeUndefined();
  });

  it("accepts a second answer that is one of the other ways to write it", () => {
    const out = flagDisagreements([q("a", "What is 3/4 as a decimal?", "0.75", ["three quarters"])], ["three quarters"]);
    expect(out[0].check).toBeUndefined();
  });

  it("does not flag when the second call answered nothing", () => {
    const out = flagDisagreements([q("a", "What is 7 × 8?", "56"), q("b", "What is 6 × 6?", "36")], ["56"]);
    expect(out.map((o) => o.check)).toEqual([undefined, undefined]);
  });
});

describe("the brief for writing homework", () => {
  const prompt = buildQuestionPrompt({
    subject: "Maths",
    topic: "Fractions",
    year: "Year 5",
    skills: ["Equivalent fractions", "Adding fractions"],
    tier: "greater_depth",
    count: 8,
  });

  it("asks for the number of questions and names each skill", () => {
    expect(prompt).toContain("exactly 8 questions");
    expect(prompt).toContain("- Equivalent fractions");
    expect(prompt).toContain("- Adding fractions");
    expect(prompt).toContain("Greater Depth");
  });

  it("asks only for answers a computer can mark", () => {
    expect(prompt).toMatch(/number, a single word, or a short phrase/);
    expect(prompt).toMatch(/Do not ask the pupil to explain/);
  });

  it("uses the topic as the skill when none was chosen", () => {
    expect(buildQuestionPrompt({ subject: "Maths", topic: "Angles", year: "Year 6", skills: [], tier: "secure", count: 5 })).toContain("- Angles");
  });
});

describe("whether a pupil has a star on a topic", () => {
  it("counts a star on any skill of the topic", () => {
    expect(topicMastered("Fractions", ["Fractions — Equivalent fractions"])).toBe(true);
  });

  it("counts the old name used for a topic with no skills", () => {
    expect(topicMastered("Fractions", ["Fractions — Mastery quiz"])).toBe(true);
  });

  it("does not count a star on another topic, even one whose name starts the same", () => {
    expect(topicMastered("Fractions", ["Fractions and decimals — Equivalents", "Angles — Measuring"])).toBe(false);
  });

  it("is false with no stars", () => {
    expect(topicMastered("Fractions", [])).toBe(false);
  });
});

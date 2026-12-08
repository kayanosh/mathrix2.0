import { deterministicMathsAnswer, hardenKS2MathsPracticeAnswers, mathsAnswersEquivalent } from "@/lib/ks2-maths-accuracy";

describe("mathsAnswersEquivalent", () => {
  it("matches equivalent decimals and fractions", () => {
    expect(mathsAnswersEquivalent("0.75", "3/4")).toBe(true);
    expect(mathsAnswersEquivalent("$\\frac{3}{4}$", "0.75")).toBe(true);
  });

  it("reads plain mixed numbers correctly", () => {
    expect(mathsAnswersEquivalent("1.25", "1 1/4")).toBe(true);
    expect(mathsAnswersEquivalent("5/4", "1 1/4")).toBe(true);
    expect(mathsAnswersEquivalent("0.25", "1 1/4")).toBe(false);
  });

  it("reads LaTeX mixed numbers correctly", () => {
    expect(mathsAnswersEquivalent("1.25", "$1\\frac{1}{4}$")).toBe(true);
    expect(mathsAnswersEquivalent("$1\\frac{1}{4}$", "1.25")).toBe(true);
    expect(mathsAnswersEquivalent("2.75", "$1\\frac{1}{4}$")).toBe(false);
  });

  it("handles negative mixed numbers", () => {
    expect(mathsAnswersEquivalent("-1.5", "-1 1/2")).toBe(true);
    expect(mathsAnswersEquivalent("-0.5", "-1 1/2")).toBe(false);
  });

  it("still matches simple answers", () => {
    expect(mathsAnswersEquivalent("42", "42")).toBe(true);
    expect(mathsAnswersEquivalent("42", "41")).toBe(false);
    expect(mathsAnswersEquivalent("(3, 4)", "(3,4)")).toBe(true);
  });

  it("rejects wrong mixed-number values", () => {
    expect(mathsAnswersEquivalent("1 1/2", "1 1/4")).toBe(false);
  });
});

/**
 * Real practice questions from the saved KS2 lessons whose right answers the
 * builders used to overwrite with wrong ones (the saved answer is beside each).
 */
describe("a builder leaves a right answer alone", () => {
  const keeps = (question: string, answer: string) => {
    const lesson = { guidedPractice: [{ question, answer }] };
    return hardenKS2MathsPracticeAnswers(lesson).guidedPractice?.[0].answer;
  };

  it.each([
    ["A shape has $2$ layers with $4$ cubes in each layer. What is its volume?", "$8$ cubic units"],
    ["A solid contains $3$ cubes on the bottom and $3$ cubes directly above them. What is its volume?", "$6$ cubic units"],
    ["Measure an angle shown as $73°$ and classify it.", "The angle is $73°$ and it is acute."],
    ["Which is smaller: $-4$ or $-1$?", "$-4$"],
    ["Which operation is completed first in $7 + 24 \\div 6 \\times 5$?", "$24 \\div 6$"],
    ["Is $84$ a common multiple of $12$ and $14$?", "Yes. $84 = 12 \\times 7$ and $84 = 14 \\times 6$."],
    ["Write $\\frac{9}{10}$ as a decimal and a percentage.", "$0.9$ and $90\\%$"],
    ["Find the volume of a cuboid with length $5\\text{ cm}$, width $3\\text{ cm}$ and height $4\\text{ cm}$.", "$5 \\times 3 \\times 4 = 60\\text{ cm}^3$"],
    ["Simplify $\\frac{15}{20}$.", "$\\frac{15}{20}=\\frac{3}{4}$ because the HCF of $15$ and $20$ is $5$."],
    ["Find all shared multiples of $4$ and $9$ less than $80$.", "$36$, $72$"],
    ["A table shows $10$ pupils chose oranges. On a bar chart with a scale increasing by $2$, which scale line should the orange bar reach?", "$10$"],
    ["A shape has points $E(-2,2)$, $F(-2,4)$, $G(2,4)$ and $H(2,2)$. Is $x = 0$ a line of symmetry?", "Yes"],
  ])("%s", (question, answer) => {
    expect(keeps(question, answer)).toBe(answer);
  });

  it("still corrects a wrong answer", () => {
    expect(keeps("$2,347 \\times 6$", "2082")).toBe("14082");
    expect(keeps("Convert $1\\frac{2}{3}$ into an improper fraction.", "12/3 = 4 = 400%")).toBe("5/3");
    expect(keeps("Point A is 2 squares right and 4 squares up. Write its coordinates.", "(4,2)")).toBe("(2,4)");
  });
});

describe("rounding a decimal", () => {
  it("reads the deciding digit exactly", () => {
    expect(deterministicMathsAnswer("Round $9.95$ to the nearest tenth.")?.answer).toBe("10.0");
  });
});

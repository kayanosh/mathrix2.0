/**
 * @jest-environment node
 *
 * The mastery quiz marked "yes" wrong and "6" right for "Is 54 a multiple of
 * 6? Explain how you know." These are the real questions and answers the quiz
 * produced when it was checked, and what must now happen to each.
 */
import { MARKED_QUIZ_RULES, answersIn, canBeMarked, missingNumber, quizAnswerCorrect } from "@/lib/ks2-quiz-marking";

const q = (question: string, answer: string, accept?: string[]) => ({ question, answer, accept });

describe("answers a computer can judge are marked by value", () => {
  it.each([
    [q("Complete the equivalent fraction: 3/5 = □/20", "12/20"), "12/20"],
    [q("Calculate: 3/8 + 1/8", "1/2"), "4/8"],
    [q("Calculate: 3/8 + 1/8", "1/2"), "a half"],
    [q("Round 6,847 to the nearest 10.", "6,850"), "6850"],
    [q("Convert 3.5 metres into centimetres.", "350 cm"), "350"],
    [q("Convert 3.5 metres into centimetres.", "350 cm"), "350 centimetres"],
    [q("Convert 2,400 millilitres into litres.", "2.4 litres"), "2.4"],
    [q("What is the mean score?", "7"), "seven"],
    [q("What was the temperature?", "19°C"), "19"],
    [q("Calculate: 7/10 - 3/10", "4/10, or 2/5"), "2/5"],
    [q("Calculate: 7/10 - 3/10", "4/10, or 2/5"), "4/10"],
    [q("Write 2.06 as a mixed number.", "2 6/100, or 2 3/50 in its simplest form"), "2 3/50"],
    [q("Write the first five multiples of 8.", "8, 16, 24, 32, 40"), "8 16 24 32 40"],
    [q("Circle all the multiples of 7: 21, 32, 35, 42, 50, 56.", "21, 35, 42 and 56"), "21, 35, 42, 56"],
    [q("Is 54 a multiple of 6?", "Yes"), "yes"],
    [q("Calculate 7/10 − 3/10.", "4/10", ["2/5"]), "2/5"],
    [q("Which decimal is equal to 3/4: 0.34, 0.75 or 0.8?", "$0.75$"), "0.75"],
  ])("%j marks \"%s\" right", (question, typed) => {
    expect(canBeMarked(question)).toBe(true);
    expect(quizAnswerCorrect(typed, question)).toBe(true);
  });

  it.each([
    [q("Round 6,847 to the nearest 10.", "6,850"), "6,840"],
    [q("Calculate: 3/8 + 1/8", "1/2"), "4/16"],
    [q("Convert 3.5 metres into centimetres.", "350 cm"), "35"],
    [q("Write the first five multiples of 8.", "8, 16, 24, 32, 40"), "8"],
    [q("Circle all the multiples of 7: 21, 32, 35, 42, 50, 56.", "21, 35, 42 and 56"), "21"],
    [q("Round 364,782 to the nearest 10,000.", "360,000"), "10000"],
    [q("Is 54 a multiple of 6?", "Yes"), "no"],
    [q("What is the mean score?", "7"), ""],
  ])("%j marks \"%s\" wrong", (question, typed) => {
    expect(quizAnswerCorrect(typed, question)).toBe(false);
  });

  it("holds a 'simplest form' question to the simplest form", () => {
    const simplest = q("Calculate: 2/3 + 1/4. Give your answer in its simplest form.", "11/12");
    expect(quizAnswerCorrect("11/12", simplest)).toBe(true);
    expect(quizAnswerCorrect("22/24", simplest)).toBe(false);
  });
});

describe("a question with a box to fill", () => {
  const box = q("Complete $\\frac{2}{7} = \\frac{\\square}{14}$.", "$\\frac{4}{14}$");

  it("is right when the pupil types the number for the box, the fraction, or the whole line", () => {
    expect(canBeMarked(box)).toBe(true);
    for (const typed of ["4", "4/14", "2/7 = 4/14"]) expect(quizAnswerCorrect(typed, box)).toBe(true);
  });

  it("is wrong for a number that was already in the question, or the wrong one", () => {
    for (const typed of ["14", "2", "7", "5", "5/14"]) expect(quizAnswerCorrect(typed, box)).toBe(false);
  });

  it("reads an answer saved as the whole line", () => {
    const line = q("Complete 2/7 = □/14", "$\\frac{2}{7}=\\frac{4}{14}$");
    expect(answersIn(line.answer)).toEqual(["4/14"]);
    expect(canBeMarked(line)).toBe(true);
    expect(quizAnswerCorrect("4", line)).toBe(true);
    expect(quizAnswerCorrect("2", line)).toBe(false);
  });

  it("finds the number for the box, and says nothing when it is not clear", () => {
    expect(missingNumber("Complete: 3/5 = □/20", "12/20")).toBe("12");
    expect(missingNumber("7 × __ = 56", "8")).toBe("8");
    expect(missingNumber("□ + □ = 10", "4 and 6")).toBeNull();
    expect(missingNumber("What is 3/5 of 20?", "12")).toBeNull();
  });

  it("does not let the box rule loosen a question without one", () => {
    expect(quizAnswerCorrect("4", q("Write 2/7 with a denominator of 14.", "4/14"))).toBe(false);
  });
});

describe("ratios", () => {
  const cats = q("There are $2$ cats and $5$ dogs. Write the ratio of cats to dogs.", "$2:5$");
  const cubes = q("There are 6 red cubes and 4 blue cubes. Write the ratio of blue cubes to red cubes.", "$4:6$");

  it("can be marked, and are right however the colon is spaced", () => {
    expect(canBeMarked(cats)).toBe(true);
    for (const typed of ["2:5", "2 : 5", " 2: 5 "]) expect(quizAnswerCorrect(typed, cats)).toBe(true);
  });

  it("are wrong the other way round, or as one number, or as a fraction", () => {
    for (const typed of ["5:2", "2", "5", "2/5", "25"]) expect(quizAnswerCorrect(typed, cats)).toBe(false);
  });

  it("are right in an equivalent form, unless the simplest form was asked for", () => {
    expect(quizAnswerCorrect("2:3", cubes)).toBe(true);
    expect(quizAnswerCorrect("3:2", cubes)).toBe(false);
    const simplest = q("Write the ratio 4:6 in its simplest form.", "2:3");
    expect(quizAnswerCorrect("2:3", simplest)).toBe(true);
    expect(quizAnswerCorrect("4:6", simplest)).toBe(false);
  });

  it("still leaves a labelled answer to the pupil", () => {
    expect(canBeMarked(q("Round to both.", "Nearest 10,000: 360,000; nearest 100,000: 400,000"))).toBe(false);
  });
});

describe("answers a computer cannot judge are left to the pupil", () => {
  it.each([
    q("Is 54 a multiple of 6? Explain how you know.", "Yes. 6 × 9 = 54."),
    q("Are 18/24 and 3/4 equivalent? Explain how you know.", "Yes. 18/24 simplifies by dividing the numerator and denominator by 6, giving 3/4."),
    q("Write two fractions equivalent to 7/8.", "Examples: 14/16 and 21/24. Accept any two correct equivalent fractions."),
    q("Which is greater: 4.2 kilograms or 4,020 grams? Explain how you know.", "4.2 kilograms is greater because it equals 4,200 grams."),
    q("Round 364,782 to the nearest 10,000 and then to the nearest 100,000.", "Nearest 10,000: 360,000; nearest 100,000: 400,000"),
    q("Describe what happened to the plant's growth.", "It grew quickly, stayed the same, then grew again."),
    q("Match each fraction to its equivalent fraction: 2/3, 3/4, 5/6; choices: 8/12, 15/18, 10/15.", "2/3 and 10/15, 3/4 and 8/12... "),
    q("Shade 3/4 of the bar.", "6 of 8 parts"),
    q("What is gravity?", ""),
  ])("%j", (question) => {
    expect(canBeMarked(question)).toBe(false);
  });
});

describe("reading the right answers out of an answer line", () => {
  it("finds both when two are offered", () => {
    expect(answersIn("4/10, or 2/5")).toEqual(["4/10", "2/5"]);
    expect(answersIn("2 6/100, or 2 3/50 in its simplest form")).toEqual(["2 6/100", "2 3/50"]);
  });

  it("drops the dollar signs and the full stop", () => {
    expect(answersIn("$0.75$")).toEqual(["0.75"]);
    expect(answersIn("12.")).toEqual(["12"]);
  });
});

describe("what a marked quiz asks the model for", () => {
  it("asks for one short answer and bars the kinds that cannot be marked", () => {
    expect(MARKED_QUIZ_RULES).toMatch(/exactly one short answer/);
    expect(MARKED_QUIZ_RULES).toMatch(/Never ask the pupil to explain/);
    expect(MARKED_QUIZ_RULES).toMatch(/several possible right answers/);
    expect(MARKED_QUIZ_RULES).toMatch(/"accept"/);
  });
});

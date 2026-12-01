import { cleanQuestions, forPupil, isCorrect, markAttempt, valueOf, wordsToNumber } from "@/lib/homework/marking";

const q = (question: string, answer: string, accept: string[] = []) => ({ question, answer, accept });

describe("marking a pupil's answer", () => {
  const place = q("What is the value of the digit 7 in 47,382?", "7,000");

  it("takes the same number however it is typed", () => {
    // "7 thousand" was marked wrong by the quiz in the browser.
    for (const typed of ["7000", "7,000", "7 000", " 7000 ", "7 thousand", "seven thousand", "Seven Thousand.", "the answer is 7000"]) {
      expect(isCorrect(typed, place)).toBe(true);
    }
  });

  it("does not take a number just because it appears in the answer's wording", () => {
    // The browser quiz accepted any number found in the model answer.
    const wordy = q("What is the value of the digit 7 in 47,382?", "7,000 because the 7 is in the thousands column");
    expect(isCorrect("7", wordy)).toBe(false);
    expect(isCorrect("7", place)).toBe(false);
    expect(isCorrect("70000", place)).toBe(false);
    expect(isCorrect("", place)).toBe(false);
  });

  it("reads money, decimals, negatives and fractions by what they are worth", () => {
    expect(isCorrect("4.5", q("Work out 9 ÷ 2", "4.5"))).toBe(true);
    expect(isCorrect("4.50", q("Work out 9 ÷ 2", "4.5"))).toBe(true);
    expect(isCorrect("£3.20", q("How much change?", "£3.20"))).toBe(true);
    expect(isCorrect("3.2", q("How much change?", "£3.20"))).toBe(true);
    expect(isCorrect("-4", q("What is 3 − 7?", "−4"))).toBe(true);
    expect(isCorrect("1/2", q("What fraction is shaded?", "1/2"))).toBe(true);
    expect(isCorrect("a half", q("What fraction is shaded?", "1/2"))).toBe(true);
    expect(isCorrect("2/4", q("What fraction is shaded?", "1/2"))).toBe(true);
    expect(isCorrect("1 1/2", q("Write 3/2 as a mixed number", "1 1/2"))).toBe(true);
    expect(isCorrect("1/3", q("What fraction is shaded?", "1/2"))).toBe(false);
  });

  it("holds a fraction to its simplest form when the question asks for it", () => {
    const simplify = q("Simplify 6/8.", "3/4");
    expect(isCorrect("3/4", simplify)).toBe(true);
    expect(isCorrect("6/8", simplify)).toBe(false);
  });

  it("lets a missing unit go, but not the wrong unit", () => {
    const length = q("Convert 3 m to centimetres.", "300 cm");
    expect(isCorrect("300", length)).toBe(true);
    expect(isCorrect("300cm", length)).toBe(true);
    expect(isCorrect("300 centimetres", length)).toBe(true);
    expect(isCorrect("300 m", length)).toBe(false);
    expect(isCorrect("75%", q("What is 3/4 as a percentage?", "75%"))).toBe(true);
    expect(isCorrect("75", q("What is 3/4 as a percentage?", "75%"))).toBe(true);
  });

  it("wants words when words are asked for, and digits when digits are", () => {
    const words = q("Write 56,209 in words.", "fifty-six thousand, two hundred and nine");
    expect(isCorrect("fifty six thousand two hundred and nine", words)).toBe(true);
    expect(isCorrect("Fifty-six thousand, two hundred and nine.", words)).toBe(true);
    // The number is right but the question was not answered.
    expect(isCorrect("56,209", words)).toBe(false);
    const digits = q("Write sixty-three thousand, four hundred and twelve as a number.", "63,412");
    expect(isCorrect("63412", digits)).toBe(true);
    expect(isCorrect("sixty three thousand four hundred and twelve", digits)).toBe(false);
  });

  it("marks words without minding capitals, full stops or 'the'", () => {
    expect(isCorrect("The Thousands column.", q("Which column is the 7 in?", "thousands column"))).toBe(true);
    expect(isCorrect("evaporation", q("What is it called when water turns to gas?", "Evaporation"))).toBe(true);
    expect(isCorrect("condensation", q("What is it called when water turns to gas?", "Evaporation"))).toBe(false);
    expect(isCorrect("yes", q("Is 17 prime?", "Yes"))).toBe(true);
    expect(isCorrect("true", q("Is 17 prime?", "Yes"))).toBe(true);
    expect(isCorrect("no", q("Is 17 prime?", "Yes"))).toBe(false);
  });

  it("takes any of the ways a teacher said were right", () => {
    const shape = q("Name a shape with four equal sides.", "square", ["rhombus"]);
    expect(isCorrect("Rhombus", shape)).toBe(true);
    expect(isCorrect("rectangle", shape)).toBe(false);
  });

  it("takes a list in any order", () => {
    const factors = q("Write the prime factors of 30.", "2, 3 and 5");
    expect(isCorrect("5, 3, 2", factors)).toBe(true);
    expect(isCorrect("2 and 3 and 5", factors)).toBe(true);
    expect(isCorrect("2, 3", factors)).toBe(false);
    expect(isCorrect("2, 3, 6", factors)).toBe(false);
  });

  it("reads numbers written in words", () => {
    expect(wordsToNumber("three hundred and six")).toBe(306);
    expect(wordsToNumber("two million")).toBe(2_000_000);
    expect(wordsToNumber("twenty-five")).toBe(25);
    expect(wordsToNumber("2.5 million")).toBe(2_500_000);
    expect(wordsToNumber("a lot")).toBeNull();
    expect(valueOf("12 cm")).toEqual({ value: 12, unit: "cm", denominator: null });
    expect(valueOf("apple")).toBeNull();
  });
});

describe("a whole attempt", () => {
  const questions = cleanQuestions([
    { question: "What is 6 × 7?", answer: 42, skill: "Times tables" },
    { question: "Round 4,681 to the nearest hundred.", answer: "4,700", accept: ["4700", "4,700"] },
    { question: "", answer: "dropped" },
    { question: "No answer given" },
  ]);

  it("keeps only questions that can be marked, and numbers them", () => {
    expect(questions.map((x) => x.id)).toEqual(["q1", "q2"]);
    expect(questions[0].answer).toBe("42");
    // The answer itself is not repeated in the list of other ways to write it.
    expect(questions[1].accept).toEqual(["4700"]);
  });

  it("marks every question, counting one left out as wrong", () => {
    const marked = markAttempt(questions, [{ id: "q1", response: "forty two" }]);
    expect(marked.answers).toEqual([
      { id: "q1", response: "forty two", correct: true },
      { id: "q2", response: "", correct: false },
    ]);
    expect(marked.score).toBe(1);
    expect(marked.total).toBe(2);
  });

  it("never sends a pupil the answers", () => {
    const sent = JSON.stringify(forPupil(questions));
    expect(sent).not.toContain("42");
    expect(sent).not.toContain("4,700");
    expect(sent).not.toContain("accept");
    expect(forPupil(questions)[0]).toEqual({ id: "q1", question: "What is 6 × 7?" });
  });
});

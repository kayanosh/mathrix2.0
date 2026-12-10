import { answerMatches } from "@/lib/grade-answer";

describe("checking a typed answer", () => {
  it.each([
    ["4", "$x = 4$"],
    ["x=4", "$x = 4$"],
    ["x = 4", "x=4"],
    ["92", "£92"],
    ["£92.00", "£92"],
    ["0.5", "$\\frac{1}{2}$"],
    ["1/2", "$\\frac{1}{2}$"],
    ["3/28", "$\\frac{3}{28}$"],
    ["13", "13 cm"],
    ["13cm", "$13$ cm"],
    ["120", "$120^{\\circ}$"],
    ["120 degrees", "120°"],
    ["2a + 6b", "$2a + 6b$"],
    ["x^2 - 2x - 15", "$x^{2} - 2x - 15$"],
    ["x < 5", "$x < 5$"],
    ["-1, 6", "$x = 6$ or $x = -1$"],
    ["x=6 or x=-1", "$x = 6$ or $x = -1$"],
    ["(2, -5)", "$(2, -5)$"],
    ["3:4", "$3:4$"],
    ["y = 3x + 2", "$y = 3x + 2$"],
    ["3x+2", "$y = 3x + 2$"],
    ["4.5 × 10^-4", "$4.5 \\times 10^{-4}$"],
    ["positive", "Positive correlation"],
  ])("accepts %s for %s", (said, want) => {
    expect(answerMatches(said, want)).toBe(true);
  });

  it.each([
    ["5", "$x = 4$"],
    ["0.4", "$\\frac{1}{2}$"],
    ["6", "$x = 6$ or $x = -1$"],
    ["(2, 5)", "$(2, -5)$"],
    ["2a + 5b", "$2a + 6b$"],
    ["x > 5", "$x < 5$"],
    ["", "$x = 4$"],
    ["negative", "Positive correlation"],
  ])("rejects %s for %s", (said, want) => {
    expect(answerMatches(said, want)).toBe(false);
  });
});

describe("units and letters", () => {
  it("drops a unit at the end but keeps a letter in algebra", () => {
    expect(answerMatches("13", "13 m")).toBe(true);
    expect(answerMatches("3", "$3m + 2$")).toBe(false);
    expect(answerMatches("3m+2", "$3m + 2$")).toBe(true);
  });
});

describe("mixed numbers and square roots", () => {
  it("reads a mixed number as a whole and a fraction, not as one number", () => {
    expect(answerMatches("17/12", "1 5/12")).toBe(true);
    expect(answerMatches("1 5/12", "$1\\frac{5}{12}$")).toBe(true);
    expect(answerMatches("2.5", "2 1/2")).toBe(true);
    // "1 5/12" once read as 15/12, so 15/12 (which is 1.25) passed and 17/12 failed.
    expect(answerMatches("15/12", "1 5/12")).toBe(false);
  });

  it("accepts a square root typed as √, sqrt or root", () => {
    for (const typed of ["2√3", "2sqrt3", "2 sqrt(3)", "2root3"]) expect(answerMatches(typed, "$2\\sqrt{3}$")).toBe(true);
    expect(answerMatches("3√2", "$2\\sqrt{3}$")).toBe(false);
  });
});

describe("grade 8–9 answers", () => {
  it.each([
    ["n²+2n", "$n^2 + 2n$"],
    ["15x²-2", "$15x^2-2$"],
    ["(x+3)²-4", "$(x+3)^2-4$"],
    ["2n² + 4n + 2", "$2n^2 + 4n + 2$ tiles"],
    ["x = -1 ± √10/2", "$x=-1\\pm\\frac{\\sqrt{10}}{2}$"],
    ["x = (-2 ± √10)/2", "$x=-1\\pm\\frac{\\sqrt{10}}{2}$"],
    ["2+√3 or 2-√3", "$x = 2 \\pm \\sqrt{3}$"],
    ["x < 2, x > 3", "$x < 2$ or $x > 3$"],
    ["x>3 or x<2", "$x < 2$ or $x > 3$"],
    ["-1≤x≤4", "$-1 \\leq x \\leq 4$"],
    ["0.5<x<3", "$\\frac{1}{2} < x < 3$"],
    ["(1,6) max, (3,2) min", "$(1,6)$ maximum; $(3,2)$ minimum"],
    ["(1-√3, 5-2√3) and (1+√3, 5+2√3)", "$(1 - \\sqrt{3}, 5 - 2\\sqrt{3})$ and $(1 + \\sqrt{3}, 5 + 2\\sqrt{3})$"],
    ["6 and 8", "Width $6$ m, length $8$ m"],
    ["2, -5", "$(2, -5)$"],
    ["1200", "£1,200"],
    ["1/3(b-a)", "$\\frac{1}{3}(\\mathbf{b}-\\mathbf{a})$"],
    ["2/5a", "$\\frac{2}{5}\\mathbf{a}$"],
    ["4", "4 m/s²"],
  ])("accepts %s for %s", (said, want) => {
    expect(answerMatches(said, want)).toBe(true);
  });

  it.each([
    // The same numbers, but the signs, words or pairs are wrong: these all once passed.
    ["x>2 or x<3", "$x < 2$ or $x > 3$"],
    ["(1,6) min, (3,2) max", "$(1,6)$ maximum; $(3,2)$ minimum"],
    ["(1+√3, 5-2√3) and (1-√3, 5+2√3)", "$(1 - \\sqrt{3}, 5 - 2\\sqrt{3})$ and $(1 + \\sqrt{3}, 5 + 2\\sqrt{3})$"],
    ["(-5, 2)", "$(2, -5)$"],
    ["-1<x<4", "$-1 \\leq x \\leq 4$"],
    ["x = 1 ± √10/2", "$x=-1\\pm\\frac{\\sqrt{10}}{2}$"],
    ["sin30", "30"],
  ])("rejects %s for %s", (said, want) => {
    expect(answerMatches(said, want)).toBe(false);
  });
});

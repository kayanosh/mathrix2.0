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

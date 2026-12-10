import { bothSidesOperation } from "@/lib/both-sides";

describe("what was done to both sides", () => {
  it("shows a real operation on an equation", () => {
    expect(bothSidesOperation({ balanceNotation: "-4", latexBefore: "2x + 4 = 10", latexAfter: "2x = 6" })).toBe("-4");
    expect(bothSidesOperation({ balanceNotation: "\\div 2", latexBefore: "2x = 6", latexAfter: "x = 3" })).toBe("\\div 2");
    expect(bothSidesOperation({ balanceNotation: "+3", latexBefore: "x - 3 > 1", latexAfter: "x > 4" })).toBe("+3");
  });

  it("shows nothing when nothing was done, or there are no sides", () => {
    // Completing the square: an expression, and the writer's "0" for every step.
    expect(bothSidesOperation({ balanceNotation: "0", latexBefore: "x^2 - 8x + 3", latexAfter: "x^2 - 8x + 16 - 16 + 3" })).toBeNull();
    expect(bothSidesOperation({ balanceNotation: "+0", latexBefore: "x = 3", latexAfter: "x = 3" })).toBeNull();
    expect(bothSidesOperation({ balanceNotation: "\\times 1", latexBefore: "x = 3", latexAfter: "x = 3" })).toBeNull();
    expect(bothSidesOperation({ balanceNotation: "-4", latexBefore: "x^2 - 8x + 16 - 13", latexAfter: "(x-4)^2 - 13" })).toBeNull();
    expect(bothSidesOperation({ latexBefore: "x = 3", latexAfter: "x = 3" })).toBeNull();
  });

  it("keeps a multiplication by a number that is not 1", () => {
    expect(bothSidesOperation({ balanceNotation: "\\times 10", latexBefore: "0.1x = 2", latexAfter: "x = 20" })).toBe("\\times 10");
  });
});

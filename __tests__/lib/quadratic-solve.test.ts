/**
 * @jest-environment node
 */
import { buildQuadraticFactorSolve, factorPairRows } from "@/lib/methods/quadratic-solve";
import { plainLanguage } from "@/lib/plain-language";
import type { EquationStepBlock } from "@/types/whiteboard";

const stepsOf = (built: { block: unknown }) => (built.block as EquationStepBlock).steps;

describe("finding the pair for a quadratic", () => {
  it("tries each factor pair, with the signs that can work, and ticks the one that adds up", () => {
    // x² − 5x − 6: multiply to −6, add to −5.
    expect(factorPairRows(-5, -6)).toEqual([
      { first: 1, second: -6, sum: -5, works: true },
      { first: 2, second: -3, sum: -1, works: false },
    ]);
    // x² + x − 12: multiply to −12, add to 1.
    expect(factorPairRows(1, -12).find((r) => r.works)).toEqual({ first: -3, second: 4, sum: 1, works: true });
    // x² − 13x + 36: both negative.
    expect(factorPairRows(-13, 36).find((r) => r.works)).toEqual({ first: -4, second: -9, sum: -13, works: true });
    // x² + 5x + 6: both positive.
    expect(factorPairRows(5, 6).map((r) => r.works)).toEqual([false, true]);
  });

  it("keeps the pair that works when there are too many to list", () => {
    const rows = factorPairRows(-97, 96 * 1, 3);
    expect(rows).toHaveLength(3);
    expect(rows.some((r) => r.works)).toBe(true);
  });

  it("writes the search out as its own step, before the brackets", () => {
    const built = buildQuadraticFactorSolve({ variable: "x", a: 1, b: -5, c: -6 });
    const labels = stepsOf(built).map((s) => s.operationLabel);
    expect(labels.slice(0, 3)).toEqual(["Starting equation", "Find two numbers", "Factorise"]);
    const search = stepsOf(built)[1];
    expect(search.latexAfter).toContain("\\begin{array}");
    expect(search.latexAfter).toContain("1 \\times (-6)");
    expect(search.latexAfter).toContain("\\checkmark");
    // "−6" kept as one number in the heading, not "to − 6".
    expect(search.latexAfter).toContain("\\text{multiply to } {-6}");
    // Written short: the pair, and that it matches both the product and the sum.
    expect(search.explanation).toBe(
      "Two numbers that multiply to $-6$ and add to $-5$. $1$ and $-6$ match both: $1 \\times (-6) = -6$ and $1 + (-6) = -5$ ✓",
    );
    // The spoken step checks the pair against both, out loud.
    expect(built.teachingSteps[1].narration).toContain(
      "1 times -6 is -6, and 1 plus -6 is -5. So 1 and -6 match both, and that's our pair.",
    );
    // The lesson says the explanation aloud, so the search has to be in it too.
    expect(built.teachingSteps[1].explanation).toContain("So 1 and -6 match both, and that's our pair.");
    // One teaching step for each line on the board.
    expect(built.teachingSteps).toHaveLength(stepsOf(built).length);
  });

  it("explains the pair by what it does, not by a rule about where the minus sign goes", () => {
    const built = buildQuadraticFactorSolve({ variable: "x", a: 1, b: -5, c: -6 });
    const said = built.teachingSteps[1].narration;
    // "It is the bigger one" was heard as "-6 is bigger than 1".
    expect(said).not.toMatch(/bigger|smaller|minus sign goes/);
    expect(stepsOf(built)[1].explanation).not.toMatch(/bigger|smaller|minus sign goes/);
    // The pair that fails is shown failing the sum, though its product is right.
    expect(built.teachingSteps[1].why).toBe("2 times -3 is -6 too, but 2 plus -3 is -1, not -5, so that pair only matches one.");
    // With the opposite signs it is still the check that picks the pair.
    const other = buildQuadraticFactorSolve({ variable: "x", a: 1, b: 1, c: -12 }).teachingSteps[1].narration;
    expect(other).toContain("-3 times 4 is -12, and -3 plus 4 is 1. So -3 and 4 match both");
  });

  it("says 'add 6 to both sides', not 'add 6 from both sides'", () => {
    const labels = stepsOf(buildQuadraticFactorSolve({ variable: "x", a: 1, b: -5, c: -6 })).map((s) => s.operationLabel);
    expect(labels).toContain("Add 6 to both sides");
    expect(labels).toContain("Subtract 1 from both sides");
  });
});

describe("plain language", () => {
  it("leaves 'one must be zero' alone: there 'one' is one of the things", () => {
    expect(plainLanguage("If two things multiply to make zero, one must be zero.")).toBe("If two things multiply to make zero, one must be zero.");
    expect(plainLanguage("One must check the answer.")).toBe("You need to check the answer.");
    expect(plainLanguage("Expand it. One must be careful with signs.")).toBe("Expand it. You need to be careful with signs.");
  });
});

describe("writing a paragraph on paper a sentence to a line", () => {
  it("splits at the end of each sentence, never inside maths", () => {
    const { sentencesOf } = jest.requireActual("@/lib/handwriting") as typeof import("@/lib/handwriting");
    expect(sentencesOf("Round $3.5$ up. So $x = 4$. That is it!")).toEqual(["Round $3.5$ up.", "So $x = 4$.", "That is it!"]);
    expect(sentencesOf("Two numbers that multiply to $-6$ and add to $-5$. One is negative. $1$ and $-6$ work ✓")).toEqual([
      "Two numbers that multiply to $-6$ and add to $-5$.",
      "One is negative.",
      "$1$ and $-6$ work ✓",
    ]);
    // "e.g. this" and "3. x" are not new sentences unless a capital, number, bracket or maths follows.
    expect(sentencesOf("Use a factor, e.g. the 2.")).toEqual(["Use a factor, e.g. the 2."]);
  });
});

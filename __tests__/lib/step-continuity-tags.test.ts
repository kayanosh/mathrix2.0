import { validateStepContinuity } from "@/lib/validate";
import type { EquationStepBlock } from "@/types/whiteboard";

const block = (steps: Array<{ latexBefore?: string; latexAfter: string }>) =>
  ({
    type: "equation_steps",
    steps: steps.map((s, i) => ({ stepNumber: i + 1, explanation: "a reason", arrowDirection: "simplify", ...s })),
  }) as unknown as EquationStepBlock;

describe("the missing-steps check ignores what only marks a line up", () => {
  it("is not fooled by an arrow tag around a fraction", () => {
    expect(
      validateStepContinuity(
        block([
          { latexBefore: "\\htmlId{a2-from}{3}x = 15", latexAfter: "x = \\htmlId{a2-to}{\\frac{15}{3}}" },
          { latexBefore: "x = \\frac{15}{3}", latexAfter: "x = 5" },
        ]),
      ),
    ).toEqual([]);
  });

  it("is not fooled by a highlight colour", () => {
    expect(
      validateStepContinuity(
        block([
          { latexBefore: "2x + 4 = 10", latexAfter: "2x = \\textcolor{#dc2626}{6}" },
          { latexBefore: "2x = 6", latexAfter: "x = 3" },
        ]),
      ),
    ).toEqual([]);
  });

  it("still catches a real jump", () => {
    const warnings = validateStepContinuity(
      block([
        { latexBefore: "2x + 4 = 10", latexAfter: "2x = 6" },
        { latexBefore: "x = 3", latexAfter: "x = 3" },
      ]),
    );
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/jumps from the previous line/);
  });
});

// Lines from real answers in the before/after test of the solver's instructions.
describe("the missing-steps check accepts a new piece of working", () => {
  const ok = (lines: Array<[string | undefined, string]>) =>
    validateStepContinuity(block(lines.map(([latexBefore, latexAfter]) => ({ latexBefore, latexAfter }))));

  it("takes up each bracket of a quadratic in turn, then puts the answers together", () => {
    expect(
      ok([
        ["(x - 6)(x + 1) = 0", "x - 6 = 0 \\quad \\text{or} \\quad x + 1 = 0"],
        ["x - \\htmlId{q1-from}{6} = 0", "x = \\htmlId{q1-to}{6}"],
        ["x + \\htmlId{q2-from}{1} = 0", "x = \\htmlId{q2-to}{-1}"],
        ["x = 6 \\quad \\text{or} \\quad x = -1", "x = \\htmlId{m}{6} \\quad \\text{or} \\quad x = \\htmlId{m2}{-1}"],
      ]),
    ).toEqual([]);
  });

  it("carries on from a result, with or without its label", () => {
    expect(ok([["\\frac{15}{20} + \\frac{8}{20}", "\\text{Total} = \\frac{23}{20}"], ["\\frac{23}{20}", "1\\frac{3}{20}"]])).toEqual([]);
    expect(ok([["8 - 5", "\\text{Difference} = 8 - 5 = 3"], ["\\text{Difference} = 3", "3n"]])).toEqual([]);
    expect(
      ok([["C = 2 \\pi r", "C = \\pi \\times 14 \\approx 43.98 \\text{ cm}"], ["C = 43.98 \\text{ cm}", "C \\approx 44.0 \\text{ cm}"]]),
    ).toEqual([]);
  });

  it("builds on the line above", () => {
    expect(ok([["15\\%", "0.15"], ["0.15 \\times 240", "0.15 \\times 240 = 36"]])).toEqual([]);
    expect(ok([["4 + 7 + 9 + 12", "4 + 7 + 9 + 12 = 32"], ["\\text{Mean} = \\frac{32}{4}", "\\text{Mean} = 8"]])).toEqual([]);
    expect(ok([["50^{\\circ} + 65^{\\circ}", "115^{\\text{°}}"], ["180^{\\text{°}} - 115^{\\text{°}}", "65^{\\circ}"]])).toEqual([]);
    expect(
      ok([
        ["\\text{Speed} = \\frac{\\text{Distance}}{\\text{Time}}", "\\text{Speed} = \\frac{\\text{Distance}}{\\text{Time}}"],
        ["\\text{Speed} = \\frac{150}{2.5}", "\\text{Speed} = 60 \\text{ km/h}"],
      ]),
    ).toEqual([]);
    expect(ok([["\\text{Middle numbers} = 4, 7", "\\text{Middle numbers} = 4, 7"], ["\\text{Middle numbers} = 4, 7", "5.5"]])).toEqual([]);
    expect(ok([["Middle numbers: 4, 7", "Middle numbers: 4, 7"], ["\\text{Middle numbers} = 4, 7", "5.5"]])).toEqual([]);
  });

  it("starts a second number afresh", () => {
    expect(ok([["36", "2 \\times 2 \\times 3 \\times 3"], ["60", "2 \\times 2 \\times 3 \\times 5"]])).toEqual([]);
  });

  it("still catches a line in x that does not follow", () => {
    expect(ok([["2x + 4 = 10", "2x + 4 = 10"], ["x = 3", "x = 3"]])).toHaveLength(1);
    expect(ok([["x^2 - 5x - 6 = 0", "x^2 - 5x - 6 = 0"], ["x = 6 \\quad \\text{or} \\quad x = -1", "x = 6"]])).toHaveLength(1);
    expect(ok([["3x + 7 = 22", "3x = 15"], ["x = 16", "x = 16"]])).toHaveLength(1);
  });
});

describe("the missing-steps check accepts formulas and parts of earlier lines", () => {
  const ok = (lines: Array<[string | undefined, string]>) =>
    validateStepContinuity(block(lines.map(([latexBefore, latexAfter]) => ({ latexBefore, latexAfter }))));

  it("lets a formula be stated in words", () => {
    expect(
      ok([["600 \\text{ g}", "\\text{Mass} = 600 \\text{ g}"], ["\\text{Density} = \\frac{\\text{Mass}}{\\text{Volume}}", "\\text{Density} = \\frac{600}{75}"]]),
    ).toEqual([]);
  });

  it("lets a part of an earlier line be worked on by itself", () => {
    expect(ok([["2^5 + \\sqrt{49}", "2^5 = 32"], ["\\sqrt{49}", "\\sqrt{49} = 7"]])).toEqual([]);
    expect(ok([["3a + 4b - a + 2b", "(3a - a) + (4b + 2b)"], ["3a - a", "2a"]])).toEqual([]);
  });

  it("does not find a line in x inside a longer one", () => {
    expect(ok([["2x = 36", "2x = 36"], ["x = 3", "x = 3"]])).toHaveLength(1);
  });
});

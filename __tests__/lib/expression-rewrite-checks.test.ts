import { runToolChecks } from "@/lib/verification-tools";
import { summariseVerification } from "@/lib/answer-agreement";
import { getVerificationBadge } from "@/lib/verification-badge";
import type { WhiteboardResponse } from "@/types/whiteboard";

/**
 * "Write x^2-8x+3 in completed-square form" was answered (x - 4)^2 - 13, which
 * is right, and shown with the red "Not fully verified" badge. Every line of
 * the working is an expression with a letter in it and no "=", which none of
 * the tool checks could read, so they never ran, and without them an answer
 * the algebra engine cannot solve can never reach high confidence.
 */
const board = (first: string, lines: string[], conclusion = ""): WhiteboardResponse => ({
  intro: "",
  blocks: [
    {
      type: "equation_steps",
      steps: lines.map((latexAfter, index) => ({
        stepNumber: index + 1,
        operationLabel: "",
        explanation: "",
        latexBefore: index === 0 ? first : "",
        latexAfter,
        arrowDirection: "simplify",
      })),
    } as WhiteboardResponse["blocks"][number],
  ],
  conclusion,
});

const QUESTION = "Write x^2-8x+3 in completed-square form";

const badgeFor = (data: WhiteboardResponse, question: string) => {
  const report = runToolChecks(data, question);
  const toolChecksPassed = report.ran && report.allPassed;
  // The case from the live site: the critic, from another model, approved it,
  // and the CAS could not read the question.
  const summary = summariseVerification({
    agreement: "unknown",
    preCasVerified: false,
    postCasVerified: false,
    criticVerified: true,
    toolChecksPassed,
    crossModel: true,
  });
  return getVerificationBadge({
    casVerified: summary.casVerified,
    verification: {
      confidence: summary.confidence,
      agreementCount: summary.agreementCount,
      criticVerified: true,
      crossModelVerified: true,
      toolChecksPassed,
      preCasVerified: false,
      postCasVerified: false,
    } as WhiteboardResponse["verification"],
  });
};

describe("expression rewrites are checked", () => {
  const RIGHT = board("x^{2} - 8x + 3", ["(x - 4)^{2} - 16 + 3", "\\htmlId{mark-1}{(x - 4)^{2} - 13}"]);

  test("a right completed square passes, and every link was compared", () => {
    const report = runToolChecks(RIGHT, QUESTION);
    expect(report.ran).toBe(true);
    expect(report.allPassed).toBe(true);
    // The question's expression → line 1, line 1 → line 2, line 2 → line 3.
    expect(report.checks).toHaveLength(3);
    expect(report.checks[0].check).toMatch(/question's expression/);
  });

  test("the live example now gets a non-red badge", () => {
    const badge = badgeFor(RIGHT, QUESTION);
    expect(badge).not.toBeNull();
    expect(badge!.level).not.toBe("unverified");
  });

  test("a wrong rewrite fails and keeps the red badge", () => {
    // −16 + 3 is −13, not −19.
    const wrong = board("x^{2} - 8x + 3", ["(x - 4)^{2} - 16 + 3", "(x - 4)^{2} - 19"]);
    const report = runToolChecks(wrong, QUESTION);
    expect(report.ran).toBe(true);
    expect(report.allPassed).toBe(false);
    const failed = report.checks.filter((c) => !c.passed);
    expect(failed).toHaveLength(1);
    expect(failed[0].detail).toMatch(/at x = /);
    expect(badgeFor(wrong, QUESTION)!.level).toBe("unverified");
  });

  test("a wrong sign in the bracket fails", () => {
    const wrong = board("x^{2} - 8x + 3", ["(x + 4)^{2} - 13"]);
    expect(runToolChecks(wrong, QUESTION).allPassed).toBe(false);
  });

  test("flawless working from a misread question fails", () => {
    // The question says − 8x; the working starts from + 8x and is right from there.
    const misread = board("x^{2} + 8x + 3", ["(x + 4)^{2} - 16 + 3", "(x + 4)^{2} - 13"]);
    const report = runToolChecks(misread, QUESTION);
    expect(report.ran).toBe(true);
    expect(report.allPassed).toBe(false);
    expect(report.checks.find((c) => !c.passed)!.check).toMatch(/question's expression/);
    expect(badgeFor(misread, QUESTION)!.level).toBe("unverified");
  });

  test("expanding, factorising and simplifying", () => {
    expect(
      runToolChecks(board("3(x + 2)(x - 1)", ["3(x^2 + x - 2)", "3x^2 + 3x - 6"]), "Expand and simplify 3(x + 2)(x - 1)"),
    ).toMatchObject({ ran: true, allPassed: true });
    expect(
      runToolChecks(board("x^2 + 5x + 6", ["(x + 2)(x + 3)"]), "Factorise $x^2 + 5x + 6$."),
    ).toMatchObject({ ran: true, allPassed: true });
    expect(
      runToolChecks(board("x^2 + 5x + 6", ["(x + 1)(x + 6)"]), "Factorise $x^2 + 5x + 6$."),
    ).toMatchObject({ ran: true, allPassed: false });
    expect(
      runToolChecks(board("\\frac{x^2 - 9}{x + 3}", ["\\frac{(x - 3)(x + 3)}{x + 3}", "x - 3"]), "Simplify (x^2 - 9)/(x + 3)"),
    ).toMatchObject({ ran: true, allPassed: true });
  });

  test("the target form in the question is not mistaken for the expression", () => {
    const report = runToolChecks(
      board("x^2 + 4x", ["(x + 2)^2 - 4"]),
      "Write $x^2 + 4x$ in the form $(x + a)^2 + b$.",
    );
    expect(report).toMatchObject({ ran: true, allPassed: true });
  });

  test("a line written as '= ...' continues the one before", () => {
    const report = runToolChecks(board("x^2 - 8x + 3", ["= (x - 4)^2 - 13"]), QUESTION);
    expect(report).toMatchObject({ ran: true, allPassed: true });
  });
});

describe("nothing counts as passed unless it compared something", () => {
  test("no question: not run", () => {
    expect(runToolChecks(board("x^2 - 8x + 3", ["(x - 4)^2 - 13"]), "").ran).toBe(false);
  });

  test("a question with no expression in it: not run", () => {
    const report = runToolChecks(board("x^2 - 8x + 3", ["(x - 4)^2 - 13"]), "Complete the square on the quadratic in the picture");
    expect(report.ran).toBe(false);
  });

  test("two different expressions in the question: not run", () => {
    const report = runToolChecks(
      board("x^2 - 8x + 3", ["(x - 4)^2 - 13"]),
      "Write x^2 - 8x + 3 and x^2 + 2x in completed-square form",
    );
    expect(report.ran).toBe(false);
  });

  test("a line that cannot be read: not run", () => {
    const report = runToolChecks(
      board("x^2 - 8x + 3", ["\\text{halve } -8 \\text{ to get } -4", "(x - 4)^2 - 13"]),
      QUESTION,
    );
    expect(report.ran).toBe(false);
  });

  test("a line that cannot be evaluated exactly: the passes are dropped", () => {
    // Surds have no exact value here, so the last link is never compared.
    const report = runToolChecks(
      board("x^2 - 8x + 3", ["(x - 4)^2 - 13", "(x - 4 - \\sqrt{13})(x - 4 + \\sqrt{13})"]),
      "Factorise x^2 - 8x + 3",
    );
    expect(report.ran).toBe(false);
  });

  test("…but a wrong line found along the way is still reported", () => {
    const report = runToolChecks(
      board("x^2 - 8x + 3", ["(x - 4)^2 - 19", "(x - 4 - \\sqrt{19})(x - 4 + \\sqrt{19})"]),
      "Factorise x^2 - 8x + 3",
    );
    expect(report.ran).toBe(true);
    expect(report.allPassed).toBe(false);
    expect(report.checks.every((c) => !c.passed)).toBe(true);
  });

  test("solving an equation is left to the equation checks", () => {
    const report = runToolChecks(board("3x + 7 = 25", ["3x = 18", "x = 6"]), "Solve 3x + 7 = 25");
    expect(report.checks.some((c) => /question's expression|rewrites without/.test(c.check))).toBe(false);
  });

  test("a failure is never decisive", () => {
    const wrong = board("x^{2} - 8x + 3", ["(x - 4)^{2} - 19"]);
    expect(runToolChecks(wrong, QUESTION).checks.some((c) => c.decisive)).toBe(false);
  });
});

describe("column vector working", () => {
  const { columnVectorValue, runToolChecks } = jest.requireActual("@/lib/verification-tools") as typeof import("@/lib/verification-tools");
  const v = (a: number | string, b: number | string) => `\\begin{pmatrix}${a}\\\\${b}\\end{pmatrix}`;
  const board = (lines: Array<[string, string]>) => ({
    intro: "",
    conclusion: "",
    blocks: [
      {
        type: "equation_steps" as const,
        steps: lines.map(([latexBefore, latexAfter], i) => ({ stepNumber: i + 1, operationLabel: "", explanation: "", latexBefore, latexAfter, arrowDirection: "down" as const })),
      },
    ],
  });

  it("works out sums, differences and multiples part by part", () => {
    expect(columnVectorValue(`${v(3, 2)} + ${v(4, 5)}`)).toEqual([7, 7]);
    expect(columnVectorValue(`2${v(4, -1)} - ${v(1, 3)}`)).toEqual([7, -5]);
    expect(columnVectorValue(v("3+4", "2+5"))).toEqual([7, 7]);
    expect(columnVectorValue(`\\mathbf{a} + ${v(1, 2)}`)).toBeNull();
    // As the chat writes them: \binom, with a worded label on the other side.
    expect(columnVectorValue("\\binom{3}{2}+\\binom{4}{5}")).toEqual([7, 7]);
    expect(columnVectorValue("\\binom{7}{2+5}")).toEqual([7, 7]);
    expect(columnVectorValue("\\text{Vector sum} ")).toBeNull();
  });

  it("passes working that keeps its value, and catches a slip", () => {
    const right = runToolChecks(board([[`${v(3, 2)} + ${v(4, 5)}`, `${v("3+4", "2+5")} = ${v(7, 7)}`]]));
    expect(right.checks.find((c) => c.check === "column_vectors")?.passed).toBe(true);
    const wrong = runToolChecks(board([[`${v(3, 2)} + ${v(4, 5)}`, v(7, 8)]]));
    expect(wrong.checks.find((c) => c.check === "column_vectors")?.passed).toBe(false);
  });
});

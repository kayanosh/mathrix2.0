/**
 * Deterministic monic quadratic factor-solve builder.
 * x² + bx + c = 0 → factor → zero product → solve each linear factor with arrows.
 */

import type { EquationStep, EquationStepBlock } from "@/types/whiteboard";
import type { MethodBuildResult, TeachingStep } from "@/lib/methods/types";
import { normalizeMathText } from "@/lib/methods/normalize-math-text";

export interface QuadraticProblem {
  variable: string;
  /** Must be 1 for v1 */
  a: number;
  b: number;
  c: number;
}

function signedCoeff(n: number, bare = false): string {
  if (n === 0) return bare ? "0" : "";
  if (n > 0) return bare ? String(n) : `+ ${n}`;
  return bare ? String(n) : `- ${Math.abs(n)}`;
}

function latexQuadratic(v: string, b: number, c: number): string {
  let s = `${v}^{2}`;
  if (b !== 0) {
    s +=
      b === 1
        ? ` + ${v}`
        : b === -1
          ? ` - ${v}`
          : b > 0
            ? ` + ${b}${v}`
            : ` - ${Math.abs(b)}${v}`;
  }
  if (c !== 0) s += ` ${signedCoeff(c)}`;
  return `${s} = 0`;
}

function factorLatex(v: string, p: number, q: number): string {
  const left =
    p === 0 ? v : p > 0 ? `(${v} + ${p})` : `(${v} - ${Math.abs(p)})`;
  const right =
    q === 0 ? v : q > 0 ? `(${v} + ${q})` : `(${v} - ${Math.abs(q)})`;
  return `${left}${right} = 0`;
}

/** Integer factor pair p,q with p+q=b and p*q=c. Prefer more-negative first when tied. */
export function findFactorPair(
  b: number,
  c: number,
): { p: number; q: number } | null {
  if (c === 0) return { p: 0, q: b };
  const absC = Math.abs(c);
  const pairs: { p: number; q: number }[] = [];
  for (let i = 1; i <= absC; i++) {
    if (absC % i !== 0) continue;
    const j = absC / i;
    const candidates: [number, number][] = [
      [i, j],
      [-i, -j],
      [i, -j],
      [-i, j],
      [j, i],
      [-j, -i],
      [j, -i],
      [-j, i],
    ];
    for (const [p, q] of candidates) {
      if (p * q === c && p + q === b) pairs.push({ p, q });
    }
  }
  if (pairs.length === 0) return null;
  // Prefer conventional textbook order: (x - larger)(x + smaller) when possible
  // e.g. for -6,+1 choose p=-6, q=1
  pairs.sort((a, bPair) => a.p - bPair.p);
  return pairs[0];
}

/** A number as written after an operator: −6 becomes (−6). */
const bracketed = (n: number) => (n < 0 ? `(${n})` : `${n}`);

export interface PairRow {
  first: number;
  second: number;
  sum: number;
  /** The pair that adds to b. */
  works: boolean;
}

/**
 * The factor pairs a pupil tries, in the order they would write them down:
 * each pair of numbers that multiplies to |c|, smallest first, given the signs
 * that can work (multiplying to a negative, one of the two is negative;
 * multiplying to a positive, both have the sign of b). The lesson does not
 * teach these signs as a rule: it checks each pair against both the product
 * and the sum. So for c = −6, b = −5:
 *   1 × (−6), adding to −5 ✓    2 × (−3), adding to −1
 */
export function factorPairRows(b: number, c: number, max = 8): PairRow[] {
  const size = Math.abs(c);
  const rows: PairRow[] = [];
  for (let i = 1; i * i <= size; i++) {
    if (size % i !== 0) continue;
    const j = size / i;
    let first: number;
    let second: number;
    if (c > 0) {
      first = b < 0 ? -i : i;
      second = b < 0 ? -j : j;
    } else if (b < 0) {
      first = i;
      second = -j;
    } else {
      first = -i;
      second = j;
    }
    rows.push({ first, second, sum: first + second, works: first + second === b });
  }
  if (rows.length <= max) return rows;
  // Keep the pair that works, and as many of the first ones as fit.
  const working = rows.findIndex((r) => r.works);
  const kept = rows.slice(0, max - (working >= max ? 1 : 0));
  return working >= max ? [...kept, rows[working]] : kept;
}

/** The pairs as a table to write on the board. */
function pairTableLatex(rows: PairRow[], b: number, c: number): string {
  const lines = rows.map(
    (r) =>
      `${r.first} \\times ${bracketed(r.second)} & ${r.first} + ${bracketed(r.second)} = ${r.sum}${r.works ? " \\checkmark" : ""}`,
  );
  // Braces keep "−6" one number: bare, the minus read as taking 6 away from the words before it.
  return `\\begin{array}{c|c} \\text{multiply to } {${c}} & \\text{add to } {${b}} \\\\ \\hline ${lines.join(" \\\\ ")} \\end{array}`;
}

/** "1 and 6, and 2 and 3" */
function saidList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

/** Parse monic quadratics: x^2 - 5x - 6 = 0, x²+3x+2=0 */
export function parseQuadraticEquation(text: string): QuadraticProblem | null {
  const normalized = normalizeMathText(text)
    .replace(/²/g, "^2")
    .replace(/\$/g, "");

  // Pull out the first monic quadratic equation in the text.
  const eqMatch = normalized.match(
    /(?:^|[^a-zA-Z0-9])((?:1)?([a-zA-Z])\^2(?:\s*[+\-]\s*\d*\2)?(?:\s*[+\-]\s*\d+)?\s*=\s*0)/i,
  );
  if (!eqMatch) return null;

  const compact = eqMatch[1].replace(/\s+/g, "");

  const m = compact.match(
    /^(?:1)?([a-zA-Z])\^2(?:([+\-]\d*)\1)?([+\-]\d+)?=0$/,
  );
  if (!m) return null;
  return parseParts(m[1], m[2], m[3]);
}

function parseParts(
  v: string,
  bRaw: string | undefined,
  cRaw: string | undefined,
): QuadraticProblem | null {
  let b = 0;
  if (bRaw != null && bRaw !== "") {
    if (bRaw === "+" || bRaw === "") b = 1;
    else if (bRaw === "-") b = -1;
    else b = parseInt(bRaw, 10);
  }
  let c = 0;
  if (cRaw != null && cRaw !== "") {
    c = parseInt(cRaw, 10);
  }
  if (!Number.isFinite(b) || !Number.isFinite(c)) return null;
  return { variable: v, a: 1, b, c };
}

export function buildQuadraticFactorSolve(
  problem: QuadraticProblem,
): MethodBuildResult {
  const { variable: v, a, b, c } = problem;
  if (a !== 1) throw new Error("v1 quadratic builder is monic only");

  const pair = findFactorPair(b, c);
  if (!pair) throw new Error("quadratic does not factor over the integers");

  const { p, q } = pair;
  const root1 = -p;
  const root2 = -q;

  const steps: EquationStep[] = [];
  const teachingSteps: TeachingStep[] = [];
  let stepNumber = 1;

  const pushTeaching = (
    title: string,
    explanation: string,
    narration: string,
    why?: string,
    showAnswer?: boolean,
  ) => {
    teachingSteps.push({
      title,
      explanation,
      why,
      narration,
      cellKeys: [],
      carryKeys: [],
      noteKeys: [],
      showAnswer,
    });
  };

  const start = latexQuadratic(v, b, c);
  const factored = factorLatex(v, p, q);

  steps.push({
    stepNumber: stepNumber++,
    operationLabel: "Starting equation",
    explanation: `A quadratic equation. We'll factorise it, then solve.`,
    latexBefore: start,
    latexAfter: start,
    arrowDirection: "simplify",
  });
  pushTeaching(
    "Starting equation",
    `Start with $${start}$.`,
    `Let's solve ${start.replace(/\\/g, "")}.`,
  );

  // How the pair is found, written out: the step a pupil most needs to see.
  // Without it the board went straight from x² − 5x − 6 = 0 to (x − 6)(x + 1) = 0.
  if (c !== 0) {
    const rows = factorPairRows(b, c);
    const sizes = rows.map((r) => `${Math.abs(r.first)} and ${Math.abs(r.second)}`);
    const winner = rows.find((r) => r.works);
    const wrong = rows.filter((r) => !r.works);
    // The pair is chosen because it does both jobs at once: it multiplies to
    // the number on its own AND adds to the number of x's. That is the whole
    // reason, so it is what the board and the voice say, checked out loud. A
    // rule about which number gets the minus sign ("it is the bigger one") was
    // a shortcut that hid the reason, and was heard as "−6 is bigger than 1".
    const matchesWritten = winner
      ? ` $${winner.first}$ and $${winner.second}$ match both: $${winner.first} \\times ${bracketed(winner.second)} = ${c}$ and $${winner.first} + ${bracketed(winner.second)} = ${b}$ ✓`
      : "";
    const matchesSaid = winner
      ? ` ${winner.first} times ${winner.second} is ${c}, and ${winner.first} plus ${winner.second} is ${b}. So ${winner.first} and ${winner.second} match both, and that's our pair.`
      : "";
    // A wrong pair usually multiplies to the right number: it is the adding it fails.
    const wrongSaid = wrong.length
      ? `${saidList(
          wrong.map((r) =>
            r.first * r.second === c
              ? `${r.first} times ${r.second} is ${c} too, but ${r.first} plus ${r.second} is ${r.sum}, not ${b}`
              : `${r.first} plus ${r.second} is ${r.sum}, not ${b}`,
          ),
        )}, so ${wrong.length === 1 ? "that pair only matches one" : "those only match one"}.`
      : undefined;
    steps.push({
      stepNumber: stepNumber++,
      operationLabel: "Find two numbers",
      explanation: `Two numbers that multiply to $${c}$ and add to $${b}$.${matchesWritten}`,
      rule: "Factorising quadratics",
      why: `The two numbers in the brackets multiply to give the number on its own, $${c}$, and add to give the number of ${v}s, $${b}$.`,
      latexBefore: start,
      latexAfter: pairTableLatex(rows, b, c),
      arrowDirection: "simplify",
    });
    // The lesson says the explanation, then the why. The whole search goes in
    // the explanation: with only "find two numbers…" there, the lesson never
    // said which pair works or why.
    const search = `We need two numbers that multiply to ${c} and add to ${b}. The factor pairs of ${Math.abs(c)} are ${saidList(sizes)}.${matchesSaid}`;
    pushTeaching("Find two numbers", search, search, wrongSaid);
  }

  steps.push({
    stepNumber: stepNumber++,
    operationLabel: "Factorise",
    explanation:
      c !== 0
        ? `Put $${p}$ and $${q}$ in the brackets. Check: $${p} \\times ${bracketed(q)} = ${c}$ and $${p} + ${bracketed(q)} = ${b}$ ✓`
        : `Both terms have $${v}$ in them, so take $${v}$ outside a bracket.`,
    rule: "Factorising quadratics",
    why:
      c !== 0
        ? `Each bracket holds one of the pair, so multiplying the brackets out gives back $${start.replace(/ = 0$/, "")}$.`
        : `A product is zero when one of its parts is zero.`,
    latexBefore: start,
    latexAfter: factored,
    arrowDirection: "simplify",
  });
  pushTeaching(
    "Factorise",
    `Factorise as $${factored}$ using the pair ${p} and ${q}.`,
    c !== 0 ? `Put ${p} and ${q} in the brackets.` : `Take ${v} outside a bracket.`,
    "Factorising turns one equation into a product equal to zero.",
  );

  steps.push({
    stepNumber: stepNumber++,
    // A short label: "Zero product property" is put into plain words for pupils,
    // and its plain words are a whole sentence, far too long for a heading.
    operationLabel: "Each bracket equals zero",
    explanation: `If two things multiply to make zero, at least one of them must be zero. So either $${v} ${signedCoeff(p)} = 0$ or $${v} ${signedCoeff(q)} = 0$.`,
    rule: "Zero product property",
    why: "A product is zero only when one of the factors is zero.",
    latexBefore: factored,
    latexAfter: `${v} ${signedCoeff(p)} = 0 \\quad \\text{or} \\quad ${v} ${signedCoeff(q)} = 0`,
    arrowDirection: "simplify",
  });
  pushTeaching(
    "Zero product",
    `Set each bracket equal to zero.`,
    `Either factor can be zero.`,
  );

  // Solve first factor with arrow
  const solveFactor = (
    constTerm: number,
    arrowId: string,
  ): void => {
    const root = -constTerm;
    if (constTerm === 0) {
      steps.push({
        stepNumber: stepNumber++,
        operationLabel: `Solve ${v} = 0`,
        explanation: `This bracket is already $${v} = 0$.`,
        latexBefore: `${v} = 0`,
        latexAfter: `${v} = \\htmlId{mark-${arrowId}}{0}`,
        arrowDirection: "simplify",
        marks: [{ targetId: `mark-${arrowId}`, style: "circle", label: "a solution" }],
      });
      pushTeaching(`Solve ${v} = 0`, `${v} = 0.`, `${v} equals zero.`);
      return;
    }

    const opWord = constTerm > 0 ? "Subtract" : "Add";
    const opAbs = Math.abs(constTerm);
    const before =
      constTerm > 0
        ? `${v} + \\htmlId{${arrowId}-from}{${constTerm}} = 0`
        : `${v} - \\htmlId{${arrowId}-from}{${opAbs}} = 0`;
    const after = `${v} = \\htmlId{${arrowId}-to}{${root}}`;

    steps.push({
      stepNumber: stepNumber++,
      operationLabel: `${opWord} ${opAbs} ${constTerm > 0 ? "from" : "to"} both sides`,
      explanation:
        constTerm > 0
          ? `Move the $+${constTerm}$ across: subtract $${constTerm}$ from both sides.`
          : `Move the $-${opAbs}$ across: add $${opAbs}$ to both sides.`,
      rule: "Inverse operations",
      why: "Whatever we do to one side, we do to the other — the equation stays balanced.",
      latexBefore: before,
      latexAfter: after,
      arrowDirection: "both_sides",
      arrows: [
        {
          id: arrowId,
          label: `${opWord} ${opAbs}`,
          fromTerm: constTerm > 0 ? `+${constTerm}` : `-${opAbs}`,
          toTerm: String(root),
          style: "curly",
          signRule:
            constTerm > 0
              ? "adding becomes subtracting"
              : "subtracting becomes adding",
        },
      ],
      balanceNotation: constTerm > 0 ? `-${opAbs}` : `+${opAbs}`,
    });
    pushTeaching(
      `${opWord} ${opAbs}`,
      `${v} = ${root}.`,
      `So ${v} equals ${root}.`,
    );
  };

  solveFactor(p, "arrow-q1");
  solveFactor(q, "arrow-q2");

  steps.push({
    stepNumber: stepNumber++,
    operationLabel: "Solutions",
    explanation: `The solutions are $${v} = ${root1}$ and $${v} = ${root2}$.`,
    selfCheck: `Check by substituting: both $${root1}$ and $${root2}$ make the original expression equal $0$ ✓`,
    latexBefore: `${v} = ${root1} \\quad \\text{or} \\quad ${v} = ${root2}`,
    latexAfter: `${v} = \\htmlId{mark-final-1}{${root1}} \\quad \\text{or} \\quad ${v} = \\htmlId{mark-final-2}{${root2}}`,
    arrowDirection: "simplify",
    marks: [
      { targetId: "mark-final-1", style: "circle", label: "root" },
      { targetId: "mark-final-2", style: "circle", label: "root" },
    ],
  });
  pushTeaching(
    "Solutions",
    `${v} = ${root1} or ${v} = ${root2}.`,
    `The solutions are ${v} equals ${root1} and ${v} equals ${root2}.`,
    undefined,
    true,
  );

  // Fix unused toSide - remove it from solveFactor. I left toSide unused - remove in mind, already not in after.

  const block: EquationStepBlock = { type: "equation_steps", steps };

  return {
    builderId: "quadratic_solve",
    block,
    teachingSteps,
    captions: teachingSteps.map((s) => s.explanation),
    answer: `${v} = ${root1}, ${v} = ${root2}`,
    intro: `Let's solve this quadratic equation step by step — factorise, then use the zero product property.`,
  };
}

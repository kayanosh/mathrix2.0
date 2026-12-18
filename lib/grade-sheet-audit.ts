/**
 * Checks on a saved "Topics by grade" sheet that need no AI, for
 * scripts/audit-grade-sheets.ts. Each finds a way a topic fails a pupil that
 * the writer's checker does not look for:
 *
 *   - an answer the answer box will not accept even when typed right,
 *   - an answer that is a sentence ("The sum is always even"), so nothing a
 *     pupil types can match it,
 *   - a set (Warm-up, Practice, Exam-style) with no questions, or a sheet too
 *     thin to be worth opening,
 *   - an answer an exact solver works out differently (for a person to look at:
 *     the solver can misread a word problem).
 */
import { answerMatches, plainAnswer } from "./grade-answer";
import { casSolve } from "./cas-solver";
import { PRACTICE_SETS } from "./grade-topics";
import type { GradeSheet } from "./grade-sheets";
import type { SheetQuestion } from "./topic-sheets";

/** Fewer questions than this and a sheet is worth writing again. */
export const THIN_SHEET = 7;

const SUPERSCRIPT: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };

/**
 * An answer as a pupil would type it into the box: no $…$, a fraction as a/b,
 * a root as √, a power as ², × and ≤ as on a phone keyboard, a vector as its
 * letter.
 */
export function pupilTyped(answer: string): string {
  // \left and \right go first: "\left(" also starts with "\le" (≤).
  let s = String(answer ?? "")
    .replace(/\$/g, "")
    .replace(/\\left|\\right/g, "")
    // A set's braces: "\{1,3,5,7\}" is typed "{1,3,5,7}".
    .replace(/\\([{}])/g, "$1")
    .replace(/\\degree/g, "°")
    // A recurring decimal is typed with the repeat in brackets: "0.\overline{45}" is "0.(45)".
    .replace(/\\overline\{(\d+)\}/g, "($1)")
    // A mixed number keeps its space: "1\frac{3}{5}" is typed "1 3/5", not "13/5".
    .replace(/(\d)\s*\\[dt]?frac/g, "$1 \\frac")
    // A column vector is typed as a pair.
    .replace(/\\begin\{[pb]matrix\}\s*([^\\]+?)\s*\\\\\s*([^\\]+?)\s*\\end\{[pb]matrix\}/g, "($1, $2)");
  // Innermost first, so a root inside a fraction is unwrapped before the fraction.
  for (let i = 0; i < 4; i++) {
    s = s
      .replace(/\\(?:text|mathrm|textbf|mathbf|boldsymbol|vec|overrightarrow)\{([^{}]*)\}/g, "$1")
      .replace(/\\sqrt\{([^{}]*)\}/g, (_, x: string) => (/^\w+$/.test(x) ? `√${x}` : `√(${x})`))
      .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, (_, a: string, b: string) =>
        `${/^[\w.√]+$/.test(a) ? a : `(${a})`}/${/^[\w.√]+$/.test(b) ? b : `(${b})`}`,
      );
  }
  return s
    .replace(/\^\{?(-?\d+)\}?/g, (_, p: string) => [...p].map((c) => SUPERSCRIPT[c] ?? c).join(""))
    .replace(/\\times|\\cdot/g, "×")
    .replace(/\\div/g, "÷")
    .replace(/\\leq?/g, "≤")
    .replace(/\\geq?/g, "≥")
    .replace(/\\pm/g, "±")
    .replace(/\\pi/g, "π")
    .replace(/\^\\circ|\\circ/g, "°")
    .replace(/\\,|\\;|\\!|\\ /g, " ")
    .replace(/\\%/g, "%")
    .replace(/\\[a-zA-Z]+/g, "")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** A sentence, not a value: no number or symbol to type, and several words. */
export function isSentenceAnswer(answer: string): boolean {
  const plain = pupilTyped(answer);
  return !/[\d=<>≤≥√π±%£]/.test(plain) && plain.split(/\s+/).filter(Boolean).length >= 4;
}

export type Finding =
  | { kind: "unmarkable"; id: number; question: string; answer: string; typed: string }
  | { kind: "sentence"; id: number; question: string; answer: string }
  | { kind: "empty-set"; set: string }
  | { kind: "thin"; questions: number }
  | { kind: "unchecked" }
  | { kind: "solver-disagrees"; id: number; question: string; answer: string; solver: string };

// eslint-disable-next-line @typescript-eslint/no-require-imports
const nerdamer = require("nerdamer");
// eslint-disable-next-line @typescript-eslint/no-require-imports
require("nerdamer/Algebra");

/**
 * Whether the solver's answer and the sheet's are the same expression, however
 * written: the solver says "12+4*x" where the sheet says "4x + 12". Only for a
 * single expression (no "or", no coordinates).
 */
function sameExpression(solver: string, answer: string): boolean {
  const asCas = (s: string) => {
    const plain = plainAnswer(s).replace(/≈/g, "");
    const rhs = plain.slice(plain.lastIndexOf("=") + 1);
    return rhs.replace(/√/g, "sqrt").replace(/π/g, "pi");
  };
  const a = asCas(solver);
  const b = asCas(answer);
  if (!a || !b || /or|,|<|>/.test(a + b)) return false;
  try {
    const difference = nerdamer(`(${a})-(${b})`).expand();
    if (difference.toString() === "0") return true;
    // The solver may give a decimal ("≈0.125") for a fraction ("1/8").
    const value = Number(difference.evaluate().text("decimals"));
    return Number.isFinite(value) && Math.abs(value) < 1e-9;
  } catch {
    return false;
  }
}

/** What an exact solver makes of a question, when it can read it and is sure. */
function solverAnswer(q: SheetQuestion): string | null {
  try {
    const result = casSolve(q.question.replace(/\$/g, ""));
    return result?.verified && result.answers.length ? result.answers.join(" or ") : null;
  } catch {
    return null;
  }
}

/**
 * What an exact solver works out for a question when it disagrees with the
 * given answer, or null (it agrees, or cannot read the question). For any
 * saved question set, not only grade sheets.
 */
export function solverDisagreement(question: string, answer: string): string | null {
  const solver = solverAnswer({ question, answer } as SheetQuestion);
  return solver && !answerMatches(solver, answer) && !sameExpression(solver, answer) && !solverValuesInAnswer(solver, answer) ? solver : null;
}

/** Every number an answer states, worked out: "(3+\sqrt{3}, 5+2\sqrt{3})" gives 4.732… and 8.464…. */
function statedValues(text: string): number[] {
  // A root's bracket is kept apart from a coordinate's: "√(3)" becomes "sqrt[3]"
  // before the brackets that hold the values are split on.
  const plain = plainAnswer(text).replace(/≈/g, "").replace(/√\(([^()]*)\)/g, "sqrt[$1]").replace(/√(\d+(?:\.\d+)?)/g, "sqrt[$1]");
  const out: number[] = [];
  // Split into the values written: at commas, "or", "and", ";" and "=" (keeping signs).
  // Spaces are gone by now ("x=1+√2orx=1-√2"), so "or" and "and" are split on wherever they are.
  for (const piece of plain.split(/,|;|=|or|and|\(|\)/)) {
    const expr = piece.replace(/^[a-z]+(?=[-+\d√s])/i, "").replace(/\[/g, "(").replace(/\]/g, ")").replace(/π/g, "pi").trim();
    if (!expr || /[a-z](?!qrt|i\b)/i.test(expr.replace(/sqrt|pi/g, ""))) continue;
    try {
      const v = Number(nerdamer(expr).evaluate().text("decimals"));
      if (Number.isFinite(v)) out.push(v);
    } catch {
      /* not a number */
    }
  }
  return out;
}

/**
 * Whether every value the solver found is one the answer states. The solver
 * gives one pair of a simultaneous solution ("x = 2 or y = 4") and decimals
 * for surds ("x = 1.2679…" for 3 − √3), so a right answer with both pairs, or
 * in surd form, was being reported as a disagreement.
 */
function solverValuesInAnswer(solver: string, answer: string): boolean {
  const found = statedValues(solver);
  const given = statedValues(answer);
  return found.length > 0 && found.every((v) => given.some((g) => Math.abs(g - v) < 1e-6 * Math.max(1, Math.abs(v))));
}

export function auditGradeSheet(sheet: GradeSheet): Finding[] {
  const findings: Finding[] = [];
  if (!sheet.checked) findings.push({ kind: "unchecked" });
  if (sheet.questions.length < THIN_SHEET) findings.push({ kind: "thin", questions: sheet.questions.length });
  for (const set of PRACTICE_SETS) {
    if (!sheet.questions.some((q) => set.difficulties.includes(q.difficulty))) findings.push({ kind: "empty-set", set: set.name });
  }
  for (const q of sheet.questions) {
    // A sentence is reported for a person to look at ("Reflection in the y-axis" is
    // fine; "The sum is always even" is not), and still checked for marking below.
    if (isSentenceAnswer(q.answer)) findings.push({ kind: "sentence", id: q.id, question: q.question, answer: q.answer });
    const typed = pupilTyped(q.answer);
    if (!answerMatches(typed, q.answer)) findings.push({ kind: "unmarkable", id: q.id, question: q.question, answer: q.answer, typed });
    const solver = solverAnswer(q);
    if (solver && !answerMatches(solver, q.answer) && !sameExpression(solver, q.answer)) findings.push({ kind: "solver-disagrees", id: q.id, question: q.question, answer: q.answer, solver });
  }
  return findings;
}

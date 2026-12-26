/**
 * An A-level question, as written in lib/alevel/questions/, and the machine
 * check that recomputes its answer (run by the content tests and
 * scripts/audit-alevel.ts).
 *
 * The question bank is written by hand: question, final answer, how a typed
 * answer is marked (`accept`, lib/alevel/answer.ts) and, where it can be
 * redone by machine, a `check`. Worked solutions come from Mr Mathrix, the
 * site's AI, when a student asks for them.
 */
import type { QuestionLevel } from "@/lib/alevel/bands";
import type { Accept } from "@/lib/alevel/answer";
import type { AnyPicture } from "@/lib/alevel/diagram";
import { evaluate, parseMath, valueOf } from "@/lib/alevel/expr";
import { binomialBetween, inverseNormal, mean, normalBetween, pmcc, variance } from "@/lib/alevel/stats";

export type ALevelSet = "warm-up" | "practice" | "exam" | "challenge";

export const ALEVEL_SETS: { id: ALevelSet; name: string }[] = [
  { id: "warm-up", name: "Warm-up" },
  { id: "practice", name: "Practice" },
  { id: "exam", name: "Exam-style" },
  { id: "challenge", name: "Challenge" },
];

/**
 * How a question's answer can be recomputed by machine:
 *   derivative – the answer (an expression) is d/dx of f
 *   integral   – the answer (an integral) differentiates back to f
 *   definite   – the answer (a number) is the integral of f from a to b
 *   roots      – the answer (a set) is every root of f = 0 for x in the range
 *   value      – the answer (a number or exact value) equals expr
 *   gradient   – the answer (a number) is f'(at)
 *   binomial, normal, invnormal, stat – the answer (a number) is that probability or statistic
 */
export type MachineCheck =
  | { kind: "derivative"; f: string }
  | { kind: "integral"; f: string }
  | { kind: "definite"; f: string; a: string; b: string }
  | { kind: "roots"; f: string; range: [number, number]; degrees?: boolean }
  | { kind: "value"; expr: string }
  | { kind: "gradient"; f: string; at: string }
  /** P(from ≤ X ≤ to) for X ~ B(n, p). */
  | { kind: "binomial"; n: number; p: number; from: number; to: number }
  /** P(from < X < to) for X ~ N(μ, σ²); leave out a bound for ±∞. */
  | { kind: "normal"; mu: number; sigma: number; from?: number; to?: number }
  /** The x with P(X < x) = p for X ~ N(μ, σ²). */
  | { kind: "invnormal"; mu: number; sigma: number; p: number }
  /** A summary statistic of data (with frequencies): mean, sd or variance (σ, n divisor; sample: s, n − 1), or the pmcc of x and y. */
  | { kind: "stat"; measure: "mean" | "sd" | "variance" | "pmcc"; data: number[]; freq?: number[]; y?: number[]; sample?: boolean };

export interface ALevelQuestion {
  /** Unique: "<topic>-<set letter><n>", e.g. "differentiation-y12-p3". */
  id: string;
  topic: string;
  subtopic: string;
  /** Other topics it draws on, for a question that joins several (most Challenge questions do). */
  alsoTopics?: string[];
  set: ALevelSet;
  /** How demanding it is (lib/alevel/bands.ts): filled in from question-levels.json when the bank loads. */
  level?: QuestionLevel;
  marks: number;
  calculator: boolean;
  /** The question, with maths in $…$ (KaTeX). */
  question: string;
  /** The final answer as shown, with maths in $…$. */
  answer: string;
  accept: Accept;
  /** The answer is one of the options the question lists ("Which of (1, 1), (2, 5), (−1, 3)…"). */
  answerInQuestion?: boolean;
  check?: MachineCheck;
  diagram?: AnyPicture;
  /**
   * How it was written: by hand, or drafted by Claude and kept only after it
   * passed every gate (lib/alevel/question-gates.ts) and an independent solve
   * by a second model agreed with its answer (scripts/draft-alevel-questions.ts).
   * Unset means by hand.
   */
  source?: "ai-checked";
  /** Kept out of practice, revision and worksheets, so online exams have questions the student hasn't seen. */
  examOnly?: boolean;
}

const H = 1e-5;

/** f'(x) numerically, by a central difference. */
function numericDerivative(f: string, x: number, degrees = false): number {
  const node = parseMath(f);
  if (!node) return NaN;
  return (evaluate(node, { x: x + H }, degrees) - evaluate(node, { x: x - H }, degrees)) / (2 * H);
}

/** ∫ f from a to b by Simpson's rule. */
export function simpson(f: string, a: number, b: number, n = 2000): number {
  const node = parseMath(f);
  if (!node) return NaN;
  const h = (b - a) / n;
  let sum = evaluate(node, { x: a }) + evaluate(node, { x: b });
  for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * evaluate(node, { x: a + i * h });
  return (sum * h) / 3;
}

/** Every root of f(x) = 0 in [lo, hi], found by scanning for sign changes and touching zeros, then bisecting. */
export function rootsIn(f: string, lo: number, hi: number, degrees = false): number[] {
  const node = parseMath(f);
  if (!node) return [];
  const g = (x: number) => evaluate(node, { x }, degrees);
  const steps = 4000;
  const roots: number[] = [];
  let px = lo;
  let py = g(lo);
  if (Math.abs(py) < 1e-12) roots.push(lo);
  for (let i = 1; i <= steps; i++) {
    const x = lo + ((hi - lo) * i) / steps;
    const y = g(x);
    if (Number.isFinite(py) && Number.isFinite(y)) {
      if (Math.abs(y) < 1e-12) roots.push(x);
      else if (py * y < 0 && Math.abs(py) > 1e-12) {
        let a = px;
        let b = x;
        for (let k = 0; k < 80; k++) {
          const m = (a + b) / 2;
          if (g(a) * g(m) <= 0) b = m;
          else a = m;
        }
        const r = (a + b) / 2;
        // A jump through infinity (tan x at 90°) is not a root.
        if (Math.abs(g(r)) < 1e-6) roots.push(r);
      }
    }
    px = x;
    py = y;
  }
  return roots.filter((r, i) => i === 0 || Math.abs(r - roots[i - 1]) > 1e-6);
}

const SAMPLE_X = [0.41, 0.93, 1.37, 1.88, 2.29];

/**
 * Does the question's own answer agree with its machine check? Returns a
 * reason when it doesn't, null when it does (or there is no check).
 */
export function checkDisagreement(q: ALevelQuestion): string | null {
  const c = q.check;
  if (!c) return null;
  const a = q.accept;
  switch (c.kind) {
    case "derivative": {
      if (a.kind !== "expression") return "a derivative check needs an expression answer";
      const ans = parseMath(a.expr);
      if (!ans) return "the answer can't be read";
      for (const x of SAMPLE_X) {
        const want = numericDerivative(c.f, x);
        const got = evaluate(ans, { x });
        if (Number.isFinite(want) && Math.abs(got - want) > 1e-4 * Math.max(1, Math.abs(want))) return `d/dx at x = ${x} is ${want}, the answer gives ${got}`;
      }
      return null;
    }
    case "integral": {
      if (a.kind !== "integral") return "an integral check needs an integral answer";
      const f = parseMath(c.f);
      if (!f) return "the integrand can't be read";
      for (const x of SAMPLE_X) {
        const want = evaluate(f, { x });
        const got = numericDerivative(a.expr, x);
        if (Number.isFinite(want) && Math.abs(got - want) > 1e-4 * Math.max(1, Math.abs(want))) return `the answer differentiates to ${got} at x = ${x}, not ${want}`;
      }
      return null;
    }
    case "definite": {
      const want = simpson(c.f, valueOf(c.a), valueOf(c.b));
      return answerValueDisagrees(q, want);
    }
    case "gradient": {
      const want = numericDerivative(c.f, valueOf(c.at));
      return answerValueDisagrees(q, want);
    }
    case "value":
      return answerValueDisagrees(q, valueOf(c.expr));
    case "binomial":
      return answerValueDisagrees(q, binomialBetween(c.n, c.p, c.from, c.to));
    case "normal":
      return answerValueDisagrees(q, normalBetween(c.mu, c.sigma, c.from ?? -Infinity, c.to ?? Infinity));
    case "invnormal":
      return answerValueDisagrees(q, inverseNormal(c.mu, c.sigma, c.p));
    case "stat": {
      const v =
        c.measure === "mean"
          ? mean(c.data, c.freq)
          : c.measure === "variance"
            ? variance(c.data, c.freq, c.sample)
            : c.measure === "sd"
              ? Math.sqrt(variance(c.data, c.freq, c.sample))
              : c.y
                ? pmcc(c.data, c.y)
                : NaN;
      return answerValueDisagrees(q, v);
    }
    case "roots": {
      // The x values the answer gives: a set, one number, or the x of each point.
      const listed =
        a.kind === "set" ? a.values.map((v) => valueOf(v)) : a.kind === "number" ? [a.value] : a.kind === "coordinates" ? a.points.map(([x]) => valueOf(x)) : null;
      if (!listed) return "a roots check needs a set, number or coordinates answer";
      const want = rootsIn(c.f, c.range[0], c.range[1], c.degrees);
      const got = listed.sort((p, r) => p - r);
      const tol = (a.kind === "set" || a.kind === "coordinates" ? a.tolerance : a.kind === "number" ? a.tolerance : undefined) ?? 1e-6;
      if (want.length !== got.length) return `there are ${want.length} roots in the range (${want.map((r) => r.toFixed(3)).join(", ")}), the answer lists ${got.length}`;
      const bad = want.find((r, i) => Math.abs(r - got[i]) > Math.max(tol, 1e-6));
      return bad === undefined ? null : `a root is ${bad.toFixed(4)}, not in the answer`;
    }
  }
  return null;
}

function answerValueDisagrees(q: ALevelQuestion, want: number): string | null {
  const a = q.accept;
  if (!Number.isFinite(want)) return "the check's value can't be worked out";
  let got: number;
  if (a.kind === "number") {
    got = a.value;
    const tol = a.tolerance ?? (a.dp !== undefined ? 0.5 * 10 ** -a.dp : a.sf !== undefined ? Math.abs(want) * 5 * 10 ** -a.sf : 1e-9 * Math.max(1, Math.abs(want)));
    return Math.abs(got - want) <= tol + 1e-12 ? null : `the value is ${want}, the answer says ${got}`;
  }
  if (a.kind === "exact") {
    got = valueOf(a.expr);
    return Math.abs(got - want) <= 1e-7 * Math.max(1, Math.abs(want)) ? null : `the value is ${want}, the answer is ${got}`;
  }
  return "a value check needs a number or exact answer";
}

/**
 * Short ways to write a drafts file for scripts/keep-alevel-drafts.ts:
 *
 *   import { q, R, num, ex } from "../../draft-helpers.mjs";   // from scripts/output/drafts/<name>.mjs
 *   export default { "quadratics": [ q("w", "The discriminant", 2, R`Find …`, R`$k = 4$`, num(4)), … ] };
 *
 * q(kind, subtopic, marks, question, answer, accept, more): kind is "w" (warm-up),
 * "p" (practice), "e" (exam-style), "x" (exam-style, kept for exams) or "c" (Challenge,
 * A/A*). `more` adds check, diagram, calculator: true, answerInQuestion: true or
 * alsoTopics: ["<topic id>", …] for a question that joins several topics.
 */
export const R = String.raw;
const SETS = { w: "warm-up", p: "practice", e: "exam", x: "exam", c: "challenge" };
export const q = (kind, subtopic, marks, question, answer, accept, more = {}) => ({
  subtopic, set: SETS[kind], marks, calculator: false, question, answer, accept, ...(kind === "x" ? { examOnly: true } : {}), ...more,
});

// How the answer is marked (lib/alevel/answer.ts Accept).
export const num = (value, more = {}) => ({ kind: "number", value, ...more });
export const ex = (expr, or) => ({ kind: "exact", expr, ...(or ? { or } : {}) });
export const fn = (expr, form) => ({ kind: "expression", expr, ...(form ? { form } : {}) });
export const int = (expr) => ({ kind: "integral", expr });
export const eq = (expr) => ({ kind: "equation", expr });
export const pts = (...points) => ({ kind: "coordinates", points });
export const set = (...values) => ({ kind: "set", values });
export const setOf = (values, more) => ({ kind: "set", values, ...more });
export const vec = (...components) => ({ kind: "vector", components });
export const iv = (...intervals) => ({ kind: "interval", intervals });
export const choice = (any, not) => ({ kind: "choice", any, ...(not ? { not } : {}) });
export const self = { kind: "self" };

// Machine checks (lib/alevel/question.ts MachineCheck), to spread into `more`.
export const value = (expr) => ({ check: { kind: "value", expr } });
export const definite = (f, a, b) => ({ check: { kind: "definite", f, a, b } });
export const derivative = (f) => ({ check: { kind: "derivative", f } });
export const integral = (f) => ({ check: { kind: "integral", f } });
export const gradient = (f, at) => ({ check: { kind: "gradient", f, at } });
export const roots = (f, range, degrees) => ({ check: { kind: "roots", f, range, ...(degrees ? { degrees: true } : {}) } });

/** P(from ≤ X ≤ to) for X ~ B(n, p). */
export const binomial = (n, p, from, to) => ({ check: { kind: "binomial", n, p, from, to } });
/** P(from < X < to) for X ~ N(mu, sigma²); undefined for no bound. */
export const normal = (mu, sigma, from, to) => ({ check: { kind: "normal", mu, sigma, ...(from === undefined ? {} : { from }), ...(to === undefined ? {} : { to }) } });
/** The x with P(X < x) = p. */
export const invnormal = (mu, sigma, p) => ({ check: { kind: "invnormal", mu, sigma, p } });
/** measure: "mean", "sd", "variance" or "pmcc"; more: { freq, y, sample }. */
export const stat = (measure, data, more = {}) => ({ check: { kind: "stat", measure, data, ...more } });

/** Any picture, from its data: pic({ type: "forces", … }). */
export const pic = (diagram) => ({ diagram });
export const graph = (xRange, yRange, curves, more = {}) => ({ diagram: { type: "graph", xRange, yRange, curves, ...more } });

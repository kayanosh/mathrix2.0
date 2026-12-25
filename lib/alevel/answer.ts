/**
 * Marking a typed A-level answer: right in any correct form, wrong otherwise.
 *
 * Every question says how it is marked (`Accept`), so nothing is guessed:
 *   number      – a value, to a precision ("3 s.f.", "2 d.p.") or a tolerance
 *   exact       – an exact value (surds, π, ln, e, fractions); a rounded decimal is not exact
 *   expression  – an expression in x (or t, θ…), compared by value at sample points
 *   integral    – an indefinite integral: + c is required, and it may differ by a constant
 *   equation    – "y = 3x − 2" in any rearrangement ("3x − y − 2 = 0" too)
 *   set         – several values in any order ("x = 30°, 150°")
 *   coordinates – one or more points
 *   vector      – i, j, k form, a bracket or a column
 *   interval    – inequalities or interval notation, as a set of numbers
 *   choice      – a worded answer ("reject H0"), matched by its key words
 *   self        – a proof or explanation: the student compares with the answer and marks it themselves
 *
 * Expressions are read by lib/alevel/expr.ts.
 */
import { evaluate, normaliseMathText, parseMath, valueOf, variablesOf, type Node } from "@/lib/alevel/expr";

/**
 * The form an expression answer must be written in, when the question asks for one:
 *   expanded         – no brackets left to multiply out
 *   factorised       – a product
 *   simplified       – no longer than the simplest form, with a little slack
 *   completed-square – a(x + p)² + q
 *   single-fraction  – one fraction
 *   partial-fractions – a sum of constant/(linear factor)ⁿ terms, plus any polynomial part
 */
export type ExpressionForm = "expanded" | "factorised" | "simplified" | "completed-square" | "single-fraction" | "partial-fractions";

export type Accept =
  | { kind: "number"; value: number; sf?: number; dp?: number; tolerance?: number; units?: string }
  /** `or`: other exact values that are also right, where the question allows more than one route. */
  | { kind: "exact"; expr: string; or?: string[] }
  /**
   * `form`: the answer must also be written expanded (no brackets left to multiply out),
   * factorised (a product), or simplified (no longer than the simplest form, with a little slack).
   */
  | { kind: "expression"; expr: string; form?: ExpressionForm }
  | { kind: "integral"; expr: string }
  | { kind: "equation"; expr: string }
  | { kind: "set"; values: string[]; tolerance?: number; degrees?: boolean }
  | { kind: "coordinates"; points: Array<[string, string]>; tolerance?: number }
  | { kind: "vector"; components: string[]; tolerance?: number }
  /** `discrete`: the variable takes whole values (a critical region), so X < 3 is the same as X ≤ 2. */
  | { kind: "interval"; intervals: Array<[number, number, boolean, boolean]>; discrete?: boolean }
  /** Any one list of words, all present; and none of `not` (so "do not reject H0" isn't "reject H0"). */
  | { kind: "choice"; any: string[][]; not?: string[] }
  | { kind: "self" };

// Spread out, so an answer defined only for larger x (ln(x − 2)) still meets enough of them.
const SAMPLES = [0.37, 1.21, 2.53, 0.83, 1.77, 3.1, 4.63, 6.17, 8.41];
const REL = 1e-6;

function close(a: number, b: number, tol = REL): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
}

/** Symbols typed from a phone or copied from a page, as the marker reads them: "cm²" → "cm^2", "m s⁻¹" → "m s^-1", "−" → "-". */
function typedSymbols(text: string): string {
  return text
    .replace(/[−–]/g, "-")
    .replace(/⁻¹/g, "^-1")
    .replace(/⁻²/g, "^-2")
    .replace(/⁻³/g, "^-3")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3");
}

/** "x = 5", "5 m/s", "£12.50" → "5", "5", "12.50": the value part of a typed answer. */
export function stripPrefix(text: string): string {
  const t = typedSymbols(String(text ?? "").replace(/\$/g, " "));
  // "dy/dx = …", "f'(x) = …", "\dfrac{d^2y}{dx^2} = …", "r = 5": the value is after the last "="
  // (not one in <= or >=).
  const parts = t.split(/(?<![<>!])=(?!=)/);
  return (parts.length > 1 ? parts[parts.length - 1] : t).trim();
}

/** Words after a number that change its value, so they are never dropped as what is being counted. */
const VALUE_WORDS = /^(?:tens?|dozens?|hundreds?|thousands?|millions?|billions?|half|halves|thirds?|quarters?|fifths?|tenths?|squared|cubed|root|sqrt|over|plus|minus|times|divided|point|theta|alpha|beta|lambda|sigma|log|ln|exp|sin|cos|tan|sec|cosec|cot|percent|and|not)$/i;

/** "Line 4", "day 124" → "4", "124"; "23 people", "6 red counters" → "23", "6": the words around a bare count. */
function stripCounted(t: string): string {
  const named = t.match(/^(?:(?:in|on|at|after)\s+)?(?:line|step|day|week|month|year|term|case|stage)\s+(\d+)$/i);
  if (named) return named[1];
  const counted = t.match(/^(\d[\d,]*(?:\.\d+)?)\s+([a-z]{3,}(?:\s+[a-z]{3,}){0,2})$/i);
  return counted && !counted[2].split(/\s+/).some((w) => VALUE_WORDS.test(w)) ? counted[1] : t;
}

/** A number's value part: also drops units after it ("5 m/s", "12 N", "30°") and what it counts ("23 people"). Only for numbers. */
export function stripAnswer(text: string): string {
  let t = stripCounted(stripPrefix(text));
  // Compound units come off a piece at a time: "8 cm^2 s^-1" → "8 cm^2" → "8".
  for (let i = 0; i < 3; i++) {
    const shorter = stripUnit(t);
    if (shorter === t) break;
    t = shorter;
  }
  // "1,200" → "1200".
  return /^-?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(t) ? t.replace(/,/g, "") : t;
}

function stripUnit(t: string): string {
  return t
    // Units written inside the maths: "14 \text{ m s}^{-1}", "3\,\mathrm{N}".
    .replace(/\\(?:text|mathrm)\{[^}]*\}(?:\^\{?-?\d\}?)?/g, " ")
    .replace(/^\s*£\s*/, "")
    .replace(/(?<=[\d)\s])(?<![-+*/^]\s*)\s*(?:m\/s\^?2|m\s*s\^-?[12]|s\^-?[12]|cm\^?3|m\^?3|m\/s|ms-?1|km\/h|kg|g|N\s*m|N|J|W|°\s*C|mm|minutes?|mins?|hours?|hrs?|seconds?|secs?|years?|m|cm|km|s|°|degrees?|rad|radians|units?\^?2?|cm\^?2|m\^?2)\s*$/, "")
    .trim();
}

/** Significant figures written in a plain decimal ("12.35" → 4, "0.0120" → 3), or null. */
function writtenSf(text: string): number | null {
  const t = text.replace(/^[-+]/, "");
  if (!/^\d*\.?\d+$/.test(t)) return null;
  // A whole number's trailing zeros only hold its place: "31600" to 3 s.f. has 3 figures.
  const digits = (t.includes(".") ? t.replace(".", "") : t.replace(/0+$/, "")).replace(/^0+/, "");
  return digits.length || null;
}

/** Significant figures of a typed number. */
function roundSf(x: number, sf: number): number {
  if (x === 0) return 0;
  const p = Math.pow(10, sf - 1 - Math.floor(Math.log10(Math.abs(x))));
  // A nudge so a value ending in 5 rounds up as written (3.225 → 3.23), not down by float error.
  return Math.round(x * p + Math.sign(x) * 1e-9) / p;
}

/**
 * An answer short enough to be a value, not a restated calculation: "27^(-2/3)"
 * isn't an answer to "Evaluate 27^(-2/3)", though its value is right.
 */
function shortEnough(text: string, limit: number): boolean {
  const node = parseMath(text);
  return !!node && sizeOf(node) <= limit;
}

function markNumber(given: string, a: Extract<Accept, { kind: "number" }>): boolean {
  // "2.4 h" is a time. Only here: in an expression, h is a letter ("6 + h").
  if (/^[^a-z]*\d\s*h$/i.test(stripPrefix(given))) return markNumber(stripPrefix(given).replace(/\s*h$/i, ""), a);
  // "1.34%" is 1.34 where a percentage was asked for, and 0.0134 where a probability was.
  const percent = stripPrefix(given).match(/^(-?\d*\.?\d+)\s*(?:\\?%|per ?cent)$/i);
  if (percent) {
    const places = (percent[1].split(".")[1] ?? "").length;
    return markNumber(percent[1], a) || markNumber((Number(percent[1]) / 100).toFixed(places + 2), a);
  }
  if (!shortEnough(stripAnswer(given), 5)) return false;
  // "To 3 s.f." or "to 2 d.p." asks for a decimal. An exact value is right only when it is
  // the true answer itself (√3/6 for 0.2887…), not when it is what was estimated (√6 for
  // a binomial estimate of √6).
  if ((a.sf !== undefined || a.dp !== undefined) && !/^-?\d*\.?\d+$/.test(normaliseMathText(stripAnswer(given)).replace(/\s/g, ""))) {
    return close(valueOf(stripAnswer(given)), a.value, 1e-9);
  }
  const v = valueOf(stripAnswer(given));
  if (!Number.isFinite(v)) return false;
  if (a.tolerance !== undefined) return Math.abs(v - a.value) <= a.tolerance + 1e-12;
  if (a.sf !== undefined) {
    // A decimal with at least the figures asked must be the true value rounded to its own figures:
    // 12.3456 to 3 s.f. accepts 12.3, 12.35 and 12.346, not 12.4.
    const n = writtenSf(stripAnswer(given));
    if (n !== null) return n >= a.sf && close(v, roundSf(a.value, n), 1e-9);
    return close(roundSf(v, a.sf), roundSf(a.value, a.sf), 1e-9);
  }
  if (a.dp !== undefined) return Math.abs(v - a.value) <= 0.5 * Math.pow(10, -a.dp) + 1e-12;
  return close(v, a.value, 1e-9);
}

/** A plain decimal with more digits than an exact value would need: "0.866", "1.414". */
function isRoundedDecimal(text: string): boolean {
  return /^-?\d*\.\d{3,}$/.test(text.replace(/\s/g, ""));
}

function markExact(given: string, a: Extract<Accept, { kind: "exact" }>): boolean {
  return [a.expr, ...(a.or ?? [])].some((expr) => markExactValue(given, expr));
}

function markExactValue(given: string, expr: string): boolean {
  const a = { expr };
  const text = stripAnswer(given);
  const expected = parseMath(a.expr);
  const node = parseMath(text);
  if (!expected || !node || !shortEnough(text, Math.ceil(sizeOf(expected) * 1.5) + 2)) return false;
  // In its simplest exact form: surds simplified, none left in a denominator unless the
  // answer has one, no function the answer doesn't need (cosec 4π/3 isn't −2/√3), and
  // nothing left to multiply out.
  if (!surdsSimplified(node)) return false;
  if (surdInDenominator(node) && !surdInDenominator(expected)) return false;
  const allowed = functionsIn(expected);
  if ([...functionsIn(node)].some((f) => !allowed.has(f))) return false;
  // (π − 2)/8 is as simple as π/8 − 1/4: one fraction is finished too.
  if (isExpanded(expected) && !isExpanded(node) && !isSingleFraction(node) && !isNumberTimesSum(node)) return false;
  // A power of a number left unworked: 27^(-2/3) isn't 1/9 written out.
  if (numberPowers(node) > numberPowers(expected)) return false;
  const v = valueOf(text);
  const want = valueOf(a.expr);
  if (!close(v, want, 1e-9)) return false;
  // A rounded decimal for an irrational value isn't exact.
  if (isRoundedDecimal(text)) {
    const terminates = Number.isFinite(want) && Math.abs(want * 1e6 - Math.round(want * 1e6)) < 1e-6;
    if (!terminates) return false;
  }
  return true;
}

/** Points to sample at for these variables: several sets, each variable a different value. */
function samplePoints(vars: string[]): Record<string, number>[] {
  return SAMPLES.map((_, i) => Object.fromEntries(vars.map((name, j) => [name, SAMPLES[(i + j * 2) % SAMPLES.length] + j * 0.11])));
}

/** Two expressions with the same value at every sample point where the expected one is defined. */
export function sameExpression(given: Node, expected: Node, diffConstant = false, allowNarrower = false): boolean {
  const vars = [...new Set([...variablesOf(given), ...variablesOf(expected)])];
  // The answer must use only the expected answer's variables (a stray letter is a different answer).
  const extra = [...variablesOf(given)].filter((v) => !variablesOf(expected).has(v));
  if (extra.length > 0) return false;
  let checked = 0;
  let offset: number | null = null;
  for (const point of samplePoints(vars)) {
    const want = evaluate(expected, point);
    if (!Number.isFinite(want)) continue;
    const got = evaluate(given, point);
    // An integral written without the modulus (ln(x − 2) for ln|x − 2|) is defined on less: skip there.
    if (!Number.isFinite(got)) {
      if (allowNarrower) continue;
      return false;
    }
    if (diffConstant) {
      const d = got - want;
      if (offset === null) offset = d;
      else if (!close(d, offset, 1e-6)) return false;
    } else if (!close(got, want)) return false;
    checked++;
  }
  return checked >= 3;
}

const isSum = (n: Node) => n.t === "bin" && (n.op === "+" || n.op === "-");

/** No bracket left to multiply out: no sum multiplied, divided by a number, or raised to a whole power. */
export function isExpanded(n: Node): boolean {
  if (n.t === "bin") {
    if ((n.op === "*" || n.op === "/") && (isSum(n.a) || (n.op === "*" && isSum(n.b)))) return false;
    if (n.op === "^" && isSum(n.a) && n.b.t === "num" && Number.isInteger(n.b.v) && n.b.v > 1) return false;
    return isExpanded(n.a) && isExpanded(n.b);
  }
  if (n.t === "neg") return isExpanded(n.a);
  return true;
}

/** A plain number taken out of a finished sum: 36(√3 − 1), ½(π + 2). Not √3(√3 − 1), which still multiplies out to something simpler. */
function isNumberTimesSum(n: Node): boolean {
  const m = unNeg(n);
  if (!(m.t === "bin" && m.op === "*")) return false;
  const plain = (x: Node): boolean => x.t === "num" || (x.t === "neg" && plain(x.a)) || (x.t === "bin" && x.op === "/" && plain(x.a) && plain(x.b));
  return (plain(m.a) && isSum(m.b) && isExpanded(m.b)) || (plain(m.b) && isSum(m.a) && isExpanded(m.a));
}

/** How many parts an expression has: a measure of how simplified it is. */
export function sizeOf(n: Node): number {
  if (n.t === "bin") return 1 + sizeOf(n.a) + sizeOf(n.b);
  if (n.t === "neg" || n.t === "fn") return 1 + sizeOf(n.a);
  return 1;
}

/** Written as a product: (x+1)(x−2), 3(x+2)², −(x−1)(x+4). */
export function isFactorised(n: Node): boolean {
  if (n.t === "neg") return isFactorised(n.a);
  return n.t === "bin" && (n.op === "*" || n.op === "^");
}

const hasVariable = (n: Node) => variablesOf(n).size > 0;

/** The factors of a product that have a variable in them, a power written out: 3x(x − 2)² → x, x − 2, x − 2. */
function variableFactors(n: Node): Node[] {
  if (n.t === "neg") return variableFactors(n.a);
  if (n.t === "bin" && n.op === "*") return [...variableFactors(n.a), ...variableFactors(n.b)];
  if (n.t === "bin" && n.op === "/" && !hasVariable(n.b)) return variableFactors(n.a);
  if (n.t === "bin" && n.op === "^" && n.b.t === "num" && Number.isInteger(n.b.v) && n.b.v > 0) return Array.from({ length: n.b.v }, () => variableFactors(n.a)).flat();
  return hasVariable(n) ? [n] : [];
}

/** A linear factor in one variable with a whole number still to take out: 2x + 4. */
function hasCommonNumber(n: Node): boolean {
  const vars = [...variablesOf(n)];
  if (vars.length !== 1) return false;
  const at = (v: number) => evaluate(n, { [vars[0]]: v });
  const b = at(0);
  const a = at(1) - b;
  if (!Number.isInteger(a) || !Number.isInteger(b) || Math.abs(at(2) - (2 * a + b)) > 1e-9 || b === 0) return false;
  let [p, r] = [Math.abs(a), Math.abs(b)];
  while (r) [p, r] = [r, p % r];
  return p > 1;
}

/** Factorised no less fully than the answer: not 3x(4x² − 25) for 3x(2x − 5)(2x + 5), nor 2(2x + 4)(x − 1) for 4(x + 2)(x − 1). */
function isFactorisedAsFarAs(given: Node, expected: Node): boolean {
  const g = variableFactors(given);
  const e = variableFactors(expected);
  return g.length >= e.length && (!g.some(hasCommonNumber) || e.some(hasCommonNumber));
}

/** The terms of a sum, with their signs folded in: a − b + c → [a, −b, c]. */
function termsOf(n: Node): Node[] {
  if (n.t === "bin" && n.op === "+") return [...termsOf(n.a), ...termsOf(n.b)];
  if (n.t === "bin" && n.op === "-") return [...termsOf(n.a), ...termsOf(n.b).map((t): Node => ({ t: "neg", a: t }))];
  return [n];
}

const unNeg = (n: Node): Node => (n.t === "neg" ? unNeg(n.a) : n);

/** a(x + p)² + q: one squared bracket (times a number) and a number. */
export function isCompletedSquare(n: Node): boolean {
  const terms = termsOf(n).map(unNeg);
  const squares = terms.filter((t) => {
    const sq = t.t === "bin" && t.op === "*" && !hasVariable(t.a) ? t.b : t;
    return sq.t === "bin" && sq.op === "^" && isSum(sq.a) && sq.b.t === "num" && sq.b.v === 2;
  });
  return squares.length === 1 && terms.every((t) => squares.includes(t) || !hasVariable(t));
}

/** One fraction (a quotient, or minus one) with nothing left to cancel: top and bottom share no root. */
export function isSingleFraction(n: Node): boolean {
  const m = unNeg(n);
  if (!(m.t === "bin" && m.op === "/")) return false;
  const top = m.a;
  const bottom = m.b;
  if (!hasVariable(top) || !hasVariable(bottom)) return true;
  // A root of the top where the bottom is also 0: (x − 1)/(x² − 1) cancels.
  let prev = evaluate(top, { x: -20 });
  for (let i = 1; i <= 4000; i++) {
    const x = -20 + i * 0.01;
    const v = evaluate(top, { x });
    if (Number.isFinite(prev) && Number.isFinite(v) && prev * v <= 0) {
      let a = x - 0.01;
      let b = x;
      for (let k = 0; k < 60; k++) {
        const mid = (a + b) / 2;
        if (evaluate(top, { x: a }) * evaluate(top, { x: mid }) <= 0) b = mid;
        else a = mid;
      }
      const r = (a + b) / 2;
      if (Math.abs(evaluate(bottom, { x: r })) < 1e-6) return false;
    }
    prev = v;
  }
  return true;
}

/** A sum of constant/(bracket)ⁿ terms and polynomial terms: no fraction with x on top. */
export function isPartialFractions(n: Node): boolean {
  const terms = termsOf(n).map(unNeg);
  let fractions = 0;
  for (const t of terms) {
    const scaled = t.t === "bin" && t.op === "*" && !hasVariable(t.a) ? t.b : t;
    if (scaled.t === "bin" && scaled.op === "/") {
      if (hasVariable(scaled.a)) return false;
      fractions++;
      continue;
    }
    // A polynomial part: no division by x at all.
    const divides = (m: Node): boolean => (m.t === "bin" ? (m.op === "/" && hasVariable(m.b)) || divides(m.a) || divides(m.b) : m.t === "neg" || m.t === "fn" ? divides(m.a) : false);
    if (divides(scaled)) return false;
  }
  return fractions >= 1;
}

/** Functions used in an expression (sin, arcsin, ln…), not sqrt. */
function functionsIn(n: Node, into = new Set<string>()): Set<string> {
  if (n.t === "fn") {
    if (n.name !== "sqrt" && n.name !== "abs") into.add(n.name);
    functionsIn(n.a, into);
  }
  if (n.t === "bin") {
    functionsIn(n.a, into);
    functionsIn(n.b, into);
  }
  if (n.t === "neg") functionsIn(n.a, into);
  return into;
}

/** How many powers of a plain number an expression has: 27^(-2/3), 3^4. */
function numberPowers(n: Node): number {
  if (n.t === "bin") return (n.op === "^" && n.a.t === "num" && !hasVariable(n.b) ? 1 : 0) + numberPowers(n.a) + numberPowers(n.b);
  if (n.t === "neg" || n.t === "fn") return numberPowers(n.a);
  return 0;
}

/** Every surd simplified: √n with n a whole number having no square factor (√12 → 2√3). */
function surdsSimplified(n: Node): boolean {
  if (n.t === "fn" && n.name === "sqrt") {
    if (n.a.t === "num" && Number.isInteger(n.a.v)) {
      for (let k = 2; k * k <= n.a.v; k++) if (n.a.v % (k * k) === 0) return false;
    }
    return surdsSimplified(n.a);
  }
  if (n.t === "bin") return surdsSimplified(n.a) && surdsSimplified(n.b);
  if (n.t === "neg" || n.t === "fn") return surdsSimplified(n.a);
  return true;
}

/** A surd in a denominator: x/√3, 1/(2 − √3). */
function surdInDenominator(n: Node): boolean {
  const hasSurd = (m: Node): boolean => (m.t === "fn" ? m.name === "sqrt" || hasSurd(m.a) : m.t === "bin" ? hasSurd(m.a) || hasSurd(m.b) || (m.op === "^" && m.b.t !== "num") : m.t === "neg" ? hasSurd(m.a) : false);
  if (n.t === "bin") return (n.op === "/" && hasSurd(n.b)) || surdInDenominator(n.a) || surdInDenominator(n.b);
  if (n.t === "neg" || n.t === "fn") return surdInDenominator(n.a);
  return false;
}

// "+ ..." at the end of a series expansion: the terms asked for are all there.
const AND_SO_ON = /\s*\+\s*(?:\.\.\.|…|\\[lc]dots)\s*$/;

function markExpression(given: string, a: Extract<Accept, { kind: "expression" }>): boolean {
  const g = parseMath(stripAnswer(given).replace(AND_SO_ON, ""));
  const e = parseMath(a.expr);
  if (!g || !e || !sameExpression(g, e)) return false;
  if (a.form === "expanded") return isExpanded(g);
  if (a.form === "factorised") return isFactorised(g) && isFactorisedAsFarAs(g, e);
  if (a.form === "simplified") return sizeOf(g) <= Math.ceil(sizeOf(e) * 1.5) + 1;
  if (a.form === "completed-square") return isCompletedSquare(g);
  if (a.form === "single-fraction") return isSingleFraction(g);
  if (a.form === "partial-fractions") return isPartialFractions(g);
  return true;
}

const CONSTANT_OF_INTEGRATION = /\+\s*(?:c|k|a|constant)\s*$/i;

function markIntegral(given: string, expr: string): boolean {
  const text = stripAnswer(given);
  if (!CONSTANT_OF_INTEGRATION.test(text)) return false;
  const g = parseMath(text.replace(CONSTANT_OF_INTEGRATION, ""));
  const e = parseMath(expr);
  return !!g && !!e && sameExpression(g, e, true, true);
}

/** The y values in [-60, 60] where f(x, y) = 0 for this x: scan for sign changes, then bisect. */
function yRoots(f: Node, x: number): number[] {
  const g = (y: number) => evaluate(f, { x, y });
  const out: number[] = [];
  let py = -60;
  let pv = g(py);
  for (let i = 1; i <= 2400; i++) {
    const y = -60 + i * 0.05;
    const v = g(y);
    if (Number.isFinite(pv) && Number.isFinite(v) && pv * v <= 0 && !(pv === 0 && v === 0)) {
      let a = py;
      let b = y;
      for (let k = 0; k < 60; k++) {
        const m = (a + b) / 2;
        if (g(a) * g(m) <= 0) b = m;
        else a = m;
      }
      const r = (a + b) / 2;
      if (Math.abs(g(r)) < 1e-6 * Math.max(1, Math.abs(g(r + 0.01)) + Math.abs(g(r - 0.01)))) out.push(r);
    }
    py = y;
    pv = v;
  }
  return out.filter((r, i) => i === 0 || Math.abs(r - out[i - 1]) > 1e-4);
}

/** f(x, y) = 0 at this point: zero, or a sign change just around it. */
function onCurve(f: Node, x: number, y: number): boolean {
  const d = 1e-6 * Math.max(1, Math.abs(y));
  const v = evaluate(f, { x, y });
  if (Math.abs(v) < 1e-9) return true;
  const a = evaluate(f, { x, y: y - d });
  const b = evaluate(f, { x, y: y + d });
  return Number.isFinite(a) && Number.isFinite(b) && a * b <= 0;
}

/**
 * The same curve, written any way: "xy = 6" and "y = 6/x". At each sample x,
 * every point of the expected curve lies on the given one and the other way.
 */
function sameCurve(g: Node, e: Node): boolean {
  let points = 0;
  for (const x of [-3.7, -1.3, 0.6, 1.9, 2.8, 4.4]) {
    const want = yRoots(e, x);
    const got = yRoots(g, x);
    if (want.length !== got.length) return false;
    for (const y of want) if (!onCurve(g, x, y)) return false;
    for (const y of got) if (!onCurve(e, x, y)) return false;
    points += want.length;
  }
  return points >= 3;
}

/** "y = 3x - 2" or "3x - y - 2 = 0": the same curve as the expected lhs − rhs = 0. */
function markEquation(given: string, expr: string): boolean {
  const text = String(given ?? "").replace(/\$/g, " ");
  const sides = text.split("=");
  if (sides.length !== 2) return false;
  const g = parseMath(`(${sides[0]})-(${sides[1]})`);
  const e = parseMath(expr);
  if (!g || !e) return false;
  const vars = [...new Set([...variablesOf(g), ...variablesOf(e)])];
  if ([...variablesOf(g)].some((v) => !variablesOf(e).has(v))) return false;
  let ratio: number | null = null;
  let checked = 0;
  let multiple = true;
  for (const point of samplePoints(vars)) {
    const want = evaluate(e, point);
    const got = evaluate(g, point);
    if (!Number.isFinite(want) || !Number.isFinite(got) || Math.abs(want) < 1e-9) continue;
    const r = got / want;
    if (Math.abs(r) < 1e-9 || (ratio !== null && !close(r, ratio, 1e-6))) {
      multiple = false;
      break;
    }
    if (ratio === null) ratio = r;
    checked++;
  }
  if (multiple && checked >= 3) return true;
  // Not a constant multiple: still right if it is the same curve ("xy = 6" for "y = 6/x").
  return vars.includes("y") && vars.every((v) => v === "x" || v === "y") && sameCurve(g, e);
}

/** "x = 30, 150", "30° or 150°", "x=-1 and x = 2": the values listed. */
export function listedValues(text: string): string[] {
  return String(text ?? "")
    .replace(/\$/g, " ")
    .replace(/\\(?:circ)|°/g, "")
    .split(/\s*(?:,|;|\bor\b|\band\b|\n)\s*/i)
    // "x = 30", "θ = 30", "\\theta = 30": the value after the letter.
    .map((part) => part.replace(/^\s*\\?[a-zθαβ]\w*\s*=\s*/i, "").trim())
    .filter(Boolean);
}

function markSet(given: string, a: Extract<Accept, { kind: "set" }>): boolean {
  const got = listedValues(given).map((v) => valueOf(stripAnswer(v)));
  const want = a.values.map((v) => valueOf(v));
  if (got.length !== want.length || got.some((v) => !Number.isFinite(v))) return false;
  const tol = a.tolerance ?? 1e-6;
  const left = [...want];
  for (const g of got) {
    const at = left.findIndex((w) => Math.abs(g - w) <= tol * (a.tolerance === undefined ? Math.max(1, Math.abs(w)) : 1));
    if (at < 0) return false;
    left.splice(at, 1);
  }
  return left.length === 0;
}

/** "(2, -3)" and "(0, 4), (5, -1)": the points written. */
function pointsIn(text: string): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const m of String(text ?? "").replace(/\$/g, " ").matchAll(/\(\s*([^,()]*(?:\([^()]*\))?[^,()]*)\s*,\s*([^()]+(?:\([^()]*\))?[^()]*)\s*\)/g)) {
    out.push([valueOf(m[1]), valueOf(m[2])]);
  }
  return out;
}

function markCoordinates(given: string, a: Extract<Accept, { kind: "coordinates" }>): boolean {
  const got = pointsIn(given);
  const want = a.points.map(([x, y]) => [valueOf(x), valueOf(y)] as [number, number]);
  if (got.length !== want.length) return false;
  const tol = a.tolerance;
  const same = (p: [number, number], q: [number, number]) =>
    tol === undefined ? close(p[0], q[0]) && close(p[1], q[1]) : Math.abs(p[0] - q[0]) <= tol && Math.abs(p[1] - q[1]) <= tol;
  const left = [...want];
  for (const p of got) {
    const at = left.findIndex((q) => same(p, q));
    if (at < 0) return false;
    left.splice(at, 1);
  }
  return true;
}

/** "3i - 2j + k", "(3, -2, 1)", "\begin{pmatrix}3\\-2\end{pmatrix}": the components. */
export function vectorComponents(text: string, size: number): number[] | null {
  let s = String(text ?? "").replace(/\$/g, " ");
  const column = s.match(/\\begin\{pmatrix\}([\s\S]*?)\\end\{pmatrix\}/);
  if (column) {
    const parts = column[1].split(/\\\\/).map((p) => valueOf(p.trim()));
    return parts.length === size && parts.every(Number.isFinite) ? parts : null;
  }
  const bracket = s.match(/^\s*[(<[]\s*([^()]+?)\s*[)>\]]\s*$/);
  // "(2i + j)": i, j, k form in brackets.
  if (bracket && !bracket[1].includes(",")) s = bracket[1];
  else if (bracket) {
    const parts = bracket[1].split(",").map((p) => valueOf(p.trim()));
    return parts.length === size && parts.every(Number.isFinite) ? parts : null;
  }
  // i, j, k form: coefficients of each unit vector.
  s = s.replace(/\\mathbf\{([ijk])\}|\\hat\{([ijk])\}/g, "$1$2").replace(/\s+/g, "");
  const units = ["i", "j", "k"].slice(0, size);
  const coeffs = units.map(() => 0);
  const terms = s.match(/[+-]?[^+-]+/g);
  if (!terms) return null;
  for (const term of terms) {
    const unit = term.match(/([ijk])$/);
    if (!unit) return null;
    const at = units.indexOf(unit[1]);
    if (at < 0) return null;
    let c = term.slice(0, -1).replace(/\*$/, "");
    if (c === "" || c === "+") c = "1";
    if (c === "-") c = "-1";
    const v = valueOf(c);
    if (!Number.isFinite(v)) return null;
    coeffs[at] += v;
  }
  return coeffs;
}

function markVector(given: string, a: Extract<Accept, { kind: "vector" }>): boolean {
  // Units after the vector: "(2i + j) N", "(13i - j) m s^-1".
  const text = stripPrefix(given).replace(/\)\s*[a-z][a-z\s^/-]*(?:\^-?\d)?\s*$/i, ")");
  const got = vectorComponents(text, a.components.length);
  if (!got) return false;
  const want = a.components.map((c) => valueOf(c));
  return want.every((w, i) => (a.tolerance === undefined ? close(got[i], w) : Math.abs(got[i] - w) <= a.tolerance));
}

type Interval = [number, number, boolean, boolean];

/** Split "A or B", "A U B" and "A, B" into parts, but never at a comma inside brackets. */
function splitIntervals(s: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let cur = "";
  const flush = () => {
    if (cur.trim()) parts.push(cur.trim());
    cur = "";
  };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    // An interval opens with ( or [ and closes with ) or ], in any pairing.
    if (c === "(" || c === "[") depth++;
    if (c === ")" || c === "]") depth = Math.max(0, depth - 1);
    if (depth === 0) {
      if (c === ",") {
        flush();
        continue;
      }
      const word = s.slice(i).match(/^\s+(?:or|U)\s+/i);
      if (word) {
        flush();
        i += word[0].length - 1;
        continue;
      }
    }
    cur += c;
  }
  flush();
  return parts;
}

/**
 * "x < -2 or x > 3", "-2 < x <= 3", "x ≥ 1/2", "(-∞, -2) ∪ (3, ∞)": a union of
 * intervals [lo, hi, lo included, hi included]. Null when it can't be read.
 */
export function readIntervals(text: string): Interval[] | null {
  const prepared = String(text ?? "")
    .replace(/\$/g, " ")
    .replace(/\\(?:le|leq|leqslant)\b|≤/g, "<=")
    .replace(/\\(?:ge|geq|geqslant)\b|≥/g, ">=")
    .replace(/\\infty|∞|infinity|inf\b/gi, "INF")
    .replace(/\\cup|∪/g, " U ")
    .replace(/\\text\{\s*or\s*\}/g, " or ")
    .replace(/[−–]/g, "-")
    // Set-builder {x : ...} (plain or with backslashes): keep what is inside.
    .replace(/\\?\{\s*[a-z]\s*:\s*([^{}]*?)\s*\\?\}/gi, "$1");
  // LaTeX inside the bounds (\dfrac{1}{2}, \sqrt{3}) read as plain typing.
  const s = normaliseMathText(prepared).trim();
  const out: Interval[] = [];
  for (const raw of splitIntervals(s)) {
    // "f(x) >= 5", "g(x) < 2": a range, read like "y >= 5".
    const part = raw.trim().replace(/^[a-z]\s*\(\s*[a-z]\s*\)\s*(?=[<>])/i, "y ");
    // |x| < a, |x| <= a, |x| > a, |x| >= a.
    const modulus = part.match(/^(?:abs\(\s*[a-zθ]\s*\)|\|\s*[a-zθ]\s*\|)\s*(<=|>=|<|>)\s*(.+)$/i);
    if (modulus) {
      const v = valueOf(modulus[2]);
      if (!Number.isFinite(v) || v < 0) return null;
      const inc = modulus[1].endsWith("=");
      if (modulus[1].startsWith("<")) out.push([-v, v, inc, inc]);
      else out.push([-Infinity, -v, false, inc], [v, Infinity, inc, false]);
      continue;
    }
    const bracket = part.match(/^([([])\s*(-?INF|[^,]+?)\s*,\s*(-?INF|[^,]+?)\s*([)\]])$/i);
    if (bracket) {
      const lo = /INF/i.test(bracket[2]) ? -Infinity : valueOf(bracket[2]);
      const hi = /INF/i.test(bracket[3]) ? Infinity : valueOf(bracket[3]);
      if (Number.isNaN(lo) || Number.isNaN(hi)) return null;
      out.push([lo, hi, bracket[1] === "[", bracket[4] === "]"]);
      continue;
    }
    // The variable can be any letter: x, k, a, t.
    const between = part.match(/^(.+?)\s*(<=|<)\s*[a-zθ]\s*(<=|<)\s*(.+)$/i);
    if (between) {
      const lo = valueOf(between[1]);
      const hi = valueOf(between[4]);
      if (!Number.isFinite(lo) || !Number.isFinite(hi)) return null;
      out.push([lo, hi, between[2] === "<=", between[3] === "<="]);
      continue;
    }
    // Written from the top down: 11 >= t >= 2.5.
    const down = part.match(/^(.+?)\s*(>=|>)\s*[a-zθ]\s*(>=|>)\s*(.+)$/i);
    if (down) {
      const hi = valueOf(down[1]);
      const lo = valueOf(down[4]);
      if (!Number.isFinite(lo) || !Number.isFinite(hi)) return null;
      out.push([lo, hi, down[3] === ">=", down[2] === ">="]);
      continue;
    }
    const one = part.match(/^[a-zθ]\s*(<=|>=|<|>)\s*(.+)$/i) ?? part.match(/^(.+?)\s*(<=|>=|<|>)\s*[a-zθ]$/i);
    if (one) {
      const flipped = !/^[a-zθ]\s*[<>]/i.test(part);
      let op = flipped ? one[2] : one[1];
      const v = valueOf(flipped ? one[1] : one[2]);
      if (!Number.isFinite(v)) return null;
      if (flipped) op = op.replace("<", "#").replace(">", "<").replace("#", ">");
      if (op.startsWith("<")) out.push([-Infinity, v, false, op === "<="]);
      else out.push([v, Infinity, op === ">=", false]);
      continue;
    }
    return null;
  }
  return out.length ? out : null;
}

function sameIntervals(a: Interval[], b: Interval[]): boolean {
  const key = (i: Interval) => `${i[0]}|${i[1]}|${Number.isFinite(i[0]) ? i[2] : "-"}|${Number.isFinite(i[1]) ? i[3] : "-"}`;
  const norm = (list: Interval[]) =>
    list
      .map((i) => [Number(i[0].toFixed(9)), Number(i[1].toFixed(9)), i[2], i[3]] as Interval)
      .map(key)
      .sort();
  const x = norm(a);
  const y = norm(b);
  return x.length === y.length && x.every((k, i) => k === y[i]);
}

/** The whole numbers from 0 to 1000 in a union of intervals: a count is never negative, so X ≤ 7 is 0 ≤ X ≤ 7. */
function wholeNumbersIn(list: Interval[]): string {
  const inside = (v: number) => list.some(([lo, hi, loInc, hiInc]) => (v > lo || (loInc && v === lo)) && (v < hi || (hiInc && v === hi)));
  const out: number[] = [];
  for (let v = 0; v <= 1000; v++) if (inside(v)) out.push(v);
  return out.join(",");
}

function markInterval(given: string, a: Extract<Accept, { kind: "interval" }>): boolean {
  const got = readIntervals(given);
  if (!got) return false;
  if (a.discrete) return wholeNumbersIn(got) === wholeNumbersIn(a.intervals);
  return sameIntervals(got, a.intervals);
}

function markChoice(given: string, a: Extract<Accept, { kind: "choice" }>): boolean {
  const text = ` ${String(given ?? "").toLowerCase().replace(/[^a-z0-9₀ ]+/g, " ").replace(/\s+/g, " ")} `;
  // None of the words that turn it round ("not", "insufficient"), as whole words.
  if ((a.not ?? []).some((w) => text.includes(` ${w.toLowerCase()} `))) return false;
  // Any one of the accepted wordings, each a list of words that must all appear.
  return a.any.some((words) => words.every((w) => text.includes(` ${w.toLowerCase()} `) || text.includes(w.toLowerCase())));
}

/** Is a typed answer right? */
export function markALevelAnswer(given: string, accept: Accept): boolean {
  if (!String(given ?? "").trim()) return false;
  try {
    switch (accept.kind) {
      case "number":
        return markNumber(given, accept);
      case "exact":
        return markExact(given, accept);
      case "expression":
        return markExpression(given, accept);
      case "integral":
        return markIntegral(given, accept.expr);
      case "equation":
        return markEquation(given, accept.expr);
      case "set":
        return markSet(given, accept);
      case "coordinates":
        return markCoordinates(given, accept);
      case "vector":
        return markVector(given, accept);
      case "interval":
        return markInterval(given, accept);
      case "choice":
        return markChoice(given, accept);
      case "self":
        return false;
    }
  } catch {
    return false;
  }
  return false;
}

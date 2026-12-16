/**
 * Whether a pupil's typed answer matches a sheet's answer. Generous about
 * form, strict about value: "4", "x = 4" and "x=4" all match "$x = 4$"; "£92"
 * matches "£92.00"; "1/2" matches "0.5". When it cannot be sure, it says no,
 * and the pupil can still open the working and mark themselves.
 */
import { mathsAnswersEquivalent } from "./ks2-maths-accuracy";

// Units after a number (spaces are already gone: "13cm"), and degree signs anywhere.
// A one-letter unit (m, g, l, s, h) only at the very end, so "3m + 2" keeps its m.
const UNITS =
  /(?<=[\d)])(?:km\/h|m\/s\^?2|m\/s|g\/cm\^?3|cm\^?[23]|m\^?[23]|cm|mm|km|kg|ml|mph|litres?|metres?|seconds?|minutes?|mins?|hours?|hrs?|degrees?|units?|pupils?|people)(?![a-z])|(?<=[\d)])[mglsh]$|(?<=[\d)])%|°|\^\\?circ|\^°/gi;

/** "1 5/12" or "1\frac{5}{12}" as "17/12": once spaces go, a mixed number would read as 15/12. */
function improper(_: string, sign: string, whole: string, num: string, den: string): string {
  return `${sign}${Number(whole) * Number(den) + Number(num)}/${den}`;
}

// What a pupil's keyboard or phone types for a power: "x²" is "x^2".
const SUPERSCRIPT: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-" };

/** An answer as plain text: no $...$, no \text{}, \frac{a}{b} as a/b, no spaces. */
export function plainAnswer(text: string): string {
  return String(text ?? "")
    .replace(/\$/g, "")
    // Before "\le" is read as ≤: "\left(" starts with "\le" too, and became "<=ft(".
    .replace(/\\left|\\right/g, "")
    // A column vector is typed as a pair: "\begin{pmatrix}7\\-3\end{pmatrix}" is "(7, -3)".
    .replace(/\\begin\{[pb]matrix\}\s*([^\\]+?)\s*\\\\\s*([^\\]+?)\s*\\end\{[pb]matrix\}/g, "($1,$2)")
    .replace(/\\%/g, "%")
    .replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (s) => `^${[...s].map((c) => SUPERSCRIPT[c]).join("")}`)
    .replace(/[−–]/g, "-")
    .replace(/\\pm|\+\/-|\+-/g, "±")
    .replace(/(-?)(\d+)\s*\\[dt]?frac\{(\d+)\}\{(\d+)\}/g, improper)
    .replace(/(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)/g, improper)
    .replace(/\\(?:text|mathrm|textbf)\{([^{}]*)\}/g, "$1")
    // A vector is typed as a plain letter: "\mathbf{a}" is "a", "\overrightarrow{AB}" is "AB".
    .replace(/\\(?:mathbf|boldsymbol|bm|vec|overrightarrow|underline)\{([^{}]*)\}/g, "$1")
    // A root first: "\frac{\sqrt{10}}{2}" has braces inside braces until it is "√(10)".
    .replace(/\\sqrt\{([^{}]*)\}/g, "√($1)")
    .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)")
    .replace(/\\sqrt|sqrt|root/gi, "√")
    .replace(/\\times|×|\\cdot|·/g, "*")
    .replace(/\\div|÷/g, "/")
    .replace(/\\leq?|≤/g, "<=")
    .replace(/\\geq?|≥/g, ">=")
    .replace(/\\pi/g, "π")
    .replace(/\\left|\\right|\\,|\;|\\!|\\quad/g, "")
    .replace(/\^\{([^{}]*)\}/g, "^$1")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

/**
 * Brackets a pupil would not type: "(1)/(2)" as "1/2", "√(3)" as "√3", a
 * bracket round one number or root, and a doubled bracket "((x))" as "(x)".
 * "\frac{1-\sqrt{33}}{2}" reaches here as "((1-√(33)))/(2)", and the pupil's
 * "(1-√33)/2" never matched it.
 */
function simpleFractions(text: string): string {
  let s = text.replace(/\((-?\d+(?:\.\d+)?)\)\/\((\d+(?:\.\d+)?)\)/g, "$1/$2").replace(/√\((\d+)\)/g, "√$1");
  for (let before = ""; before !== s; ) {
    before = s;
    s = s
      .replace(/\(\(([^()]*)\)\)/g, "($1)")
      // One number, root or letter in a bracket: "(2)", "(x)", "(π)".
      .replace(/(?<![\w)])\((√?\d+(?:\.\d+)?|[a-zπ])\)/g, "$1")
      // The top of a fraction that is one product needs no bracket: "(3√5)/5" is "3√5/5".
      .replace(/(?<![\w)])\(([\d.√a-zπ^]+)\)\//g, "$1/");
  }
  return s;
}

/** What follows the last "=", for answers like "x = 4". */
function afterEquals(s: string): string {
  const i = s.lastIndexOf("=");
  return i >= 0 && !/[<>]$/.test(s.slice(0, i)) ? s.slice(i + 1) : s;
}

/**
 * An answer of several parts ("x < 2 or x > 3", "(1, 6) maximum; (3, 2)
 * minimum", "x = 1, -7") as its parts, split at "or", "and", ";" and commas
 * that are not inside brackets or a thousands separator. Read from the raw
 * text, where "or" is still a word of its own.
 */
function answerParts(text: string): string[] {
  const marked = String(text ?? "")
    .replace(/\$/g, " ")
    .replace(/\\[,;!]|\\quad/g, " ")
    .replace(/\\\s/g, " ")
    .replace(/\b(?:or|and)\b|;/gi, "|");
  let depth = 0;
  let out = "";
  for (let i = 0; i < marked.length; i++) {
    const c = marked[i];
    if (c === "(" || c === "[" || c === "{") depth++;
    else if (c === ")" || c === "]" || c === "}") depth = Math.max(0, depth - 1);
    const thousands = c === "," && /\d/.test(marked[i - 1] ?? "") && /^\d{3}(?!\d)/.test(marked.slice(i + 1));
    out += c === "," && depth === 0 && !thousands ? "|" : c;
  }
  return out.split("|").map((p) => p.trim()).filter(Boolean);
}

/**
 * One part of an answer, in a form two ways of writing it share: units and
 * labels ("width", "tiles") gone, "maximum" kept as max, "x =" gone, a plain
 * fraction as its decimal, so "0.5 < x < 3" and "1/2 < x < 3" agree.
 */
function partKey(part: string): string {
  const plain = plainAnswer(part)
    .replace(/maximum|max/g, "#max")
    .replace(/minimum|min/g, "#min")
    .replace(/(?<=\d),(?=\d{3}(?!\d))/g, "")
    .replace(/£/g, "");
  const words = plain.replace(/(?<!#)(?!(?:sin|cos|tan|log)(?![a-z]))[a-z]{3,}/g, "");
  const kept = /[\da-z]/.test(words) ? words : plain;
  return afterEquals(simpleFractions(kept).replace(UNITS, ""))
    .replace(/(?<![\d.√^])(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)(?![\d.])/g, (_, n, d) => String(Number((Number(n) / Number(d)).toFixed(9))))
    .replace(/\d+(?:\.\d+)?/g, (n) => String(Number(n)));
}

/**
 * The value of a number written with surds, π and ± ("-1 ± √10/2"), as every
 * value it stands for. Null when it is not plain arithmetic. A small parser,
 * not eval: nothing a pupil types is ever run.
 */
function valuesOf(text: string): number[] | null {
  const s = text.replace(/π/g, "p");
  if (!/^[\d.+\-*/^()√p±]+$/.test(s)) return null;
  const signs = s.includes("±") ? [1, -1] : [1];
  const values: number[] = [];
  for (const sign of signs) {
    const v = evaluate(s.replace(/±/g, sign > 0 ? "+" : "-"));
    if (v === null || !Number.isFinite(v)) return null;
    values.push(v);
  }
  return values;
}

function evaluate(s: string): number | null {
  let i = 0;
  const peek = () => s[i];
  // sum := term (('+'|'-') term)*
  const sum = (): number | null => {
    let v = term();
    while (v !== null && (peek() === "+" || peek() === "-")) {
      const op = s[i++];
      const r = term();
      if (r === null) return null;
      v = op === "+" ? v + r : v - r;
    }
    return v;
  };
  // term := unary (('*'|'/')? unary)*   (no sign: 2√3 and 3(x) multiply)
  const term = (): number | null => {
    let v = unary();
    while (v !== null && i < s.length && peek() !== "+" && peek() !== "-" && peek() !== ")") {
      const op = peek() === "*" || peek() === "/" ? s[i++] : "*";
      const r = unary();
      if (r === null) return null;
      v = op === "/" ? v / r : v * r;
    }
    return v;
  };
  const unary = (): number | null => {
    if (peek() === "-") {
      i++;
      const v = unary();
      return v === null ? null : -v;
    }
    if (peek() === "+") {
      i++;
      return unary();
    }
    return power();
  };
  const power = (): number | null => {
    const base = atom();
    if (base === null) return null;
    if (peek() === "^") {
      i++;
      const e = unary();
      return e === null ? null : base ** e;
    }
    return base;
  };
  const atom = (): number | null => {
    const c = peek();
    if (c === "(") {
      i++;
      const v = sum();
      if (peek() !== ")") return null;
      i++;
      return v;
    }
    if (c === "√") {
      i++;
      const v = power();
      return v === null || v < 0 ? null : Math.sqrt(v);
    }
    if (c === "p") {
      i++;
      return Math.PI;
    }
    const m = /^\d+(?:\.\d+)?|^\.\d+/.exec(s.slice(i));
    if (!m) return null;
    i += m[0].length;
    return Number(m[0]);
  };
  const v = sum();
  return v !== null && i === s.length ? v : null;
}

/** Every value an answer of numbers stands for ("x = 2 ± √3", "2 + √3 or 2 - √3"), sorted. Null if any part is not a number. */
function valueSet(text: string): number[] | null {
  const all: number[] = [];
  for (const part of answerParts(text)) {
    const values = valuesOf(afterEquals(plainAnswer(part).replace(UNITS, "")));
    if (!values) return null;
    all.push(...values);
  }
  return all.length ? all.sort((x, y) => x - y) : null;
}

const SMALL: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const SCALE: Record<string, number> = { thousand: 1e3, million: 1e6, billion: 1e9 };

/**
 * A number written in words, or null if the text is not one: "four thousand
 * five hundred and sixty-seven" is 4567, "three point seven five" is 3.75.
 */
export function numberFromWords(text: string): number | null {
  const words = String(text ?? "")
    .toLowerCase()
    .replace(/\$|\\text\{|\}/g, " ")
    .replace(/[-,.]/g, " ")
    .split(/\s+/)
    .filter((w) => w && w !== "and");
  if (words.length === 0) return null;
  let sign = 1;
  if (words[0] === "minus" || words[0] === "negative") {
    sign = -1;
    words.shift();
  }
  const point = words.indexOf("point");
  const whole = point >= 0 ? words.slice(0, point) : words;
  const decimals = point >= 0 ? words.slice(point + 1) : [];
  let total = 0;
  let group = 0;
  // "twenty three" is one number; "seven eight" ("seven and eight") is a list, not 15.
  let last: "unit" | "tens" | "other" = "other";
  for (const w of whole) {
    if (w in SMALL) {
      const kind = SMALL[w] >= 20 && SMALL[w] % 10 === 0 ? "tens" : "unit";
      if (last === "unit" || (last === "tens" && kind === "tens")) return null;
      group += SMALL[w];
      last = kind;
      continue;
    }
    last = "other";
    if (w === "hundred") group = (group || 1) * 100;
    else if (w in SCALE) {
      total += (group || 1) * SCALE[w];
      group = 0;
    } else return null;
  }
  if (whole.length === 0 && decimals.length === 0) return null;
  let digits = "";
  for (const w of decimals) {
    if (!(w in SMALL) || SMALL[w] > 9) return null;
    digits += String(SMALL[w]);
  }
  return sign * Number(`${total + group}${digits ? `.${digits}` : ""}`);
}

/** A word answer without the words that do not change it: "the", "a", "line", hyphens. */
function wordKey(text: string): string {
  return String(text ?? "")
    .toLowerCase()
    .replace(/\$|\\text\{|\}/g, " ")
    .replace(/[-_]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !["the", "a", "an", "of", "line"].includes(w))
    .join("");
}

/**
 * Whether two sums are the same terms in another order: "12+4x" and "4x+12",
 * "10ba" and "10ab". Only a flat sum (no brackets, equations or powers below
 * zero), so "2(3x+4)" is never taken for "6x+8": a different form is a
 * different answer when the question asks for one.
 */
function sameTerms(a: string, b: string): boolean {
  const terms = (s: string): string[] | null => {
    if (!/[a-z]/.test(s) || /[()=<>,]|\^-/.test(s) || /\d\*\d/.test(s)) return null;
    const parts = s.replace(/\*/g, "").match(/[+-]?[^+-]+/g);
    if (!parts) return null;
    const out: string[] = [];
    for (const raw of parts) {
      const sign = raw.startsWith("-") ? "-" : "+";
      const body = raw.replace(/^[+-]/, "");
      const m = body.match(/^(\d+(?:\.\d+)?)?((?:[a-z](?:\^\d+)?)*)$/);
      if (!m) return null;
      const coefficient = m[1] && m[1] !== "1" ? String(Number(m[1])) : m[2] ? "" : m[1] ?? "";
      const letters = (m[2].match(/[a-z](?:\^\d+)?/g) ?? []).sort().join("");
      out.push(`${sign}${coefficient}${letters}`);
    }
    return out.sort();
  };
  const x = terms(a);
  const y = terms(b);
  return !!x && !!y && x.length === y.length && x.every((t, i) => t === y[i]);
}

/**
 * A column vector of plain numbers, top first: "$\begin{pmatrix}-5\\-7\end{pmatrix}$ km"
 * is [-5, -7]. Null when the answer is anything more than one vector and its unit.
 */
function columnVector(text: string): number[] | null {
  const raw = String(text ?? "");
  const m = /\\begin\{([pb])matrix\}([\s\S]*?)\\end\{\1matrix\}/.exec(raw);
  if (!m) return null;
  const rest = raw.replace(m[0], "").replace(/\$/g, "").replace(/\\(?:text|mathrm)\{([^{}]*)\}/g, "$1");
  if (!/^[a-z\s.]*$/i.test(rest)) return null;
  const values = m[2].split(/\\\\/).map((part) => valuesOf(simpleFractions(plainAnswer(part))));
  if (values.length < 2 || values.some((v) => !v || v.length !== 1)) return null;
  return values.map((v) => v![0]);
}

/**
 * The numbers of a column vector as a pupil types it on one line: "(7, 7)",
 * "7,7", "7 7", "[6, -3]", "6 -3", "(-5, -7) km". Top number first. "6 - 3"
 * is not read: it could be a sum.
 */
function typedVector(text: string): number[] | null {
  if (/\\begin\{[pb]matrix\}/.test(text)) return columnVector(text);
  const s = String(text ?? "")
    .replace(/\$/g, "")
    .replace(/[−–]/g, "-")
    .trim()
    .replace(/\s*(?:km|cm|mm|m|metres?|units?)\.?$/i, "")
    .replace(/^[([{]\s*/, "")
    .replace(/\s*[)\]}]$/, "");
  const tokens = s.split(/\s*[,;]\s*|\s+/).filter(Boolean);
  if (tokens.length < 2) return null;
  const values = tokens.map((t) => (/^[-+]?[\d./]+$/.test(t) ? valuesOf(simpleFractions(plainAnswer(t))) : null));
  if (values.some((v) => !v || v.length !== 1)) return null;
  return values.map((v) => v![0]);
}

/** A bold vector letter in a sheet's answer: "\mathbf{a}", "\underline{b}". */
const VECTOR_LETTER = /\\(?:mathbf|boldsymbol|bm|vec|underline)\s*\{[a-z]\}/;

type Combination = Map<string, number>;

/**
 * A sum of vectors as how much of each letter it holds: "1/3(b-a)",
 * "1/3b-1/3a", "(b-a)/3" and "-a/3+b/3" are all { a: -1/3, b: 1/3 }. Read
 * left to right as a pupil means it, so "1/3a" is a third of a, not 1 ÷ 3a.
 * Null for anything that is not a number times letters added up.
 */
function linearCombination(text: string): Combination | null {
  const s = text;
  if (!/^[\da-z.+\-*/()]+$/.test(s)) return null;
  let i = 0;
  const peek = () => s[i];
  const constant = (v: Combination) => [...v].every(([k, x]) => k === "" || Math.abs(x) < 1e-12);
  const scale = (v: Combination, k: number): Combination => new Map([...v].map(([key, x]) => [key, x * k]));
  const add = (v: Combination, w: Combination, sign: number): Combination => {
    const out = new Map(v);
    for (const [key, x] of w) out.set(key, (out.get(key) ?? 0) + sign * x);
    return out;
  };
  const sum = (): Combination | null => {
    let v = term();
    while (v && (peek() === "+" || peek() === "-")) {
      const sign = s[i++] === "+" ? 1 : -1;
      const w = term();
      if (!w) return null;
      v = add(v, w, sign);
    }
    return v;
  };
  const term = (): Combination | null => {
    let v = unary();
    while (v && i < s.length && peek() !== "+" && peek() !== "-" && peek() !== ")") {
      const op = peek() === "*" || peek() === "/" ? s[i++] : "*";
      const w = unary();
      if (!w) return null;
      if (op === "/") {
        const d = w.get("") ?? 0;
        if (!constant(w) || d === 0) return null;
        v = scale(v, 1 / d);
      } else if (constant(v)) v = scale(w, v.get("") ?? 0);
      else if (constant(w)) v = scale(v, w.get("") ?? 0);
      else return null;
    }
    return v;
  };
  const unary = (): Combination | null => {
    if (peek() === "-" || peek() === "+") {
      const sign = s[i++] === "-" ? -1 : 1;
      const v = unary();
      return v && scale(v, sign);
    }
    return atom();
  };
  const atom = (): Combination | null => {
    const c = peek();
    if (c === "(") {
      i++;
      const v = sum();
      if (peek() !== ")") return null;
      i++;
      return v;
    }
    if (c && /[a-z]/.test(c)) {
      i++;
      return new Map([[c, 1]]);
    }
    const m = /^\d+(?:\.\d+)?|^\.\d+/.exec(s.slice(i));
    if (!m) return null;
    i += m[0].length;
    return new Map([["", Number(m[0])]]);
  };
  const v = sum();
  return v && i === s.length ? v : null;
}

function sameCombination(x: Combination, y: Combination): boolean {
  const keys = new Set([...x.keys(), ...y.keys()]);
  return [...keys].every((k) => Math.abs((x.get(k) ?? 0) - (y.get(k) ?? 0)) < 1e-9);
}

export function answerMatches(supplied: string, expected: string): boolean {
  const said = simpleFractions(plainAnswer(supplied));
  const want = simpleFractions(plainAnswer(expected));
  if (!said || !want) return false;
  if (said === want) return true;

  const noUnits = (s: string) => s.replace(UNITS, "");
  const a = noUnits(said);
  const b = noUnits(want);
  if (a === b) return true;
  if (afterEquals(a) === afterEquals(b) && afterEquals(b)) return true;

  // A column vector, typed on one line however it is separated: "7 7",
  // "[6, -3]", "(-5, -7) km". The same numbers, top first.
  const wantVector = columnVector(expected);
  const gotVector = wantVector && typedVector(supplied);
  if (wantVector && gotVector) return wantVector.length === gotVector.length && wantVector.every((v, i) => Math.abs(v - gotVector[i]) < 1e-9);

  // A vector in a and b, in any of the forms a mark scheme accepts:
  // "1/3b - 1/3a" and "(b-a)/3" for ⅓(b − a). Only for vectors: in ordinary
  // algebra, expanding is not factorising.
  if (VECTOR_LETTER.test(expected)) {
    const need = linearCombination(afterEquals(want));
    const got = linearCombination(afterEquals(said));
    if (need && got && [...need.keys()].some((k) => k !== "")) return sameCombination(need, got);
  }

  // A number written in words: "four thousand five hundred and sixty-seven"
  // for "Four thousand five hundred sixty-seven". The British "and" is
  // optional, and "and" would otherwise split it into two answers.
  const saidWords = numberFromWords(supplied);
  const wantWords = numberFromWords(expected);
  if (wantWords !== null) return saidWords !== null && Math.abs(saidWords - wantWords) < 1e-9;

  // An answer with ± ("x = -1 ± √10/2"), or one given as the two values it
  // stands for: the same values, however the surds are arranged.
  if (/±/.test(a + b)) {
    const need = valueSet(expected);
    const got = valueSet(supplied);
    if (need && got) return need.length === got.length && need.every((v, i) => Math.abs(v - got[i]) < 1e-9 * Math.max(1, Math.abs(v)));
  }

  // Two or more answers ("x = 6 or x = -1", "x < 2 or x > 3", "(1, 6) maximum;
  // (3, 2) minimum"): the same parts, in any order. Each part keeps its signs
  // and its words, so "x > 2 or x < 3" is not "x < 2 or x > 3".
  const wantParts = answerParts(expected).map(partKey);
  if (wantParts.length > 1) {
    const need = [...wantParts].sort();
    const got = answerParts(supplied).map(partKey).sort();
    return need.length === got.length && need.every((p, i) => p === got[i]);
  }
  // A point typed without its brackets: "2, -5" for "(2, -5)", in that order.
  if (/^\(.*,.*\)$/.test(b) && !/[()]/.test(a) && a.includes(",")) return answerMatches(`(${supplied})`, expected);

  // The same answer once labels and units go: "2n² + 4n + 2" for "2n^2 + 4n + 2 tiles", "0.5 < x < 3" for "1/2 < x < 3".
  const key = partKey(expected);
  if (key && /\d/.test(key) && partKey(supplied) === key) return true;

  // The same terms in another order: "12 + 4x" for "4x + 12", "6q + 2p" for "2p + 6q".
  if (sameTerms(afterEquals(simpleFractions(a)), afterEquals(simpleFractions(b)))) return true;

  // A word answer ("positive" for "Positive correlation"; "reflection in y axis"
  // for "Reflection in the y-axis").
  if (!/\d/.test(a) && !/\d/.test(b)) {
    const said = wordKey(supplied);
    const want = wordKey(expected);
    if (said === want || (said.length >= 4 && want.includes(said))) return true;
  }

  // One value: compare it exactly (fractions, decimals, money).
  const left = afterEquals(a);
  const right = afterEquals(b);
  if (/^[-+]?[\d./£%]+$/.test(right) && /^[-+]?[\d./£%]+$/.test(left)) {
    try {
      return mathsAnswersEquivalent(left, right);
    } catch {
      return false;
    }
  }
  return false;
}

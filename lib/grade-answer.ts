/**
 * Whether a pupil's typed answer matches a sheet's answer. Generous about
 * form, strict about value: "4", "x = 4" and "x=4" all match "$x = 4$"; "£92"
 * matches "£92.00"; "1/2" matches "0.5". When it cannot be sure, it says no,
 * and the pupil can still open the working and mark themselves.
 */
import { mathsAnswersEquivalent } from "./ks2-maths-accuracy";

// Units after a number or π (spaces are already gone: "13cm", "9πcm^2"), and degree signs anywhere.
// A one-letter unit (m, g, l, s, h) only at the very end, so "3m + 2" keeps its m.
const UNITS =
  /(?<=[\d)π])(?:km\/h|km\/min|m\/min|m\/s\^?2|m\/s|g\/cm\^?3|kg\/m\^?3|n\/m\^?2|n\/cm\^?2|kpa|pa|cm\^?[23]|m\^?[23]|cm|mm|km|kg|ml|mph|litres?|metres?|seconds?|minutes?|mins?|hours?|hrs?|degrees?|units?|pupils?|people)(?![a-z])|(?<=[\d)π])[mglsh]$|(?<=[\d)])%|(?:°|\^\\?circ)[cf](?![a-z])|°|\^\\?circ|\^°/gi;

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
    .replace(/\\([{}])/g, "$1")
    .replace(/\{:\}/g, ":")
    .replace(/\\degree/g, "°")
    // Before "\le" is read as ≤: "\left(" starts with "\le" too, and became "<=ft(".
    .replace(/\\left|\\right/g, "")
    // A column vector is typed as a pair: "\begin{pmatrix}7\\-3\end{pmatrix}" is "(7, -3)".
    .replace(/\\begin\{[pb]matrix\}\s*([^\\]+?)\s*\\\\\s*([^\\]+?)\s*\\end\{[pb]matrix\}/g, "($1,$2)")
    .replace(/\\%/g, "%")
    .replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (s) => `^${[...s].map((c) => SUPERSCRIPT[c]).join("")}`)
    .replace(/[−–]/g, "-")
    // An ordinal as a word: "3rd quadrant" for "Third quadrant".
    .replace(/\b1st\b/gi, "first").replace(/\b2nd\b/gi, "second").replace(/\b3rd\b/gi, "third").replace(/\b4th\b/gi, "fourth")
    // Fractions as one character: "½b − a".
    .replace(/½/g, "(1/2)")
    .replace(/¼/g, "(1/4)")
    .replace(/¾/g, "(3/4)")
    .replace(/\\pm|\+\/-|\+-/g, "±")
    .replace(/(-?)(\d+)\s*\\[dt]?frac\{(\d+)\}\{(\d+)\}/g, improper)
    .replace(/(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)/g, improper)
    .replace(/\\(?:text|mathrm|textbf)\{([^{}]*)\}/g, "$1")
    // A vector is typed as a plain letter: "\mathbf{a}" is "a", "\overrightarrow{AB}" is "AB".
    .replace(/\\(?:mathbf|boldsymbol|bm|vec|overrightarrow|underline)\{([^{}]*)\}/g, "$1")
    // A root first: "\frac{\sqrt{10}}{2}" has braces inside braces until it is "√(10)".
    .replace(/\\sqrt\{([^{}]*)\}/g, "√($1)")
    .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)")
    // A root round a fraction, now the fraction is read: "\sqrt{\frac{A}{\pi}}" is "√((A)/(π))".
    .replace(/\\sqrt\{([^{}]*)\}/g, "√($1)")
    .replace(/\\sqrt|sqrt|root/gi, "√")
    .replace(/\\times|×|\\cdot|·/g, "*")
    .replace(/\\div|÷/g, "/")
    .replace(/\\leq?|≤/g, "<=")
    .replace(/\\geq?|≥/g, ">=")
    .replace(/\\pi/g, "π")
    // π typed as letters: "9pi", "7pi/2", "6 pi".
    .replace(/(?<![a-z\\])pi(?![a-z])/gi, "π")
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
  if (i < 0 || /[<>]$/.test(s.slice(0, i))) return s;
  // Only when what comes before is a name ("x", "pq", "f^-1(x)", "dy/dx", a
  // label): "8x+6y=100" is an equation, not "100", and "x=-3orx=3" is not "3".
  return EQUATION_NAME.test(s.slice(0, i)) ? s.slice(i + 1) : s;
}

// Letters with no numbers ("x", "pq", "x+y" when the question asks for x + y), an inverse or function, or dy/dx.
const EQUATION_NAME = /^(?:[a-zθ+\-*/()]*|[a-z]+(?:\^?-1)?\([a-z]\)|dy\/dx)$/;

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
    .replace(/\b(?:or|and)\b|;/gi, "|")
    .replace(/\s+by\s+(?=\s*[(\d])/gi, "|")
    .replace(/(?:^|\s)\(\s*[a-h]\s*\)(?=\s)/gi, "|");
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
    // Not inside another word: the "min" of "minute" became a marker and "3 students per minute" no longer read as 3.
    .replace(/maximum|max(?![a-z])/g, "#max")
    .replace(/minimum|min(?![a-z])/g, "#min")
    .replace(/(?<=\d),(?=\d{3}(?!\d))/g, "")
    .replace(/£/g, "");
  const words = plain.replace(/(?<!#)(?!(?:sin|cos|tan|log)(?![a-z]))[a-z]{3,}/g, "");
  const kept = /[\da-z]/.test(words) ? words : plain;
  return afterEquals(simpleFractions(kept).replace(UNITS, "").replace(/^:/, "").replace(/^\(([^()]*)\)$/, "$1"))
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
    // "3rd quadrant" for "Third quadrant".
    .replace(/\b1st\b/g, "first").replace(/\b2nd\b/g, "second").replace(/\b3rd\b/g, "third").replace(/\b4th\b/g, "fourth")
    .replace(/\$|\\text\{|\}/g, " ")
    .replace(/[-_]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    // "a" is a word to drop only before another word: last, it is a label ("Group A"), and
    // dropping it made "Group A" match "Group B".
    .filter((w, i, all) => !["the", "an", "of", "line"].includes(w) && !(w === "a" && i < all.length - 1))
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

/**
 * The part of an answer that gives a reason, not a value: "corresponding
 * angles are equal", "angle in a semicircle", "co-interior angles add to 180°".
 * A box takes the value; a pupil who types the number alone has answered it.
 */
function isReason(part: string): boolean {
  const words = String(part ?? "")
    .replace(/\$[^$]*\$/g, " ")
    .replace(/\\text\{([^{}]*)\}/g, "$1");
  return !/=/.test(words) && (words.match(/[a-z]{2,}/gi) ?? []).length >= 3;
}

/** The names of the angle rules a reason gives, to catch a reason that names the wrong one. */
const ANGLE_RULES = /corresponding|alternate|cointerior|allied|vertically|semicircle|tangent|cyclic|segment|centre|bisect/g;

/**
 * A transformation in a form two ways of saying it share: "reflect in the
 * line x = 0", "reflection, y-axis" and "Reflection in the $y$-axis" are all
 * "reflectionyaxis".
 */
function transformationWords(text: string): string {
  return wordKey(
    String(text ?? "")
      .replace(/\$/g, " ")
      .replace(/\b(?:the\s+)?(?:line\s+)?x\s*=\s*0(?![\d.])/gi, " y-axis ")
      .replace(/\b(?:the\s+)?(?:line\s+)?y\s*=\s*0(?![\d.])/gi, " x-axis ")
      .replace(/\breflect(?:ed|s)?\b/gi, "reflection")
      .replace(/\brotate(?:d|s)?\b/gi, "rotation")
      .replace(/\btranslate(?:d|s)?\b/gi, "translation")
      .replace(/\benlarge(?:d|s)?\b/gi, "enlargement")
      .replace(/[,.;:]/g, " ")
      .replace(/\bin\b/gi, " "),
  );
}

/**
 * The same transformation: the same kind, and the same lines, numbers and
 * directions in the same order ("reflect in x = 2" for "Reflection in the line
 * $x=2$", "rotation 90° clockwise about (0, 0)"), whatever the little words.
 */
function sameTransformation(supplied: string, expected: string): boolean {
  // Not by the words alone: they lose a minus sign, and "x = -2" read as "x = 2".
  const words = (t: string) => transformationWords(t);
  const kind = (t: string) => /^(reflection|rotation|translation|enlargement)/.exec(words(t))?.[1] ?? null;
  if (!kind(supplied) || kind(supplied) !== kind(expected)) return false;
  // What pins it down: lines ("x=2", "y=-x"), numbers, axes and turning directions, in order.
  const facts = (t: string) =>
    (plainAnswer(
      String(t ?? "")
        // "y axis" and "yaxis" for the y-axis.
        .replace(/\b([xy])\s*-?\s*axis\b/gi, "$1-axis")
        .replace(/\b(?:the\s+)?(?:line\s+)?x\s*=\s*0(?![\d.])/gi, " y-axis ")
        .replace(/\b(?:the\s+)?(?:line\s+)?y\s*=\s*0(?![\d.])/gi, " x-axis "),
    )
      .replace(/anti-?clockwise/g, "#acw")
      .replace(/clockwise/g, "#cw")
      .match(/[xy]=-?[\dxy.\/]+|[xy]-axis|#a?cw|-?\d+(?:\.\d+)?(?:\/\d+)?/g) ?? []);
  const got = facts(supplied);
  const want = facts(expected);
  return got.length === want.length && got.every((f, i) => f === want[i]);
}

/**
 * The surds and π a value is written with ("√3,π"), so that a value is only
 * taken for another written with the same ones: "12 + 6π" for "6π + 12", but
 * not "√72" for "6√2" (not simplified) or "28.27" for "9π" (not exact).
 */
function exactAtoms(s: string): string {
  const roots = [...new Set([...s.matchAll(/√\(?(\d+)/g)].map((m) => m[1]))].sort();
  return [...roots.map((r) => `√${r}`), ...(s.includes("π") ? ["π"] : [])].join(",");
}

/** A label after the maths of an answer: "$18a + 11b$ beads", "$-1$ °C", "$(4x+3)$ metres". Without it, or null. */
function withoutTrailingLabel(text: string): string | null {
  const m = /^([\s\S]*\$)\s*[a-zA-Z°\/²³^ ]+$/.exec(String(text ?? "").trim());
  return m && /\$[^$]+\$/.test(m[1]) ? m[1] : null;
}

/**
 * A product of brackets as its factors in a fixed order, so "(x+3)(x+2)" and
 * "(x+2)(x+3)" agree: "4(x-3)(x+3)" is "4|(-3+x)|(3+x)". Null for anything
 * that is not a number times brackets.
 */
function factorKey(plain: string): string | null {
  const m = /^(-?\d*(?:\.\d+)?)((?:\([^()]+\)(?:\^\d)?)+)$/.exec(plain);
  if (!m) return null;
  const factors = [...m[2].matchAll(/\(([^()]+)\)(\^\d)?/g)].map(([, inside, power]) => {
    const terms = inside.match(/[+-]?[^+-]+/g)?.map((t) => (/^[+-]/.test(t) ? t : `+${t}`)).sort() ?? [];
    return `(${terms.join("")})${power ?? ""}`;
  });
  return [m[1] || "1", ...factors.sort()].join("|");
}

/**
 * Whether two equations of a line say the same thing. With a subject
 * ("y = -3/2x + 7/2") the other must have the same subject and the same right
 * side however written ("y = (7 - 3x)/2", "y = 3.5 - 1.5x"): a question that
 * asks for y = mx + c wants that form. In another form ("5x + 12y = 169") any
 * equivalent equation will do, scaled ("4x - 3y = 50" for "8x - 6y = 100") or
 * with y the subject. Null when either is not the equation of a line.
 */
function sameLine(said: string, want: string): boolean | null {
  const sides = (s: string) => {
    const parts = s.split("=");
    if (parts.length !== 2 || /[<>]/.test(s)) return null;
    const [l, r] = parts.map((p) => linearCombination(p));
    return l && r ? { lhs: parts[0], l, r } : null;
  };
  const x = sides(said);
  const y = sides(want);
  if (!x || !y) return null;
  const lettered = (m: Combination) => [...m].some(([k, v]) => k !== "" && Math.abs(v) > 1e-12);
  if (!lettered(y.l) && !lettered(y.r)) return null;
  const subject = (lhs: string) => (/^[a-z]$/.test(lhs) ? lhs : null);
  if (subject(y.lhs)) return subject(x.lhs) === subject(y.lhs) && sameCombination(x.r, y.r);
  // L − R for each, then the same up to a non-zero multiple.
  const diff = (e: { l: Combination; r: Combination }) => {
    const out = new Map(e.l);
    for (const [k, v] of e.r) out.set(k, (out.get(k) ?? 0) - v);
    return out;
  };
  const p = diff(x);
  const q = diff(y);
  const keys = [...new Set([...p.keys(), ...q.keys()])];
  const pivot = keys.find((k) => Math.abs(q.get(k) ?? 0) > 1e-12);
  if (!pivot) return null;
  const ratio = (p.get(pivot) ?? 0) / q.get(pivot)!;
  if (Math.abs(ratio) < 1e-12) return false;
  return keys.every((k) => Math.abs((p.get(k) ?? 0) - ratio * (q.get(k) ?? 0)) < 1e-9);
}

/** A time of day as minutes after midnight: "15:25", "3:25 pm", "1525", "7.40am", "9:36". Null if it is not one. */
function timeOfDay(text: string): number | null {
  const t = String(text ?? "").replace(/\$|\\text\{([^{}]*)\}/g, "$1").replace(/\{:\}/g, ":").trim().toLowerCase();
  let m = /^(\d{1,2})[:.](\d{2})\s*(a\.?m\.?|p\.?m\.?)?$/.exec(t) ?? /^(\d{1,2})\s*(a\.?m\.?|p\.?m\.?)$/.exec(t);
  if (m) {
    const [h, min, half] = m.length === 4 ? [Number(m[1]), Number(m[2]), m[3]] : [Number(m[1]), 0, m[2]];
    if (min > 59) return null;
    if (half) {
      if (h < 1 || h > 12) return null;
      return ((h % 12) + (half.startsWith("p") ? 12 : 0)) * 60 + min;
    }
    return h < 24 ? h * 60 + min : null;
  }
  m = /^(\d{2})(\d{2})(?:\s*(?:hours|hrs|h))?$/.exec(t);
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** A length of time in minutes: "1 hour 35 minutes", "1h 35m", "95 minutes", "1 hr". Null if it is not one. */
function duration(text: string, hoursAndMinutes = false): number | null {
  const t = String(text ?? "").replace(/\$|\\text\{([^{}]*)\}/g, "$1").trim().toLowerCase();
  if (hoursAndMinutes) {
    const clock = /^(\d+):(\d{2})$/.exec(t);
    if (clock && Number(clock[2]) < 60) return Number(clock[1]) * 60 + Number(clock[2]);
  }
  const m = /^(?:(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b\s*(?:and\s*)?)?(?:(\d+(?:\.\d+)?)\s*(?:minutes?|mins?|m)\b)?$/.exec(t);
  if (!m || (m[1] === undefined && m[2] === undefined)) return null;
  return Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0);
}

/** A product of primes as its factors with their powers: "2 × 3^2", "3^2 × 2" and "2 × 3 × 3" are all "2^1,3^2". Null otherwise. */
function primeFactors(plain: string): string | null {
  const terms = plain.split("*");
  if (terms.length < 2 && !/\^/.test(plain)) return null;
  const counts = new Map<number, number>();
  for (const term of terms) {
    const m = /^(\d+)(?:\^(\d+))?$/.exec(term);
    if (!m) return null;
    const p = Number(m[1]);
    if (p < 2 || [...Array(Math.floor(Math.sqrt(p)) - 1).keys()].some((k) => p % (k + 2) === 0)) return null;
    counts.set(p, (counts.get(p) ?? 0) + Number(m[2] ?? 1));
  }
  return [...counts].sort((a, b) => a[0] - b[0]).map(([p, k]) => `${p}^${k}`).join(",");
}

/** Fractions a pupil may write in words. */
const FRACTION_WORDS: Record<string, string> = {
  half: "1/2", third: "1/3", quarter: "1/4", "two thirds": "2/3", "three quarters": "3/4", fifth: "1/5",
};

/** The two opposite words of a change: an answer of one is wrong with the other. */
/** Which currency an answer is in, from its sign or name ("€36", "36 euros"); "$" is not read, as it also marks maths. */
function currencyOf(text: string): string | null {
  const t = String(text ?? "");
  if (/€|\beuros?\b/i.test(t)) return "EUR";
  if (/¥|\byen\b/i.test(t)) return "JPY";
  if (/£|\bpounds?\b/i.test(t)) return "GBP";
  // "$18" with no closing "$" is dollars, not maths: "$18$" would be.
  if (/\bdollars?\b|US\$/i.test(t) || /^\s*\$\s*\d[\d.,]*\s*$/.test(t)) return "USD";
  return null;
}
const CURRENCY_MARKS = /[£€¥]|US\$|\b(?:pounds?|euros?|yen|dollars?)\b/gi;

/** An amount in pence, from "35p", "£0.35" or "0.35"; a whole number alone is pence only when `bare` says so. */
function pence(text: string, bare: boolean): number | null {
  const t = String(text ?? "").replace(/\$/g, "").replace(/(?<=\d),(?=\d{3})/g, "").trim();
  const p = /^(\d+(?:\.\d+)?)\s*p(?:ence)?$/i.exec(t);
  if (p) return Number(p[1]);
  const pounds = /^£\s*(\d+(?:\.\d+)?)$/.exec(t) ?? /^(\d*\.\d+)$/.exec(t);
  if (pounds) return Math.round(Number(pounds[1]) * 100 * 1e6) / 1e6;
  if (bare && /^\d+$/.test(t)) return Number(t);
  return null;
}

// Units of measure, each as a multiple of one base unit of its kind, so an
// answer in another unit can be compared: "3600 m" for 3.6 km, "20 N/m²" for 20 Pa.
const MEASURES: [string, number, RegExp][] = [
  ["length", 0.001, /^(?:mm|millimetres?)$/], ["length", 0.01, /^(?:cm|centimetres?)$/], ["length", 1, /^(?:m|metres?)$/], ["length", 1000, /^(?:km|kilometres?)$/],
  ["mass", 0.001, /^(?:mg)$/], ["mass", 1, /^(?:g|grams?)$/], ["mass", 1000, /^(?:kg|kilograms?)$/], ["mass", 1e6, /^(?:t|tonnes?)$/],
  ["area", 1e-6, /^mm\^?2$/], ["area", 1e-4, /^cm\^?2$/], ["area", 1, /^m\^?2$/], ["area", 1e6, /^km\^?2$/],
  ["volume", 1, /^(?:ml|cm\^?3)$/], ["volume", 1000, /^(?:l|litres?)$/], ["volume", 1e6, /^m\^?3$/],
  ["time", 1, /^(?:s|secs?|seconds?)$/], ["time", 60, /^(?:mins?|minutes?)$/], ["time", 3600, /^(?:h|hrs?|hours?)$/],
  ["pressure", 1, /^(?:pa|n\/m\^?2)$/], ["pressure", 1000, /^kpa$/], ["pressure", 1e4, /^n\/cm\^?2$/],
  ["density", 1000, /^g\/cm\^?3$/], ["density", 1, /^kg\/m\^?3$/],
  ["speed", 1, /^(?:m\/s)$/], ["speed", 1 / 3.6, /^(?:km\/h|kph|kmh)$/],
  ["force", 1, /^(?:n|newtons?)$/], ["force", 1000, /^kn$/],
];

/** A single amount with a unit, as its kind and its size in the base unit: "3.6 km" is length 3600. */
function measure(text: string): { kind: string; value: number } | null {
  const m = /^(-?\d+(?:\.\d+)?)([a-z][a-z/^\d]*)$/.exec(plainAnswer(text).replace(/(?<=\d),(?=\d{3})/g, ""));
  if (!m) return null;
  const unit = MEASURES.find(([, , re]) => re.test(m[2]));
  return unit ? { kind: unit[0], value: Number(m[1]) * unit[1] } : null;
}

/** A probability's value from "2/5", "0.4" or "40%"; null for anything else. */
function probabilityValue(text: string): number | null {
  const t = plainAnswer(text).replace(/^\((\d+)\)\/\((\d+)\)$/, "$1/$2");
  const percent = /^(\d*\.?\d+)%$/.exec(t);
  if (percent) return Number(percent[1]) / 100;
  const fraction = /^(\d+)\/(\d+)$/.exec(t);
  if (fraction) return Number(fraction[2]) === 0 ? null : Number(fraction[1]) / Number(fraction[2]);
  return /^\d*\.?\d+$/.test(t) ? Number(t) : null;
}

/** The question names the form it wants ("as a fraction", "in its simplest form"): then only that form will do. */
const FORM_ASKED = /\b(?:as|in) (?:a |an )?(?:fraction|decimal|percentage)\b|simplest form/i;

function sameProbability(supplied: string, expected: string, question: string): boolean {
  if (!/probabilit|relative frequency|\bP\s*\(/i.test(question) || FORM_ASKED.test(question)) return false;
  const want = probabilityValue(expected);
  if (want === null || want < 0 || want > 1) return false;
  const got = probabilityValue(supplied);
  if (got !== null && Math.abs(got - want) < 1e-12) return true;
  // A decimal that does not end: to 3 significant figures or more, rounded or cut short.
  // A percentage the same way: "22.2%" is 0.222.
  const percent = /^(\d{1,2})\.(\d+)\s*%$/.exec(supplied.trim());
  const asDecimal = percent ? `0.${percent[1].padStart(2, "0")}${percent[2]}` : supplied.trim();
  const decimal = /^0?\.(\d+)$/.exec(asDecimal);
  if (decimal) {
    const places = decimal[1].length;
    const figures = decimal[1].replace(/^0+/, "").length;
    const scale = 10 ** places;
    const typed = Number(`0.${decimal[1]}`);
    if (figures >= 3 && (Math.abs(Math.round(want * scale) / scale - typed) < 1e-12 || Math.abs(Math.floor(want * scale + 1e-9) / scale - typed) < 1e-12)) return true;
  }
  // A recurring decimal: "0.2 recurring", "0.27...", "0.1 6 rec" with the last digit or digits repeating.
  const recurring = /^0?\.(\d+)\s*(?:recurring|rec|r|\.{3}|…)$/i.exec(supplied.trim());
  if (recurring) {
    const digits = recurring[1];
    for (let k = 1; k <= Math.min(3, digits.length); k++) {
      const head = digits.slice(0, digits.length - k);
      const cycle = digits.slice(digits.length - k);
      if (Math.abs(Number(`0.${head}${cycle.repeat(Math.ceil(16 / k))}`.slice(0, 18)) - want) < 1e-12) return true;
    }
  }
  return false;
}

const OPPOSITES: [RegExp, RegExp][] = [
  [/\bincrease/i, /\bdecrease/i],
  [/\bprofit/i, /\bloss/i],
];

/**
 * A recurring decimal's digits, as many as asked for: "0.\overline{45}" is
 * "0.454545…", "0.1\dot{6}" is "0.1666…". Null for anything else.
 */
function recurringDigits(text: string, places = 12): string | null {
  const t = String(text ?? "").replace(/\$/g, "").replace(/\s+/g, "");
  const m = /^(-?\d*)\.(\d*)(?:\\overline\{(\d+)\}|\\dot\{?(\d)\}?(?:(\d*)\\dot\{?(\d)\}?)?)$/.exec(t);
  if (!m) return null;
  const repeat = m[3] ?? (m[4] !== undefined ? `${m[4]}${m[5] ?? ""}${m[6] ?? ""}` : "");
  if (!repeat) return null;
  let decimals = m[2];
  while (decimals.length < places) decimals += repeat;
  return `${m[1] || "0"}.${decimals.slice(0, places)}`;
}

/**
 * A recurring decimal as a pupil types it, made long enough to compare:
 * "0.(45)", "0.45 recurring", "0.4545...", "0.454545". The digits typed
 * must show the repeat at least once over. Null when it is not one.
 */
function typedRecurring(text: string, want: string): boolean | null {
  const t = String(text ?? "").trim().toLowerCase();
  const bracket = /^(-?\d*)\.(\d*)\((\d+)\)$/.exec(t.replace(/\s+/g, ""));
  if (bracket) return recurringDigits(`${bracket[1]}.${bracket[2]}\\overline{${bracket[3]}}`) === want;
  const plain = /^(-?\d*\.\d+)\s*(?:recurring|rec|r|\.{3}|…)?$/.exec(t);
  if (!plain) return null;
  const digits = plain[1].replace(/^\./, "0.");
  // Typed digits are the start of the recurring decimal, with a sign that it recurs
  // ("recurring", "...") or at least six decimal places: "0.4545" alone is not 0.4545… .
  const marked = digits !== t.replace(/\s+/g, "");
  return (marked || digits.split(".")[1].length >= 6) && want.startsWith(digits) && digits.split(".")[1].length >= 2;
}

export function answerMatches(supplied: string, expected: string, question?: string): boolean {
  const said = simpleFractions(plainAnswer(supplied));
  const want = simpleFractions(plainAnswer(expected));
  if (!said || !want) return false;

  // A transformation is compared as one, and only as one: read as an equation,
  // "Reflection in the line x=2" was "… = 2", and "2", "x = 2" and
  // "reflection in y = 2" were all taken for it.
  if (/^(?:reflection|rotation|translation|enlargement)/.test(transformationWords(expected))) return sameTransformation(supplied, expected);

  // A probability, when the question asks for no particular form, is right as a
  // fraction, a decimal or a percentage ("40%" for 2/5, "1/4" for 25%), and one
  // that does not end as a decimal to 3 significant figures or a recurring
  // decimal ("0.222" or "0.2 recurring" for 2/9).
  if (question && sameProbability(supplied, expected, question)) return true;

  // The opposite change: "12.5% decrease" is not "12.5% increase".
  for (const [one, other] of OPPOSITES) {
    if ((one.test(expected) && other.test(supplied) && !one.test(supplied)) || (other.test(expected) && one.test(supplied) && !other.test(supplied))) return false;
  }
  if (said === want) return true;

  // An exchange rate written as "£1 = $1.25": the rate alone is the answer.
  const rate = /^\s*\$?£\s*1\s*\$?\s*=\s*(.+)$/.exec(expected);
  if (rate && answerMatches(supplied.replace(/^\s*£\s*1\s*=\s*/, ""), rate[1])) return true;

  // "Yes" or "No" with the reason after it: "Yes, it is biased" for Yes.
  const yesNo = /^\s*(yes|no)\s*\.?\s*$/i.exec(expected);
  if (yesNo) {
    const said = /^\s*(yes|no)\b/i.exec(supplied);
    return !!said && said[1].toLowerCase() === yesNo[1].toLowerCase();
  }

  // A profit or a loss must say which: "£100" alone is not "£100 loss";
  // "-£100" is, and "a loss of £100".
  const direction = /\b(profit|loss)\b/i.exec(expected);
  if (direction && /\d/.test(expected)) {
    const amount = (t: string) => t.replace(/\b(?:a|an|of|the|for|fairground|expected)\b|\b(?:profit|loss)\b|[-−]/gi, " ").replace(/\s+/g, " ").trim();
    const negative = /^\s*[-−]/.test(supplied);
    const named = /\b(profit|loss)\b/i.exec(supplied)?.[1].toLowerCase();
    const want = direction[1].toLowerCase();
    if ((named && named !== want) || (!named && !(negative && want === "loss"))) return false;
    if (negative && want !== "loss") return false;
    return answerMatches(amount(supplied), amount(expected));
  }

  // Money in another currency is wrong ("£36" for €36); in the same one, or
  // with no sign, the sign or name can go: "36", "36 euros" for €36.
  const wantCurrency = currencyOf(expected);
  const gotCurrency = currencyOf(supplied);
  if (wantCurrency && gotCurrency && wantCurrency !== gotCurrency) return false;
  if ((wantCurrency && wantCurrency !== "GBP") || (gotCurrency && gotCurrency !== "GBP")) {
    // A lone "$" before an amount ("$18") goes too, or the comparison would never end.
    const bare = (t: string) => t.replace(CURRENCY_MARKS, " ").replace(/^\s*\$(?=\s*\d[\d.,]*\s*$)/, " ").replace(/\s+/g, " ").trim();
    if (/^\$?[\d.,\s]+\$?$/.test(bare(expected)) && /^[\d.,\s]+$/.test(bare(supplied))) return answerMatches(bare(supplied), bare(expected));
  }

  // Pence and pounds: "£0.35" or "35" for 35p, "180p" for £1.80.
  const pennies = /p\s*\$?\s*$/i.test(expected);
  const wantPence = pennies || /^\s*\$?£/.test(expected) ? pence(expected, false) : null;
  if (wantPence !== null && (pennies || /p\s*$/i.test(supplied))) {
    const got = pence(supplied, pennies);
    if (got !== null) return Math.abs(got - wantPence) < 1e-6;
  }

  // An amount in another unit of the same kind: "3600 m" for 3.6 km, "20 N/m²" for 20 Pa.
  // Of the same kind but a different size, it is wrong: "3.6 m" is not 3.6 km.
  const wantMeasure = measure(expected);
  const gotMeasure = measure(supplied);
  if (wantMeasure && gotMeasure && wantMeasure.kind === gotMeasure.kind) {
    return Math.abs(gotMeasure.value - wantMeasure.value) <= 1e-9 * Math.max(1, Math.abs(wantMeasure.value));
  }

  // The item chosen, named by its size: "1500 ml" or "the 1.5 l one" for "The 1.5 litre bottle",
  // "4 x 250g" for "The 250 g packs". The one size in each must be the same.
  if (/^\s*the\b/i.test(String(expected))) {
    const sizes = (t: string) =>
      [...String(t).replace(/\\text\{([^{}]*)\}/g, "$1").replace(/\$/g, "").replace(/(?<=\d),(?=\d{3})/g, "").toLowerCase()
        .matchAll(/(\d+(?:\.\d+)?)\s*(mm|cm|km|kg|mg|ml|litres?|l|g|m)(?![a-z^²³])/g)].map((m) => measure(`${m[1]}${m[2]}`));
    const wantSizes = sizes(expected);
    const gotSizes = sizes(supplied);
    if (wantSizes.length === 1 && gotSizes.length === 1 && wantSizes[0] && gotSizes[0] && wantSizes[0].kind === gotSizes[0].kind) {
      return Math.abs(gotSizes[0].value - wantSizes[0].value) <= 1e-9 * Math.max(1, wantSizes[0].value);
    }
  }

  // An amount "per" something, typed without it: "7p" for "£0.07 per 100 g".
  const perTail = /\s*\bper\s+[\d\s$.,]*[a-z][a-z\s$]*$/i;
  if (perTail.test(expected)) {
    const short = expected.replace(perTail, "");
    if (short.trim() && answerMatches(supplied.replace(perTail, ""), short)) return true;
  }

  // A choice and how much by: "France by £2" or "France £2" for "France, by £2".
  const by = /^\s*(.+?),\s*by\s+(.+)$/i.exec(expected);
  const gotBy = by ? /^\s*(.+?)[,\s]+(?:by\s+)?((?:[£€¥]|\$)?\s*\d[\d.,]*\s*[a-z]*)\s*$/i.exec(supplied) : null;
  if (by && gotBy) return answerMatches(gotBy[1], by[1]) && answerMatches(gotBy[2], by[2]);

  // A ratio written with "to": "2 to 3" for 2:3.
  if (/:/.test(want) && /^\s*\d+(?:\.\d+)?(?:\s+to\s+\d+(?:\.\d+)?)+\s*$/i.test(supplied)) return answerMatches(supplied.replace(/\s+to\s+/gi, ":"), expected);

  // A whole number and a half: "3 and a half" for 3.5.
  const andAHalf = /^\s*(\d+)\s+and\s+a\s+half\b(.*)$/i.exec(supplied);
  if (andAHalf) return answerMatches(`${andAHalf[1]}.5${andAHalf[2]}`, expected);

  // A simple fraction in words: "a half" for 1/2, "three quarters" for 3/4.
  const inWords = FRACTION_WORDS[supplied.trim().toLowerCase().replace(/^(?:a|an|one)\s+/, "")];
  // Not for a word answer: "third" for "Third quadrant" is not 1/3.
  if (inWords && /\d/.test(plainAnswer(expected))) return answerMatches(inWords, expected);

  // The name of the thing chosen, without the word before it: "C" for "Bottle C".
  const named = /^\s*[A-Za-z]+\s+([A-Z0-9])\s*$/.exec(expected);
  if (named && supplied.trim().toUpperCase() === named[1]) return true;

  // A recurring decimal: "0.45 recurring", "0.(45)" or "0.4545..." for 0.\overline{45}.
  const wantRecurring = recurringDigits(expected);
  if (wantRecurring) {
    const got = typedRecurring(supplied, wantRecurring) ?? (recurringDigits(supplied) === wantRecurring ? true : null);
    if (got !== null) return got;
  }

  // A class written by its ends: "10-20" or "10 to 20" for 10 ≤ s < 20.
  const wantClass = /^(-?\d+(?:\.\d+)?)(?:<=|<)[a-z](?:<=|<)(-?\d+(?:\.\d+)?)$/.exec(want.replace(UNITS, ""));
  const gotClass = wantClass ? /^(-?\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(-?\d+(?:\.\d+)?)\s*[a-z]*$/i.exec(supplied.trim()) : null;
  if (wantClass && gotClass) return Number(wantClass[1]) === Number(gotClass[1]) && Number(wantClass[2]) === Number(gotClass[2]);

  // An amount in thousands: "£10,500" or "10500" for "10.5 thousand pounds".
  const inThousands = (t: string) => t.replace(/(\d+(?:\.\d+)?)\$?\s*thousand/gi, (_, n) => String(Number(n) * 1000));
  if (inThousands(expected) !== expected && answerMatches(inThousands(supplied), inThousands(expected))) return true;

  // "x" typed for "×": "4.5 x 10^6", "2 x 2 x 3 x 7".
  if (/\\times|×/.test(expected) && /[\d)]\s*[xX]\s*[\d(]/.test(supplied)) {
    return answerMatches(supplied.replace(/(?<=[\d)])\s*[xX]\s*(?=[\d(])/g, " × "), expected);
  }

  // A time of day however it is written: "3:25 pm", "1525" for "15:25"; "7:40" for "7:40 am".
  const wantTime = timeOfDay(expected);
  const gotTime = wantTime !== null ? timeOfDay(supplied) : null;
  if (wantTime !== null && gotTime !== null) return wantTime === gotTime;

  // A length of time: "95 minutes", "1h 35m" or "1:35" for "1 hour 35 minutes". "135 minutes" is not.
  const wantDuration = duration(expected);
  const gotDuration = wantDuration !== null ? duration(supplied, /h/i.test(expected)) : null;
  if (wantDuration !== null && gotDuration !== null) return wantDuration === gotDuration;

  // A set, in any order, with or without its braces: "{7, 5, 3, 1}" for {1, 3, 5, 7}.
  if (/^\s*\$?\s*\\?\{[^{}]*\\?\}\s*\$?\s*$/.test(expected)) {
    const elements = (t: string) => [...new Set(simpleFractions(plainAnswer(t)).split(",").filter(Boolean))].sort().join(",");
    return elements(supplied) === elements(expected);
  }

  // A product of primes, in any order, powers written out or not: "3^2 × 2", "2 × 3 × 3" for 2 × 3².
  const wantPrimes = primeFactors(want);
  if (wantPrimes) {
    const gotPrimes = primeFactors(said);
    if (gotPrimes) return gotPrimes === wantPrimes;
  }

  // A label after the answer's maths ("$18a + 11b$ beads", "$-1$ °C"): the
  // maths is the answer. Left on, "11b beads" lost its b with the word.
  const unlabelled = withoutTrailingLabel(expected);
  if (unlabelled && answerMatches(withoutTrailingLabel(supplied) ?? supplied, unlabelled)) return true;

  // An inequality written the other way round: "5 < x" for "x > 5".
  const backwards = /^(-?[\d./]+)(<=|>=|<|>)([a-z])$/.exec(said);
  if (backwards) {
    const flip: Record<string, string> = { "<": ">", ">": "<", "<=": ">=", ">=": "<=" };
    return answerMatches(`${backwards[3]}${flip[backwards[2]]}${backwards[1]}`, expected);
  }

  const noUnits = (s: string) => s.replace(UNITS, "");
  const a = noUnits(said);
  const b = noUnits(want);
  if (a === b) return true;
  if (afterEquals(a) === afterEquals(b) && afterEquals(b)) return true;

  // A point given as its two values: "x = 5, y = 3" for "(5, 3)".
  const asPoint = /^x=([^,=]+?),?(?:and)?y=([^,=]+)$/.exec(a);
  if (asPoint && /^\(.*,.*\)$/.test(b)) return answerMatches(`(${asPoint[1]},${asPoint[2]})`, expected);

  // The equation of a line written another way: "y = (7 - 3x)/2" for
  // "y = -3/2x + 7/2", "4x - 3y = 50" for "8x - 6y = 100".
  const line = /=/.test(a) && /=/.test(b) ? sameLine(a, b) : null;
  if (line !== null) return line;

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
  // A value and the reason for it ("65°, corresponding angles are equal"):
  // the value is what is typed, with or without the reason.
  // The same goes for a description with it ("$x > 5$; open circle at 5,
  // shade to the right"), and for an answer given two ways ("$7$ booklets;
  // $n \leq 7$"): either value is the answer.
  const expectedParts = answerParts(expected);
  const values = expectedParts.filter((part) => !isReason(part));
  if (values.length >= 1 && values.length < expectedParts.length && values.every((v) => /\d/.test(v))) {
    // A reason typed with it must not name a different rule ("65, alternate" for corresponding angles).
    const reason = expectedParts.filter(isReason).join(" ").toLowerCase().replace(/-/g, "");
    const named = supplied.toLowerCase().replace(/-/g, "").match(ANGLE_RULES) ?? [];
    if (named.some((rule) => !reason.includes(rule))) return false;
    // The value is what comes before any reason typed after it with no comma: "106 co-interior".
    const value = (answerParts(supplied)[0] ?? supplied).replace(/(\d\s*°?)\s+[a-z][a-z\s-]*$/i, "$1");
    return values.some((v) => answerMatches(value, v));
  }

  const wantParts = expectedParts.map(partKey);
  if (wantParts.length > 1) {
    // Parts named by what they are ("Area = 88 cm², perimeter = 42 cm"), typed
    // as bare numbers: in the order the question asks for them.
    // "k = 4.5" is named too, by its letter: typed bare, "45, 4.5" is k = 45.
    const labelled = (p: string) => /[a-z]{3,}/.test(plainAnswer(p).replace(UNITS, "")) || /^[a-zθ]\w{0,2}=/.test(plainAnswer(p));
    const gotParts = answerParts(supplied);
    // Not roots that share a letter ("x = 4 or x = 5"): those come in any order.
    const names = expectedParts.map((p) => /^([a-zθ]\w{0,2})=/.exec(plainAnswer(p))?.[1] ?? p);
    const sameLetter = names.every((n) => n === names[0]) && /^[a-zθ]\w{0,2}$/.test(names[0]);
    if (expectedParts.every(labelled) && !sameLetter && !gotParts.some(labelled)) {
      const got = gotParts.map(partKey);
      return wantParts.length === got.length && wantParts.every((p, i) => p === got[i]);
    }
    // A list of plain numbers, such as the y values of a table ("-1, 1, 5"),
    // goes in the order asked: "1, -1, 5" is a different table.
    // So does a list of values to put in order ("3/8, 0.4, 42%") or of names ("Cal, Ali, Beth").
    const listValue = (p: string) =>
      /^-?\d+(?:\.\d+)?(?:\/\d+)?%?$/.test(simpleFractions(plainAnswer(p)).replace(/^\((-?\d+)\)\/\((\d+)\)$/, "$1/$2")) || /^[A-Z][a-z]+$/.test(p.trim());
    if (!/\b(?:or|and)\b|;/i.test(expected) && expectedParts.every(listValue)) {
      // Typed with spaces between, not commas: "1 2 3 4 6 12".
      const typed = gotParts.length === 1 && /^\s*\S+(?:\s+\S+)+\s*$/.test(supplied) && !/\d\s+\d+\/\d/.test(supplied) ? supplied.trim().split(/\s+/) : gotParts;
      const got = typed.map(partKey);
      return wantParts.length === got.length && wantParts.every((p, i) => p === got[i]);
    }
    const need = [...wantParts].sort();
    const got = answerParts(supplied).map(partKey).sort();
    return need.length === got.length && need.every((p, i) => p === got[i]);
  }
  // A point typed without its brackets: "2, -5" for "(2, -5)", in that order.
  if (/^\(.*,.*\)$/.test(b) && !/[()]/.test(a) && a.includes(",")) return answerMatches(`(${supplied})`, expected);

  // The same answer once labels and units go: "2n² + 4n + 2" for "2n^2 + 4n + 2 tiles", "0.5 < x < 3" for "1/2 < x < 3".
  const key = partKey(expected);
  if (key && /\d/.test(key) && partKey(supplied) === key) return true;

  // The same brackets in another order: "(x+3)(x+2)" for "(x+2)(x+3)".
  const wantFactors = factorKey(afterEquals(b));
  if (wantFactors && factorKey(afterEquals(a)) === wantFactors) return true;

  // The same terms in another order: "12 + 4x" for "4x + 12", "6q + 2p" for "2p + 6q".
  if (sameTerms(afterEquals(simpleFractions(a)), afterEquals(simpleFractions(b)))) return true;

  // A word answer ("positive" for "Positive correlation"; "reflection in y axis"
  // for "Reflection in the y-axis").
  // A transformation, however it is worded: "reflect in x = 0" for "Reflection
  // in the y-axis". All of it: "reflection" alone does not say which line.
  const transformation = /^(?:reflection|rotation|translation|enlargement)/.test(transformationWords(expected));
  if (transformation && transformationWords(supplied) === transformationWords(expected)) return true;

  // Only for an answer in words: "y=-f(x)" read as words lost its minus sign,
  // and "y = f(-x)" was taken for it.
  if (!/\d/.test(a) && !/\d/.test(b) && /[a-z]{3,}/i.test(String(expected).replace(/\$[^$]*\$/g, " "))) {
    const said = wordKey(supplied);
    const want = wordKey(expected);
    if (said === want || (!transformation && said.length >= 4 && want.includes(said))) return true;
    // One word, written in the plural: "bananas" for "Banana".
    if (/^[a-z]{3,}$/.test(want) && (said === `${want}s` || said === `${want}es`)) return true;
  }

  // The same exact value written another way, with the same surds and π:
  // "12 + 6π" for "(6π + 12)", "3.5π" for "7π/2", "(1 + √3)/2" for "(√3 + 1)/2".
  // Not a surd left in the bottom of a fraction when the answer has none.
  if (/[π√]/.test(b)) {
    const left = afterEquals(a);
    const right = afterEquals(b);
    const need = valuesOf(right);
    const got = valuesOf(left);
    const rootBelow = (t: string) => /\/\(?√/.test(t);
    if (need?.length === 1 && got?.length === 1 && exactAtoms(left) === exactAtoms(right) && (!rootBelow(left) || rootBelow(right))) {
      return Math.abs(need[0] - got[0]) < 1e-9 * Math.max(1, Math.abs(need[0]));
    }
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

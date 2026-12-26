/**
 * Reading maths the way an A-level student types it, and evaluating it.
 *
 * Accepts plain typing ("3x^2 sin x", "sin 2x", "cos^2 x", "e^(2x)",
 * "ln x", "2sqrt3", "√(x+1)", "x²", "π/3", "sin^-1 x"), the same with unicode,
 * and LaTeX ("\frac{1}{2}", "\sqrt{3}", "\ln x", "x^{2}").
 *
 * Turned into a tree that can be evaluated at any values of the variables,
 * so two answers can be compared by value at sample points: the marking in
 * lib/alevel/answer.ts. Its own small parser, so the rules are exact and
 * tested, and nothing is guessed: text it cannot read gives null.
 */

export type Node =
  | { t: "num"; v: number }
  | { t: "var"; name: string }
  | { t: "neg"; a: Node }
  | { t: "bin"; op: "+" | "-" | "*" | "/" | "^"; a: Node; b: Node }
  | { t: "fn"; name: string; a: Node; b?: Node };

const FUNCTIONS = [
  "arcsin", "arccos", "arctan", "asin", "acos", "atan",
  "cosec", "csc", "sec", "cot", "sinh", "cosh", "tanh",
  "sin", "cos", "tan", "ln", "log", "exp", "sqrt", "abs",
] as const;
const CONSTANTS = ["pi", "theta", "alpha", "beta", "lambda", "mu", "sigma", "phi", "omega", "e"];

/** LaTeX and unicode to plain typing. */
export function normaliseMathText(input: string): string {
  let s = String(input ?? "");
  s = s.replace(/\$/g, " ");
  // LaTeX structures, innermost first, a few times for nesting.
  for (let i = 0; i < 4; i++) {
    s = s
      .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, "(($1)/($2))")
      .replace(/\\sqrt\s*\[([^\]]*)\]\s*\{([^{}]*)\}/g, "(($2)^(1/($1)))")
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, "sqrt($1)")
      .replace(/\\sqrt\s*([0-9]+|[a-z])/gi, "sqrt($1)")
      // TeX shorthand without braces: \frac14, \frac12.
      .replace(/\\[dt]?frac\s*([0-9a-z])\s*([0-9a-z])/gi, "(($1)/($2))")
      .replace(/\^\s*\{([^{}]*)\}/g, "^($1)")
      .replace(/_\s*\{([^{}]*)\}/g, "_($1)");
  }
  s = s
    .replace(/\\left|\\right|\\,|\\;|\\!|\\quad|\\ /g, " ")
    .replace(/\\(?:times|cdot)/g, "*")
    .replace(/\\div/g, "/")
    .replace(/\\pi/g, "pi")
    .replace(/\\(theta|alpha|beta|lambda|mu|sigma|phi|omega)/g, "$1")
    .replace(/\\(arcsin|arccos|arctan|sinh|cosh|tanh|sin|cos|tan|sec|csc|cot|ln|log|exp)/g, "$1")
    .replace(/\\operatorname\{([a-z]+)\}/g, "$1")
    .replace(/\\(?:le|leq|leqslant)\b/g, "<=")
    .replace(/\\(?:ge|geq|geqslant)\b/g, ">=")
    .replace(/\^\s*\(?\\circ\)?|\^\s*\{\s*\\circ\s*\}|\\circ|°/g, "")
    .replace(/[{}]/g, (m) => (m === "{" ? "(" : ")"));
  // Unicode.
  s = s
    .replace(/[−–]/g, "-")
    .replace(/[×·⋅]/g, "*")
    .replace(/÷/g, "/")
    .replace(/π/g, "pi")
    .replace(/θ/g, "theta")
    .replace(/α/g, "alpha")
    .replace(/β/g, "beta")
    .replace(/λ/g, "lambda")
    .replace(/μ/g, "mu")
    .replace(/σ/g, "sigma")
    .replace(/φ/g, "phi")
    .replace(/ω/g, "omega")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/⁻¹/g, "^(-1)")
    .replace(/⁻/g, "^-")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/⁴/g, "^4")
    .replace(/½/g, "(1/2)")
    .replace(/¼/g, "(1/4)")
    .replace(/¾/g, "(3/4)")
    // Cube roots, before √ on its own: "∛3", "³√3" (but 2³√3 is 2³ × √3), "cbrt(3)", "cuberoot(3)", "cube root of 3".
    .replace(/(?<![\w)])\^3\s*√/g, "∛")
    .replace(/(?<![a-z])(?:cbrt|cube\s*root(?:\s+of\b)?)/gi, "∛")
    .replace(/∛\s*\(((?:[^()]|\([^()]*\))*)\)/g, "(($1)^(1/3))")
    .replace(/∛\s*([0-9.]+|[a-z])/gi, "(($1)^(1/3))")
    .replace(/√\s*\(/g, "sqrt(")
    .replace(/√\s*([0-9.]+|[a-z])/gi, "sqrt($1)")
    .replace(/\*\*/g, "^");
  return s.replace(/\s+/g, " ").trim();
}

type Tok =
  | { k: "num"; v: number }
  | { k: "id"; v: string }
  | { k: "fn"; v: string }
  | { k: "op"; v: string }
  | { k: "lp" }
  | { k: "rp" };

/** Split into tokens. Letters run together ("xy", "2pix") are split into known words and single-letter variables. */
export function tokenize(text: string): Tok[] | null {
  const s = normaliseMathText(text).toLowerCase();
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === " ") {
      i++;
      continue;
    }
    if (/[0-9.]/.test(c)) {
      const m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)/);
      if (!m) return null;
      out.push({ k: "num", v: Number(m[1]) });
      i += m[1].length;
      continue;
    }
    if (/[a-z]/.test(c)) {
      const rest = s.slice(i);
      const fn = FUNCTIONS.find((f) => rest.startsWith(f));
      if (fn) {
        out.push({ k: "fn", v: fn });
        i += fn.length;
        continue;
      }
      const constant = CONSTANTS.find((k) => k.length > 1 && rest.startsWith(k));
      if (constant) {
        out.push({ k: "id", v: constant });
        i += constant.length;
        continue;
      }
      out.push({ k: "id", v: c });
      i++;
      continue;
    }
    if ("+-*/^".includes(c)) {
      out.push({ k: "op", v: c });
      i++;
      continue;
    }
    if (c === "(" || c === "[") {
      out.push({ k: "lp" });
      i++;
      continue;
    }
    if (c === ")" || c === "]") {
      out.push({ k: "rp" });
      i++;
      continue;
    }
    if (c === "|") {
      // |x| as abs(x): a bar opens when the previous token cannot end a term.
      const prev = out[out.length - 1];
      const opens = !prev || prev.k === "op" || prev.k === "lp" || prev.k === "fn";
      if (opens) {
        out.push({ k: "fn", v: "abs" }, { k: "lp" });
      } else out.push({ k: "rp" });
      i++;
      continue;
    }
    return null;
  }
  return out;
}

/** A parser for the tokens, with implied multiplication: "2x", "3(x+1)", "x sin x", "(x+1)(x-1)". */
class Parser {
  private i = 0;
  constructor(private readonly toks: Tok[]) {}

  parse(): Node | null {
    const node = this.sum();
    return node && this.i === this.toks.length ? node : null;
  }

  private peek(): Tok | undefined {
    return this.toks[this.i];
  }

  private sum(): Node | null {
    let left = this.product();
    while (left) {
      const t = this.peek();
      if (t?.k === "op" && (t.v === "+" || t.v === "-")) {
        this.i++;
        const right = this.product();
        if (!right) return null;
        left = { t: "bin", op: t.v, a: left, b: right };
      } else break;
    }
    return left;
  }

  /** Starts a factor with nothing in between: implied multiplication. */
  private startsFactor(t: Tok | undefined): boolean {
    return !!t && (t.k === "num" || t.k === "id" || t.k === "fn" || t.k === "lp");
  }

  private product(): Node | null {
    let left = this.unary();
    while (left) {
      const t = this.peek();
      if (t?.k === "op" && (t.v === "*" || t.v === "/")) {
        this.i++;
        const right = this.unary();
        if (!right) return null;
        left = { t: "bin", op: t.v, a: left, b: right };
      } else if (this.startsFactor(t)) {
        const right = this.power();
        if (!right) return null;
        left = { t: "bin", op: "*", a: left, b: right };
      } else break;
    }
    return left;
  }

  private unary(): Node | null {
    const t = this.peek();
    if (t?.k === "op" && (t.v === "-" || t.v === "+")) {
      this.i++;
      const a = this.unary();
      if (!a) return null;
      return t.v === "-" ? { t: "neg", a } : a;
    }
    return this.power();
  }

  private power(): Node | null {
    const base = this.atom();
    if (!base) return null;
    const t = this.peek();
    if (t?.k === "op" && t.v === "^") {
      this.i++;
      let exp = this.unary();
      if (!exp) return null;
      // "e^2x" is e^(2x) at A level, not e²·x: a number exponent of e takes the letters after it.
      const isE = base.t === "var" && base.name === "e";
      const numberExp = exp.t === "num" || (exp.t === "neg" && exp.a.t === "num");
      if (isE && numberExp && this.peek()?.k === "id") {
        const rest = this.bareArgument();
        if (!rest) return null;
        exp = { t: "bin", op: "*", a: exp, b: rest };
      }
      return { t: "bin", op: "^", a: base, b: exp };
    }
    return base;
  }

  /** A function's argument when it has no brackets: "sin 2x" → 2x, "ln x^2" → x^2, "sin x cos x" → x only. */
  private bareArgument(): Node | null {
    const first = this.peek();
    // "(x+1)": the bracket is the whole argument, and a power after it is the function's:
    // cos(x)^2 is (cos x)², not cos(x²).
    if (first?.k === "lp") return this.atom();
    // "ln|x|", "sin sqrt x": another function is the argument.
    if (first?.k === "fn") return this.power();
    // A run of number/letters with no operator: "2x", "3theta", "pi x".
    let node: Node | null = null;
    while (true) {
      const t = this.peek();
      if (!t || !(t.k === "num" || t.k === "id")) break;
      // A number after a letter starts a new term ("sin x 2" is unusual: stop).
      if (node && t.k === "num") break;
      const atom = this.power();
      if (!atom) return null;
      node = node ? { t: "bin", op: "*", a: node, b: atom } : atom;
    }
    return node;
  }

  private atom(): Node | null {
    const t = this.peek();
    if (!t) return null;
    if (t.k === "num") {
      this.i++;
      return { t: "num", v: t.v };
    }
    if (t.k === "id") {
      this.i++;
      return { t: "var", name: t.v };
    }
    if (t.k === "lp") {
      this.i++;
      const inner = this.sum();
      if (!inner || this.peek()?.k !== "rp") return null;
      this.i++;
      return inner;
    }
    if (t.k === "fn") {
      this.i++;
      let name: string = t.v;
      // sin^-1 x, sin^2 x: a power right after the name.
      let power: Node | null = null;
      if (this.peek()?.k === "op" && (this.peek() as { v: string }).v === "^") {
        this.i++;
        const p = this.unary();
        if (!p) return null;
        if (p.t === "neg" && p.a.t === "num" && p.a.v === 1 && ["sin", "cos", "tan"].includes(name)) name = `a${name}`;
        else power = p;
      }
      // log_a(b) / log base a: "log_2 8" typed as log_(2)(8)
      const arg = this.bareArgument();
      if (!arg) return null;
      const call: Node = { t: "fn", name, a: arg };
      return power ? { t: "bin", op: "^", a: call, b: power } : call;
    }
    return null;
  }
}

/** Read typed maths into a tree, or null when it can't be read with certainty. */
export function parseMath(text: string): Node | null {
  // log base: "log_2(8)" or "log_2 8" → log(8)/log(2)
  const withBases = normaliseMathText(text).replace(/log_\(?([0-9.]+|[a-z])\)?\s*/gi, "LOGB[$1]");
  const parts = withBases.split(/LOGB\[([^\]]+)\]/);
  if (parts.length > 1) {
    // Rebuild as (log(arg)/log(base)): only for a single "log_b X" where X is a bracket or a token.
    const m = withBases.match(/^(.*)LOGB\[([^\]]+)\]\s*(\([^()]*\)|[0-9.]+|[a-z])(.*)$/i);
    if (!m) return null;
    return parseMath(`${m[1]}(ln(${m[3]})/ln(${m[2]}))${m[4]}`);
  }
  const toks = tokenize(withBases);
  if (!toks || toks.length === 0) return null;
  return new Parser(toks).parse();
}

const RAD = Math.PI / 180;

/** Evaluate a tree. `degrees` makes sin/cos/tan take degrees (for degree answers). */
export function evaluate(node: Node, vars: Record<string, number>, degrees = false): number {
  switch (node.t) {
    case "num":
      return node.v;
    case "var":
      if (node.name === "pi") return Math.PI;
      if (node.name === "e" && !("e" in vars)) return Math.E;
      return node.name in vars ? vars[node.name] : NaN;
    case "neg":
      return -evaluate(node.a, vars, degrees);
    case "bin": {
      const a = evaluate(node.a, vars, degrees);
      const b = evaluate(node.b, vars, degrees);
      switch (node.op) {
        case "+":
          return a + b;
        case "-":
          return a - b;
        case "*":
          return a * b;
        case "/":
          return a / b;
        case "^":
          // A negative base to a fractional power that is an odd root: real cube roots.
          if (a < 0 && !Number.isInteger(b)) {
            const inv = 1 / b;
            if (Number.isInteger(Math.round(inv)) && Math.abs(inv - Math.round(inv)) < 1e-9 && Math.round(inv) % 2 !== 0) return -Math.pow(-a, b);
          }
          return Math.pow(a, b);
      }
      return NaN;
    }
    case "fn": {
      const x = evaluate(node.a, vars, degrees);
      const ang = degrees ? x * RAD : x;
      const inv = (v: number) => (degrees ? v / RAD : v);
      switch (node.name) {
        case "sin":
          return Math.sin(ang);
        case "cos":
          return Math.cos(ang);
        case "tan":
          return Math.tan(ang);
        case "sec":
          return 1 / Math.cos(ang);
        case "cosec":
        case "csc":
          return 1 / Math.sin(ang);
        case "cot":
          return 1 / Math.tan(ang);
        case "asin":
        case "arcsin":
          return inv(Math.asin(x));
        case "acos":
        case "arccos":
          return inv(Math.acos(x));
        case "atan":
        case "arctan":
          return inv(Math.atan(x));
        case "sinh":
          return Math.sinh(x);
        case "cosh":
          return Math.cosh(x);
        case "tanh":
          return Math.tanh(x);
        case "ln":
          return Math.log(x);
        case "log":
          // At A level, log with no base in an answer means ln only when written ln; "log" alone is base 10.
          return Math.log10(x);
        case "exp":
          return Math.exp(x);
        case "sqrt":
          return Math.sqrt(x);
        case "abs":
          return Math.abs(x);
      }
      return NaN;
    }
  }
}

/** The variables a tree uses (not pi or e). */
export function variablesOf(node: Node, into = new Set<string>()): Set<string> {
  if (node.t === "var" && node.name !== "pi" && node.name !== "e") into.add(node.name);
  if (node.t === "neg") variablesOf(node.a, into);
  if (node.t === "bin") {
    variablesOf(node.a, into);
    variablesOf(node.b, into);
  }
  if (node.t === "fn") variablesOf(node.a, into);
  return into;
}

/** The value of text with no variables, or NaN. */
export function valueOf(text: string, degrees = false): number {
  const node = parseMath(text);
  if (!node || variablesOf(node).size > 0) return NaN;
  return evaluate(node, {}, degrees);
}

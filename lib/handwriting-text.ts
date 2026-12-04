/**
 * Maths written the way a person writes it by hand, for the worked solutions on
 * an exam paper: "$\frac{3}{4} \times 10^{-2}$" becomes "3/4 × 10⁻²". The page
 * draws it in a handwriting font, so it has to be plain text, not typeset maths.
 */

const SUPERSCRIPT: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
  "+": "⁺", "-": "⁻", "−": "⁻", "=": "⁼", "(": "⁽", ")": "⁾", n: "ⁿ", x: "ˣ", y: "ʸ", i: "ⁱ",
};
const SUBSCRIPT: Record<string, string> = {
  "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉",
  "+": "₊", "-": "₋", n: "ₙ",
};

const SYMBOLS: Array<[RegExp, string]> = [
  [/\\times/g, "×"], [/\\div/g, "÷"], [/\\cdot/g, "·"], [/\\pm/g, "±"],
  [/\\leq?/g, "≤"], [/\\geq?/g, "≥"], [/\\neq/g, "≠"], [/\\approx/g, "≈"],
  [/\\pi/g, "π"], [/\\theta/g, "θ"], [/\\alpha/g, "α"], [/\\beta/g, "β"],
  [/\\infty/g, "∞"], [/\\angle\s*/g, "∠"], [/\\triangle\s*/g, "△"],
  [/\\therefore/g, "∴"], [/\\rightarrow|\\to/g, "→"], [/\\%/g, "%"], [/\\£/g, "£"],
  [/\\(?:left|right|displaystyle|quad|qquad|[,;:! ])/g, " "],
];

/** The group in braces at position i ("{...}"), or the single character there. */
function group(s: string, i: number): [string, number] {
  if (s[i] !== "{") return [s[i] ?? "", i + 1];
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === "{") depth++;
    else if (s[j] === "}" && --depth === 0) return [s.slice(i + 1, j), j + 1];
  }
  return [s.slice(i + 1), s.length];
}

function script(text: string, map: Record<string, string>, mark: string): string {
  const plain = convert(text).replace(/\s+/g, "");
  return [...plain].every((c) => map[c]) ? [...plain].map((c) => map[c]).join("") : `${mark}(${plain})`;
}

/** A fraction's top or bottom, bracketed when it is more than one term. */
const term = (t: string) => (/^[\w.√π]+$|^\(.*\)$/.test(t) ? t : `(${t})`);

function convert(latex: string): string {
  // A column vector, before "\\" can be read as anything else: (7, -2).
  let s = latex.replace(/\\begin\{[pb]?matrix\}([\s\S]*?)\\end\{[pb]?matrix\}/g, (_m, body: string) =>
    `(${body.split(/\\\\|&/).map((c) => c.trim()).filter(Boolean).join(", ")})`,
  );
  // Fractions and roots, innermost first.
  for (let guard = 0; guard < 20 && /\\[dt]?frac|\\sqrt/.test(s); guard++) {
    s = s.replace(/\\[dt]?frac/, "\u0001").replace(/\\sqrt/, "\u0002");
    let out = "";
    for (let i = 0; i < s.length; ) {
      if (s[i] === "\u0001") {
        const [top, a] = group(s, i + 1);
        const [bottom, b] = group(s, a);
        out += `${term(convert(top))}/${term(convert(bottom))}`;
        i = b;
      } else if (s[i] === "\u0002") {
        let j = i + 1;
        let index = "";
        if (s[j] === "[") {
          const close = s.indexOf("]", j);
          index = s.slice(j + 1, close);
          j = close + 1;
        }
        const [inside, k] = group(s, j);
        const root = index === "3" ? "∛" : index ? `${index}√` : "√";
        const body = convert(inside);
        out += /^[\w.]+$/.test(body) ? `${root}${body}` : `${root}(${body})`;
        i = k;
      } else out += s[i++];
    }
    s = out;
  }
  s = s.replace(/\\(?:text|mathrm|textbf|mathbf|operatorname)\{([^{}]*)\}/g, "$1");
  s = s.replace(/\^\{?\\circ\}?/g, "°");
  for (const [re, to] of SYMBOLS) s = s.replace(re, to);
  // Powers and subscripts.
  let out = "";
  for (let i = 0; i < s.length; ) {
    if (s[i] === "^" || s[i] === "_") {
      const [g, j] = group(s, i + 1);
      out += s[i] === "^" ? script(g, SUPERSCRIPT, "^") : script(g, SUBSCRIPT, "_");
      i = j;
    } else out += s[i++];
  }
  return out
    .replace(/\\[a-zA-Z]+/g, "")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** A line of working, with its maths in $…$, as handwriting. */
export function handwritingText(text: string): string {
  return convert(String(text ?? "").replace(/\$/g, " ")).replace(/\s+([,.;:)])/g, "$1").replace(/\(\s+/g, "(");
}

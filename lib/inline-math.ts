import { repairMangledBackslashes } from "@/lib/validate";

export interface InlineMathSegment {
  content: string;
  isMath: boolean;
}

/**
 * Parse model-authored `$...$` maths without ever leaking delimiter characters
 * into the lesson UI. Stray delimiters are discarded because lesson copy does
 * not use dollar signs as currency.
 */
export function splitInlineMath(text: string): InlineMathSegment[] {
  const repaired = repairMangledBackslashes(text || "")
    // Treat display delimiters as inline delimiters in prose fields.
    .replace(/\$\$([^$]+?)\$\$/g, (_match, maths: string) => `$${maths}$`);

  if (!repaired.includes("$")) {
    const plain = repaired.replace(/\\times/g, "×").replace(/\\div/g, "÷");
    return plain ? [{ content: plain, isMath: false }] : [];
  }

  const parts = repaired.split(/\$([^$]+?)\$/g);
  return parts.flatMap((part, index) => {
    const words = index % 2 === 1 ? wordsWrittenAsMaths(part) : null;
    const isMath = index % 2 === 1 && words === null;
    const content = isMath
      ? part
      : (words ?? part)
          .replace(/\$/g, "")
          .replace(/\\times/g, "×")
          .replace(/\\div/g, "÷");
    return content ? [{ content, isMath }] : [];
  });
}

/**
 * Plain words that were put between dollar signs, as the words. Null for maths.
 *
 * "One mark for $\text{squaring and adding}$" was drawn in the maths typeface,
 * larger and in a different face from the sentence it sat in. A phrase of two
 * or more whole words is a phrase. A single word is left alone: it may be a
 * unit or the name of a quantity.
 */
export function wordsWrittenAsMaths(maths: string): string | null {
  const inner = maths.trim().replace(/^\\(?:text|textrm|mathrm)\s*\{([^{}]*)\}$/, "$1").trim();
  return /^[A-Za-z]{2,}(?:[ ,]+[A-Za-z]{2,})+$/.test(inner) ? inner : null;
}

/** Plain-text fallback for SVG <text>, which cannot contain KaTeX markup. */
export function inlineMathToPlainText(text: string): string {
  return splitInlineMath(text)
    .map(({ content }) => content)
    .join("");
}

/**
 * LaTeX made safe to hand to KaTeX.
 *
 * A bare % starts a comment in LaTeX, so "\text{120% of original price} = 144"
 * lost everything after the 120, failed to parse, and was shown to the pupil
 * as red source code. Nobody writing a percentage means a comment.
 */
export function latexForKatex(latex: string): string {
  return latex.replace(/(^|[^\\])%/g, "$1\\%");
}

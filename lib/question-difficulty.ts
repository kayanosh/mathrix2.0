/**
 * Whether a question is hard enough to send straight to Sol.
 *
 * Sol is used in two ways (lib/ai-models.ts):
 *
 *   1. Up front, for a question this says is hard: A-Level, the grade 7–9
 *      GCSE topics, proofs and "show that", multi-part questions, long word
 *      problems, and photos (reading the picture is itself the hard part,
 *      and Luna misread a test image that Sol read correctly).
 *   2. Afterwards, for any question at all, when Luna's answer fails: the
 *      checker finds a mistake in it, or it comes back in a shape the board
 *      cannot draw. Sol then writes the corrected answer.
 *
 * So Luna answers everything that looks routine, and Sol is paid for only
 * where the question is known to be hard or Luna has been shown to be wrong.
 * The rules are plain and fixed, so the same question always goes the same
 * way, and every decision comes with its reasons for the logs.
 */

export interface Difficulty {
  hard: boolean;
  /** Why, in a few words each; empty when routine. */
  reasons: string[];
}

/** Topics usually graded 7 to 9 at GCSE, and A-Level calculus. */
const HARD_TOPICS: [RegExp, string][] = [
  // "Simplify √50" is surds; "work out √49" is a grade 1 square root.
  [/\bsurds?\b|rationali[sz]e|simplify\s*\$?\s*(?:√|\\sqrt)/i, "surds"],
  [/completing the square|complete the square/i, "completing the square"],
  [/quadratic formula/i, "quadratic formula"],
  [/algebraic fraction|simplify\s*\(?[a-z0-9^ +\-]*\)?\s*\/\s*\(?[a-z0-9^ +\-]*x/i, "algebraic fractions"],
  [/circle theorem|cyclic quadrilateral|alternate segment|tangent.*radius|angle at the (?:centre|circumference)/i, "circle theorems"],
  [/sine rule|cosine rule|\bsin\s*c\b|½\s*ab\s*sin|1\/2\s*ab\s*sin/i, "sine or cosine rule"],
  [/histogram|frequency density/i, "histograms"],
  [/cumulative frequency|interquartile/i, "cumulative frequency"],
  [/conditional probability|probability[\s\S]*given that|given that[\s\S]*probability/i, "conditional probability"],
  [/\biteration\b|iterative|x_\{?n\s*\+\s*1/i, "iteration"],
  [/composite function|inverse function|f\s*\^?\s*-1|fg\(x\)|gf\(x\)/i, "functions"],
  [/upper bound|lower bound|\bbounds\b/i, "bounds"],
  [/collinear|vector proof|prove.*vector|vector.*prove/i, "vector proof"],
  [/quadratic inequalit|x\s*\^?\s*2[^=]*[<>≤≥]/i, "quadratic inequalities"],
  [/quadratic sequence|nth term of (?:the |a )?quadratic/i, "quadratic sequences"],
  [/f\(x\s*[+-]\s*\d\)|f\(-x\)|-f\(x\)|transformation of (?:the )?graph/i, "graph transformations"],
  [/equation of (?:the )?tangent|tangent to (?:the |a )?circle/i, "tangent to a circle"],
  [/velocity[- ]time|area under (?:the )?(?:graph|curve)|gradient of (?:the )?curve|rate of change/i, "gradients and areas of curves"],
  [/differentiat|integrat|d\s*y\s*\/\s*d\s*x|\\frac\{dy\}\{dx\}|∫|\\int\b|first principles/i, "calculus"],
  [/\b3d\b|three[- ]dimensional|space diagonal/i, "3D trigonometry"],
];

/** "Prove", "show that": the answer is an argument, not a number. */
const PROOF = /\bprove\b|\bproof\b|\bshow that\b|\bshow algebraically\b/i;
/** Two or more lettered parts: (a) … (b) …, or a) … b) … */
const MULTI_PART = /(?:^|\s)\(?a\)\s[\s\S]*(?:^|\s)\(?b\)\s/im;

export function questionDifficulty(input: {
  question: string;
  /** From classifyQuestion(). */
  category?: string;
  /** "GCSE", "A-Level", "KS2", … */
  level?: string;
  hasImage?: boolean;
}): Difficulty {
  const reasons: string[] = [];
  const q = String(input.question ?? "");
  const level = String(input.level ?? "");

  // Primary questions are never hard enough to need Sol.
  if (/^KS[12]$/i.test(level)) return { hard: false, reasons };

  if (/a-?level/i.test(level)) reasons.push("A-Level");
  if (input.category === "calculus") reasons.push("calculus");
  if (input.hasImage) reasons.push("a photo to read");
  for (const [pattern, name] of HARD_TOPICS) {
    if (pattern.test(q) && !reasons.includes(name)) reasons.push(name);
  }
  if (PROOF.test(q)) reasons.push("a proof");
  if (MULTI_PART.test(q)) reasons.push("several parts");
  // A long question is usually a multi-step problem in a context.
  if (q.replace(/\s+/g, " ").length > 320) reasons.push("a long problem");

  return { hard: reasons.length > 0, reasons };
}

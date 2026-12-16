/**
 * Does a written final answer agree with an A-level question's hand-checked
 * answer? Used for Mr Mathrix's saved worked solutions (lib/alevel/solutions.ts)
 * and for his whiteboard answers to a question from the bank (lib/alevel/answer-key.ts).
 *
 * Pure: no database or AI here.
 */
import { markALevelAnswer } from "@/lib/alevel/answer";
import type { ALevelQuestion } from "@/lib/alevel/question";

// Words that end the value part of an answer ("3.54 m from A", "12 N m anticlockwise"),
// other than maths written in words.
const MATH_WORDS = new Set(["sin", "cos", "tan", "sec", "cosec", "cot", "arcsin", "arccos", "arctan", "ln", "log", "exp", "sqrt", "pi", "and", "or", "cm", "mm", "km", "kg", "ms", "pm", "am"]);

/**
 * The ways a worked solution's final answer can be read: the whole of it; each
 * labelled part, "(a) … (b) …", since a question's checked answer is one of its
 * parts; each piece between semicolons; and each of those with the words after
 * the value dropped ("3.54 m from A" → "3.54 m"), "≈" read as "=" and
 * thousands commas removed ("25,156" → "25156").
 */
export function answerReadings(finalAnswer: string): string[] {
  const text = String(finalAnswer ?? "").trim();
  const parts = text.split(/\(\s*(?:[a-h]|i{1,3}|iv|vi{0,3})\s*\)/i).map((p) => p.trim()).filter(Boolean);
  const pieces = new Set<string>([text, ...parts]);
  // Pieces between semicolons, and sentences ("Reject H0. There is sufficient evidence…").
  for (const p of parts) for (const q of p.split(/;|\.\s+(?=[A-Z])/)) pieces.add(q.trim());
  const readings = new Set<string>();
  for (const raw of pieces) {
    // A full stop at the end, but not the "..." of a series.
    const piece = raw.replace(/[,;:]+$/, "").replace(/(?<!\.)\.$/, "").trim();
    if (!piece) continue;
    const tidy = piece
      .replace(/≈/g, "=")
      .replace(/(\d),(\d{3})(?!\d)/g, "$1$2")
      // "37th month" → "37 month".
      .replace(/(\d)(?:st|nd|rd|th)\b/g, "$1")
      // A domain or condition after the answer: ", x ≠ ±3", ", valid for |x| < 1".
      .replace(/,\s*(?:[a-z]\s*(?:≠|!=)|domain|valid|where|for\b).*$/i, "")
      // A range after an equation: "y = 1 - x^2/2, −2 ≤ x ≤ 2", "…, y > 0".
      .replace(/^([^,<>≤≥]*=[^,<>≤≥]*),[^,=]*[<>≤≥].*$/, "$1")
      // A reason after the value: "3.283, an overestimate because…".
      .replace(/,\s*(?:an?|the|so|since|because|which|as)\b.*$/i, "");
    readings.add(piece);
    readings.add(tidy);
    // Two named answers in one piece: "a = 2i + 2j + k, |a| = 3".
    for (const named of tidy.split(/,\s*(?=\|?[A-Za-z][\w()^'-]*\|?\s*=)/)) readings.add(named.trim());
    // Keep the words up to the first one that isn't maths or a short unit.
    const words = tidy.split(/\s+/);
    const stop = words.findIndex((w) => /^[A-Za-z]{2,}[.,]?$/.test(w) && !MATH_WORDS.has(w.replace(/[.,]$/, "").toLowerCase()));
    if (stop > 0) readings.add(words.slice(0, stop).join(" ").replace(/[,;:]+$/, ""));
    // The value at the end of a sentence: "The ball clears the wall by 1.74 m", "…collide at 2 pm at (10i + j) km".
    const last = tidy.match(/^.*\b(?:by|at|is|of|equals)\s+([-−]?[\d(][^]*)$/i);
    if (last) readings.add(last[1].trim());
  }
  return [...readings].filter(Boolean);
}

/** Does a worked solution's final answer agree with the question's answer, read any of those ways? */
export function solutionAgrees(finalAnswer: string, accept: ALevelQuestion["accept"]): boolean {
  return answerReadings(finalAnswer).some((reading) => markALevelAnswer(reading, accept));
}

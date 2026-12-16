/**
 * Mr Mathrix's whiteboard answer to a question from the A-level bank, checked
 * against that question's hand-checked answer.
 *
 * "Ask Mr Mathrix" on a practice question sends the question's id with it. The
 * whiteboard's own checks (an algebra engine, a second model, the arithmetic)
 * can only say so much, and nothing for a question that isn't an equation to
 * solve ("write down the asymptotes"): those ended up "Not fully verified" when
 * the answer was right. The bank's answer is the strongest check there is, and
 * the same one Mr Mathrix's saved worked solutions are held to.
 *
 * Pure: the chat route and the tests share it.
 */
import { solutionAgrees } from "@/lib/alevel/agree";
import { alevelQuestionById } from "@/lib/alevel/questions";

/** How a page names the question it is asking about: alevel:<question id>. */
export const ANSWER_REF = /^alevel:[a-z0-9-]{1,80}$/;

/**
 * A whiteboard conclusion as plain text to mark: all of it without the $ signs;
 * its maths alone, comma-separated ("x = π/2 and x = 3π/2"); and each piece of
 * maths on its own ("$17.3$ m s$^{-1}$" is 17.3).
 */
function readingsOf(conclusion: string): string[] {
  const text = String(conclusion ?? "").trim();
  const maths = [...text.matchAll(/\$([^$]+)\$/g)].map((m) => m[1].trim());
  return [text.replace(/\$/g, ""), maths.join(", "), ...maths].filter(Boolean);
}

/**
 * Does the board's final answer agree with the question it was asked from?
 * Null when there is nothing to check it against: no such question, or one
 * whose answer is an explanation or proof the student marks themself.
 */
export function checkAgainstAnswerKey(ref: unknown, conclusion: string): boolean | null {
  if (typeof ref !== "string" || !ANSWER_REF.test(ref)) return null;
  const q = alevelQuestionById(ref.slice("alevel:".length));
  if (!q || q.accept.kind === "self") return null;
  return readingsOf(conclusion).some((reading) => solutionAgrees(reading, q.accept));
}

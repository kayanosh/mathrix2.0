/**
 * Marking a typed answer in the KS2 mastery quiz.
 *
 * The quiz used its own rule: an exact match, or, if the pupil typed a number,
 * any number found anywhere in the answer text. So for "Is 54 a multiple of 6?
 * Explain how you know." (answer "Yes. 6 × 9 = 54.") a pupil who typed "yes"
 * was marked wrong and one who typed "6" was marked right. About a third of
 * maths questions had an answer like that, and the star needs three of four.
 *
 * Two changes. The answer is marked by value, with the same rules homework is
 * marked by (lib/homework/marking.ts). And an answer a computer cannot judge,
 * a sentence or an explanation, is not judged at all: the pupil is shown it
 * and says whether they got it, as they do in the other subjects.
 */
import { isCorrect } from "./homework/marking";

export interface QuizAnswer {
  question: string;
  answer: string;
  /** Other ways of writing the right answer. */
  accept?: string[];
}

/**
 * An answer as a pupil could type it: no dollar signs, and LaTeX turned into
 * the plain form. Saved lessons write a half as "$\\frac{1}{2}$" and two and
 * three quarters as "$2\\frac{3}{4}$".
 */
export function plain(text: string): string {
  return text
    .replace(/\$/g, "")
    .replace(/\\(?:text|mathrm|textbf)\{([^{}]*)\}/g, "$1")
    .replace(/(\d)\s*\\[dt]?frac\{([^{}]+)\}\{([^{}]+)\}/g, "$1 $2/$3")
    .replace(/\\[dt]?frac\{([^{}]+)\}\{([^{}]+)\}/g, "$1/$2")
    .replace(/\\times/g, "×")
    .replace(/\\div/g, "÷")
    .replace(/\\%/g, "%")
    .replace(/\\(?:,|;|!| )/g, " ")
    .replace(/\^\{?\\circ\}?/g, "°")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The right answers in an answer line. "4/10, or 2/5" is two of them; so is
 * "2 6/100, or 2 3/50 in its simplest form".
 */
export function answersIn(answer: string): string[] {
  let text = plain(answer);
  // "2/7 = 4/14" for "Complete 2/7 = □/14": the answer is what follows the
  // equals sign. Left alone when there are words, where "=" is part of a reason.
  if (text.includes("=") && !/[a-z]{3,}/i.test(text)) text = text.slice(text.lastIndexOf("=") + 1).trim();
  // "which/that": two words either of which is right. Not "3/4", and not "km/h".
  if (/^[a-z]{2,}\/[a-z]{2,}$/i.test(text)) return text.split("/");
  return text
    .split(/\s*,?\s+or\s+/i)
    .map((part) => part.replace(/\s+in (?:its )?(?:simplest|lowest) (?:form|terms)\.?$/i, "").replace(/[.]$/, "").trim())
    .filter(Boolean);
}

/**
 * Whether a typed answer to this question can be marked fairly.
 *
 * It can when every right answer is short: a number, a fraction, a few words,
 * a short list. It cannot when the answer explains, gives an example of many
 * possible answers, or runs to a sentence.
 */
export function canBeMarked(question: QuizAnswer): boolean {
  if (/\bexplain\b|\bdescribe\b|\bgive (?:an|one|two) (?:example|reason)|\bwrite (?:two|three|some|a sentence)\b|\bhow do you know\b|\bwhy\b/i.test(question.question)) return false;
  // Done on paper or by pairing things up: there is no one line to type.
  if (/^\s*(?:match|draw|shade|sketch|plot|label|colour)\b/i.test(question.question)) return false;
  const answers = [...answersIn(question.answer), ...(question.accept ?? [])];
  if (answers.length === 0) return false;
  return answers.every((answer) => {
    // A colon between digits is a ratio or a time ("2:5", "3:45"); a colon
    // after a word is a label ("Nearest 10,000: 360,000").
    if (/\bbecause\b|\baccept\b|\bexample|\bany\b|\bso\b|:(?!\s*\d)|[a-z]\s*:|;|=/i.test(answer)) return false;
    // "8, 16, 24, 32, 40" is five short parts, not one long answer.
    const parts = answer.split(/\s*,\s+|\s+and\s+/).filter(Boolean);
    return parts.every((part) => part.split(/\s+/).length <= 4);
  });
}

const BLANK = /□|\\square|\\Box|_{2,}|\[\s*\]|\(\s*\)|\?(?=\s*[=/×÷+\-)}])/;
const numbersIn = (text: string) => plain(text).replace(/,(?=\d{3}\b)/g, "").match(/\d+(?:\.\d+)?/g) ?? [];

/**
 * For a question with a box to fill, the number that goes in the box.
 *
 * "Complete 2/7 = □/14" is answered "4/14" in a lesson, but a pupil fills the
 * box and types "4". The number wanted is the one in the answer that is not
 * already in the question. Null when the question has no box, or when it is
 * not clear which number that is.
 */
export function missingNumber(question: string, answer: string): string | null {
  if (!BLANK.test(question)) return null;
  const given = new Set(numbersIn(question));
  const fresh = [...new Set(numbersIn(answersIn(answer)[0] ?? ""))].filter((n) => !given.has(n));
  return fresh.length === 1 ? fresh[0] : null;
}

const RATIO = /^\d+(?:\.\d+)?(?:\s*:\s*\d+(?:\.\d+)?)+$/;
const ratioParts = (text: string) => text.split(":").map((part) => Number(part.trim()));

/**
 * Two ratios that say the same thing: 4:6 and 2:3. When the question asks for
 * the simplest form, only the answer as written will do.
 */
function sameRatio(typed: string, expected: string, question: string): boolean {
  const a = ratioParts(typed);
  const b = ratioParts(expected);
  if (a.length !== b.length || a.some((n) => !(n > 0)) || b.some((n) => !(n > 0))) return false;
  if (a.every((n, i) => n === b[i])) return true;
  if (/simpl|lowest terms/i.test(question)) return false;
  return a.every((n, i) => Math.abs(n * b[0] - b[i] * a[0]) < 1e-9);
}

/** Whether what the pupil typed is right. Only meaningful when `canBeMarked` says so. */
export function quizAnswerCorrect(response: string, question: QuizAnswer): boolean {
  let typed = plain(response ?? "");
  if (!typed) return false;
  // A pupil who writes the whole line out, "2/7 = 4/14", is judged on its end.
  if (typed.includes("=") && !/[a-z]{3,}/i.test(typed)) typed = typed.slice(typed.lastIndexOf("=") + 1).trim();
  const [first, ...rest] = answersIn(question.answer);
  if (!first) return false;
  const all = [first, ...rest, ...(question.accept ?? []).map(plain)];
  if (RATIO.test(typed)) return all.some((answer) => RATIO.test(answer) && sameRatio(typed, answer, question.question));
  // A ratio is not answered by one of its numbers, or by a fraction.
  if (all.every((answer) => RATIO.test(answer))) return false;
  const box = missingNumber(question.question, question.answer);
  return isCorrect(typed, { question: question.question, answer: first, accept: [...rest, ...(question.accept ?? []), ...(box ? [box] : [])] });
}

/** What the quiz route adds to its brief when the answers will be typed and marked. */
export const MARKED_QUIZ_RULES = `This quiz is TYPED by the pupil and MARKED BY A COMPUTER, so every question must have exactly one short answer:
- The answer is a number, a fraction, a decimal, an amount with its unit ("350 cm"), "yes" or "no", or at most three words.
- Never ask the pupil to explain, describe, say why or how they know, give an example, write two or more of something, list, circle or tick.
- Never write a question with several possible right answers. Not "Write a fraction equivalent to 2/3" but "Complete: 2/3 = □/12".
- Put only the answer in "answer": no working, no sentence, no "because".
- If the answer can properly be written another way, put the other ways in "accept": for 4/10 that is ["2/5"].
- Do not use LaTeX or dollar signs. Write fractions as 3/4.`;

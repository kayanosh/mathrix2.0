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

const plain = (text: string) => text.replace(/\$/g, "").replace(/\\(?:text|mathrm)\{([^{}]*)\}/g, "$1").replace(/\s+/g, " ").trim();

/**
 * The right answers in an answer line. "4/10, or 2/5" is two of them; so is
 * "2 6/100, or 2 3/50 in its simplest form".
 */
export function answersIn(answer: string): string[] {
  return plain(answer)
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
  const answers = [...answersIn(question.answer), ...(question.accept ?? [])];
  if (answers.length === 0) return false;
  return answers.every((answer) => {
    if (/\bbecause\b|\baccept\b|\bexample|\bany\b|\bso\b|:|;|=/i.test(answer)) return false;
    // "8, 16, 24, 32, 40" is five short parts, not one long answer.
    const parts = answer.split(/\s*,\s+|\s+and\s+/).filter(Boolean);
    return parts.every((part) => part.split(/\s+/).length <= 4);
  });
}

/** Whether what the pupil typed is right. Only meaningful when `canBeMarked` says so. */
export function quizAnswerCorrect(response: string, question: QuizAnswer): boolean {
  const typed = plain(response ?? "");
  if (!typed) return false;
  const [first, ...rest] = answersIn(question.answer);
  if (!first) return false;
  return isCorrect(typed, { question: question.question, answer: first, accept: [...rest, ...(question.accept ?? [])] });
}

/** What the quiz route adds to its brief when the answers will be typed and marked. */
export const MARKED_QUIZ_RULES = `This quiz is TYPED by the pupil and MARKED BY A COMPUTER, so every question must have exactly one short answer:
- The answer is a number, a fraction, a decimal, an amount with its unit ("350 cm"), "yes" or "no", or at most three words.
- Never ask the pupil to explain, describe, say why or how they know, give an example, write two or more of something, list, circle or tick.
- Never write a question with several possible right answers. Not "Write a fraction equivalent to 2/3" but "Complete: 2/3 = □/12".
- Put only the answer in "answer": no working, no sentence, no "because".
- If the answer can properly be written another way, put the other ways in "accept": for 4/10 that is ["2/5"].
- Do not use LaTeX or dollar signs. Write fractions as 3/4.`;

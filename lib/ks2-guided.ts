/**
 * Guided practice: the "we do" between a lesson and practising alone.
 *
 * Guided used to be a second lesson: the same thirteen boxes as Learn, in the
 * same order, with a different example. Now it is a short run of questions the
 * pupil answers one at a time, with a hint when they want one, a second go
 * when they are wrong, and the answer explained if they are still stuck.
 *
 * This file is the part that can be tested without a page: which questions
 * make up a session, what the hints are, and how an answer is judged. The
 * answers themselves stay on the server (see app/api/ks2-guided), as they
 * always have for these questions.
 */
import { canBeMarked, plain, quizAnswerCorrect } from "./ks2-quiz-marking";

/** A practice question as a lesson holds it. Older lessons have one `hint`; newer ones a ladder of `hints`. */
export interface GuidedSource {
  question?: string;
  answer?: string;
  hint?: string;
  hints?: string[];
  accept?: string[];
}

export interface GuidedLessonLike {
  guidedPractice?: GuidedSource[];
  tryThis?: GuidedSource | null;
}

export interface GuidedItem {
  /** Where the question lives in the lesson, which is how the server finds its answer. */
  from: "guided" | "try";
  index: number;
  question: string;
  hints: string[];
}

/** How many tries a pupil gets before they are shown the answer. */
export const GUIDED_TRIES = 2;
const MAX_GUIDED = 4;

const same = (a: string, b: string) => plain(a).toLowerCase() === plain(b).toLowerCase();

/** The hints for a question, smallest first, without repeats or blanks. */
export function hintsOf(source: GuidedSource): string[] {
  const all = [...(Array.isArray(source.hints) ? source.hints : []), source.hint ?? ""].map((h) => String(h ?? "").trim()).filter(Boolean);
  return all.filter((hint, i) => all.findIndex((other) => same(other, hint)) === i).slice(0, 3);
}

/**
 * The questions of a session: the lesson's guided questions, which come with
 * hints, then its "now you try" question with none, as the step towards
 * working alone.
 */
export function guidedItems(lesson: GuidedLessonLike): GuidedItem[] {
  const items: GuidedItem[] = [];
  (lesson.guidedPractice ?? []).forEach((source, index) => {
    const question = String(source?.question ?? "").trim();
    if (!question || items.length >= MAX_GUIDED || items.some((i) => same(i.question, question))) return;
    items.push({ from: "guided", index, question, hints: hintsOf(source) });
  });
  const last = String(lesson.tryThis?.question ?? "").trim();
  if (last && !items.some((i) => same(i.question, last))) items.push({ from: "try", index: 0, question: last, hints: [] });
  return items;
}

export interface GuidedVerdict {
  /** False when the answer is one a computer cannot judge: the pupil is shown it and decides. */
  judged: boolean;
  correct: boolean;
  /** Sent once the pupil is right, has had their tries, or has to check it themselves. */
  answer?: string;
}

/**
 * Judge one try. `tries` is how many the pupil has now had at this question,
 * this one included.
 */
export function judgeGuided(source: GuidedSource, response: string, tries: number): GuidedVerdict {
  const question = { question: String(source.question ?? ""), answer: String(source.answer ?? ""), accept: source.accept };
  if (!question.answer.trim()) return { judged: false, correct: false };
  if (!canBeMarked(question)) return { judged: false, correct: false, answer: question.answer };
  const correct = quizAnswerCorrect(response, question);
  return { judged: true, correct, ...(correct || tries >= GUIDED_TRIES ? { answer: question.answer } : {}) };
}

/** A question that points at a picture: the graph, table or shape from the worked example is shown with it. */
export function refersToPicture(question: string): boolean {
  return /\b(?:line graph|bar chart|pie chart|pictogram|graph|chart|table|timetable|diagram|grid|shape|number line|point [A-Z]\b|shown|above|below)\b/i.test(question);
}

const PICTURE_KINDS: Array<[RegExp, string[]]> = [
  [/\b(?:line graph|bar chart|pie chart|pictogram|graph|chart)\b/i, ["chart", "coordinate_graph"]],
  [/\b(?:coordinates?|grid|quadrant|point [A-Z])\b/i, ["coordinate_graph"]],
  [/\b(?:table|timetable)\b/i, ["table"]],
  [/\bnumber line\b/i, ["number_line"]],
  [/\b(?:shape|diagram|triangle|rectangle|angle)\b/i, ["labeled_shape"]],
];

/**
 * The part of the worked example's picture a question needs.
 *
 * Only the kind it names. A lesson on reading a line graph has the graph and,
 * beside it, a table of the values read from it: a question about the graph is
 * shown the graph, and not the table that answers it.
 */
export function pictureFor<B extends { type: string }>(question: string, blocks: B[]): B[] {
  if (!refersToPicture(question) || blocks.length === 0) return [];
  for (const [words, kinds] of PICTURE_KINDS) {
    if (!words.test(question)) continue;
    const match = blocks.filter((b) => kinds.includes(b.type));
    if (match.length) return match.slice(0, 1);
  }
  // "Shown above": whatever the example's first picture is.
  return blocks.slice(0, 1);
}

export interface GuidedOutcome {
  /** Right on the first try, right on a later try, shown the answer, or checked by the pupil. */
  result: "first" | "later" | "shown" | "self_right" | "self_wrong";
  hintsUsed: number;
}

/** What to say at the end, and whether the pupil looks ready to work alone. */
export function guidedSummary(outcomes: GuidedOutcome[]) {
  const right = outcomes.filter((o) => o.result === "first" || o.result === "later" || o.result === "self_right").length;
  const firstTime = outcomes.filter((o) => o.result === "first" || o.result === "self_right").length;
  const hints = outcomes.reduce((sum, o) => sum + o.hintsUsed, 0);
  const total = outcomes.length;
  const ready = total > 0 && firstTime >= Math.ceil(total * 0.6);
  return {
    total,
    right,
    firstTime,
    hints,
    ready,
    message: ready
      ? "You are ready to practise on your own."
      : right >= Math.ceil(total / 2)
        ? "Good work. One more go will make it stick."
        : "This one is tricky. Have another look at the lesson, then try again.",
  };
}

/**
 * What a model is told when it writes the questions for guided practice.
 * Lessons saved before this have one hint a question and are still used.
 */
export const GUIDED_PRACTICE_RULES = `This is GUIDED PRACTICE: the pupil answers "guidedPractice" one question at a time on screen, with hints, and a computer marks each answer.
- Write exactly 4 "guidedPractice" questions on THIS skill, each a little harder than the one before. Do not reuse the worked example's numbers.
- Each has "hints": two of them. The first is a nudge that gives nothing away ("What is the denominator multiplied by?"). The second gives the first step with its numbers ("5 × 2 = 10, so multiply the top by 2 as well."). Neither states the answer. Also put the first hint in "hint".
- Each "answer" is one short answer: a number, a fraction, an amount with its unit, "yes" or "no", or at most three words. No working, no sentence.
- Never ask the pupil to explain, describe, say why, give an example, or write two of something.
- If the answer can properly be written another way, list the other ways in "accept".
- A question may point at the worked example's graph, table or shape, which will be shown with it. Otherwise it must be answerable from its own words.
- "tryThis" is the last question, done with no hint: the same skill, new numbers, one short answer.`;

/**
 * A second opinion on a new KS2 maths lesson's answers before it is saved.
 *
 * The lesson's own answers are only corrected where a built-in method can
 * work the question out (lib/ks2-maths-accuracy.ts). Everything else (an
 * estimate, a word problem, a "which is…", a reasoning question) went to every
 * pupil and teacher exactly as the writer wrote it. So a second model solves
 * each question afresh: a practice question it disagrees with is taken out,
 * and a lesson whose worked example or quick check it disagrees with is
 * written again rather than taught. Server only.
 */
import { askOpenAI, SOL_MODEL } from "./ai-models";
import { check } from "./checker";
import { passedChecks, type SheetQuestion } from "./topic-sheets";

/** One answer in a lesson, and where it sits. */
export interface LessonAnswer {
  id: number;
  where: "worked" | "guided" | "independent" | "quick" | "try";
  index: number;
  question: string;
  answer: string;
  /** The picture that goes with it (the worked example's board), as data. */
  picture?: string;
}

type Item = { question?: unknown; answer?: unknown };
export interface CheckableLesson {
  workedExample?: { question?: string; answer?: string; whiteboard?: { blocks?: unknown[] } };
  guidedPractice?: Item[];
  independentPractice?: Item[];
  quickCheck?: Item;
  tryThis?: { question: string; answer: string };
}

/** Every question in the lesson that comes with an answer, numbered for the checker. */
export function lessonAnswers(lesson: CheckableLesson): LessonAnswer[] {
  const out: LessonAnswer[] = [];
  const add = (where: LessonAnswer["where"], index: number, item: Item | undefined) => {
    const question = String(item?.question ?? "").trim();
    const answer = String(item?.answer ?? "").trim();
    if (question && answer) out.push({ id: out.length + 1, where, index, question, answer });
  };
  add("worked", 0, lesson.workedExample);
  // The worked example is read off its board (a pie chart, a line graph):
  // the checker gets the board, or it marks the question unanswerable.
  const blocks = lesson.workedExample?.whiteboard?.blocks;
  if (out[0]?.where === "worked" && Array.isArray(blocks) && blocks.length > 0) {
    out[0].picture = JSON.stringify(blocks).slice(0, 3000);
  }
  (lesson.guidedPractice ?? []).forEach((item, i) => add("guided", i, item));
  (lesson.independentPractice ?? []).forEach((item, i) => add("independent", i, item));
  add("quick", 0, lesson.quickCheck);
  add("try", 0, lesson.tryThis);
  return out;
}

export function buildKS2CheckPrompt(): string {
  return `You are a UK primary school maths teacher checking the answers in a Key Stage 2 lesson before it is taught.

For each question you are given:
1. Work it out yourself first, as a Year 5 or Year 6 pupil would be taught to. Do not look at the given answer until you have your own.
2. Decide whether the given answer is right. An equivalent form is right (3/4 and 0.75; 7445 and 7,445; "about 10,000 cm³" for an estimate made by sensible rounding). Units may be left off if the number is right.
3. A question asking to choose, compare, classify, explain or say yes or no is right when the given answer makes the right choice and any reason it gives is true.
4. A question may come with "picture": the chart, graph or diagram the pupil sees, as data. Read it as the pupil would.
5. A question asking the pupil to draw, plot or complete a chart or graph is right when the given answer describes what they draw correctly.
6. The question must make sense as written and have the answer given. A question that needs a picture with none given, or could have more than one answer when only one is given, is not right.

Be strict about the mathematics and generous about wording.

Return ONLY valid JSON, no markdown fences, with one entry per question:
{ "checks": [{ "id": 1, "myAnswer": "your own answer", "correct": true, "problem": "" }] }`;
}

/**
 * The lesson with each practice question the checker disagreed with taken
 * out, and whether its worked example or quick check is wrong (which a lesson
 * cannot be taught without). Nothing is taken out when no check could be made.
 */
export function applyAnswerChecks<T extends CheckableLesson>(
  lesson: T,
  answers: LessonAnswer[],
  passed: Set<number> | null,
): { lesson: T; workedWrong: boolean; quickWrong: boolean; removed: LessonAnswer[] } {
  if (!passed) return { lesson, workedWrong: false, quickWrong: false, removed: [] };
  const wrong = answers.filter((a) => !passed.has(a.id));
  const out = { ...lesson };
  const without = (list: Item[] | undefined, where: LessonAnswer["where"]) => {
    if (!list) return list;
    const drop = new Set(wrong.filter((w) => w.where === where).map((w) => w.index));
    const kept = list.filter((_, i) => !drop.has(i));
    // A practice list is never emptied: a lesson with none is worse than one
    // with a question the checker doubted, which the review queue then shows.
    return kept.length > 0 ? kept : list;
  };
  out.guidedPractice = without(lesson.guidedPractice, "guided");
  out.independentPractice = without(lesson.independentPractice, "independent");
  if (wrong.some((w) => w.where === "try")) delete out.tryThis;
  return {
    lesson: out,
    workedWrong: wrong.some((w) => w.where === "worked"),
    quickWrong: wrong.some((w) => w.where === "quick"),
    removed: wrong.filter((w) => w.where !== "worked" && w.where !== "quick"),
  };
}

/** Why the checker disagreed, by answer id, read from its reply. */
function reasons(raw: string): Map<number, string> {
  const out = new Map<number, string>();
  try {
    const checks = (JSON.parse(raw.replace(/^```(?:json)?|```$/gim, "").trim()) as { checks?: unknown }).checks;
    if (Array.isArray(checks)) {
      for (const c of checks as { id?: unknown; correct?: unknown; myAnswer?: unknown; problem?: unknown }[]) {
        if (c?.correct !== true) out.set(Number(c?.id), `${String(c?.problem ?? "")} (checker: ${String(c?.myAnswer ?? "")})`.trim());
      }
    }
  } catch {
    // No reasons, only the verdict.
  }
  return out;
}

/**
 * The checker's verdict on every answer: the ids it agreed with (null when no
 * check could be made), and its reason for each one it did not, for the log.
 */
export async function checkLessonAnswers(answers: LessonAnswer[]): Promise<{ passed: Set<number> | null; why: Map<number, string> }> {
  if (answers.length === 0) return { passed: new Set(), why: new Map() };
  const system = buildKS2CheckPrompt();
  const input = JSON.stringify(answers.map((a) => ({ id: a.id, question: a.question, ...(a.picture ? { picture: a.picture } : {}), givenAnswer: a.answer })));
  const known = answers.map((a) => ({ id: a.id }) as SheetQuestion);
  try {
    const reply = await check({ system, input: [{ type: "text", text: input }] });
    const passed = passedChecks(reply.text, known);
    if (passed) return { passed, why: reasons(reply.text) };
  } catch {
    // Reported by the checker. Sol checks instead.
  }
  try {
    const reply = await askOpenAI({ model: SOL_MODEL, system, messages: [{ role: "user", content: input }], json: true, maxTokens: 8000 });
    return { passed: passedChecks(reply.content, known), why: reasons(reply.content) };
  } catch (err) {
    console.error("[ks2-lesson] answer check failed:", (err as Error).message);
    return { passed: null, why: new Map() };
  }
}

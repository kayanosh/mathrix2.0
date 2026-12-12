/**
 * The end-of-grade exam on Topics by grade: a printable paper covering every
 * topic in one grade, with its mark scheme.
 *
 * It is put together from the grade's saved topic sheets, whose answers were
 * all checked by a second AI when the sheets were written, so it needs no new
 * writing: it opens at once and costs nothing. Every topic gives its
 * exam-style question (or its hardest), and if that is fewer than
 * EXAM_MIN_QUESTIONS questions, topics give a second one in turn. The same
 * sheets always give the same exam.
 *
 * Pure: the route (app/api/grade-exam) loads the sheets.
 */
import { PRACTICE_SETS, type Grade, type GradeTopic } from "@/lib/grade-topics";
import type { GradeSheet } from "@/lib/grade-sheets";
import type { SheetQuestion } from "@/lib/topic-sheets";

export const EXAM_MIN_QUESTIONS = 20;
export const EXAM_MAX_QUESTIONS = 25;

export interface GradeExam {
  grade: Grade;
  questions: SheetQuestion[];
  totalMarks: number;
  minutes: number;
  /** Topics the exam covers. */
  topics: string[];
  /** Topics left out because their questions aren't written yet. */
  missing: string[];
  /** True when every sheet it came from was checked. */
  checked: boolean;
}

const RANK: Record<SheetQuestion["difficulty"], number> = { exam: 0, hard: 1, medium: 2, easy: 3 };

/** A topic's questions, best for an exam first: exam-style, then hard, then by id. */
function examOrder(questions: SheetQuestion[]): SheetQuestion[] {
  return [...questions].sort((a, b) => RANK[a.difficulty] - RANK[b.difficulty] || a.id - b.id);
}

/** About a minute and a quarter a mark, in fives, at least half an hour. */
export function examMinutes(marks: number): number {
  return Math.max(30, Math.round((marks * 1.25) / 5) * 5);
}

/**
 * The exam for one grade, from its topics (in teaching order) and their saved
 * sheets. A topic with no sheet is listed in `missing`.
 */
export function buildGradeExam(grade: Grade, topics: GradeTopic[], sheets: Map<string, GradeSheet>): GradeExam {
  const pools = topics
    .map((topic) => ({ topic, pool: examOrder(sheets.get(topic.id)?.questions ?? []) }))
    .filter(({ pool }) => pool.length > 0);
  const missing = topics.filter((t) => !(sheets.get(t.id)?.questions.length)).map((t) => t.name);

  // One from each topic, then a second from each in turn, until there are enough.
  const picked: Array<{ topic: GradeTopic; q: SheetQuestion }> = [];
  for (let round = 0; picked.length < EXAM_MAX_QUESTIONS; round++) {
    if (round > 0 && picked.length >= EXAM_MIN_QUESTIONS) break;
    let added = false;
    for (const { topic, pool } of pools) {
      if (picked.length >= EXAM_MAX_QUESTIONS) break;
      if (round > 0 && picked.length >= EXAM_MIN_QUESTIONS) break;
      const q = pool[round];
      // A second question only if it is at least medium: an exam isn't padded with warm-ups.
      if (!q || (round > 0 && q.difficulty === "easy")) continue;
      picked.push({ topic, q });
      added = true;
    }
    if (!added) break;
  }

  // In teaching order, each topic's questions together, numbered 1 to n.
  const order = new Map(pools.map(({ topic }, i) => [topic.id, i]));
  picked.sort((a, b) => (order.get(a.topic.id) ?? 0) - (order.get(b.topic.id) ?? 0));
  const questions = picked.map(({ topic, q }, i) => ({ ...q, id: i + 1, subtopic: topic.name }));
  const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);
  const used = new Set(picked.map((p) => p.topic.id));

  return {
    grade,
    questions,
    totalMarks,
    minutes: examMinutes(totalMarks),
    topics: pools.filter(({ topic }) => used.has(topic.id)).map(({ topic }) => topic.name),
    missing,
    checked: pools.every(({ topic }) => sheets.get(topic.id)?.checked !== false),
  };
}

/**
 * A topic's sheet as a printable worksheet: Warm-up, Practice and Exam-style,
 * numbered straight through.
 */
export function sheetSections(sheet: GradeSheet): { heading: string; questions: SheetQuestion[] }[] {
  let n = 0;
  return PRACTICE_SETS.map((set) => ({
    heading: set.name,
    questions: sheet.questions.filter((q) => set.difficulties.includes(q.difficulty)).map((q) => ({ ...q, id: ++n })),
  })).filter((s) => s.questions.length > 0);
}

/**
 * Marking an A-level paper sat online (components/alevel/OnlineExam.tsx).
 *
 * A typed final answer the question's own rule marks right earns every mark.
 * A wrong or missing one can still earn method marks, as in the real exam:
 * the student reads the worked solution and gives themselves the marks their
 * working earned, up to one fewer than the question is worth. A proof or
 * explanation (marked "self") is marked against the model answer, up to full
 * marks. The paper's score, its topics and a grade estimate follow.
 *
 * Pure: the page and the tests share it.
 */
import { markALevelAnswer } from "@/lib/alevel/answer";
import { estimateGrade, type GradeEstimate, type Level } from "@/lib/alevel/boundaries";
import type { ALevelPaper } from "@/lib/alevel/exams";
import type { ALevelQuestion } from "@/lib/alevel/question";
import type { ALevelBoard } from "@/lib/alevel/syllabus";

export interface ExamAnswer {
  /** What the student typed (or wrote, for a proof). */
  typed: string;
  /** Marks they gave themselves for method, after reading the working. */
  selfMarks?: number;
  flagged?: boolean;
}

export type QuestionOutcome = "right" | "self" | "wrong" | "blank";

export interface QuestionResult {
  question: ALevelQuestion;
  outcome: QuestionOutcome;
  marks: number;
  /** Whether the student still has to give themselves marks for this one. */
  needsSelfMark: boolean;
}

/** Every question in a paper, in order. */
export const paperQuestions = (paper: ALevelPaper) => paper.sections.flatMap((s) => s.questions);

/** Is a typed answer right by the question's rule? (Never for a self-marked question.) */
export function autoRight(q: ALevelQuestion, typed: string): boolean {
  if (q.accept.kind === "self" || !typed.trim()) return false;
  try {
    return markALevelAnswer(typed, q.accept);
  } catch {
    return false;
  }
}

/** The most a student may give themselves: full marks for a proof, one fewer than full for a wrong final answer. */
export function maxSelfMarks(q: ALevelQuestion): number {
  return q.accept.kind === "self" ? q.marks : Math.max(0, q.marks - 1);
}

export function markQuestion(q: ALevelQuestion, answer: ExamAnswer | undefined): QuestionResult {
  const typed = answer?.typed ?? "";
  if (autoRight(q, typed)) return { question: q, outcome: "right", marks: q.marks, needsSelfMark: false };
  const self = answer?.selfMarks;
  const given = typeof self === "number" ? Math.max(0, Math.min(maxSelfMarks(q), Math.round(self))) : 0;
  const blank = !typed.trim();
  return {
    question: q,
    outcome: q.accept.kind === "self" && given > 0 ? "self" : blank ? "blank" : given > 0 ? "self" : "wrong",
    marks: given,
    needsSelfMark: typeof self !== "number",
  };
}

export interface PaperResult {
  results: QuestionResult[];
  score: number;
  total: number;
  percent: number;
  /** Marks by topic, worst share first. */
  byTopic: Array<{ topic: string; score: number; total: number }>;
  grade: GradeEstimate;
}

export function markPaper(paper: ALevelPaper, answers: Record<string, ExamAnswer>, opts: { level?: Level; board?: ALevelBoard | null } = {}): PaperResult {
  const results = paperQuestions(paper).map((q) => markQuestion(q, answers[q.id]));
  const score = results.reduce((n, r) => n + r.marks, 0);
  const total = results.reduce((n, r) => n + r.question.marks, 0);
  const topics = new Map<string, { score: number; total: number }>();
  for (const r of results) {
    const t = topics.get(r.question.topic) ?? { score: 0, total: 0 };
    t.score += r.marks;
    t.total += r.question.marks;
    topics.set(r.question.topic, t);
  }
  const byTopic = [...topics].map(([topic, t]) => ({ topic, ...t })).sort((a, b) => a.score / a.total - b.score / b.total || b.total - a.total);
  return {
    results,
    score,
    total,
    percent: total ? Math.round((score / total) * 100) : 0,
    byTopic,
    grade: estimateGrade(score, total, opts.level ?? "A-level", opts.board ?? null),
  };
}

/** A question cut to about `n` characters for a list, never inside a piece of maths. */
export function shorten(text: string, n: number): string {
  if (text.length <= n) return text;
  let cut = text.slice(0, n - 1);
  // An odd number of $ means the cut is inside maths: end before that piece.
  if ((cut.match(/\$/g) ?? []).length % 2 === 1) cut = cut.slice(0, cut.lastIndexOf("$"));
  return `${cut.trimEnd()}…`;
}

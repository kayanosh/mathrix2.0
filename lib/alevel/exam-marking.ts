/**
 * Marking an A-level paper sat online (components/alevel/OnlineExam.tsx).
 *
 * The student never gives themselves a mark. A typed final answer the
 * question's own rule marks right earns every mark at once, unless the
 * question asks for something to be shown, explained or drawn as well
 * (needsWorking): a final answer doesn't show that. Everything else with any
 * work in it, typed or photographed, goes to Mr Mathrix
 * (lib/alevel/examiner.ts), who marks it as an examiner would: a mark at a
 * time, method marks included. A question left blank scores 0. The paper's
 * score, its topics and a grade estimate follow.
 *
 * Pure: the page and the tests share it.
 */
import { markALevelAnswer } from "@/lib/alevel/answer";
import { estimateGrade, type GradeEstimate, type Level } from "@/lib/alevel/boundaries";
import type { ALevelPaper } from "@/lib/alevel/exams";
import type { ALevelQuestion } from "@/lib/alevel/question";
import type { ALevelBoard } from "@/lib/alevel/syllabus";

/** One of a question's marks: whether it was earned, and what for. */
export interface MarkLine {
  got: boolean;
  for: string;
}

/** A question as Mr Mathrix marked it: one line for each mark it is worth. */
export interface ExaminerMark {
  lines: MarkLine[];
  /** A sentence or two to the student: what cost marks, and how to earn them. */
  feedback: string;
  /** The photo of the working couldn't be read. */
  unreadable?: boolean;
}

export interface ExamAnswer {
  /** The final answer typed (or the whole answer, for a proof). */
  typed: string;
  /** Working typed out, where it isn't photographed. */
  working?: string;
  flagged?: boolean;
  marked?: ExaminerMark;
  /** Given every mark for its final answer before needsWorking was asked for: an old result stays as it was. */
  settled?: boolean;
}

export type QuestionOutcome = "right" | "marked" | "blank" | "waiting";

export interface QuestionResult {
  question: ALevelQuestion;
  outcome: QuestionOutcome;
  marks: number;
}

/** The working photographed: by question id, and whole pages (any questions) under PAGES. */
export type ExamPhotos = Record<string, string[]>;
export const PAGES = "pages";
export const MAX_PHOTOS = 3;
export const MAX_PAGES = 12;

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

/** Words that ask for more than a final answer: something shown, explained, described, drawn or concluded. */
const ASKS_FOR_WORKING =
  /\b(?:show|showing|prove|proving|disprove|verify|explain|explaining|reasons?|justify|justifying|comment|interpret|describe|compare|criticise|suggest|sketch|draw(?! level)|hypothes[ei]s|assumptions?|limitations?|conclusion|conclude|determine whether)\b/i;

/** Does the question ask for something its final answer alone can't show? */
export const needsWorking = (q: ALevelQuestion): boolean => q.accept.kind !== "self" && ASKS_FOR_WORKING.test(q.question);

/** Has the student typed a final answer to such a question, and nothing else? Marks would be lost. */
export function onlyFinalAnswer(q: ALevelQuestion, answer: ExamAnswer | undefined, photos: ExamPhotos = {}): boolean {
  return needsWorking(q) && !!answer?.typed?.trim() && !answer.working?.trim() && !photos[q.id]?.length && !photos[PAGES]?.length;
}

/** Is there anything of the student's to mark for this question? Whole pages may hold any of them. */
export function hasWork(q: ALevelQuestion, answer: ExamAnswer | undefined, photos: ExamPhotos = {}): boolean {
  return !!(answer?.typed?.trim() || answer?.working?.trim() || photos[q.id]?.length || photos[PAGES]?.length);
}

export function markQuestion(q: ALevelQuestion, answer: ExamAnswer | undefined, photos: ExamPhotos = {}): QuestionResult {
  if (autoRight(q, answer?.typed ?? "") && (answer?.settled || !needsWorking(q))) return { question: q, outcome: "right", marks: q.marks };
  if (answer?.marked) {
    const marks = Math.min(q.marks, answer.marked.lines.filter((l) => l.got).length);
    return { question: q, outcome: "marked", marks };
  }
  return { question: q, outcome: hasWork(q, answer, photos) ? "waiting" : "blank", marks: 0 };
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

export function markPaper(
  paper: ALevelPaper,
  answers: Record<string, ExamAnswer>,
  opts: { level?: Level; board?: ALevelBoard | null; photos?: ExamPhotos } = {},
): PaperResult {
  const results = paperQuestions(paper).map((q) => markQuestion(q, answers[q.id], opts.photos));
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

/** One question as it is sent to be marked. */
export interface ToMark {
  id: string;
  /** Its number on the paper, to find it on a page of working. */
  number: number;
  typed: string;
  working: string;
  photos: string[];
}

/** Questions to a request: few enough to mark carefully, and to come back in good time. */
export const BATCH_QUESTIONS = 4;
/** The most a request may hold, in characters: the server takes 4.5 MB. */
export const BATCH_CHARS = 4_200_000;

/** Split what is to be marked into requests. Whole pages of working go with every one. */
export function markingBatches(items: ToMark[], pages: string[] = []): ToMark[][] {
  const base = pages.reduce((n, p) => n + p.length, 0);
  const size = (i: ToMark) => i.typed.length + i.working.length + i.photos.reduce((n, p) => n + p.length, 0);
  const out: ToMark[][] = [];
  let room = 0;
  for (const item of items) {
    const last = out[out.length - 1];
    if (last && last.length < BATCH_QUESTIONS && size(item) <= room) {
      last.push(item);
      room -= size(item);
    } else {
      out.push([item]);
      room = BATCH_CHARS - base - size(item);
    }
  }
  return out;
}

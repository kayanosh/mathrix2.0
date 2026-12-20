/**
 * "Redo my mistakes": the A-level questions a student got wrong and hasn't got
 * right since, from practice, online exams and the check-in.
 *
 * Signed in, the learning record decides: a question is a mistake when its
 * latest answer was wrong. This browser's practice fills in the rest (it keeps
 * no times, so there a mistake is a question tried and never got right).
 *
 * Pure: the API and the tests share it.
 */
import type { ALevelQuestion } from "@/lib/alevel/question";
import type { ALevelProgress } from "@/lib/alevel/progress";
import { ALEVEL_TOPICS } from "@/lib/alevel/syllabus";
import type { LearningEvent } from "@/lib/learning-record";

export interface QuestionHistory {
  /** The latest answer was right. */
  lastCorrect: boolean;
  /** ISO time of the latest answer. */
  lastAt: string;
  /** Times answered wrong. */
  wrong: number;
}

/** Each A-level question's answers in the record, by question id. */
export function questionHistory(events: LearningEvent[]): Map<string, QuestionHistory> {
  const out = new Map<string, QuestionHistory>();
  const sorted = [...events].filter((e) => e.topicKey.startsWith("alevel:") && e.questionRef).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  for (const e of sorted) {
    const before = out.get(e.questionRef!);
    out.set(e.questionRef!, { lastCorrect: e.correct, lastAt: e.at, wrong: (before?.wrong ?? 0) + (e.correct ? 0 : 1) });
  }
  return out;
}

export interface Mistake {
  id: string;
  topic: string;
  /** Times answered wrong, as far as is known (at least 1). */
  wrong: number;
  /** ISO time of the latest answer, when the record has it. */
  lastAt: string | null;
}

const TOPIC_ORDER = new Map(ALEVEL_TOPICS.map((t, i) => [t.id, i]));

/** The questions to redo, in teaching order (topic by topic, as the bank orders them). */
export function findMistakes(bank: ALevelQuestion[], history: Map<string, QuestionHistory> | null, local: ALevelProgress): Mistake[] {
  const right = new Set(local.right);
  const tried = new Set(local.tried);
  const out: { m: Mistake; at: number }[] = [];
  bank.forEach((q, at) => {
    const h = history?.get(q.id);
    if (h) {
      if (!h.lastCorrect) out.push({ m: { id: q.id, topic: q.topic, wrong: Math.max(1, h.wrong), lastAt: h.lastAt }, at });
    } else if (tried.has(q.id) && !right.has(q.id)) {
      out.push({ m: { id: q.id, topic: q.topic, wrong: 1, lastAt: null }, at });
    }
  });
  return out
    .sort((a, b) => (TOPIC_ORDER.get(a.m.topic) ?? 999) - (TOPIC_ORDER.get(b.m.topic) ?? 999) || a.at - b.at)
    .map((x) => x.m);
}

/** This browser's progress as a page sent it: ids only, capped. */
export function cleanLocal(raw: unknown): ALevelProgress {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.length <= 80).slice(0, 5000) : []);
  return { right: ids(r.right), tried: ids(r.tried) };
}

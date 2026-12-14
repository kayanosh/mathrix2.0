/**
 * "Where am I?": a check-in on the Year 12 basics. One warm-up question from
 * each of 20 Year 12 topics, typed and marked on the spot, then the topics
 * the student got wrong, in teaching order, as where to start.
 *
 * Pure: the questions come from the hand-written bank, always the same ones.
 */
import type { ALevelQuestion } from "@/lib/alevel/question";
import { ALEVEL_TOPICS, type ALevelTopic } from "@/lib/alevel/syllabus";

/** The Year 12 topics the check-in covers, in teaching order: every Pure topic but proof, and the core applied ones. */
export const CHECKIN_TOPICS = [
  ...ALEVEL_TOPICS.filter((t) => t.year === 12 && t.strand === "Pure" && t.id !== "proof-y12").map((t) => t.id),
  "data-measures",
  "probability-y12",
  "binomial-distribution",
  "constant-acceleration",
  "forces-motion",
  "variable-acceleration",
];

export interface CheckInItem {
  topic: ALevelTopic;
  question: ALevelQuestion;
}

/** One typed-answer warm-up question per topic (the first that has one). */
export function checkInQuestions(bank: ALevelQuestion[]): CheckInItem[] {
  const out: CheckInItem[] = [];
  for (const id of CHECKIN_TOPICS) {
    const topic = ALEVEL_TOPICS.find((t) => t.id === id);
    const question = bank.find((q) => q.topic === id && q.set === "warm-up" && q.accept.kind !== "self" && q.accept.kind !== "choice");
    if (topic && question) out.push({ topic, question });
  }
  return out;
}

export interface CheckInResult {
  score: number;
  total: number;
  /** Got wrong or skipped: where to start, in teaching order. */
  startWith: ALevelTopic[];
  secure: ALevelTopic[];
}

export function checkInResult(items: CheckInItem[], right: Set<string>): CheckInResult {
  const startWith = items.filter((i) => !right.has(i.question.id)).map((i) => i.topic);
  const secure = items.filter((i) => right.has(i.question.id)).map((i) => i.topic);
  return { score: secure.length, total: items.length, startWith, secure };
}

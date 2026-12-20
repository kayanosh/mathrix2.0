/**
 * "Where am I?": a check-in on a year's basics. One warm-up question from
 * each of 20 topics of Year 12 (or of Year 13), typed and marked on the spot,
 * then the topics the student got wrong, in teaching order, as where to start.
 *
 * Pure: the questions come from the hand-written bank, always the same ones.
 */
import type { ALevelQuestion } from "@/lib/alevel/question";
import { ALEVEL_TOPICS, type ALevelTopic } from "@/lib/alevel/syllabus";

export type CheckInYear = 12 | 13;

/** The topics each check-in covers, in teaching order: every Pure topic but proof, and the core applied ones. */
export const CHECKIN_TOPICS: Record<CheckInYear, string[]> = {
  12: [
    ...ALEVEL_TOPICS.filter((t) => t.year === 12 && t.strand === "Pure" && t.id !== "proof-y12").map((t) => t.id),
    "data-measures",
    "probability-y12",
    "binomial-distribution",
    "constant-acceleration",
    "forces-motion",
    "variable-acceleration",
  ],
  13: [
    ...ALEVEL_TOPICS.filter((t) => t.year === 13 && t.strand === "Pure" && t.id !== "proof-y13").map((t) => t.id),
    "regression-y13",
    "conditional-probability",
    "normal-distribution",
    "moments",
    "forces-friction",
    "projectiles",
    "applications-forces",
    "further-kinematics",
  ],
};

/** Where a topic's first warm-up isn't the one to ask: it opens with Year 12 work (simplifying fractions), so ask the topic's own. */
export const CHECKIN_PICK: Record<string, string> = {
  "partial-fractions": "partial-fractions-w2",
};

export interface CheckInItem {
  topic: ALevelTopic;
  question: ALevelQuestion;
}

/** One typed-answer warm-up question per topic of the year (the first that has one). */
export function checkInQuestions(bank: ALevelQuestion[], year: CheckInYear = 12): CheckInItem[] {
  const out: CheckInItem[] = [];
  for (const id of CHECKIN_TOPICS[year]) {
    const topic = ALEVEL_TOPICS.find((t) => t.id === id);
    const question =
      bank.find((q) => q.id === CHECKIN_PICK[id]) ??
      bank.find((q) => q.topic === id && q.set === "warm-up" && q.accept.kind !== "self" && q.accept.kind !== "choice");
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

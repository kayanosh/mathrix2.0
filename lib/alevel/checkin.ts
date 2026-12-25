/**
 * "Where am I?": a check-in on a year's basics. One warm-up question from
 * each of 20 topics of Year 12 (or of Year 13), typed and marked on the spot,
 * then the topics the student got wrong, in teaching order, as where to start.
 *
 * Three closer looks, one for each strand of a year (diagnosticQuestions): at
 * Practice level, several questions a topic where there are few topics. And
 * "Ready for A-level?" (readyQuestions): the GCSE work the course starts from.
 *
 * Pure: the questions come from the checked bank, always the same ones.
 */
import { GCSE_READY } from "@/lib/alevel/gcse-ready";
import type { ALevelQuestion } from "@/lib/alevel/question";
import { ALEVEL_TOPICS, type ALevelStrand } from "@/lib/alevel/syllabus";
import { gradeTopicById } from "@/lib/grade-topics";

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

/** A topic as the check-in shows it: an A-level one, or a GCSE one to go back to. */
export interface CheckInTopic {
  id: string;
  name: string;
  /** "Pure", or for a GCSE topic, where A-level uses it. */
  strand: string;
  /** Where to work on it. */
  href: string;
  /** Its key in the learning record. */
  topicKey: string;
}

export interface CheckInItem {
  topic: CheckInTopic;
  question: Pick<ALevelQuestion, "id" | "question" | "answer" | "accept" | "diagram">;
}

const alevelPlace = (id: string): CheckInTopic | null => {
  const t = ALEVEL_TOPICS.find((x) => x.id === id);
  return t ? { id: t.id, name: t.name, strand: t.strand, href: `/a-level/topics/${t.id}`, topicKey: `alevel:${t.id}` } : null;
};
const typed = (q: ALevelQuestion) => q.accept.kind !== "self" && q.accept.kind !== "choice";

/** One typed-answer warm-up question per topic of the year (the first that has one). */
export function checkInQuestions(bank: ALevelQuestion[], year: CheckInYear = 12): CheckInItem[] {
  const out: CheckInItem[] = [];
  for (const id of CHECKIN_TOPICS[year]) {
    const topic = alevelPlace(id);
    const question =
      bank.find((q) => q.id === CHECKIN_PICK[id]) ??
      bank.find((q) => q.topic === id && q.set === "warm-up" && typed(q));
    if (topic && question) out.push({ topic, question });
  }
  return out;
}

/** The closer looks at one strand of a year, by their address: /a-level/check-in?focus=pure&year=12. */
export const FOCUSES = { pure: "Pure", statistics: "Statistics", mechanics: "Mechanics" } as const satisfies Record<string, ALevelStrand>;
export type Focus = keyof typeof FOCUSES;
export const isFocus = (v: unknown): v is Focus => typeof v === "string" && Object.hasOwn(FOCUSES, v);
/** About this many questions in each. */
const DIAGNOSTIC_LENGTH = 15;

/**
 * A diagnostic on one strand of a year: Practice-level questions from every
 * topic, on different subtopics, and more of them for each where the strand has
 * few topics. Never one the online exams keep back.
 */
export function diagnosticQuestions(bank: ALevelQuestion[], focus: Focus, year: CheckInYear): CheckInItem[] {
  const topics = ALEVEL_TOPICS.filter((t) => t.year === year && t.strand === FOCUSES[focus]);
  const each = Math.max(1, Math.round(DIAGNOSTIC_LENGTH / topics.length));
  return topics.flatMap((t) => {
    const pool = bank.filter((q) => q.topic === t.id && q.set === "practice" && !q.examOnly && typed(q));
    const picked: ALevelQuestion[] = [];
    for (const q of pool) if (picked.length < each && !picked.some((p) => p.subtopic === q.subtopic)) picked.push(q);
    for (const q of pool) if (picked.length < each && !picked.includes(q)) picked.push(q);
    return picked.map((question) => ({ topic: alevelPlace(t.id)!, question }));
  });
}

/** "Ready for A-level?": the GCSE questions, each with the GCSE topic to go back to. */
export function readyQuestions(): CheckInItem[] {
  return GCSE_READY.flatMap((q) => {
    const t = gradeTopicById(q.topic);
    return t ? [{ topic: { id: t.id, name: t.name, strand: `GCSE · used in ${q.usedIn}`, href: `/grades/${t.id}`, topicKey: `gcse:${t.id}` }, question: { id: q.id, question: q.question, answer: q.answer, accept: q.accept } }] : [];
  });
}

export interface CheckInResult {
  score: number;
  total: number;
  /** Not every question right: where to start, in teaching order. */
  startWith: CheckInTopic[];
  secure: CheckInTopic[];
}

export function checkInResult(items: CheckInItem[], right: Set<string>): CheckInResult {
  const topics = [...new Map(items.map((i) => [i.topic.id, i.topic])).values()];
  const missed = new Set(items.filter((i) => !right.has(i.question.id)).map((i) => i.topic.id));
  return {
    score: items.filter((i) => right.has(i.question.id)).length,
    total: items.length,
    startWith: topics.filter((t) => missed.has(t.id)),
    secure: topics.filter((t) => !missed.has(t.id)),
  };
}

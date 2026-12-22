/**
 * Where an A-level student stands, for the top of /a-level: how much of the
 * course is secure, the grade they are working at, and the topics to study
 * next, worked out from their answers.
 *
 * Each topic's state comes from the learning record when the student is signed
 * in (lib/learning-record.ts: secure means at least 5 recent answers, 80% of
 * them right), or else from the practice kept in this browser
 * (lib/alevel/progress.ts), judged the same way.
 *
 * The grade follows "Topics by grade" (lib/alevel/grades.ts): a student is
 * working at a grade when at least two thirds of that grade's topics, and of
 * every grade below it, are secure. The grade above is the one they are
 * working towards.
 *
 * Pure: the page and the tests share it.
 */
import { ALEVEL_GRADES, GRADE_TOPICS, gradeOfTopic, type ALevelGrade } from "@/lib/alevel/grades";
import { ALEVEL_TOPICS, type ALevelTopic } from "@/lib/alevel/syllabus";
import type { ALevelProgress } from "@/lib/alevel/progress";
import type { TopicStatus } from "@/lib/learning-record";

export type TopicState = TopicStatus | "new";

export interface TopicStanding {
  state: TopicState;
  /** Answers given on the topic. */
  attempts: number;
  /** Share right among the recent answers, 0 to 1; null with none. */
  accuracy: number | null;
}

/** Share of a grade's topics that must be secure to be working at that grade. */
export const GRADE_SHARE = 2 / 3;
/** How many topics "Study next" lists. */
export const NEXT_COUNT = 3;

/** A topic summary as /api/learning-record returns it. */
export interface RecordTopic {
  topicKey: string;
  status: TopicStatus;
  attempts: number;
  recentAccuracy: number;
}

/** Topic states from the learning record: its A-level topics only. */
export function standingsFromRecord(topics: RecordTopic[]): Map<string, TopicStanding> {
  const out = new Map<string, TopicStanding>();
  for (const t of topics) {
    if (!t.topicKey.startsWith("alevel:")) continue;
    out.set(t.topicKey.slice(7), { state: t.status, attempts: t.attempts, accuracy: t.recentAccuracy });
  }
  return out;
}

/**
 * Topic states from the practice kept in this browser, which has which
 * questions were tried and got right but not when: judged by the learning
 * record's own lines (5 answers, 80% right to be secure; 3 answers, under half
 * right, struggling).
 */
export function standingsFromProgress(progress: ALevelProgress, questionIds: Record<string, string[]>): Map<string, TopicStanding> {
  const tried = new Set(progress.tried);
  const right = new Set(progress.right);
  const out = new Map<string, TopicStanding>();
  for (const [topic, ids] of Object.entries(questionIds)) {
    const attempts = ids.filter((id) => tried.has(id) || right.has(id)).length;
    if (attempts === 0) continue;
    const accuracy = ids.filter((id) => right.has(id)).length / attempts;
    const state: TopicState = attempts >= 5 && accuracy >= 0.8 ? "secure" : attempts >= 3 && accuracy < 0.5 ? "struggling" : "learning";
    out.set(topic, { state, attempts, accuracy });
  }
  return out;
}

/** The record where it knows a topic, this browser's practice where it does not. */
export function mergeStandings(record: Map<string, TopicStanding>, local: Map<string, TopicStanding>): Map<string, TopicStanding> {
  const out = new Map(local);
  for (const [id, s] of record) out.set(id, s);
  return out;
}

/** Secure, or secure and now due a refresher. */
export const isSecure = (s: TopicStanding | undefined) => s?.state === "secure" || s?.state === "review";

export interface GradeBand {
  grade: ALevelGrade;
  secure: number;
  total: number;
  /** At least GRADE_SHARE of its topics secure. */
  met: boolean;
}

export type NextReason = "fix" | "review" | "continue" | "new";

export interface NextTopic {
  topic: ALevelTopic;
  grade: ALevelGrade;
  reason: NextReason;
  standing: TopicStanding | null;
}

export interface ALevelStanding {
  /** Any A-level answers at all. */
  started: boolean;
  topicsStarted: number;
  topicsSecure: number;
  topicsTotal: number;
  answers: number;
  bands: GradeBand[];
  /** The grade they are working at; null before the first one is met. */
  grade: ALevelGrade | null;
  /** The next grade up; null at A*. */
  target: ALevelGrade | null;
  next: NextTopic[];
}

export function alevelStanding(states: Map<string, TopicStanding>, topics: ALevelTopic[] = ALEVEL_TOPICS, count = NEXT_COUNT): ALevelStanding {
  const known = new Set(topics.map((t) => t.id));
  const bands: GradeBand[] = ALEVEL_GRADES.map((grade) => {
    const ids = GRADE_TOPICS[grade].filter((id) => known.has(id));
    const secure = ids.filter((id) => isSecure(states.get(id))).length;
    return { grade, secure, total: ids.length, met: ids.length > 0 && secure >= Math.ceil(ids.length * GRADE_SHARE) };
    // A grade with none of these topics (Year 12 has no A or A* topics) isn't one to work towards here.
  }).filter((b) => b.total > 0);
  // Grades are met in order: a C needs the E and D topics too.
  const firstUnmet = bands.findIndex((b) => !b.met);
  const reached = firstUnmet === -1 ? bands.length : firstUnmet;
  const grade = reached > 0 ? bands[reached - 1].grade : null;
  const target = reached < bands.length ? bands[reached].grade : null;

  const inCourse = topics.filter((t) => gradeOfTopic(t.id));
  const rank = (t: ALevelTopic) => ALEVEL_GRADES.indexOf(gradeOfTopic(t.id)!) * 1000 + topics.indexOf(t);
  const byGrade = (list: ALevelTopic[]) => [...list].sort((a, b) => rank(a) - rank(b));
  const withState = (state: TopicState) => byGrade(inCourse.filter((t) => (states.get(t.id)?.state ?? "new") === state));
  // Up to the grade being worked towards: the gaps below it first, then its own topics.
  const upTo = ALEVEL_GRADES.indexOf(target ?? "A*");
  const toTarget = (list: ALevelTopic[]) => list.filter((t) => ALEVEL_GRADES.indexOf(gradeOfTopic(t.id)!) <= upTo);

  const picks: Array<[ALevelTopic, NextReason]> = [
    ...withState("struggling").map((t): [ALevelTopic, NextReason] => [t, "fix"]),
    ...withState("review").map((t): [ALevelTopic, NextReason] => [t, "review"]),
    ...toTarget(withState("learning")).map((t): [ALevelTopic, NextReason] => [t, "continue"]),
    ...toTarget(withState("new")).map((t): [ALevelTopic, NextReason] => [t, "new"]),
    // Past the target, should everything up to it be done.
    ...withState("learning").map((t): [ALevelTopic, NextReason] => [t, "continue"]),
    ...withState("new").map((t): [ALevelTopic, NextReason] => [t, "new"]),
  ];
  const seen = new Set<string>();
  const next: NextTopic[] = [];
  for (const [topic, reason] of picks) {
    if (seen.has(topic.id) || next.length >= count) continue;
    seen.add(topic.id);
    next.push({ topic, grade: gradeOfTopic(topic.id)!, reason, standing: states.get(topic.id) ?? null });
  }

  const inTopics = [...states].filter(([id]) => known.has(id));
  return {
    started: inTopics.some(([, s]) => s.attempts > 0),
    topicsStarted: inTopics.filter(([, s]) => s.attempts > 0).length,
    topicsSecure: inTopics.filter(([, s]) => isSecure(s)).length,
    topicsTotal: topics.length,
    answers: inTopics.reduce((n, [, s]) => n + s.attempts, 0),
    bands,
    grade,
    target,
    next,
  };
}

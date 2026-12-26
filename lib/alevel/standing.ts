/**
 * Where an A-level student stands in one year's course, for the top of
 * /a-level and the By grade page: which topics are secure, the grade band they
 * are working at, and what to study next, worked out from their answers.
 *
 * Each topic's state comes from the learning record when the student is signed
 * in (lib/learning-record.ts), or else from the practice kept in this browser
 * (lib/alevel/progress.ts), judged the same way. Secure means at least 5 recent
 * questions, 80% of them right, and the topic's C–B band met: warm-ups alone
 * never make a topic secure.
 *
 * The band follows the questions, not the topic (lib/alevel/bands.ts): a
 * student is working at a band when at least two thirds of the year's topics
 * meet it, and every band below it. It is about this year's topics only.
 *
 * Pure: the pages and the tests share it.
 */
import { topicBands, YEAR_BANDS, type Band, type BandStanding, type TopicLevels } from "@/lib/alevel/bands";
import { isChallengeRef } from "@/lib/alevel/challenge";
import { STUDY_ORDER } from "@/lib/alevel/grades";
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

/** Share of a year's topics that must meet a band to be working at it. */
export const BAND_SHARE = 2 / 3;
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

const yearOf = new Map(ALEVEL_TOPICS.map((t) => [t.id, t.year]));

/**
 * Topic states from the practice kept in this browser, which has which
 * questions were tried and got right but not when: judged by the learning
 * record's own lines (5 answers, 80% right and the C–B band met to be secure;
 * 3 answers, under half right, struggling). Challenge questions don't count.
 */
export function standingsFromProgress(progress: ALevelProgress, levels: Record<string, TopicLevels>): Map<string, TopicStanding> {
  const tried = new Set(progress.tried);
  const right = new Set(progress.right);
  const out = new Map<string, TopicStanding>();
  for (const [topic, byLevel] of Object.entries(levels)) {
    const ids = byLevel.flat().filter((id) => !isChallengeRef(id));
    const attempts = ids.filter((id) => tried.has(id) || right.has(id)).length;
    if (attempts === 0) continue;
    const accuracy = ids.filter((id) => right.has(id)).length / attempts;
    const standard = topicBands(yearOf.get(topic) ?? 12, byLevel, progress)[1].met;
    const state: TopicState = attempts >= 5 && accuracy >= 0.8 && standard ? "secure" : attempts >= 3 && accuracy < 0.5 ? "struggling" : "learning";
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

/** This browser's practice and the record's, together: a question right in either is right. */
export function mergeProgress(a: ALevelProgress, b: ALevelProgress): ALevelProgress {
  return { right: [...new Set([...a.right, ...b.right])], tried: [...new Set([...a.tried, ...b.tried])] };
}

/** Secure, or secure and now due a refresher. */
export const isSecure = (s: TopicStanding | undefined) => s?.state === "secure" || s?.state === "review";

export interface YearBand {
  band: Band;
  /** Topics that meet it. */
  topics: number;
  total: number;
  /** Topics needed to be working at it: BAND_SHARE of them. */
  need: number;
  met: boolean;
}

export type NextReason = "fix" | "review" | "continue" | "new";

export interface NextTopic {
  topic: ALevelTopic;
  /** The band to work on: the lowest one not met on this topic. */
  band: Band;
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
  /** Each topic's own bands, by topic id. */
  byTopic: Map<string, BandStanding[]>;
  bands: YearBand[];
  /** The band they are working at; null before the first one is met. */
  at: Band | null;
  /** The next band up; null once the top one is met. */
  target: Band | null;
  /** Empty only when every topic meets every band. */
  next: NextTopic[];
}

export function alevelStanding(
  year: 12 | 13,
  states: Map<string, TopicStanding>,
  levels: Record<string, TopicLevels>,
  progress: ALevelProgress,
  count = NEXT_COUNT,
): ALevelStanding {
  const topics = ALEVEL_TOPICS.filter((t) => t.year === year);
  const byTopic = new Map(topics.map((t) => [t.id, topicBands(year, levels[t.id] ?? [[], [], [], []], progress)]));
  const need = Math.ceil(topics.length * BAND_SHARE);
  const bands: YearBand[] = YEAR_BANDS[year].map((band, i) => {
    const n = topics.filter((t) => byTopic.get(t.id)![i].met).length;
    return { band, topics: n, total: topics.length, need, met: n >= need };
  });
  // Bands are met in order: C–B needs E–D too.
  const firstUnmet = bands.findIndex((b) => !b.met);
  const reached = firstUnmet === -1 ? bands.length : firstUnmet;

  // What to work on in each topic, lowest band first, then the study order.
  const toDo = STUDY_ORDER[year].flatMap((id, order) => {
    const topic = topics.find((t) => t.id === id);
    if (!topic) return [];
    const at = byTopic.get(id)!.findIndex((b) => !b.met);
    const standing = states.get(id) ?? null;
    const state = standing?.state ?? "new";
    // Everything met, and nothing to go back over: done.
    if (at === -1 && state !== "struggling" && state !== "review") return [];
    const reason: NextReason = state === "struggling" ? "fix" : state === "review" ? "review" : state === "new" ? "new" : "continue";
    return [{ topic, band: YEAR_BANDS[year][at === -1 ? 1 : at], at: at === -1 ? 1 : at, reason, standing, order }];
  });
  const RANK: Record<NextReason, number> = { fix: 0, review: 1, continue: 2, new: 2 };
  toDo.sort((a, b) => RANK[a.reason] - RANK[b.reason] || a.at - b.at || Number(a.reason === "new") - Number(b.reason === "new") || a.order - b.order);

  const inYear = topics.flatMap((t) => states.get(t.id) ?? []);
  return {
    started: inYear.some((s) => s.attempts > 0),
    topicsStarted: inYear.filter((s) => s.attempts > 0).length,
    topicsSecure: inYear.filter(isSecure).length,
    topicsTotal: topics.length,
    answers: inYear.reduce((n, s) => n + s.attempts, 0),
    byTopic,
    bands,
    at: reached > 0 ? bands[reached - 1].band : null,
    target: reached < bands.length ? bands[reached].band : null,
    next: toDo.slice(0, count).map(({ topic, band, reason, standing }) => ({ topic, band, reason, standing })),
  };
}

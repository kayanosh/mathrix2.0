/**
 * A student's learning record, topic by topic, worked out from every answer
 * they have given (the learning_events table, scripts/sql/learning-record.sql).
 *
 * Pure: no database here, so the page, the API and the tests share it.
 *
 * Each topic gets a status:
 *   struggling  – recent answers are mostly wrong: step in now
 *   learning    – practising, not yet secure
 *   review      – was secure, but not practised for a while: due a refresher
 *   secure      – recent answers are mostly right
 *
 * "Due for review" follows spaced practice: the more separate days a topic
 * has been practised well, the longer it can wait before the next refresher
 * (3 days, then 6, 12, 24, capped at 30).
 */

import { topicBands, type QuestionLevel, type TopicLevels } from "@/lib/alevel/bands";
import { isChallengeRef } from "@/lib/alevel/challenge";

export const LEARNING_SOURCES = ["grades", "grade_test", "question_bank", "ks2_guided", "ks2_quiz", "alevel_practice", "alevel_checkin"] as const;
export type LearningSource = (typeof LEARNING_SOURCES)[number];

export const TOPIC_KEY = /^(gcse|ks2|alevel):[a-z0-9-]{1,80}$/;

export interface LearningEvent {
  topicKey: string;
  source: LearningSource;
  correct: boolean;
  questionRef?: string | null;
  grade?: number | null;
  /** ISO time. */
  at: string;
}

export type TopicStatus = "struggling" | "learning" | "review" | "secure";

export interface TopicSummary {
  topicKey: string;
  attempts: number;
  correct: number;
  /** Share right among the most recent answers (up to RECENT). */
  recentAccuracy: number;
  recentCount: number;
  /** ISO time of the latest answer. */
  lastAt: string;
  /** Separate days with an answer on this topic. */
  days: number;
  status: TopicStatus;
  /** ISO time the next refresher is due, for a secure topic. */
  reviewDue: string | null;
}

/** How many of the latest answers decide a topic's status. */
export const RECENT = 8;
const DAY = 86_400_000;

function dayOf(iso: string): string {
  return iso.slice(0, 10);
}

/** Days to wait before reviewing a secure topic practised on `days` separate days. */
export function reviewInterval(days: number): number {
  return Math.min(30, 3 * 2 ** Math.max(0, days - 1));
}

/** The latest answer to each question (in order), so doing one question five times isn't five answers. */
function latestPerQuestion(sorted: LearningEvent[]): LearningEvent[] {
  const last = new Map(sorted.map((e, i) => [e.questionRef ?? `#${i}`, i]));
  return sorted.filter((e, i) => last.get(e.questionRef ?? `#${i}`) === i);
}

/**
 * Sum up one topic's answers (any order). An A-level topic is judged on
 * different questions, and with `levelOf` (lib/alevel/question-levels.ts) it is
 * secure only once its C–B band is met: warm-ups alone don't make it so.
 */
export function summariseTopic(topicKey: string, events: LearningEvent[], now: Date, levelOf?: (ref: string) => QuestionLevel | undefined): TopicSummary {
  const sorted = [...events].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const alevel = topicKey.startsWith("alevel:");
  const counted = alevel ? latestPerQuestion(sorted) : sorted;
  const recent = counted.slice(-RECENT);
  const recentRight = recent.filter((e) => e.correct).length;
  const recentAccuracy = recent.length ? recentRight / recent.length : 0;
  const lastThree = counted.slice(-3);
  const days = new Set(sorted.map((e) => dayOf(e.at))).size;
  const lastAt = sorted[sorted.length - 1]?.at ?? now.toISOString();

  let status: TopicStatus;
  let reviewDue: string | null = null;
  if (
    (recent.length >= 3 && recentAccuracy < 0.5) ||
    (lastThree.length === 3 && lastThree.every((e) => !e.correct))
  ) {
    status = "struggling";
  } else if (recent.length >= 5 && recentAccuracy >= 0.8 && (!alevel || !levelOf || standardMet(topicKey, sorted, levelOf))) {
    const due = Date.parse(lastAt) + reviewInterval(days) * DAY;
    reviewDue = new Date(due).toISOString();
    status = now.getTime() >= due ? "review" : "secure";
  } else {
    status = "learning";
  }

  return {
    topicKey,
    attempts: sorted.length,
    correct: sorted.filter((e) => e.correct).length,
    recentAccuracy,
    recentCount: recent.length,
    lastAt,
    days,
    status,
    reviewDue,
  };
}

/** An A-level topic's C–B band, from these answers. */
function standardMet(topicKey: string, events: LearningEvent[], levelOf: (ref: string) => QuestionLevel | undefined): boolean {
  const done = questionsDone(events, topicKey);
  const levels: TopicLevels = [[], [], [], []];
  for (const id of done.tried) {
    const level = levelOf(id);
    if (level) levels[level - 1].push(id);
  }
  // The C–B band is the same on both years' scales.
  return topicBands(12, levels, done)[1].met;
}

const ORDER: Record<TopicStatus, number> = { struggling: 0, review: 1, learning: 2, secure: 3 };

/** Whether an answer counts towards a topic being secure. A Challenge question (A/A*, "alevel" ids ending -c1) is practice at stretching, so it doesn't. */
export const countsForStatus = (e: LearningEvent) => !(e.topicKey.startsWith("alevel:") && isChallengeRef(e.questionRef));

/** Every topic with answers, most in need of help first (then most recent). */
export function summariseRecord(events: LearningEvent[], now = new Date(), levelOf?: (ref: string) => QuestionLevel | undefined): TopicSummary[] {
  const byTopic = new Map<string, LearningEvent[]>();
  for (const e of events) {
    if (!TOPIC_KEY.test(e.topicKey) || !countsForStatus(e)) continue;
    const list = byTopic.get(e.topicKey) ?? [];
    list.push(e);
    byTopic.set(e.topicKey, list);
  }
  return [...byTopic]
    .map(([key, list]) => summariseTopic(key, list, now, levelOf))
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || Date.parse(b.lastAt) - Date.parse(a.lastAt));
}

/** The question refs answered right, and tried, for one topic (or, with null, all the events given): for a page to show what was done elsewhere. */
export function questionsDone(events: LearningEvent[], topicKey: string | null): { right: string[]; tried: string[] } {
  const right = new Set<string>();
  const tried = new Set<string>();
  for (const e of events) {
    if ((topicKey !== null && e.topicKey !== topicKey) || !e.questionRef) continue;
    tried.add(e.questionRef);
    if (e.correct) right.add(e.questionRef);
  }
  return { right: [...right], tried: [...tried] };
}

/** Check and tidy one event sent by a page. Null when it can't be used. */
export function cleanEvent(raw: unknown): Omit<LearningEvent, "at"> | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const topicKey = String(r.topicKey ?? "");
  const source = String(r.source ?? "") as LearningSource;
  if (!TOPIC_KEY.test(topicKey) || !LEARNING_SOURCES.includes(source) || typeof r.correct !== "boolean") return null;
  const ref = r.questionRef == null ? null : String(r.questionRef).slice(0, 60);
  const grade = Number(r.grade);
  return {
    topicKey,
    source,
    correct: r.correct,
    questionRef: ref || null,
    grade: Number.isInteger(grade) && grade >= 1 && grade <= 9 ? grade : null,
  };
}

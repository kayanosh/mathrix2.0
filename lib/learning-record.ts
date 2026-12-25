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

/** Sum up one topic's answers (any order). */
export function summariseTopic(topicKey: string, events: LearningEvent[], now: Date): TopicSummary {
  const sorted = [...events].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const recent = sorted.slice(-RECENT);
  const recentRight = recent.filter((e) => e.correct).length;
  const recentAccuracy = recent.length ? recentRight / recent.length : 0;
  const lastThree = sorted.slice(-3);
  const days = new Set(sorted.map((e) => dayOf(e.at))).size;
  const lastAt = sorted[sorted.length - 1]?.at ?? now.toISOString();

  let status: TopicStatus;
  let reviewDue: string | null = null;
  if (
    (recent.length >= 3 && recentAccuracy < 0.5) ||
    (lastThree.length === 3 && lastThree.every((e) => !e.correct))
  ) {
    status = "struggling";
  } else if (recent.length >= 5 && recentAccuracy >= 0.8) {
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

const ORDER: Record<TopicStatus, number> = { struggling: 0, review: 1, learning: 2, secure: 3 };

/** Whether an answer counts towards a topic being secure. A Challenge question (A/A*, "alevel" ids ending -c1) is practice at stretching, so it doesn't. */
export const countsForStatus = (e: LearningEvent) => !(e.topicKey.startsWith("alevel:") && isChallengeRef(e.questionRef));

/** Every topic with answers, most in need of help first (then most recent). */
export function summariseRecord(events: LearningEvent[], now = new Date()): TopicSummary[] {
  const byTopic = new Map<string, LearningEvent[]>();
  for (const e of events) {
    if (!TOPIC_KEY.test(e.topicKey) || !countsForStatus(e)) continue;
    const list = byTopic.get(e.topicKey) ?? [];
    list.push(e);
    byTopic.set(e.topicKey, list);
  }
  return [...byTopic]
    .map(([key, list]) => summariseTopic(key, list, now))
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || Date.parse(b.lastAt) - Date.parse(a.lastAt));
}

/** The question refs answered right, and tried, for one topic: for a page to show what was done elsewhere. */
export function questionsDone(events: LearningEvent[], topicKey: string): { right: string[]; tried: string[] } {
  const right = new Set<string>();
  const tried = new Set<string>();
  for (const e of events) {
    if (e.topicKey !== topicKey || !e.questionRef) continue;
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

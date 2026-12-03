/**
 * A pupil's progress on the "Topics by grade" page, kept in their browser:
 * for each topic and set, which questions they got right and which they tried.
 * Nothing here is needed to use the page; without storage it starts empty.
 */
import type { PracticeSet } from "./grade-topics";

export interface SetProgress {
  /** Question ids answered right (checked, or marked right by the pupil). */
  right: number[];
  /** Question ids tried, right or not. */
  tried: number[];
  /** How many questions the set has. */
  total: number;
}

export type GradeProgress = Record<string, Partial<Record<PracticeSet, SetProgress>>>;

const KEY = "mathrix_grade_progress";

export function loadProgress(): GradeProgress {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? (parsed as GradeProgress) : {};
  } catch {
    return {};
  }
}

export function saveProgress(progress: GradeProgress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    /* storage blocked: progress lasts for this visit only */
  }
}

/** The progress after one question is answered. Getting it right once counts, even if a later go is wrong. */
export function recordAnswer(
  progress: GradeProgress,
  topicId: string,
  set: PracticeSet,
  questionId: number,
  right: boolean,
  total: number,
): GradeProgress {
  const current = progress[topicId]?.[set] ?? { right: [], tried: [], total };
  const next: SetProgress = {
    total,
    tried: current.tried.includes(questionId) ? current.tried : [...current.tried, questionId],
    right: right && !current.right.includes(questionId) ? [...current.right, questionId] : current.right,
  };
  return { ...progress, [topicId]: { ...progress[topicId], [set]: next } };
}

/** How far through a set: 0 to 1, by questions right. */
export function setScore(p: SetProgress | undefined): number {
  if (!p || p.total <= 0) return 0;
  return Math.min(1, p.right.length / p.total);
}

/** How far through a topic: the average of its three sets. */
export function topicScore(progress: GradeProgress, topicId: string, sets: PracticeSet[]): number {
  const entry = progress[topicId];
  if (!entry || sets.length === 0) return 0;
  return sets.reduce((sum, set) => sum + setScore(entry[set]), 0) / sets.length;
}

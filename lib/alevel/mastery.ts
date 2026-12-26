/**
 * How a topic's practice builds up, level by level, and when a student is
 * ready for the next: 70% of the warm-up, 75% of the practice and 70% of the
 * exam-style questions they have tried right, and the Challenge questions
 * tried. The topic itself is secure at 80% of its recent answers
 * with the standard ones among them (lib/learning-record.ts). Guidance only:
 * nothing is ever locked. How demanding each question is, and its grade band,
 * is lib/alevel/bands.ts: a set holds a mix.
 *
 * Pure: the page and the tests share it.
 */
import type { ALevelProgress } from "@/lib/alevel/progress";
import type { ALevelSet } from "@/lib/alevel/question";

export const LEVELS: Record<ALevelSet, { level: number; name: string; target: number | null; about: string }> = {
  "warm-up": { level: 1, name: "Foundation", target: 0.7, about: "One method at a time" },
  practice: { level: 2, name: "Application", target: 0.75, about: "Choosing and joining methods" },
  exam: { level: 3, name: "Exam standard", target: 0.7, about: "Longer questions, as in the exam. Each one shows its own grade" },
  challenge: { level: 4, name: "Stretch", target: null, about: "Unfamiliar problems that join topics up" },
};

/** Answers needed before a level can count as met: a lucky first one isn't enough. */
export const ENOUGH = 5;

export interface LevelStanding {
  tried: number;
  right: number;
  total: number;
  /** Share right of those tried, 0 to 1; null before any. */
  share: number | null;
  met: boolean;
}

export function levelStanding(set: ALevelSet, ids: string[], progress: ALevelProgress): LevelStanding {
  const rightSet = new Set(progress.right);
  const triedSet = new Set(progress.tried);
  const right = ids.filter((id) => rightSet.has(id)).length;
  const tried = ids.filter((id) => rightSet.has(id) || triedSet.has(id)).length;
  const share = tried ? right / tried : null;
  const { target } = LEVELS[set];
  const met = target === null ? ids.length > 0 && tried === ids.length : tried >= Math.min(ENOUGH, ids.length) && ids.length > 0 && (share ?? 0) >= target;
  return { tried, right, total: ids.length, share, met };
}

/** The one line shown under a level: where they are, and what to aim for. */
export function levelAdvice(set: ALevelSet, s: LevelStanding): string {
  const { target } = LEVELS[set];
  if (set === "challenge") {
    return s.met ? "You've tried them all. Go back over the working of any you missed." : "Try them, then read the working. Getting one wrong never lowers your grade here.";
  }
  const aim = `${Math.round((target ?? 0) * 100)}%`;
  if (s.met) return `Ready to move on: ${s.right} of ${s.tried} right.`;
  if (s.tried < Math.min(ENOUGH, s.total)) return `Aim for ${aim} right, over at least ${Math.min(ENOUGH, s.total)} questions, before moving on.`;
  return `${s.right} of ${s.tried} right so far. Aim for ${aim} before moving on.`;
}

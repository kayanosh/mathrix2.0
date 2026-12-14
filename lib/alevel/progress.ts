/**
 * A student's A-level practice in this browser: which questions they got
 * right and which they tried, by question id. The learning record (phase 3)
 * will keep it on the server too.
 */
const KEY = "mathrix_alevel_progress";

export interface ALevelProgress {
  right: string[];
  tried: string[];
}

export function loadALevelProgress(): ALevelProgress {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<ALevelProgress>) : {};
    return { right: Array.isArray(parsed.right) ? parsed.right : [], tried: Array.isArray(parsed.tried) ? parsed.tried : [] };
  } catch {
    return { right: [], tried: [] };
  }
}

export function recordALevelAnswer(progress: ALevelProgress, questionId: string, right: boolean): ALevelProgress {
  const next = {
    tried: progress.tried.includes(questionId) ? progress.tried : [...progress.tried, questionId],
    right: right && !progress.right.includes(questionId) ? [...progress.right, questionId] : progress.right,
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage blocked: progress lasts this visit */
  }
  return next;
}

/** Share of a list of question ids got right, 0 to 1. */
export function shareRight(progress: ALevelProgress, ids: string[]): number {
  if (ids.length === 0) return 0;
  return ids.filter((id) => progress.right.includes(id)).length / ids.length;
}

/**
 * The student's year (12 or 13), chosen on the A-level hub and kept in this
 * browser, so the hub, the topics and the revision lists show their own year's
 * work and nothing from the other one.
 */
export type SchoolYear = 12 | 13;

const KEY = "mathrix_alevel_year";
/** Sent on window when the year changes, so every switch on the page agrees. */
export const YEAR_EVENT = "mathrix-alevel-year";

export function isSchoolYear(v: unknown): v is SchoolYear {
  return v === 12 || v === 13;
}

export function loadMyYear(): SchoolYear | null {
  try {
    const v = Number(localStorage.getItem(KEY));
    return isSchoolYear(v) ? v : null;
  } catch {
    return null;
  }
}

export function saveMyYear(year: SchoolYear): void {
  try {
    localStorage.setItem(KEY, String(year));
  } catch {
    /* storage blocked: the choice lasts this visit */
  }
  window.dispatchEvent(new CustomEvent(YEAR_EVENT, { detail: year }));
}

/** Which year a finished paper belongs to, from its address. */
export function yearOfPaper(paper: string, topicYear: (id: string) => SchoolYear | null): SchoolYear | null {
  const topic = /^\/a-level\/exam\/([a-z0-9-]+)/.exec(paper);
  if (topic) return topicYear(topic[1]);
  if (/^\/a-level\/mock\/(year-12|edexcel-as)\//.test(paper)) return 12;
  if (paper.startsWith("/a-level/mock/")) return 13;
  return null;
}

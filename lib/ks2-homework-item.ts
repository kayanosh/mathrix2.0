/** One piece of homework as a pupil's own list holds it (GET /api/homework). */
export interface PupilHomeworkItem {
  id: string;
  /** "learn" is a skill to earn the star for; anything else is questions to answer. */
  kind?: "questions" | "learn";
  title: string;
  topicName?: string;
  topicId?: string;
  dueDate: string | null;
  questionCount: number;
  done: boolean;
  best: { score: number; total: number } | null;
  /** Learn homework: stars earned of stars set, and which. */
  starred?: number;
  total?: number;
  skills?: Array<{ skill: string; starred: boolean }>;
}

/**
 * Where a piece of homework takes the pupil: its questions, or, for a skill
 * to learn, the lesson for the first skill they have no star for yet.
 */
export function homeworkHref(item: PupilHomeworkItem): string {
  if (item.kind !== "learn" || !item.topicId) return `/ks2/homework/${item.id}`;
  const next = item.skills?.find((s) => !s.starred)?.skill ?? item.skills?.[0]?.skill;
  return `/ks2/topic/${item.topicId}${next ? `?skill=${encodeURIComponent(next)}` : ""}`;
}

/** Due before today. */
export function isOverdue(date: string | null, now = Date.now()): boolean {
  return !!date && new Date(`${date}T23:59:59`).getTime() < now;
}

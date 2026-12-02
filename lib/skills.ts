/**
 * Skill tracking — per-topic attempt counts.
 *
 * Reads/writes localStorage for instant, offline-friendly UI (and anonymous
 * users). When the student is signed in, every attempt is ALSO persisted to
 * Supabase via /api/progress so it survives across devices and can be viewed by
 * parents through the student login (see app/progress).
 *
 * Skill keys use the "Topic — subtopic" convention.
 */

const SKILLS_KEY = "mathrix_skills";

export interface SkillRecord {
  attempts: number;
  correct: number;
  lastSeen: number; // Date.now() timestamp
  /**
   * The star: true once the mastery quiz for this skill has been passed.
   * Missing on records written before the star was kept separately; see
   * `hasStar`.
   */
  mastered?: boolean;
}

export type SkillData = Record<string, SkillRecord>;

/** Optional metadata persisted alongside an attempt (used by KS2 sections). */
export interface SkillMeta {
  section?: string;
  subject?: string;
  year?: string;
  /** KS2 target: 'curriculum' | 'sats' | 'eleven_plus' */
  target?: string;
  /** KS2 tier: 'developing' | 'secure' | 'greater_depth' */
  tier?: string;
}

export type MasteryLevel = "unseen" | "learning" | "practiced" | "confident" | "mastered";

export function getMastery(record: SkillRecord | undefined): MasteryLevel {
  if (!record || record.attempts === 0) return "unseen";
  const accuracy = record.attempts > 0 ? record.correct / record.attempts : 0;
  if (record.attempts <= 2) return "learning";
  if (record.attempts <= 4) return accuracy >= 0.6 ? "confident" : "practiced";
  return accuracy >= 0.7 ? "mastered" : "confident";
}

/**
 * Whether a pupil has the star for a skill.
 *
 * A star is for passing the mastery quiz. It used to be worked out from the
 * attempt counts ("five attempts, 70% right"), so answering guided or practice
 * questions could award one without the quiz ever being taken, and a star that
 * was earned could vanish on another device when the counts came back from
 * the server a little differently.
 *
 * Records from before the star was kept separately have no flag, and for
 * those the old rule still applies, so nobody loses a star they could see.
 */
export function hasStar(record: SkillRecord | undefined): boolean {
  if (!record) return false;
  if (typeof record.mastered === "boolean") return record.mastered;
  return getMastery(record) === "mastered";
}

/** Convenience: get accuracy as a 0-100 percentage */
export function getAccuracy(record: SkillRecord | undefined): number {
  if (!record || record.attempts === 0) return 0;
  return Math.round((record.correct / record.attempts) * 100);
}

export function getSkillData(): SkillData {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SKILLS_KEY);
    return raw ? (JSON.parse(raw) as SkillData) : {};
  } catch {
    return {};
  }
}

/**
 * Forget the progress kept in this browser.
 *
 * A classroom tablet is used by one pupil after another. What is kept here has
 * no name on it, so when a pupil signs in or out it is cleared: their own
 * record is on the server, under their login.
 */
export function clearSkillData(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(SKILLS_KEY);
  } catch {
    // ignore storage errors
  }
}

function writeSkillData(data: SkillData): void {
  try {
    localStorage.setItem(SKILLS_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

/** A skill met for the first time: no attempts, and no star. */
const NEW_RECORD: SkillRecord = { attempts: 0, correct: 0, lastSeen: 0, mastered: false };

/** Fire-and-forget POST to the progress API. Silently no-ops for anon users (401). */
function persistToServer(
  skillKey: string,
  kind: "attempt" | "correct" | "incorrect",
  meta?: SkillMeta,
): void {
  if (typeof window === "undefined") return;
  try {
    void fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skillKey, kind, ...meta }),
      keepalive: true,
    }).catch(() => {
      /* offline / anonymous — localStorage already has the record */
    });
  } catch {
    /* ignore */
  }
}

export function recordSkillAttempt(topic: string | undefined, meta?: SkillMeta): void {
  if (!topic || typeof window === "undefined") return;
  const data = getSkillData();
  const existing = data[topic] || NEW_RECORD;
  data[topic] = { ...existing, attempts: existing.attempts + 1, correct: existing.correct, lastSeen: Date.now() };
  writeSkillData(data);
  persistToServer(topic, "attempt", meta);
}

export function recordCorrect(topic: string, meta?: SkillMeta): void {
  if (!topic || typeof window === "undefined") return;
  const data = getSkillData();
  const existing = data[topic] || NEW_RECORD;
  data[topic] = { ...existing, attempts: existing.attempts + 1, correct: existing.correct + 1, lastSeen: Date.now() };
  writeSkillData(data);
  persistToServer(topic, "correct", meta);
}

export function recordIncorrect(topic: string, meta?: SkillMeta): void {
  if (!topic || typeof window === "undefined") return;
  const data = getSkillData();
  const existing = data[topic] || NEW_RECORD;
  data[topic] = { ...existing, attempts: existing.attempts + 1, correct: existing.correct, lastSeen: Date.now() };
  writeSkillData(data);
  persistToServer(topic, "incorrect", meta);
}

/**
 * Give this browser the star for a skill, once the mastery quiz says it was
 * passed.
 *
 * This only records it here, for the pupil to see at once and for visitors who
 * are not signed in. For a signed-in pupil the star that counts is written by
 * the server when it marks the quiz (app/api/ks2-quiz), and comes back through
 * `syncSkillsFromServer`. The browser can no longer ask for one.
 */
export function markTopicMastered(topicKey: string): void {
  if (!topicKey || typeof window === "undefined") return;
  const data = getSkillData();
  const existing = data[topicKey] || NEW_RECORD;
  data[topicKey] = { ...existing, mastered: true, lastSeen: Date.now() };
  writeSkillData(data);
}

/** A progress row as returned by GET /api/progress. */
export interface ServerProgressRow {
  skill_key: string;
  section: string | null;
  subject: string | null;
  year: string | null;
  target: string | null;
  tier: string | null;
  mastered_at: string | null;
  attempts: number;
  correct: number;
  last_seen: string;
}

/**
 * Fetch the signed-in user's progress from the server and merge it into
 * localStorage (server is the source of truth where it has more attempts).
 * Returns the merged SkillData, or null if not signed in / offline.
 */
export async function syncSkillsFromServer(): Promise<SkillData | null> {
  if (typeof window === "undefined") return null;
  try {
    const res = await fetch("/api/progress");
    if (!res.ok) return null;
    const { progress } = (await res.json()) as { progress: ServerProgressRow[] };
    const local = getSkillData();
    for (const row of progress) {
      const existing = local[row.skill_key];
      // Server wins when it has at least as many attempts (cross-device truth).
      const counts =
        !existing || row.attempts >= existing.attempts
          ? { attempts: row.attempts, correct: row.correct, lastSeen: new Date(row.last_seen).getTime() }
          : existing;
      // The star is the server's to say: it is set there when a quiz is passed.
      local[row.skill_key] = { ...counts, mastered: !!row.mastered_at };
    }
    writeSkillData(local);
    return local;
  } catch {
    return null;
  }
}

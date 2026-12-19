/**
 * A student's finished A-level exams and mocks: kept in this browser, and on
 * the server when they are signed in (app/api/alevel/exam-attempts), so the
 * hub can show how their marks are going.
 */
export interface ExamAttempt {
  kind: "topic" | "mock";
  /** The paper's address, e.g. /a-level/exam/moments or /a-level/mock/aqa/1?v=2. */
  paper: string;
  title: string;
  score: number;
  total: number;
  grade: string | null;
  minutesUsed: number | null;
  byTopic: Array<{ topic: string; score: number; total: number }>;
  /** ISO time it was finished. */
  at: string;
}

const KEY = "mathrix_alevel_exam_attempts";

export function loadAttempts(): ExamAttempt[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(parsed) ? (parsed as ExamAttempt[]).filter((a) => a && typeof a.score === "number" && a.total > 0) : [];
  } catch {
    return [];
  }
}

/** Keep a finished paper here, and send it to the server; never throws. */
export function saveAttempt(attempt: ExamAttempt): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([...loadAttempts(), attempt].slice(-50)));
  } catch {
    /* storage blocked: the server copy (if signed in) still stands */
  }
  void fetch("/api/alevel/exam-attempts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(attempt),
    keepalive: true,
  }).catch(() => {
    /* offline or signed out: kept in this browser */
  });
}

/** Attempts from here and from the server, one each, newest last. */
export function mergeAttempts(local: ExamAttempt[], server: ExamAttempt[]): ExamAttempt[] {
  const seen = new Map<string, ExamAttempt>();
  for (const a of [...server, ...local]) seen.set(`${a.paper}|${a.at.slice(0, 16)}|${a.score}`, a);
  return [...seen.values()].sort((a, b) => a.at.localeCompare(b.at));
}

/** Check and tidy an attempt sent by a page. Null when it can't be used. */
export function cleanAttempt(raw: unknown): ExamAttempt | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const score = Number(r.score);
  const total = Number(r.total);
  const kind = r.kind === "mock" ? "mock" : r.kind === "topic" ? "topic" : null;
  const paper = String(r.paper ?? "");
  if (!kind || !paper.startsWith("/a-level/") || paper.length > 120) return null;
  if (!Number.isInteger(score) || !Number.isInteger(total) || total <= 0 || score < 0 || score > total || total > 1000) return null;
  const byTopic = Array.isArray(r.byTopic)
    ? (r.byTopic as Array<Record<string, unknown>>)
        .slice(0, 60)
        .map((t) => ({ topic: String(t.topic ?? "").slice(0, 80), score: Number(t.score) || 0, total: Number(t.total) || 0 }))
        .filter((t) => /^[a-z0-9-]+$/.test(t.topic) && t.total > 0)
    : [];
  const minutes = Number(r.minutesUsed);
  return {
    kind,
    paper,
    title: String(r.title ?? "").slice(0, 160) || "A-level paper",
    score,
    total,
    grade: typeof r.grade === "string" ? r.grade.slice(0, 3) : null,
    minutesUsed: Number.isFinite(minutes) && minutes >= 0 ? Math.min(32767, Math.round(minutes)) : null,
    byTopic,
    at: typeof r.at === "string" && !Number.isNaN(Date.parse(r.at)) ? new Date(r.at).toISOString() : new Date().toISOString(),
  };
}

/**
 * Gets a finished A-level paper onto the server, however bad the connection.
 *
 * A signed-in student's paper goes on a list in this browser the moment it is
 * marked, and comes off only when the server says it has it. Until then it is
 * sent again: after a few seconds, then every minute, when the connection comes
 * back, when the page is looked at again, and on any A-level page opened later
 * (components/alevel/ExamSaver.tsx). The server knows a paper it already has,
 * so sending twice never stores it twice.
 *
 * The answers travel with the paper, so both reach the account or both wait.
 * Each paper carries the id of the student who sat it, and the server saves it
 * to nobody else: on a shared computer it waits until they sign in again.
 */
import { keepAttempt, type ExamAttempt } from "@/lib/alevel/exam-attempts";
import type { AnswerForRecord } from "@/lib/learning-client";

export interface UnsentExam {
  attempt: ExamAttempt;
  answers: AnswerForRecord[];
  /** The signed-in student's id. */
  owner: string;
}

/** "saved": the server has it. "waiting": it will be sent again. "signed-out": it needs its student to sign in. */
export type ExamSaveState = "saving" | "saved" | "waiting" | "signed-out";

const KEY = "mathrix_alevel_exam_unsent";
const ENDPOINT = "/api/alevel/exam-attempts";
/** Waits before trying again; the last one repeats. */
export const RETRY_MS = [5_000, 20_000, 60_000];
const TIMEOUT_MS = 20_000;
const MOST = 20;

/** Which paper, for telling one from another. */
const idOf = (a: ExamAttempt) => `${a.paper}|${a.at}`;

/** Used when storage is blocked, so a paper is still tried again this visit. */
let memory: UnsentExam[] | null = null;

export function loadUnsent(): UnsentExam[] {
  if (memory) return memory;
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(parsed) ? (parsed as UnsentExam[]).filter((u) => u?.attempt?.paper && u.attempt.at && u.owner) : [];
  } catch {
    return [];
  }
}

function saveUnsent(list: UnsentExam[]): void {
  try {
    if (list.length) localStorage.setItem(KEY, JSON.stringify(list));
    else localStorage.removeItem(KEY);
    memory = null;
  } catch {
    memory = list;
  }
}

// ── How each paper is getting on, for the results page ─────────────────────
const states = new Map<string, ExamSaveState>();
const listeners = new Set<() => void>();
function setState(attempt: ExamAttempt, state: ExamSaveState): void {
  states.set(idOf(attempt), state);
  listeners.forEach((l) => l());
}
export function subscribeExamSaves(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
/** How the latest sitting of a paper is getting on; null when there is nothing to say. */
export function examSaveState(paper: string): ExamSaveState | null {
  const unsent = loadUnsent().filter((u) => u.attempt.paper === paper).pop();
  if (unsent) return states.get(idOf(unsent.attempt)) ?? "waiting";
  return [...states].filter(([id]) => id.startsWith(`${paper}|`)).pop()?.[1] ?? null;
}

// ── Who is signed in ───────────────────────────────────────────────────────
let owner: string | null = null;
/** Told by ExamSaver, which asks when a page opens: a paper must not wait on that as it is handed in. */
export function setExamOwner(id: string | null): void {
  owner = id;
}

async function post(body: object): Promise<Response> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  try {
    // keepalive lets the request finish while the page is closing.
    return await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true, signal: stop.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** What became of one paper: "refused" can never be saved, so it isn't sent again. */
async function send(u: UnsentExam): Promise<"saved" | "refused" | "signed-out" | "failed"> {
  try {
    const res = await post({ ...u.attempt, answers: u.answers, owner: u.owner });
    if (res.status === 400) return "refused";
    if (!res.ok) return "failed";
    const data = (await res.json()) as { saved?: boolean; signedOut?: boolean };
    return data.saved ? "saved" : data.signedOut ? "signed-out" : "failed";
  } catch {
    return "failed";
  }
}

let running: Promise<void> | null = null;
let again = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let failures = 0;

async function sendAll(): Promise<void> {
  let failed = false;
  for (const u of loadUnsent()) {
    if (states.get(idOf(u.attempt)) !== "waiting") setState(u.attempt, "saving");
    const outcome = await send(u);
    if (outcome === "saved" || outcome === "refused") {
      // Read again: another paper may have joined the list meanwhile.
      saveUnsent(loadUnsent().filter((x) => idOf(x.attempt) !== idOf(u.attempt)));
      if (outcome === "saved") setState(u.attempt, "saved");
      else {
        states.delete(idOf(u.attempt));
        listeners.forEach((l) => l());
      }
    } else {
      setState(u.attempt, outcome === "failed" ? "waiting" : "signed-out");
      if (outcome === "failed") failed = true;
    }
  }
  if (!failed) {
    failures = 0;
    return;
  }
  timer = setTimeout(() => void sendUnsentExams(), RETRY_MS[Math.min(failures, RETRY_MS.length - 1)]);
  failures += 1;
}

/** Send every paper still waiting, one tab at a time. Never throws. */
export function sendUnsentExams(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  if (timer) clearTimeout(timer);
  timer = null;
  if (loadUnsent().length === 0) return Promise.resolve();
  const locks = typeof navigator === "undefined" ? undefined : navigator.locks;
  running = (locks ? locks.request("mathrix-exam-save", sendAll).then(() => undefined) : sendAll())
    .catch(() => undefined)
    .then(() => {
      running = null;
      if (!again) return;
      again = false;
      return sendUnsentExams();
    });
  return running;
}

/** Keep a finished paper in this browser, and get it and its answers to the student's account. */
export function saveFinishedExam(attempt: ExamAttempt, answers: AnswerForRecord[]): Promise<void> {
  keepAttempt(attempt);
  // Signed out: only this browser keeps it. Sent once all the same, in case they have just signed in.
  if (!owner) return post({ ...attempt, answers }).then(() => undefined, () => undefined);
  saveUnsent([...loadUnsent(), { attempt, answers, owner }].slice(-MOST));
  setState(attempt, "saving");
  return sendUnsentExams();
}

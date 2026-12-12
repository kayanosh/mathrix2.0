/**
 * Send a student's answers to their learning record (app/api/learning-record).
 *
 * Answers are gathered for a moment and sent together, and sent at once when
 * the page is hidden, so an answer given just before leaving still counts.
 * Nothing here throws or waits: the record must never get in the way of
 * answering. Signed-out students are simply not recorded (the API says so).
 */
import type { LearningSource } from "@/lib/learning-record";

export interface AnswerForRecord {
  /** gcse:<grade topic id> or ks2:<KS2 topic id>. */
  topicKey?: string;
  /** The Question Bank's own topic name, mapped to a grade topic on the server. */
  topicName?: string;
  source: LearningSource;
  correct: boolean;
  questionRef?: string;
  grade?: number;
}

const ENDPOINT = "/api/learning-record";
const WAIT_MS = 1500;
const queue: AnswerForRecord[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let listening = false;

function flush(): void {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  if (queue.length === 0 || typeof fetch === "undefined") return;
  const events = queue.splice(0, queue.length);
  // keepalive lets the request finish while the page is closing.
  void fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ events }),
    keepalive: true,
  }).catch(() => {
    /* offline: these answers aren't kept in the record */
  });
}

function listen(): void {
  if (listening || typeof document === "undefined") return;
  listening = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
  window.addEventListener("pagehide", flush);
}

/** Add answers to the record. */
export function recordAnswers(answers: AnswerForRecord[]): void {
  if (answers.length === 0) return;
  queue.push(...answers);
  listen();
  if (queue.length >= 50) return flush();
  if (!timer) timer = setTimeout(flush, WAIT_MS);
}

export function recordAnswerForRecord(answer: AnswerForRecord): void {
  recordAnswers([answer]);
}

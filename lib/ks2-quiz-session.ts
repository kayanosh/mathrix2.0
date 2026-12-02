/**
 * A mastery quiz that is marked on the server.
 *
 * The quiz used to send its answers to the page and let the page decide the
 * score, then ask the server to record a star. A pupil could read the answers
 * from the page, or skip the quiz and ask for the star. A teacher who sets
 * "earn the star" as homework has to be able to trust the star.
 *
 * Now the page is sent the questions and a sealed envelope. The envelope holds
 * the answers and what has been answered so far, encrypted with a key only the
 * server has. Each answer goes to the server with the envelope; the server
 * opens it, marks the answer, and seals a new one. Questions are answered in
 * order, once each, and the server works out the score and gives the star.
 *
 * Nothing is stored for a quiz in progress, so no table is needed. The price
 * is that an old envelope can be sent again: someone writing their own program
 * could re-answer a question after seeing its answer. That is far past what
 * reading a page takes, and is said plainly here rather than hidden.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { canBeMarked, quizAnswerCorrect } from "./ks2-quiz-marking";

export interface QuizQuestion {
  question: string;
  answer: string;
  accept?: string[];
}

export interface QuizResult {
  response: string;
  /** Null while the pupil is still comparing their answer with the model one. */
  correct: boolean | null;
  /** Marked by the server, not by the pupil's own say-so. */
  judged: boolean;
}

export interface QuizState {
  v: 1;
  /** When it was started, in milliseconds. */
  iat: number;
  /** Who started it, when signed in. */
  uid: string | null;
  topicName: string;
  skill: string;
  subject: string;
  target: string;
  tier: string;
  /** Maths answers are marked by the server; other subjects are compared by the pupil. */
  autoMark: boolean;
  questions: QuizQuestion[];
  results: QuizResult[];
}

/** A quiz has to be finished within three hours of being started. */
export const QUIZ_LIFETIME_MS = 3 * 60 * 60 * 1000;

function key(): Buffer {
  const secret = process.env.KS2_QUIZ_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (secret.length < 16) throw new Error("No server secret to seal quizzes with");
  return createHash("sha256").update(`ks2-quiz-v1|${secret}`).digest();
}

/** The state as an envelope only this server can open or alter. */
export function sealQuiz(state: QuizState): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(state), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

/** The state from an envelope, or null if it is not ours, was altered, or is too old. */
export function openQuiz(token: unknown, now = Date.now()): QuizState | null {
  if (typeof token !== "string" || token.length < 40 || token.length > 20_000) return null;
  try {
    const raw = Buffer.from(token, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const state = JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8")) as QuizState;
    if (state?.v !== 1 || !Array.isArray(state.questions) || !Array.isArray(state.results)) return null;
    if (now - state.iat > QUIZ_LIFETIME_MS || state.iat > now + 60_000) return null;
    return state;
  } catch {
    return null;
  }
}

export function newQuiz(details: Omit<QuizState, "v" | "iat" | "results">, now = Date.now()): QuizState {
  return { v: 1, iat: now, results: [], ...details };
}

/** What the pupil is sent: the questions and nothing else. */
export function questionsForPupil(state: QuizState): Array<{ question: string }> {
  return state.questions.map((q) => ({ question: q.question }));
}

export type QuizStep =
  | { ok: true; state: QuizState; judged: boolean; correct: boolean | null; answer: string }
  | { ok: false; reason: "out_of_order" | "no_such_question" | "empty" | "not_waiting" };

/**
 * Take the pupil's answer to the next question.
 *
 * Only the next unanswered question can be answered, and only once: by the
 * time its answer is shown, it has been marked.
 */
export function answerQuiz(state: QuizState, index: number, response: string): QuizStep {
  const question = state.questions[index];
  if (!question) return { ok: false, reason: "no_such_question" };
  const pending = state.results.length > 0 && state.results[state.results.length - 1].correct === null;
  if (index !== state.results.length || pending) return { ok: false, reason: "out_of_order" };
  const typed = String(response ?? "").trim().slice(0, 600);
  if (!typed) return { ok: false, reason: "empty" };

  const judged = state.autoMark && canBeMarked(question);
  const correct = judged ? quizAnswerCorrect(typed, question) : null;
  return {
    ok: true,
    state: { ...state, results: [...state.results, { response: typed, correct, judged }] },
    judged,
    correct,
    answer: question.answer,
  };
}

/** The pupil's own verdict on an answer the server could not judge, after seeing the model answer. */
export function selfMarkQuiz(state: QuizState, index: number, gotIt: boolean): QuizStep {
  const result = state.results[index];
  if (!result || index !== state.results.length - 1 || result.correct !== null) return { ok: false, reason: "not_waiting" };
  const results = state.results.map((r, i) => (i === index ? { ...r, correct: gotIt } : r));
  return { ok: true, state: { ...state, results }, judged: false, correct: gotIt, answer: state.questions[index].answer };
}

/** Three right of four earns the star; for any other length, three quarters, rounded up. */
export function passMark(total: number): number {
  return Math.max(1, Math.ceil(total * 0.75));
}

export function quizOutcome(state: QuizState) {
  const total = state.questions.length;
  const done = state.results.length === total && state.results.every((r) => r.correct !== null);
  const score = state.results.filter((r) => r.correct === true).length;
  return { done, score, total, passed: done && score >= passMark(total) };
}

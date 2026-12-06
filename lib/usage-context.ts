/**
 * Which part of Mathrix, and which pupil, an AI call is made for.
 *
 * A route wraps its work in withUsage({ feature, userId }); every OpenAI,
 * Claude, Gemini and ElevenLabs call made inside it, however deep, is logged
 * against that feature and pupil (lib/ai-call-log.ts) without being passed
 * anything. Server only.
 */
import { AsyncLocalStorage } from "node:async_hooks";

export interface UsageContext {
  /** "chat", "topic-sheets", "tts", "batch: topic exams" … */
  feature: string;
  userId?: string | null;
}

const store = new AsyncLocalStorage<UsageContext>();

export function withUsage<T>(context: UsageContext, work: () => Promise<T>): Promise<T> {
  return store.run(context, work);
}

export function currentUsage(): UsageContext | undefined {
  return store.getStore();
}

/** Say who the pupil is once the route knows (after reading the session). */
export function setUsageUser(userId: string | null | undefined): void {
  const context = store.getStore();
  if (context && userId) context.userId = userId;
}

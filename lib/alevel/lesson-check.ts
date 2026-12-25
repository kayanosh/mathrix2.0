/**
 * The quick check at the end of a topic's lesson: three short questions from
 * the bank, on different parts of the topic, that the lesson hasn't already
 * shown worked. Getting all three right finishes the lesson.
 *
 * A lesson's status needs no record of its own: it is read from the answers
 * already kept (this browser's practice, and the learning record).
 */
import type { ALevelQuestion } from "@/lib/alevel/question";
import type { ALevelProgress } from "@/lib/alevel/progress";

export const CHECK_COUNT = 3;

export function lessonCheck(bank: ALevelQuestion[], topicId: string, shown: Set<string>): ALevelQuestion[] {
  const pool = bank.filter((q) => q.topic === topicId && !q.examOnly && !shown.has(q.id) && (q.set === "warm-up" || q.set === "practice"));
  // Short ones first, and only typed answers unless the topic (proof) has too few.
  const ranked = [...pool].sort((a, b) => Number(a.accept.kind === "self") - Number(b.accept.kind === "self") || Number(a.set === "practice") - Number(b.set === "practice"));
  const picked: ALevelQuestion[] = [];
  for (const q of ranked) if (picked.length < CHECK_COUNT && !picked.some((p) => p.subtopic === q.subtopic)) picked.push(q);
  for (const q of ranked) if (picked.length < CHECK_COUNT && !picked.includes(q)) picked.push(q);
  return picked;
}

export type LessonStatus = "new" | "started" | "finished";

/** The topic an answer's id belongs to: "circles-w1" is circles. */
const topicOf = (questionId: string) => questionId.replace(/-[a-z]\d+$/, "");

export function lessonStatus(topicId: string, checkIds: string[], progress: ALevelProgress): LessonStatus {
  if (checkIds.length > 0 && checkIds.every((id) => progress.right.includes(id))) return "finished";
  return progress.tried.some((id) => topicOf(id) === topicId) || progress.right.some((id) => topicOf(id) === topicId) ? "started" : "new";
}

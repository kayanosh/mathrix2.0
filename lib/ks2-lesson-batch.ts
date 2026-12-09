/**
 * Batch mode for writing KS2 lessons ahead of class (scripts/write-ks2-lessons.ts).
 *
 * The script calls the lesson route's own code in its own process, so every
 * lesson goes through the same prompt, checks and saving as a teacher's
 * request. In that process there is no signed-in school and no visitor to
 * rate-limit, so the route skips those two checks when this is on.
 *
 * It is a flag in this module, not an environment variable, so nothing a
 * server is configured with, and nothing a request carries, can turn it on:
 * only code running in the same process that calls enableKS2LessonBatch().
 * The Next server never does.
 */
let batch = false;

export function enableKS2LessonBatch(): void {
  batch = true;
}

export function isKS2LessonBatch(): boolean {
  return batch;
}

/**
 * Writing a planned set of questions: each question has a place (slot) in a
 * plan that says what it tests, the writer fills every slot at once, a second
 * model checks every answer, and a slot whose question failed is written again.
 * Used by the end-of-topic exams and the grade test. Server only.
 */
import { checkSheetQuestions, writeSheetQuestions } from "./sheet-generation";
import type { SheetQuestion } from "./topic-sheets";
import { fillSlots, type ExamSlot } from "./topic-exams";

/** Rounds of rewriting questions the check rejected. */
const REWRITE_ROUNDS = 2;

export interface SlotWriting<S extends ExamSlot> {
  slots: S[];
  /** The writer's instructions for these slots; `existing` are questions already kept. */
  prompt: (slots: S[], existing: string[]) => string;
  /** What to call it in the request to the writer and in the logs. */
  name: string;
  label: string;
  /** Extra test a question must pass before it is checked (it is rewritten otherwise). */
  usable?: (q: SheetQuestion) => boolean;
}

/**
 * Write the questions for these slots in one go, so the writer sees them all
 * and keeps them different, then check them in two halves at once to keep
 * within the time limit. Returns the questions that passed (all of them,
 * marked unchecked, if no check could be made).
 */
async function writeAndCheck<S extends ExamSlot>(
  job: SlotWriting<S>,
  slots: S[],
  existing: string[],
): Promise<{ passed: Map<number, SheetQuestion>; checked: boolean }> {
  const written = await writeSheetQuestions(
    job.prompt(slots, existing),
    `Write the ${slots.length} questions for the ${job.name} now.`,
    slots.length + 4,
  ).catch((err) => {
    console.error(`[${job.label}] Write failed:`, (err as Error).message);
    return [] as SheetQuestion[];
  });
  // The checker matches answers by id, so number them by slot.
  const filled = [...fillSlots(slots, written).entries()]
    .map(([slot, q]) => ({ ...q, id: slot }))
    .filter((q) => !job.usable || job.usable(q));
  if (filled.length === 0) return { passed: new Map(), checked: true };
  const halves = filled.length > 6 ? [filled.filter((_, i) => i % 2 === 0), filled.filter((_, i) => i % 2 === 1)] : [filled];
  const results = await Promise.all(
    halves.map(async (half) => {
      const ok = await checkSheetQuestions(half, job.label);
      return { kept: ok ? half.filter((q) => ok.has(q.id)) : half, checked: ok !== null };
    }),
  );
  return {
    passed: new Map(results.flatMap((r) => r.kept.map((q) => [q.id, q] as const))),
    checked: results.every((r) => r.checked),
  };
}

/**
 * Fill every slot of the plan with a checked question. A question the check
 * rejected, or one that was never written, is written again on the same slot:
 * up to twice, each round told what is already kept so it does not repeat it.
 */
export async function writeSlottedQuestions<S extends ExamSlot>(
  job: SlotWriting<S>,
): Promise<{ questions: Map<number, SheetQuestion>; checked: boolean }> {
  const first = await writeAndCheck(job, job.slots, []);
  const questions = first.passed;
  let checked = first.checked;
  for (let round = 0; round < REWRITE_ROUNDS; round++) {
    const missing = job.slots.filter((s) => !questions.has(s.slot));
    if (missing.length === 0) break;
    console.log(`[${job.label}] ${job.name}: rewriting ${missing.length}`);
    const next = await writeAndCheck(job, missing, [...questions.values()].map((q) => q.question));
    for (const [slot, q] of next.passed) questions.set(slot, q);
    checked = checked && next.checked;
  }
  return { questions, checked };
}

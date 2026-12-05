/**
 * Writing an end-of-topic exam and saving it: used by /api/topic-exam the
 * first time a pupil opens one, and by scripts/write-topic-exams.mts to write
 * them all in advance. Server only.
 */
import { supabaseAdmin } from "./supabase/admin";
import { checkSheetQuestions, writeSheetQuestions } from "./sheet-generation";
import type { SheetQuestion } from "./topic-sheets";
import {
  EXAM_MIN_QUESTIONS,
  EXAM_QUESTION_COUNT,
  assembleExam,
  buildExamPrompt,
  fillSlots,
  planExam,
  readSavedExam,
  type ExamRequest,
  type ExamSlot,
  type TopicExam,
} from "./topic-exams";

const TABLE = "tutor_lesson_cache";
/** Rounds of rewriting questions the check rejected. */
const REWRITE_ROUNDS = 2;

export async function lookupExam(key: string): Promise<TopicExam | null> {
  try {
    const { data, error } = await supabaseAdmin.from(TABLE).select("lesson_json").eq("cache_key", key).maybeSingle();
    if (error || !data) return null;
    return readSavedExam(data.lesson_json);
  } catch {
    return null;
  }
}

async function saveExam(key: string, request: ExamRequest, exam: TopicExam): Promise<void> {
  try {
    const { error } = await supabaseAdmin.from(TABLE).upsert(
      {
        cache_key: key,
        stage_id: "gcse",
        subject: "Maths",
        exam_board: request.board,
        topic_id: request.topic.id,
        topic_name: `${request.topic.name} end of topic exam`,
        level: request.tier,
        kind: "topic_exam",
        lesson_json: exam,
        hit_count: 0,
      },
      { onConflict: "cache_key" },
    );
    if (error) console.error("[TopicExam] Save failed:", error.message);
  } catch (err) {
    console.error("[TopicExam] Save threw:", (err as Error).message);
  }
}

/**
 * Write the questions for these slots in one go, so the writer sees them all
 * and keeps them different, then check them in two halves at once to keep
 * within the time limit. Returns the questions that passed (all of them,
 * marked unchecked, if no check could be made).
 */
async function writeAndCheck(
  request: ExamRequest,
  slots: ExamSlot[],
  existing: string[] = [],
): Promise<{ passed: Map<number, SheetQuestion>; checked: boolean }> {
  const written = await writeSheetQuestions(
    buildExamPrompt(request, slots, existing),
    `Write the ${slots.length} questions for the ${request.topic.name} exam now.`,
    slots.length + 4,
  ).catch((err) => {
    console.error("[TopicExam] Write failed:", (err as Error).message);
    return [] as SheetQuestion[];
  });
  // The checker matches answers by id, so number them by slot.
  const filled = [...fillSlots(slots, written).entries()].map(([slot, q]) => ({ ...q, id: slot }));
  if (filled.length === 0) return { passed: new Map(), checked: true };
  const halves = filled.length > 6 ? [filled.filter((_, i) => i % 2 === 0), filled.filter((_, i) => i % 2 === 1)] : [filled];
  const results = await Promise.all(
    halves.map(async (half) => {
      const ok = await checkSheetQuestions(half, "TopicExam");
      return { kept: ok ? half.filter((q) => ok.has(q.id)) : half, checked: ok !== null };
    }),
  );
  return {
    passed: new Map(results.flatMap((r) => r.kept.map((q) => [q.id, q] as const))),
    checked: results.every((r) => r.checked),
  };
}

/** Write, check and rewrite a whole exam; saved when full and checked. Null when too few questions survive. */
export async function writeExam(request: ExamRequest, key: string): Promise<TopicExam | null> {
  const plan = planExam(request.topic, request.tier);
  const first = await writeAndCheck(request, plan);
  const questions = first.passed;
  let checked = first.checked;

  // A question the check rejected, or one that was never written, is written
  // again on the same subtopic at the same difficulty: up to twice, each
  // round told what is already in the exam so it does not repeat it.
  for (let round = 0; round < REWRITE_ROUNDS; round++) {
    const missing = plan.filter((s) => !questions.has(s.slot));
    if (missing.length === 0) break;
    console.log(`[TopicExam] ${request.board} ${request.tier} ${request.topic.id}: rewriting ${missing.length}`);
    const kept = [...questions.values()].map((q) => q.question);
    const next = await writeAndCheck(request, missing, kept);
    for (const [slot, q] of next.passed) questions.set(slot, q);
    checked = checked && next.checked;
  }

  const exam = assembleExam(request, questions, checked);
  if (exam.questions.length < EXAM_MIN_QUESTIONS) return null;

  // Only a full, checked exam is kept. Anything less is still shown, but the
  // next request writes a fresh one rather than serving it for ever.
  if (checked && exam.questions.length === EXAM_QUESTION_COUNT) await saveExam(key, request, exam);
  return exam;
}

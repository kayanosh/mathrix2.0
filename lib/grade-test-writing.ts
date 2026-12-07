/**
 * Writing a grade test and saving it: used by /api/grade-test the first time a
 * pupil starts one, and by scripts/write-grade-tests.ts to write them all in
 * advance. Server only.
 */
import { supabaseAdmin } from "./supabase/admin";
import { writeSlottedQuestions } from "./slot-writing";
import {
  GRADE_TEST_FORMS,
  GRADE_TEST_QUESTIONS,
  assembleGradeTest,
  buildGradeTestPrompt,
  gradeTestKey,
  markableAnswer,
  planGradeTest,
  replacementSlot,
  readSavedGradeTest,
  type GradeTest,
  type GradeTestBoard,
  type GradeTestTier,
} from "./grade-test";

const TABLE = "tutor_lesson_cache";
/** Fewer than this and the grade would not mean much. */
const MIN_QUESTIONS = 20;

export async function lookupGradeTest(board: GradeTestBoard, tier: GradeTestTier, form = 0): Promise<GradeTest | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from(TABLE)
      .select("lesson_json")
      .eq("cache_key", gradeTestKey(board, tier, form))
      .maybeSingle();
    if (error || !data) return null;
    return readSavedGradeTest(data.lesson_json);
  } catch {
    return null;
  }
}

async function saveGradeTest(test: GradeTest): Promise<void> {
  try {
    const { error } = await supabaseAdmin.from(TABLE).upsert(
      {
        cache_key: gradeTestKey(test.board, test.tier, test.form ?? 0),
        stage_id: "gcse",
        subject: "Maths",
        exam_board: test.board,
        topic_id: "grade-test",
        topic_name: "Grade test",
        level: test.tier,
        kind: "grade_test",
        lesson_json: test,
        hit_count: 0,
      },
      { onConflict: "cache_key" },
    );
    if (error) console.error("[GradeTest] Save failed:", error.message);
  } catch (err) {
    console.error("[GradeTest] Save threw:", (err as Error).message);
  }
}

/** Write, check and rewrite a whole test; saved when full and checked. Null when too few questions survive. */
export async function writeGradeTest(board: GradeTestBoard, tier: GradeTestTier, form = 0): Promise<GradeTest | null> {
  const plan = planGradeTest(tier, form);
  // The other versions already saved: this one must not repeat their questions.
  const others = (
    await Promise.all(
      Array.from({ length: GRADE_TEST_FORMS }, (_, f) => f)
        .filter((f) => f !== form)
        .map((f) => lookupGradeTest(board, tier, f)),
    )
  ).flatMap((t) => t?.questions.map((q) => q.question) ?? []);
  const write = (slots: typeof plan, avoid: string[]) =>
    writeSlottedQuestions({
      slots,
      prompt: (part, existing) => buildGradeTestPrompt(board, tier, part, [...others, ...avoid, ...existing]),
      name: `${board} ${tier} grade test`,
      label: "GradeTest",
      // A computer marks the answers, so an answer it cannot read is written again.
      usable: (q) => markableAnswer(q.answer),
    });
  const first = await write(plan, []);
  const questions = first.questions;
  let checked = first.checked;

  // A slot whose questions all failed their checks gets another topic at the
  // same grade, rather than the whole test being thrown away for one question.
  const failed = plan.filter((s) => !questions.has(s.slot));
  if (failed.length > 0) {
    const used = new Set(plan.map((s) => s.topicId));
    const swaps = failed.flatMap((s) => {
      const swap = replacementSlot(s, used);
      if (swap) used.add(swap.topicId);
      return swap ? [swap] : [];
    });
    if (swaps.length > 0) {
      console.log(`[GradeTest] ${board} ${tier}: another topic for ${swaps.length}`);
      const second = await write(swaps, [...questions.values()].map((q) => q.question));
      for (const swap of swaps) {
        const q = second.questions.get(swap.slot);
        if (!q) continue;
        questions.set(swap.slot, q);
        plan[plan.findIndex((s) => s.slot === swap.slot)] = swap;
      }
      checked = checked && second.checked;
    }
  }
  const test = { ...assembleGradeTest(board, tier, plan, questions, checked), ...(form > 0 ? { form } : {}) };
  if (test.questions.length < MIN_QUESTIONS) return null;
  if (checked && test.questions.length === GRADE_TEST_QUESTIONS) await saveGradeTest(test);
  return test;
}

/**
 * Writing a grade test and saving it: used by /api/grade-test the first time a
 * pupil starts one, and by scripts/write-grade-tests.ts to write them all in
 * advance. Server only.
 */
import { supabaseAdmin } from "./supabase/admin";
import { writeSlottedQuestions } from "./slot-writing";
import {
  GRADE_TEST_QUESTIONS,
  assembleGradeTest,
  buildGradeTestPrompt,
  gradeTestKey,
  markableAnswer,
  planGradeTest,
  readSavedGradeTest,
  type GradeTest,
  type GradeTestBoard,
  type GradeTestTier,
} from "./grade-test";

const TABLE = "tutor_lesson_cache";
/** Fewer than this and the grade would not mean much. */
const MIN_QUESTIONS = 20;

export async function lookupGradeTest(board: GradeTestBoard, tier: GradeTestTier): Promise<GradeTest | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from(TABLE)
      .select("lesson_json")
      .eq("cache_key", gradeTestKey(board, tier))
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
        cache_key: gradeTestKey(test.board, test.tier),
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
export async function writeGradeTest(board: GradeTestBoard, tier: GradeTestTier): Promise<GradeTest | null> {
  const plan = planGradeTest(tier);
  const { questions, checked } = await writeSlottedQuestions({
    slots: plan,
    prompt: (slots, existing) => buildGradeTestPrompt(board, tier, slots, existing),
    name: `${board} ${tier} grade test`,
    label: "GradeTest",
    // A computer marks the answers, so an answer it cannot read is written again.
    usable: (q) => markableAnswer(q.answer),
  });
  const test = assembleGradeTest(board, tier, plan, questions, checked);
  if (test.questions.length < MIN_QUESTIONS) return null;
  if (checked && test.questions.length === GRADE_TEST_QUESTIONS) await saveGradeTest(test);
  return test;
}

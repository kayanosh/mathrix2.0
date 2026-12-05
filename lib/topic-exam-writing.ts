/**
 * Writing an end-of-topic exam and saving it: used by /api/topic-exam the
 * first time a pupil opens one, and by scripts/write-topic-exams.ts to write
 * them all in advance. Server only.
 */
import { supabaseAdmin } from "./supabase/admin";
import { writeSlottedQuestions } from "./slot-writing";
import {
  EXAM_MIN_QUESTIONS,
  EXAM_QUESTION_COUNT,
  assembleExam,
  buildExamPrompt,
  planExam,
  readSavedExam,
  type ExamRequest,
  type TopicExam,
} from "./topic-exams";

const TABLE = "tutor_lesson_cache";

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

/** Write, check and rewrite a whole exam; saved when full and checked. Null when too few questions survive. */
export async function writeExam(request: ExamRequest, key: string): Promise<TopicExam | null> {
  const { questions, checked } = await writeSlottedQuestions({
    slots: planExam(request.topic, request.tier),
    prompt: (slots, existing) => buildExamPrompt(request, slots, existing),
    name: `${request.board} ${request.tier} ${request.topic.name} exam`,
    label: "TopicExam",
  });

  const exam = assembleExam(request, questions, checked);
  if (exam.questions.length < EXAM_MIN_QUESTIONS) return null;

  // Only a full, checked exam is kept. Anything less is still shown, but the
  // next request writes a fresh one rather than serving it for ever.
  if (checked && exam.questions.length === EXAM_QUESTION_COUNT) await saveExam(key, request, exam);
  return exam;
}

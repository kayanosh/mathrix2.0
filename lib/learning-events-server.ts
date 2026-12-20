/**
 * Reading a student's answers from the learning record (learning_events),
 * for the record itself and the study plan. Server only: service role.
 */
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { LearningEvent } from "@/lib/learning-record";

const TABLE = "learning_events";
/** The latest answers read: plenty for every topic's recent run and a streak. */
export const READ_LIMIT = 3000;

/** The table is missing until scripts/sql/learning-record.sql has been run. */
export function learningTableMissing(error: { code?: string; message?: string } | null): boolean {
  return !!error && (error.code === "42P01" || error.code === "PGRST205" || /learning_events/.test(error.message ?? ""));
}

export type ReadResult = { ok: true; events: LearningEvent[] } | { ok: false; setupNeeded: boolean; message: string };

/** One topic's answers (topicKey), every topic of a level (prefix, e.g. "alevel:"), or all. */
export async function readLearningEvents(userId: string, topicKey?: string, prefix?: string): Promise<ReadResult> {
  let query = supabaseAdmin
    .from(TABLE)
    .select("topic_key, source, correct, question_ref, grade, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(READ_LIMIT);
  if (topicKey) query = query.eq("topic_key", topicKey);
  else if (prefix) query = query.like("topic_key", `${prefix}%`);
  const { data, error } = await query;
  if (error) return { ok: false, setupNeeded: learningTableMissing(error), message: error.message ?? "" };
  return {
    ok: true,
    events: (data ?? []).map((r) => ({
      topicKey: r.topic_key,
      source: r.source,
      correct: r.correct,
      questionRef: r.question_ref,
      grade: r.grade,
      at: r.created_at,
    })),
  };
}

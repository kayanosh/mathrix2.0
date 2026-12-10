/**
 * Writing a "Topics by grade" question sheet and saving it: used by
 * /api/grade-questions the first time a pupil opens a topic, and by
 * scripts/write-grade-sheets.ts to write them all in advance, so no pupil
 * waits a minute for one. Server only.
 */
import { supabaseAdmin } from "./supabase/admin";
import type { GradeTopic } from "./grade-topics";
import { assembleGradeSheet, buildGradeSheetPrompt, gradeSheetKey, readSavedGradeSheet, type GradeSheet } from "./grade-sheets";
import { SHEET_MIN_QUESTIONS } from "./topic-sheets";
import { checkSheetQuestionsWithReasons, writeSheetQuestions } from "./sheet-generation";

const TABLE = "tutor_lesson_cache";

export async function lookupGradeSheet(topic: GradeTopic): Promise<GradeSheet | null> {
  try {
    const { data, error } = await supabaseAdmin.from(TABLE).select("lesson_json").eq("cache_key", gradeSheetKey(topic)).maybeSingle();
    if (error || !data) return null;
    return readSavedGradeSheet(data.lesson_json);
  } catch {
    return null;
  }
}

/** The row a sheet is saved as. Kept apart so its shape can be checked without a database. */
export function gradeSheetRow(topic: GradeTopic, sheet: GradeSheet) {
  return {
    cache_key: gradeSheetKey(topic),
    stage_id: "gcse",
    subject: "Maths",
    exam_board: null,
    topic_id: topic.id,
    topic_name: topic.name,
    level: `grade-${topic.grade}`,
    kind: "grade_sheet",
    lesson_json: sheet,
    hit_count: 0,
  };
}

async function saveGradeSheet(topic: GradeTopic, sheet: GradeSheet): Promise<boolean> {
  try {
    const { error } = await supabaseAdmin.from(TABLE).upsert(gradeSheetRow(topic, sheet), { onConflict: "cache_key" });
    if (error) console.error("[GradeSheet] Save failed:", error.message);
    return !error;
  } catch (err) {
    console.error("[GradeSheet] Save threw:", (err as Error).message);
    return false;
  }
}

/** How writing one sheet went: the sheet (if any), and why questions were lost. */
export interface GradeSheetAttempt {
  /** The sheet to show, or null when too few questions survived. */
  sheet: GradeSheet | null;
  /** Saved: checked, and with enough questions. An unchecked sheet is shown once and written afresh next time. */
  saved: boolean;
  /** Questions the writer gave that could be used (before checking); the rest were dropped, e.g. a picture that could not be drawn. */
  written: number;
  /** The checker's reason for each question it turned down, by its text. */
  rejected: Array<{ question: string; answer: string; problem: string }>;
  /** Which model checked, or null when no check could be made. */
  checkedBy: "checker" | "sol" | null;
  /** Why there is no sheet, in words a pupil can be shown. */
  error?: string;
}

/**
 * Write and check one topic's sheet, and save it when it is checked and full
 * enough. `save: false` writes and checks without saving. `checkerOnly` saves
 * only a sheet the main checker passed, not one the fallback model checked
 * after the checker failed (a bulk run must match the live site's checks).
 */
export async function writeGradeSheet(
  topic: GradeTopic,
  /** `atLeast`: save only a sheet with at least this many questions (a rewrite must not replace a sheet with a thinner one). */
  opts: { save?: boolean; checkerOnly?: boolean; atLeast?: number } = {},
): Promise<GradeSheetAttempt> {
  const written = await writeSheetQuestions(buildGradeSheetPrompt(topic), `Write the ${topic.name} question sheet now.`);
  if (written.length < SHEET_MIN_QUESTIONS) {
    return { sheet: null, saved: false, written: written.length, rejected: [], checkedBy: null, error: "Could not write those questions. Please try again." };
  }
  const check = await checkSheetQuestionsWithReasons(written, "GradeSheet");
  const sheet = assembleGradeSheet(topic, written, check?.passed ?? null);
  const rejected = written
    .filter((q) => check?.problems.has(q.id))
    .map((q) => ({ question: q.question, answer: q.answer, problem: check!.problems.get(q.id)! }));
  const base = { written: written.length, rejected, checkedBy: check?.by ?? null };
  if (sheet.questions.length < SHEET_MIN_QUESTIONS) {
    return { ...base, sheet: null, saved: false, error: "Too many of those questions failed our checks. Please try again." };
  }
  const allowed =
    opts.save !== false && (!opts.checkerOnly || check?.by === "checker") && sheet.questions.length >= (opts.atLeast ?? 0);
  const saved = sheet.checked && allowed ? await saveGradeSheet(topic, sheet) : false;
  return { ...base, sheet, saved };
}

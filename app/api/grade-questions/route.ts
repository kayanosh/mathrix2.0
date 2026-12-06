import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import { gradeTopicById, type GradeTopic } from "@/lib/grade-topics";
import { assembleGradeSheet, buildGradeSheetPrompt, gradeSheetKey, readSavedGradeSheet, type GradeSheet } from "@/lib/grade-sheets";
import { SHEET_MIN_QUESTIONS } from "@/lib/topic-sheets";
import { checkSheetQuestions, writeSheetQuestions } from "@/lib/sheet-generation";
import { withUsage } from "@/lib/usage-context";

export const maxDuration = 120;

/** New sheets one visitor may have written in ten minutes. Saved sheets are free. */
const NEW_SHEETS_PER_WINDOW = 6;
const WINDOW_MS = 600_000;
const TABLE = "tutor_lesson_cache";

async function lookupSheet(key: string): Promise<GradeSheet | null> {
  try {
    const { data, error } = await supabaseAdmin.from(TABLE).select("lesson_json").eq("cache_key", key).maybeSingle();
    if (error || !data) return null;
    return readSavedGradeSheet(data.lesson_json);
  } catch {
    return null;
  }
}

async function saveSheet(key: string, topic: GradeTopic, sheet: GradeSheet): Promise<void> {
  try {
    const { error } = await supabaseAdmin.from(TABLE).upsert(
      {
        cache_key: key,
        stage_id: "gcse",
        subject: "Maths",
        exam_board: null,
        topic_id: topic.id,
        topic_name: topic.name,
        level: `grade-${topic.grade}`,
        kind: "grade_sheet",
        lesson_json: sheet,
        hit_count: 0,
      },
      { onConflict: "cache_key" },
    );
    if (error) console.error("[GradeSheet] Save failed:", error.message);
  } catch (err) {
    console.error("[GradeSheet] Save threw:", (err as Error).message);
  }
}

/**
 * POST /api/grade-questions   { topic: "<id from lib/grade-topics.ts>" }
 *
 * The saved question sheet for a topic on the "Topics by grade" page, written
 * and checked first if nobody has opened that topic before.
 */
async function handlePOST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const topic = gradeTopicById(String(body.topic ?? ""));
    if (!topic) return NextResponse.json({ error: "There is no such topic." }, { status: 400 });

    const key = gradeSheetKey(topic);
    const saved = await lookupSheet(key);
    if (saved) return NextResponse.json({ sheet: saved, cached: true });

    if (!allowRequest(`grade-sheet:${requestClientKey(req.headers)}`, NEW_SHEETS_PER_WINDOW, WINDOW_MS)) {
      return NextResponse.json({ error: "That's a lot of new topics at once. Try again in a few minutes." }, { status: 429 });
    }

    const written = await writeSheetQuestions(buildGradeSheetPrompt(topic), `Write the ${topic.name} question sheet now.`);
    if (written.length < SHEET_MIN_QUESTIONS) {
      return NextResponse.json({ error: "Could not write those questions. Please try again." }, { status: 502 });
    }
    const passed = await checkSheetQuestions(written, "GradeSheet");
    const sheet = assembleGradeSheet(topic, written, passed);
    if (sheet.questions.length < SHEET_MIN_QUESTIONS) {
      return NextResponse.json({ error: "Too many of those questions failed our checks. Please try again." }, { status: 502 });
    }
    // Only a checked sheet is kept; an unchecked one is shown, labelled, and written afresh next time.
    if (sheet.checked) await saveSheet(key, topic, sheet);
    return NextResponse.json({ sheet, cached: false });
  } catch (err) {
    console.error("[GradeSheet]", err);
    return NextResponse.json({ error: "Could not load those questions. Please try again." }, { status: 500 });
  }
}

/** Every AI call made for this request is logged against "grade-sheets" (lib/ai-call-log.ts). */
export function POST(req: NextRequest) {
  return withUsage({ feature: "grade-sheets" }, () => handlePOST(req));
}

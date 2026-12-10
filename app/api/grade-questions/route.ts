import { NextRequest, NextResponse } from "next/server";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import { gradeTopicById } from "@/lib/grade-topics";
import { lookupGradeSheet, writeGradeSheet } from "@/lib/grade-sheet-writing";
import { withUsage } from "@/lib/usage-context";

export const maxDuration = 120;

/** New sheets one visitor may have written in ten minutes. Saved sheets are free. */
const NEW_SHEETS_PER_WINDOW = 6;
const WINDOW_MS = 600_000;

/**
 * POST /api/grade-questions   { topic: "<id from lib/grade-topics.ts>" }
 *
 * The saved question sheet for a topic on the "Topics by grade" page, written
 * and checked first if nobody has opened that topic before
 * (lib/grade-sheet-writing.ts, shared with scripts/write-grade-sheets.ts).
 */
async function handlePOST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const topic = gradeTopicById(String(body.topic ?? ""));
    if (!topic) return NextResponse.json({ error: "There is no such topic." }, { status: 400 });

    const saved = await lookupGradeSheet(topic);
    if (saved) return NextResponse.json({ sheet: saved, cached: true });

    if (!allowRequest(`grade-sheet:${requestClientKey(req.headers)}`, NEW_SHEETS_PER_WINDOW, WINDOW_MS)) {
      return NextResponse.json({ error: "That's a lot of new topics at once. Try again in a few minutes." }, { status: 429 });
    }

    // Only a checked sheet is kept; an unchecked one is shown, labelled, and written afresh next time.
    const attempt = await writeGradeSheet(topic);
    if (!attempt.sheet) return NextResponse.json({ error: attempt.error }, { status: 502 });
    return NextResponse.json({ sheet: attempt.sheet, cached: false });
  } catch (err) {
    console.error("[GradeSheet]", err);
    return NextResponse.json({ error: "Could not load those questions. Please try again." }, { status: 500 });
  }
}

/** Every AI call made for this request is logged against "grade-sheets" (lib/ai-call-log.ts). */
export function POST(req: NextRequest) {
  return withUsage({ feature: "grade-sheets" }, () => handlePOST(req));
}

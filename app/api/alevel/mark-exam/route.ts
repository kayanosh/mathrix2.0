import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import { withUsage } from "@/lib/usage-context";
import { alevelQuestionById } from "@/lib/alevel/questions";
import { BATCH_QUESTIONS, MAX_PAGES, MAX_PHOTOS } from "@/lib/alevel/exam-marking";
import { cleanMarkRequest, markExamAnswers } from "@/lib/alevel/examiner";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Marking requests one student may make in ten minutes: a long mock is about 5. */
const PER_WINDOW = 40;

/**
 * POST /api/alevel/mark-exam { questions: [{ id, number, typed, working, photos }], pages }
 *
 * Mr Mathrix marks a few exam answers, or one proof from practice (lib/alevel/examiner.ts). The question,
 * its answer and its marks come from the bank, never from the page. Returns
 * { marks: { [id]: ExaminerMark } }; a question left out wasn't marked, and the
 * page asks again. Photos are read and not kept.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!allowRequest(`alevel-mark:${user?.id ?? requestClientKey(req.headers)}`, PER_WINDOW, 600_000)) {
    return NextResponse.json({ error: "Lots of marking at once. Try again in a few minutes." }, { status: 429 });
  }
  const body = cleanMarkRequest(await req.json().catch(() => null), { questions: BATCH_QUESTIONS, photos: MAX_PHOTOS, pages: MAX_PAGES });
  if (!body || !body.items.some((i) => alevelQuestionById(i.id))) return NextResponse.json({ error: "Nothing to mark." }, { status: 400 });

  const marks = await withUsage({ feature: "alevel-exam-marking", userId: user?.id ?? null }, () => markExamAnswers(body.items, body.pages, alevelQuestionById));
  if (Object.keys(marks).length === 0) return NextResponse.json({ error: "Couldn't mark it just now." }, { status: 502 });
  return NextResponse.json({ marks }, { headers: { "Cache-Control": "private, no-store" } });
}

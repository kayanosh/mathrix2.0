import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowRequest } from "@/lib/rate-limit";
import { cleanAttempt, type ExamAttempt } from "@/lib/alevel/exam-attempts";
import { learningTableMissing } from "@/lib/learning-events-server";

export const dynamic = "force-dynamic";
const TABLE = "alevel_exam_attempts";
const NO_STORE = { "Cache-Control": "private, no-store" };

async function signedInUser(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.id ?? null;
}

/** GET /api/alevel/exam-attempts – the signed-in student's finished A-level papers, newest last. */
export async function GET() {
  const userId = await signedInUser();
  if (!userId) return NextResponse.json({ error: "Sign in to see your results." }, { status: 401 });
  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .select("kind, paper, title, score, total, grade, minutes_used, by_topic, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) {
    if (learningTableMissing(error)) return NextResponse.json({ setupNeeded: true, attempts: [] }, { headers: NO_STORE });
    console.error("exam attempts: could not read:", error.message);
    return NextResponse.json({ error: "Could not load your results." }, { status: 500 });
  }
  const attempts: ExamAttempt[] = (data ?? []).map((r) => ({
    kind: r.kind,
    paper: r.paper,
    title: r.title,
    score: r.score,
    total: r.total,
    grade: r.grade,
    minutesUsed: r.minutes_used,
    byTopic: Array.isArray(r.by_topic) ? r.by_topic : [],
    at: r.created_at,
  }));
  return NextResponse.json({ setupNeeded: false, attempts }, { headers: NO_STORE });
}

/** POST /api/alevel/exam-attempts – a finished paper. Signed out: nothing kept here (the browser has it). */
export async function POST(req: NextRequest) {
  const userId = await signedInUser();
  if (!userId) return NextResponse.json({ saved: false, persisted: false });
  if (!allowRequest(`alevel-exam:${userId}`, 30, 600_000)) return NextResponse.json({ error: "Too many at once." }, { status: 429 });
  const attempt = cleanAttempt(await req.json().catch(() => null));
  if (!attempt) return NextResponse.json({ error: "That result couldn't be read." }, { status: 400 });
  const { error } = await supabaseAdmin.from(TABLE).insert({
    user_id: userId,
    kind: attempt.kind,
    paper: attempt.paper,
    title: attempt.title,
    score: attempt.score,
    total: attempt.total,
    grade: attempt.grade,
    minutes_used: attempt.minutesUsed,
    by_topic: attempt.byTopic,
    created_at: attempt.at,
  });
  if (error) {
    if (learningTableMissing(error)) return NextResponse.json({ saved: false, persisted: false, setupNeeded: true });
    console.error("exam attempts: could not save:", error.message);
    return NextResponse.json({ error: "Could not save your result." }, { status: 500 });
  }
  return NextResponse.json({ saved: true, persisted: true });
}

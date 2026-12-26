import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowRequest } from "@/lib/rate-limit";
import { cleanAttempt, type ExamAttempt } from "@/lib/alevel/exam-attempts";
import { cleanEvent } from "@/lib/learning-record";
import { learningTableMissing } from "@/lib/learning-events-server";

export const dynamic = "force-dynamic";
const TABLE = "alevel_exam_attempts";
/** More questions than any paper has. */
const MAX_ANSWERS = 60;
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

/**
 * POST /api/alevel/exam-attempts { ...attempt, answers, owner } – a finished paper and its answers.
 *
 * The page sends it until it hears { saved: true } (lib/alevel/exam-saver.ts), so
 * the same paper can come more than once: one already here is not stored again,
 * and its answers go in only if they haven't yet. `owner` is the student who
 * sat it: signed in as somebody else, nothing is saved.
 * Signed out: nothing kept here (the browser has it).
 */
export async function POST(req: NextRequest) {
  const userId = await signedInUser();
  const body = await req.json().catch(() => null);
  if (!userId || (typeof body?.owner === "string" && body.owner !== userId)) return NextResponse.json({ saved: false, persisted: false, signedOut: true });
  if (!allowRequest(`alevel-exam:${userId}`, 30, 600_000)) return NextResponse.json({ error: "Too many at once." }, { status: 429 });
  const attempt = cleanAttempt(body);
  if (!attempt) return NextResponse.json({ error: "That result couldn't be read." }, { status: 400 });

  const failed = (what: string, error: { code?: string; message?: string }) => {
    if (learningTableMissing(error)) return NextResponse.json({ saved: false, persisted: false, setupNeeded: true });
    console.error(`exam attempts: could not ${what}:`, error.message);
    return NextResponse.json({ error: "Could not save your result." }, { status: 500 });
  };

  const here = await supabaseAdmin.from(TABLE).select("id").eq("user_id", userId).eq("paper", attempt.paper).eq("created_at", attempt.at).limit(1);
  if (here.error) return failed("check for the result", here.error);
  if (!here.data?.length) {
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
    if (error) return failed("save the result", error);
  }

  // The answers carry the paper's own time, which is how they are known if it is sent again. They go in together or not at all.
  // From a device whose clock is ahead they are dated now instead, so as not to stay the student's latest answers for good.
  const ahead = Date.parse(attempt.at) > Date.now() + 60_000;
  const answers = (Array.isArray(body.answers) ? body.answers.slice(0, MAX_ANSWERS) : []).map(cleanEvent).filter((e: ReturnType<typeof cleanEvent>) => e?.topicKey.startsWith("alevel:") && e.questionRef) as Array<NonNullable<ReturnType<typeof cleanEvent>>>;
  if (answers.length) {
    const had = ahead
      ? here
      : await supabaseAdmin.from("learning_events").select("id").eq("user_id", userId).eq("created_at", attempt.at).eq("question_ref", answers[0].questionRef!).limit(1);
    if (had.error) return failed("check for the answers", had.error);
    if (!had.data?.length) {
      const { error } = await supabaseAdmin
        .from("learning_events")
        .insert(answers.map((e) => ({ user_id: userId, topic_key: e.topicKey, source: e.source, correct: e.correct, question_ref: e.questionRef, grade: e.grade ?? null, created_at: ahead ? new Date().toISOString() : attempt.at })));
      // 23514: the table doesn't allow A-level answers until learning-record-alevel.sql is run.
      if (error) return error.code === "23514" ? NextResponse.json({ saved: false, persisted: false, setupNeeded: true }) : failed("save the answers", error);
    }
  }
  return NextResponse.json({ saved: true, persisted: true });
}

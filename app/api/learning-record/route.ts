import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowRequest } from "@/lib/rate-limit";
import { gradeLabel, gradeTopicById } from "@/lib/grade-topics";
import { getKS2TopicById } from "@/lib/ks2";
import { alevelTopicById } from "@/lib/alevel/syllabus";
import { matchGradeTopic } from "@/lib/live-practice";
import { cleanEvent, questionsDone, summariseRecord, TOPIC_KEY, type LearningEvent } from "@/lib/learning-record";

export const dynamic = "force-dynamic";

const TABLE = "learning_events";
const NO_STORE = { "Cache-Control": "private, no-store" };
/** The latest answers read to sum a record up: plenty for every topic's recent run. */
const READ_LIMIT = 3000;
const MAX_BATCH = 60;

/** The table is missing until scripts/sql/learning-record.sql has been run. */
function tableMissing(error: { code?: string; message?: string } | null): boolean {
  return !!error && (error.code === "42P01" || error.code === "PGRST205" || /learning_events/.test(error.message ?? ""));
}

async function signedInUser(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.id ?? null;
}

/** A topic's name and where to practise it. */
function describeTopic(topicKey: string): { name: string; level: string; href: string } | null {
  const [kind, id] = topicKey.split(":");
  if (kind === "gcse") {
    const topic = gradeTopicById(id);
    return topic ? { name: topic.name, level: gradeLabel(topic.grade), href: `/grades/${topic.id}` } : null;
  }
  if (kind === "alevel") {
    const topic = alevelTopicById(id);
    return topic ? { name: topic.name, level: `A-level Year ${topic.year}`, href: `/a-level/topics/${topic.id}` } : null;
  }
  if (kind === "ks2") {
    const ctx = getKS2TopicById(id);
    return ctx ? { name: ctx.topic.name, level: `KS2 ${ctx.subject.name}`, href: `/ks2/topic/${id}` } : null;
  }
  return null;
}

/**
 * GET /api/learning-record           – the signed-in student's record, topic by topic
 * GET /api/learning-record?topic=key – which questions of one topic were done (any device)
 */
export async function GET(req: NextRequest) {
  const userId = await signedInUser();
  if (!userId) return NextResponse.json({ error: "Sign in to see your record." }, { status: 401 });

  const topic = req.nextUrl.searchParams.get("topic");
  if (topic !== null && !TOPIC_KEY.test(topic)) return NextResponse.json({ error: "No such topic." }, { status: 400 });

  let query = supabaseAdmin
    .from(TABLE)
    .select("topic_key, source, correct, question_ref, grade, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(READ_LIMIT);
  if (topic) query = query.eq("topic_key", topic);
  const { data, error } = await query;
  if (error) {
    if (tableMissing(error)) return NextResponse.json({ setupNeeded: true, topics: [], done: { right: [], tried: [] } }, { headers: NO_STORE });
    console.error("learning record: could not read:", error.message);
    return NextResponse.json({ error: "Could not load your record." }, { status: 500 });
  }

  const events: LearningEvent[] = (data ?? []).map((r) => ({
    topicKey: r.topic_key,
    source: r.source,
    correct: r.correct,
    questionRef: r.question_ref,
    grade: r.grade,
    at: r.created_at,
  }));

  if (topic) return NextResponse.json({ setupNeeded: false, done: questionsDone(events, topic) }, { headers: NO_STORE });

  const topics = summariseRecord(events)
    .map((s) => {
      const about = describeTopic(s.topicKey);
      return about ? { ...s, ...about } : null;
    })
    .filter(Boolean);
  return NextResponse.json({ setupNeeded: false, topics, answers: events.length }, { headers: NO_STORE });
}

/**
 * POST /api/learning-record { events: [...] } – answers from a page.
 *
 * Each event names its topic (gcse:<id> or ks2:<id>). The Question Bank has
 * its own topic names, so it may send topicName instead, and the grade topic
 * it matches is used; one that matches none is left out.
 */
export async function POST(req: NextRequest) {
  const userId = await signedInUser();
  // Not signed in: nothing to keep, and not an error for the page.
  if (!userId) return NextResponse.json({ saved: 0, persisted: false });
  if (!allowRequest(`learning-record:${userId}`, 400, 600_000)) {
    return NextResponse.json({ error: "Too many answers at once." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const raw: unknown[] = Array.isArray(body.events) ? body.events.slice(0, MAX_BATCH) : [];
  const rows = raw
    .map((e) => {
      const r = (e ?? {}) as Record<string, unknown>;
      // A Question Bank answer: map its topic name to a grade topic.
      if (!r.topicKey && typeof r.topicName === "string") {
        const match = matchGradeTopic(r.topicName.slice(0, 160));
        if (!match) return null;
        return cleanEvent({ ...r, topicKey: `gcse:${match.id}`, grade: r.grade ?? match.grade });
      }
      return cleanEvent(r);
    })
    .filter((e): e is NonNullable<typeof e> => e !== null)
    .map((e) => ({ user_id: userId, topic_key: e.topicKey, source: e.source, correct: e.correct, question_ref: e.questionRef ?? null, grade: e.grade ?? null }));

  if (rows.length === 0) return NextResponse.json({ saved: 0, persisted: true });
  const { error } = await supabaseAdmin.from(TABLE).insert(rows);
  if (error) {
    if (tableMissing(error)) return NextResponse.json({ saved: 0, persisted: false, setupNeeded: true });
    // A topic or source the table doesn't allow yet (A-level before learning-record-alevel.sql is run).
    if (error.code === "23514") return NextResponse.json({ saved: 0, persisted: false, setupNeeded: true });
    console.error("learning record: could not save:", error.message);
    return NextResponse.json({ error: "Could not save your answers." }, { status: 500 });
  }
  return NextResponse.json({ saved: rows.length, persisted: true });
}

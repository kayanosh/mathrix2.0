import { NextRequest, NextResponse } from "next/server";
import { liveViewer } from "@/lib/live-access";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { practiceForLesson } from "@/lib/live-practice";
import { RECORDINGS_SHOWN, arrangeStreams, streamState, youtubeId, type StreamRow } from "@/lib/live-stream";

export const dynamic = "force-dynamic";

const TABLE = "live_streams";
const NO_STORE = { "Cache-Control": "private, no-store" };

/** The table is missing until scripts/sql/live-streams.sql has been run. */
function tableMissing(error: { code?: string; message?: string } | null): boolean {
  return !!error && (error.code === "42P01" || error.code === "PGRST205" || /live_streams/.test(error.message ?? ""));
}

/**
 * GET /api/live — the live lessons.
 *
 * Everyone signed in sees the next lesson's topic and time. Only the Unlimited
 * plan and admins are sent the YouTube video, and the recordings. Admins also
 * get every stream, to remove one.
 */
export async function GET() {
  const viewer = await liveViewer();
  if (!viewer.userId) return NextResponse.json({ error: "Sign in to see the live lessons." }, { status: 401 });

  const since = new Date(Date.now() - 60 * 86_400_000).toISOString();
  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .select("id, starts_at, topic, youtube_id")
    .gte("starts_at", since)
    .order("starts_at", { ascending: false })
    .limit(60);
  if (error && !tableMissing(error)) {
    console.error("live: could not read the streams:", error.message);
    return NextResponse.json({ error: "Could not load the live lessons." }, { status: 500 });
  }

  const now = new Date();
  const rows = (data ?? []) as StreamRow[];
  const { current, recorded } = arrangeStreams(rows, now);
  const show = (row: StreamRow) => ({
    id: row.id,
    topic: row.topic,
    startsAt: row.starts_at,
    state: streamState(row.starts_at, now),
    startsInMinutes: Math.max(0, Math.ceil((Date.parse(row.starts_at) - now.getTime()) / 60_000)),
    // The link itself only goes to someone who may watch.
    youtubeId: viewer.canWatch ? row.youtube_id : null,
    // The grade topic to practise afterwards, when one matches.
    practice: practiceForLesson(row.topic),
  });

  return NextResponse.json(
    {
      canWatch: viewer.canWatch,
      isAdmin: viewer.isAdmin,
      plan: viewer.plan.id,
      reminders: viewer.canWatch && viewer.reminders,
      setupNeeded: viewer.isAdmin && tableMissing(error),
      current: current ? show(current) : null,
      recorded: viewer.canWatch ? recorded.slice(0, RECORDINGS_SHOWN).map(show) : [],
      all: viewer.isAdmin ? rows.map(show) : [],
    },
    { headers: NO_STORE },
  );
}

/** POST /api/live { link, topic, startsAt } — an admin adds a stream. */
export async function POST(req: NextRequest) {
  const viewer = await liveViewer();
  if (!viewer.isAdmin) return NextResponse.json({ error: "Only an admin can add a live lesson." }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const id = youtubeId(String(body.link ?? ""));
  const topic = String(body.topic ?? "").trim();
  const startsAt = new Date(String(body.startsAt ?? ""));
  if (!id) return NextResponse.json({ error: "That isn't a YouTube link. Copy the stream's link from YouTube." }, { status: 400 });
  if (!topic || topic.length > 120) return NextResponse.json({ error: "Give the lesson a topic (up to 120 letters)." }, { status: 400 });
  if (Number.isNaN(startsAt.getTime())) return NextResponse.json({ error: "Choose the day and time it starts." }, { status: 400 });

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .insert({ youtube_id: id, topic, starts_at: startsAt.toISOString(), created_by: viewer.userId })
    .select("id")
    .single();
  if (error) {
    if (tableMissing(error)) {
      return NextResponse.json({ error: "Run scripts/sql/live-streams.sql in Supabase first." }, { status: 409 });
    }
    console.error("live: could not save the stream:", error.message);
    return NextResponse.json({ error: "Could not save it. Try again." }, { status: 500 });
  }
  return NextResponse.json({ id: data.id });
}

/** DELETE /api/live?id= — an admin removes a stream. */
export async function DELETE(req: NextRequest) {
  const viewer = await liveViewer();
  if (!viewer.isAdmin) return NextResponse.json({ error: "Only an admin can remove a live lesson." }, { status: 403 });
  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "No such lesson." }, { status: 400 });
  const { error } = await supabaseAdmin.from(TABLE).delete().eq("id", id);
  if (error) {
    console.error("live: could not remove the stream:", error.message);
    return NextResponse.json({ error: "Could not remove it. Try again." }, { status: 500 });
  }
  return NextResponse.json({ removed: id });
}

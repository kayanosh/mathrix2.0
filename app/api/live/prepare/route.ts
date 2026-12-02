import { NextRequest, NextResponse } from "next/server";
import { liveViewer } from "@/lib/live-access";
import { LIVE_PARTS, topicOn, ukClock } from "@/lib/live-lesson";
import { buildTopicLesson } from "@/lib/topic-lesson";
import { allowRequest } from "@/lib/rate-limit";

// Four lessons written side by side, each with a possible retry.
export const maxDuration = 300;
export const dynamic = "force-dynamic";

/**
 * Gets today's live lesson ready: each part's lesson is written, checked and
 * saved (lib/topic-lesson.ts). A part already saved is not written again, so
 * calling this twice costs nothing the second time.
 *
 * GET  — the afternoon job in vercel.json, before the lesson at 6pm. When
 *        CRON_SECRET is set, Vercel sends it and nothing else may call this.
 * POST { part } — the live page, when someone who may watch opens a part that
 *        is not ready (the afternoon job failed, or an admin is checking early).
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret ? req.headers.get("authorization") !== `Bearer ${secret}` : !allowRequest("live-prepare", 2, 600_000)) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }
  const { date } = ukClock(new Date());
  const topic = topicOn(date);
  const results = await Promise.all(topic.parts.map((title) => prepare(title)));
  console.log(`[Live] ${date} "${topic.title}": ${results.map((r) => `${r.title} ${r.status}`).join(", ")}`);
  return NextResponse.json({ date, topic: topic.title, parts: results });
}

export async function POST(req: NextRequest) {
  const viewer = await liveViewer();
  if (!viewer.userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!viewer.canWatch) return NextResponse.json({ error: "The live lesson is part of Unlimited." }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const part = Number(body.part);
  if (!Number.isInteger(part) || part < 0 || part >= LIVE_PARTS) {
    return NextResponse.json({ error: "No such part." }, { status: 400 });
  }
  if (!allowRequest(`live-prepare:${viewer.userId}`, 4, 600_000)) {
    return NextResponse.json({ error: "Still getting it ready. Try again in a few minutes." }, { status: 429 });
  }
  const { date } = ukClock(new Date());
  const result = await prepare(topicOn(date).parts[part]);
  return NextResponse.json(result, { status: result.status === "failed" ? 502 : 200 });
}

async function prepare(title: string): Promise<{ title: string; status: "saved" | "written" | "failed" }> {
  try {
    const built = await buildTopicLesson({ topic: title, level: "GCSE" });
    return { title, status: built.ok ? (built.cached ? "saved" : "written") : "failed" };
  } catch (err) {
    console.error(`[Live] could not prepare "${title}":`, (err as Error).message);
    return { title, status: "failed" };
  }
}

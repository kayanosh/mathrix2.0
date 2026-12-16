import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getKS2TopicById } from "@/lib/ks2";
import { membershipOf } from "@/lib/schools";
import { readLearningEvents } from "@/lib/learning-events-server";
import { buildStudyPlan } from "@/lib/study-plan";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * GET /api/study-plan – today's plan for the signed-in student (lib/study-plan.ts).
 * ?level=A-Level: the student chose A-level (the level is kept in their browser),
 * so with no record yet they start at the A-level check-in.
 */
export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to see your plan." }, { status: 401 });

  const read = await readLearningEvents(user.id);
  if (!read.ok) {
    if (read.setupNeeded) return NextResponse.json({ setupNeeded: true, plan: null }, { headers: NO_STORE });
    console.error("study plan: could not read the record:", read.message);
    return NextResponse.json({ error: "Could not make your plan." }, { status: 500 });
  }

  // KS2 topics are named from the KS2 catalogue.
  const names = new Map<string, string>();
  for (const key of new Set(read.events.map((e) => e.topicKey).filter((k) => k.startsWith("ks2:")))) {
    const ctx = getKS2TopicById(key.slice(4));
    if (ctx) names.set(key, ctx.topic.name);
  }
  // A pupil at a KS2 school with no record yet starts in KS2.
  const membership = read.events.length === 0 ? await membershipOf(user.id).catch(() => null) : null;
  const alevel = req.nextUrl.searchParams.get("level") === "A-Level";
  const plan = buildStudyPlan(read.events, new Date(), names, { ks2: membership?.school.stage === "ks2", alevel });
  return NextResponse.json({ setupNeeded: false, plan }, { headers: NO_STORE });
}

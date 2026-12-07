import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import { ks2LessonCacheKey } from "@/lib/ks2-lesson-cache";
import { hardenKS2MathsPracticeAnswers } from "@/lib/ks2-maths-accuracy";
import { deepRepairStrings } from "@/lib/validate";
import { judgeGuided, type GuidedLessonLike, type GuidedSource } from "@/lib/ks2-guided";
import { withUsage } from "@/lib/usage-context";
import { ks2Refusal } from "@/lib/schools";

/**
 * POST /api/ks2-guided
 * Body: { topicId, target, tier, skill, from: "guided" | "try", index, response, tries, subject? }
 * Returns: { judged, correct, answer? }
 *
 * Marks one answer in a guided practice session.
 *
 * The answers to guided practice are kept out of what a pupil's browser is
 * sent (lib/ks2-staff-content.ts), so the marking happens here, against the
 * saved lesson. The answer is given back only once the pupil is right, has had
 * both tries, or the answer is one a computer cannot judge and they have to
 * check it themselves. That is the point of guided practice: it is where a
 * pupil is helped to the answer, not tested on it.
 */
async function handlePOST(req: NextRequest) {
  // KS2 is for KS2 schools on Mathrix.
  const refused = await ks2Refusal();
  if (refused) return refused;
  if (!allowRequest(`ks2-guided:${requestClientKey(req.headers)}`, 300, 600_000)) {
    return NextResponse.json({ error: "Slow down a little, then try again." }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const topicId = String(body.topicId || "").slice(0, 120);
  const target = ["curriculum", "sats", "eleven_plus"].includes(body.target) ? String(body.target) : "curriculum";
  const tier = ["developing", "secure", "greater_depth"].includes(body.tier) ? String(body.tier) : "secure";
  const skill = String(body.skill || "").slice(0, 160);
  const from = body.from === "try" ? "try" : "guided";
  const index = Number.isInteger(body.index) ? Number(body.index) : -1;
  const response = String(body.response ?? "").slice(0, 300);
  const tries = Math.min(Math.max(Number(body.tries) || 1, 1), 5);
  if (!topicId || (from === "guided" && index < 0)) return NextResponse.json({ error: "Which question?" }, { status: 400 });

  // Read without counting it as the lesson being opened.
  const { data } = await supabaseAdmin
    .from("ks2_lesson_cache")
    .select("lesson_json")
    .eq("cache_key", ks2LessonCacheKey(topicId, target, tier, "guided", skill))
    .maybeSingle();
  if (!data?.lesson_json) return NextResponse.json({ error: "This lesson is not saved, so it cannot be checked here." }, { status: 404 });

  // The same repairs the lesson gets when it is served, so the answer marked
  // against is the answer a teacher would be shown.
  let lesson = deepRepairStrings(data.lesson_json) as GuidedLessonLike & Record<string, unknown>;
  if (/math/i.test(String(body.subject ?? "maths"))) lesson = hardenKS2MathsPracticeAnswers(lesson as never) as typeof lesson;

  const source: GuidedSource | null | undefined = from === "try" ? lesson.tryThis : lesson.guidedPractice?.[index];
  if (!source?.question) return NextResponse.json({ error: "That question is not in this lesson." }, { status: 404 });

  return NextResponse.json(judgeGuided(source, response, tries), { headers: { "Cache-Control": "private, no-store" } });
}

/** Every AI call made for this request is logged against "ks2-guided" (lib/ai-call-log.ts). */
export function POST(req: NextRequest) {
  return withUsage({ feature: "ks2-guided" }, () => handlePOST(req));
}

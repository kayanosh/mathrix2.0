import { NextRequest, NextResponse } from "next/server";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import { resolveExamRequest, topicExamKey, type TopicExam } from "@/lib/topic-exams";
import { lookupExam, writeExam } from "@/lib/topic-exam-writing";
import { withUsage } from "@/lib/usage-context";

// Writing, checking and rewriting the failures takes a minute or two the first
// time; after that the saved exam comes straight back.
export const maxDuration = 300;

/** New exams one visitor may have written in ten minutes. Saved exams are free. */
const NEW_EXAMS_PER_WINDOW = 3;
const WINDOW_MS = 600_000;

/**
 * Exams being written on this server now, so two pupils opening a new exam at
 * the same moment share one writing instead of paying for two.
 */
const inFlight = new Map<string, Promise<TopicExam | null>>();

/**
 * POST /api/topic-exam
 * Body: { board, tier, topic } — a topic of the GCSE syllabus.
 *
 * Returns the saved 20-question end-of-topic exam, writing and checking it
 * first if nobody has asked for it before.
 */
async function handlePOST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const request = resolveExamRequest(body);
    if (!request) return NextResponse.json({ error: "That topic is not on the syllabus." }, { status: 400 });

    const key = topicExamKey(request);
    const saved = await lookupExam(key);
    if (saved) return NextResponse.json({ exam: saved, cached: true });

    // Someone else's request is already writing this exam: wait for theirs.
    let job = inFlight.get(key);
    if (!job) {
      if (!allowRequest(`topic-exam:${requestClientKey(req.headers)}`, NEW_EXAMS_PER_WINDOW, WINDOW_MS)) {
        return NextResponse.json(
          { error: "That's a lot of new exams at once. Try again in a few minutes." },
          { status: 429 },
        );
      }
      job = writeExam(request, key).finally(() => inFlight.delete(key));
      inFlight.set(key, job);
    }
    const exam = await job;
    if (!exam) return NextResponse.json({ error: "Could not write that exam. Please try again." }, { status: 502 });

    return NextResponse.json({ exam, cached: false });
  } catch (err) {
    console.error("[TopicExam]", err);
    return NextResponse.json({ error: "Could not load that exam. Please try again." }, { status: 500 });
  }
}

/** Every AI call made for this request is logged against "topic-exams" (lib/ai-call-log.ts). */
export function POST(req: NextRequest) {
  return withUsage({ feature: "topic-exams" }, () => handlePOST(req));
}

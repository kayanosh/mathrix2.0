import { NextRequest, NextResponse } from "next/server";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import { formForAttempt, gradeTestKey, resolveGradeTest, type GradeTest } from "@/lib/grade-test";
import { lookupGradeTest, writeGradeTest } from "@/lib/grade-test-writing";
import { withUsage } from "@/lib/usage-context";

// The first time a test is asked for it is written and checked, which takes a
// minute or two; after that the saved test comes straight back.
export const maxDuration = 300;

/** New tests one visitor may have written in ten minutes. Saved tests are free. */
const NEW_TESTS_PER_WINDOW = 2;
const WINDOW_MS = 600_000;

/** Tests being written on this server now, so pupils starting one at once share one writing. */
const inFlight = new Map<string, Promise<GradeTest | null>>();

/**
 * POST /api/grade-test
 * Body: { board, tier, attempt? }.   attempt: how many times this pupil has taken it before.
 *
 * Returns a saved 25-question grade test for that board and tier: the next
 * version for a pupil taking it again, so a retake asks different questions, writing
 * and checking it first if nobody has taken it before. Marking happens in the
 * browser, from the answers in the test.
 */
async function handlePOST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const choice = resolveGradeTest(body);
    if (!choice) return NextResponse.json({ error: "Choose an exam board and a tier." }, { status: 400 });

    const form = formForAttempt(Number(body.attempt) || 0);
    const saved = await lookupGradeTest(choice.board, choice.tier, form);
    if (saved) return NextResponse.json({ test: saved, cached: true });

    const key = gradeTestKey(choice.board, choice.tier, form);
    let job = inFlight.get(key);
    if (!job) {
      if (!allowRequest(`grade-test:${requestClientKey(req.headers)}`, NEW_TESTS_PER_WINDOW, WINDOW_MS)) {
        return NextResponse.json({ error: "Please try again in a few minutes." }, { status: 429 });
      }
      job = writeGradeTest(choice.board, choice.tier, form).finally(() => inFlight.delete(key));
      inFlight.set(key, job);
    }
    const test = await job;
    if (!test) return NextResponse.json({ error: "Could not get the test ready. Please try again." }, { status: 502 });
    return NextResponse.json({ test, cached: false });
  } catch (err) {
    console.error("[GradeTest]", err);
    return NextResponse.json({ error: "Could not load the test. Please try again." }, { status: 500 });
  }
}

/** Every AI call made for this request is logged against "grade-test" (lib/ai-call-log.ts). */
export function POST(req: NextRequest) {
  return withUsage({ feature: "grade-test" }, () => handlePOST(req));
}

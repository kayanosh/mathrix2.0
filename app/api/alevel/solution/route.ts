import { NextRequest, NextResponse } from "next/server";
import { getCallerProfile } from "@/lib/centre";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import { withUsage } from "@/lib/usage-context";
import { alevelQuestionById } from "@/lib/alevel/questions";
import { canHaveSolution, deleteSolution, disputedSolutions, loadSolution, writeSolution, type ALevelSolution } from "@/lib/alevel/solutions";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** New solutions one visitor may have written in ten minutes. Saved ones are free. */
const NEW_PER_WINDOW = 20;
const WINDOW_MS = 600_000;

/** Solutions being written now, so two students asking at once share one. */
const inFlight = new Map<string, Promise<ALevelSolution | null>>();

async function isAdmin(): Promise<boolean> {
  const profile = await getCallerProfile().catch(() => null);
  return profile?.role === "admin";
}

/**
 * GET /api/alevel/solution?id=<question id> – the question's worked solution:
 * the saved one, or written now and checked. A disputed solution is never sent:
 * { status: "disputed" } tells the page to use the whiteboard instead.
 *
 * GET /api/alevel/solution?disputed=1 – admins: every disputed solution, with
 * the hand-written answer alongside.
 */
async function handleGET(req: NextRequest) {
  if (req.nextUrl.searchParams.get("disputed")) {
    if (!(await isAdmin())) return NextResponse.json({ error: "Admins only." }, { status: 403 });
    const list = await disputedSolutions();
    return NextResponse.json({
      disputed: list.map((s) => {
        const q = alevelQuestionById(s.questionId);
        return { ...s, question: q?.question ?? "", answer: q?.answer ?? "", topic: q?.topic ?? "" };
      }),
    });
  }

  const q = alevelQuestionById(req.nextUrl.searchParams.get("id") ?? "");
  if (!q) return NextResponse.json({ error: "No such question." }, { status: 404 });
  if (!canHaveSolution(q)) return NextResponse.json({ status: "model-answer" });

  const saved = await loadSolution(q.id);
  if (saved) return NextResponse.json(saved.status === "agrees" ? saved : { status: "disputed" });

  let job = inFlight.get(q.id);
  if (!job) {
    if (!allowRequest(`alevel-solution:${requestClientKey(req.headers)}`, NEW_PER_WINDOW, WINDOW_MS)) {
      return NextResponse.json({ error: "Lots of new solutions at once. Try again in a few minutes, or ask Mr Mathrix on the whiteboard." }, { status: 429 });
    }
    job = writeSolution(q)
      .catch((err) => {
        console.error("[alevel-solution] could not write:", (err as Error).message);
        return null;
      })
      .finally(() => inFlight.delete(q.id));
    inFlight.set(q.id, job);
  }
  const written = await job;
  if (!written) return NextResponse.json({ error: "Couldn't write the working just now." }, { status: 502 });
  return NextResponse.json(written.status === "agrees" ? written : { status: "disputed" });
}

export async function GET(req: NextRequest) {
  return withUsage({ feature: "alevel-solutions" }, () => handleGET(req));
}

/** DELETE /api/alevel/solution?id= – admins: clear a solution so it is written again next time. */
export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admins only." }, { status: 403 });
  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!alevelQuestionById(id)) return NextResponse.json({ error: "No such question." }, { status: 404 });
  return (await deleteSolution(id)) ? NextResponse.json({ cleared: id }) : NextResponse.json({ error: "Couldn't clear it." }, { status: 500 });
}

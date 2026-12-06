import { NextRequest, NextResponse } from "next/server";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import {
  SOLUTIONS_MIN_ITEMS,
  assembleSolutions,
  findPaper,
  readSavedDraft,
  readSavedSolutions,
  solutionsKey,
} from "@/lib/paper-solutions";
import { MIN_CONFIRMED_SHARE, check, load, save, write } from "@/lib/paper-solution-writing";
import { withUsage } from "@/lib/usage-context";

// Reading a whole exam paper and writing out every solution is slow. It is
// done in two requests ("write", then "check") so that neither has to finish
// both inside one time limit.
export const maxDuration = 300;

/** New solutions papers one visitor may have written in ten minutes. */
const NEW_PAPERS_PER_WINDOW = 4;
const WINDOW_MS = 600_000;

/**
 * POST /api/paper-solutions
 * Body: { paper: "<id from the past-paper list>", step?: "load" | "write" | "check" }
 *
 *   load   — the saved worked solutions, or { status: "missing" }
 *   write  — read the paper and write the solutions (saved as a draft)
 *   check  — compare the draft with the mark scheme and save the finished paper
 */
async function handlePOST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const paper = findPaper(body.paper);
    if (!paper) return NextResponse.json({ error: "That paper is not on our list." }, { status: 400 });
    const step = body.step === "write" || body.step === "check" ? body.step : "load";

    const saved = readSavedSolutions(await load(solutionsKey(paper)));
    if (saved) return NextResponse.json({ solutions: saved, cached: true });
    if (step === "load") return NextResponse.json({ status: "missing" });

    const draftKey = solutionsKey(paper, "draft");
    let draft = readSavedDraft(await load(draftKey));

    if (step === "write") {
      if (draft) return NextResponse.json({ status: "written" });
      if (!allowRequest(`paper-solutions:${requestClientKey(req.headers)}`, NEW_PAPERS_PER_WINDOW, WINDOW_MS)) {
        return NextResponse.json(
          { error: "That's a lot of new solutions at once. Try again in a few minutes." },
          { status: 429 },
        );
      }
      draft = await write(paper);
      if (draft.length < SOLUTIONS_MIN_ITEMS) {
        return NextResponse.json({ error: "Could not read that paper properly. Please try again." }, { status: 502 });
      }
      await save(draftKey, paper, "paper_solutions_draft", { draft });
      return NextResponse.json({ status: "written" });
    }

    if (!draft) return NextResponse.json({ error: "Those solutions have not been written yet." }, { status: 409 });

    const confirmed = await check(paper, draft);
    if (confirmed && confirmed.size < draft.length * MIN_CONFIRMED_SHARE) {
      return NextResponse.json(
        { error: "Too many of those answers did not match the mark scheme, so we have not shown them." },
        { status: 502 },
      );
    }
    const solutions = assembleSolutions(paper, draft, confirmed);
    // Only a checked paper is kept for everyone. An unchecked one is shown,
    // labelled; the draft stays, so the next visit only has to run the check.
    if (solutions.checked) await save(solutionsKey(paper), paper, "paper_solutions", solutions);
    return NextResponse.json({ solutions, cached: false });
  } catch (err) {
    console.error("[PaperSolutions]", err);
    return NextResponse.json({ error: "Could not load those solutions. Please try again." }, { status: 500 });
  }
}

/** Every AI call made for this request is logged against "paper-solutions" (lib/ai-call-log.ts). */
export function POST(req: NextRequest) {
  return withUsage({ feature: "paper-solutions" }, () => handlePOST(req));
}

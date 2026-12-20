import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { allowRequest } from "@/lib/rate-limit";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { cleanLocal, findMistakes, questionHistory } from "@/lib/alevel/mistakes";
import { readLearningEvents } from "@/lib/learning-events-server";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };
const BY_ID = new Map(ALEVEL_QUESTIONS.map((q) => [q.id, q]));

/**
 * POST /api/alevel/mistakes { local: { right, tried }, full?: true }
 *
 * The A-level questions to redo: from the learning record when signed in,
 * and this browser's practice (sent as `local`). With `full`, each comes with
 * its question, for the mistakes page; without, ids only (the hub's count).
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const local = cleanLocal(body.local);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let history = null;
  let setupNeeded = false;
  if (user) {
    if (!allowRequest(`alevel-mistakes:${user.id}`, 120, 600_000)) return NextResponse.json({ error: "Too many requests." }, { status: 429 });
    const read = await readLearningEvents(user.id, undefined, "alevel:");
    if (read.ok) history = questionHistory(read.events);
    else if (read.setupNeeded) setupNeeded = true;
    else console.error("alevel mistakes: could not read the record:", read.message);
  }

  const mistakes = findMistakes(ALEVEL_QUESTIONS, history, local);
  return NextResponse.json(
    {
      signedIn: !!user,
      setupNeeded,
      mistakes: body.full ? mistakes.map((m) => ({ ...m, question: BY_ID.get(m.id) })) : mistakes,
    },
    { headers: NO_STORE },
  );
}

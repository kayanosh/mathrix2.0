import { NextResponse } from "next/server";
import { liveViewer } from "@/lib/live-access";
import { LIVE_PARTS, liveStateAt, partStartLabel, partsOpen, topicOn, ukClock } from "@/lib/live-lesson";
import { savedTopicLesson } from "@/lib/topic-lesson";
import { simplifyLanguage } from "@/lib/plain-language";
import { drawBareMaths } from "@/lib/maths-text";
import { boardReady } from "@/lib/board-ready";
import { genZBoard } from "@/lib/gen-z-voice";
import type { WhiteboardResponse } from "@/types/whiteboard";

export const dynamic = "force-dynamic";

/**
 * GET /api/live — today's live lesson.
 *
 * Everyone signed in is told the topic and the times. The Unlimited plan (and
 * admins) also get each part's lesson once that part has started; admins get
 * every part at any time, to check it before it goes out.
 */
export async function GET() {
  const viewer = await liveViewer();
  if (!viewer.userId) return NextResponse.json({ error: "Sign in to see the live lesson." }, { status: 401 });

  const { date, minute } = ukClock(new Date());
  const topic = topicOn(date);
  const state = liveStateAt(minute);
  const open = viewer.isAdmin ? LIVE_PARTS : viewer.canWatch ? partsOpen(state) : 0;

  const parts = await Promise.all(
    topic.parts.map(async (title, i) => {
      const saved = viewer.canWatch ? await savedTopicLesson(title).catch(() => null) : null;
      return {
        title,
        startsAt: partStartLabel(i),
        open: i < open,
        ready: !!saved,
        lesson: i < open && saved ? present(saved, `${date}:${i}`) : null,
      };
    }),
  );

  return NextResponse.json(
    { date, topic: topic.title, state, canWatch: viewer.canWatch, isAdmin: viewer.isAdmin, plan: viewer.plan.id, parts },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

/** The lesson as the chat would show it: plain wording, tidy board, Mr Mathrix's voice. */
function present(lesson: WhiteboardResponse, seed: string): WhiteboardResponse {
  const { whiteboard } = drawBareMaths(simplifyLanguage({ whiteboard: lesson }));
  return genZBoard(boardReady(whiteboard), seed);
}

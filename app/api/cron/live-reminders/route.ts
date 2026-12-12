import { NextRequest, NextResponse } from "next/server";
import { sendLiveReminders } from "@/lib/live-reminders";
import { siteOrigin } from "@/lib/schools";

export const maxDuration = 60;

/**
 * Each morning (vercel.json): tell everyone who can watch about today's live
 * lessons, in the bell and by email. Vercel calls it with
 * "Authorization: Bearer $CRON_SECRET"; anyone else is turned away.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }
  const done = await sendLiveReminders(siteOrigin(req.nextUrl.origin));
  return NextResponse.json(done);
}

import { NextRequest, NextResponse } from "next/server";
import { sendDueReminders } from "@/lib/homework/alerts";
import { siteOrigin } from "@/lib/schools";

export const maxDuration = 60;

/**
 * Each morning (vercel.json): remind pupils about homework due today that
 * they have not done. Vercel calls it with "Authorization: Bearer $CRON_SECRET";
 * anyone else is turned away.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }
  const sent = await sendDueReminders(siteOrigin(req.nextUrl.origin));
  return NextResponse.json(sent);
}

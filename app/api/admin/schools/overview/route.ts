import { NextRequest, NextResponse } from "next/server";
import { getCaller, unauthorised } from "@/lib/homework/store";
import { schoolsOverview } from "@/lib/school-overview";

export const maxDuration = 60;

/**
 * GET /api/admin/schools/overview?days=30   (days: 7, 30, 90 or 0 for all time)
 *
 * Every school's people, classes and homework figures, for the site's admins.
 */
export async function GET(req: NextRequest) {
  const caller = await getCaller();
  if (!caller) return unauthorised();
  if (caller.role !== "admin") return NextResponse.json({ error: "Admins only." }, { status: 403 });
  const asked = Number(req.nextUrl.searchParams.get("days") ?? 30);
  const days = [0, 7, 30, 90].includes(asked) ? asked : 30;
  const since = days ? new Date(Date.now() - days * 86_400_000).toISOString() : null;
  try {
    return NextResponse.json({ days, ...(await schoolsOverview(since)) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    console.error("[SchoolsOverview]", err);
    return NextResponse.json({ error: "Could not load the schools." }, { status: 500 });
  }
}

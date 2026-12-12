import { NextRequest, NextResponse } from "next/server";
import { liveViewer } from "@/lib/live-access";
import { reminderTokenValid, setReminders } from "@/lib/live-reminders";

export const dynamic = "force-dynamic";

/** POST /api/live/reminders { on } — a signed-in member turns the morning reminder on or off. */
export async function POST(req: NextRequest) {
  const viewer = await liveViewer();
  if (!viewer.userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const on = body.on === true;
  if (!(await setReminders(viewer.userId, on))) {
    return NextResponse.json({ error: "Could not save that. Try again." }, { status: 500 });
  }
  return NextResponse.json({ reminders: on });
}

function page(heading: string, text: string, status = 200): NextResponse {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${heading} · Mathrix</title></head>
<body style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:520px;margin:48px auto;padding:0 20px;color:#0f172a">
<p style="font-weight:800;font-size:18px;color:#4f46e5">Mathrix</p><h1 style="font-size:22px">${heading}</h1><p style="line-height:1.55">${text}</p>
<p><a href="/live" style="color:#4f46e5;font-weight:600">Go to the live lessons</a></p></body></html>`;
  return new NextResponse(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

/**
 * GET /api/live/reminders?u=&t= — the "stop live lesson reminders" link in
 * the email. It works without signing in; the token proves the link was
 * sent to this account.
 */
export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get("u") ?? "";
  const token = req.nextUrl.searchParams.get("t") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(userId) || !reminderTokenValid(userId, token)) {
    return page("That link doesn't work", "It may have been copied wrongly. You can turn reminders off on the live lessons page instead.", 400);
  }
  if (!(await setReminders(userId, false))) {
    return page("Something went wrong", "Your reminders are still on. Try the link again in a minute.", 500);
  }
  return page("Reminders stopped", "You won't get live lesson emails any more. You can turn them back on at any time on the live lessons page.");
}

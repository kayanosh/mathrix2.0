import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

const noStore = { headers: { "Cache-Control": "private, no-store" } };

async function signedInUser(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.id ?? null;
}

/**
 * GET   the caller's latest notifications and how many are unread.
 *       Empty, not an error, when nobody is signed in or the table is missing.
 */
export async function GET() {
  const userId = await signedInUser();
  if (!userId) return NextResponse.json({ notifications: [], unread: 0 }, noStore);
  const { data, error } = await supabaseAdmin
    .from("notifications")
    .select("id, kind, title, body, href, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) return NextResponse.json({ notifications: [], unread: 0 }, noStore);
  const notifications = (data ?? []).map((n) => ({
    id: n.id as string,
    kind: n.kind as string,
    title: n.title as string,
    body: (n.body as string | null) ?? null,
    href: (n.href as string | null) ?? null,
    read: !!n.read_at,
    createdAt: n.created_at as string,
  }));
  return NextResponse.json({ notifications, unread: notifications.filter((n) => !n.read).length }, noStore);
}

/**
 * POST { ids: [...] }     marks those read
 * POST { all: true }      marks every one read
 */
export async function POST(req: NextRequest) {
  const userId = await signedInUser();
  if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const now = new Date().toISOString();
  let query = supabaseAdmin.from("notifications").update({ read_at: now }).eq("user_id", userId).is("read_at", null);
  if (!body.all) {
    const ids: string[] = Array.isArray(body.ids) ? body.ids.map((id: unknown) => String(id)).slice(0, 50) : [];
    if (ids.length === 0) return NextResponse.json({ ok: true });
    query = query.in("id", ids);
  }
  await query;
  return NextResponse.json({ ok: true });
}

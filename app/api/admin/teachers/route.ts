import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getCaller, unauthorised } from "@/lib/homework/store";

const noStore = { headers: { "Cache-Control": "private, no-store" } };

/**
 * Who is a teacher. Admins only.
 *
 * The classes page told a new teacher to "ask an admin", but an admin had no
 * way to do it short of editing the database by hand.
 *
 *   GET                              the accounts that are teachers
 *   POST { email, teacher: true }    makes that account a teacher
 *   POST { email, teacher: false }   takes it away again
 */
export async function GET() {
  const caller = await getCaller();
  if (!caller) return unauthorised();
  if (caller.role !== "admin") return NextResponse.json({ error: "Admins only." }, { status: 403 });

  const { data } = await supabaseAdmin
    .from("profiles")
    .select("id, email, full_name, role, school")
    .eq("role", "teacher")
    .order("email", { ascending: true });
  return NextResponse.json({ teachers: data ?? [] }, noStore);
}

export async function POST(req: NextRequest) {
  const caller = await getCaller();
  if (!caller) return unauthorised();
  if (caller.role !== "admin") return NextResponse.json({ error: "Admins only." }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  if (!email.includes("@")) return NextResponse.json({ error: "Type the teacher's email." }, { status: 400 });

  const { data: profile } = await supabaseAdmin.from("profiles").select("id, role").eq("email", email).maybeSingle();
  if (!profile) {
    return NextResponse.json(
      { error: "No account uses that email yet. Ask them to sign up first, then add them here." },
      { status: 404 },
    );
  }
  // An admin, a tutor or a centre owner is left as they are.
  if (profile.role !== "student" && profile.role !== "teacher" && profile.role) {
    return NextResponse.json({ error: `That account is a ${profile.role} and was left as it is.` }, { status: 409 });
  }
  const role = body.teacher === false ? "student" : "teacher";
  const { error } = await supabaseAdmin.from("profiles").update({ role }).eq("id", profile.id);
  if (error) return NextResponse.json({ error: "Could not change that account." }, { status: 500 });
  return NextResponse.json({ ok: true, role });
}

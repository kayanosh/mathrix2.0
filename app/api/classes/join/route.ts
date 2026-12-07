import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { signedInAccount } from "@/lib/schools";

const noStore = { headers: { "Cache-Control": "private, no-store" } };

/** GET  the classes the caller is in: name, teacher and school. */
export async function GET() {
  const account = await signedInAccount();
  if (!account) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { data: memberships } = await supabaseAdmin.from("class_members").select("class_id").eq("student_id", account.id);
  const ids = (memberships ?? []).map((m) => m.class_id as string);
  if (ids.length === 0) return NextResponse.json({ classes: [] }, noStore);
  const { data: classes } = await supabaseAdmin.from("classes").select("id, name, school, teacher_id").in("id", ids);
  const teacherIds = [...new Set((classes ?? []).map((c) => c.teacher_id as string))];
  const { data: teachers } = teacherIds.length
    ? await supabaseAdmin.from("profiles").select("id, full_name").in("id", teacherIds)
    : { data: [] };
  const teacher = new Map((teachers ?? []).map((t) => [t.id as string, (t.full_name as string) || "Your teacher"]));
  return NextResponse.json(
    {
      classes: (classes ?? []).map((c) => ({
        id: c.id as string,
        name: c.name as string,
        school: (c.school as string | null) ?? null,
        teacher: teacher.get(c.teacher_id as string) ?? "Your teacher",
      })),
    },
    noStore,
  );
}

/**
 * POST { action: "leave", classId }   leave a class
 *
 * Pupils used to join a class here by typing its code. They now join only by
 * their teacher's email invitation (app/api/school/invite).
 */
export async function POST(req: NextRequest) {
  const account = await signedInAccount();
  if (!account) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  const body = await req.json().catch(() => ({}));

  if (body.action === "leave") {
    const classId = String(body.classId || "");
    const { data: login } = await supabaseAdmin.from("pupil_logins").select("class_id").eq("pupil_id", account.id).maybeSingle();
    if (login?.class_id === classId) {
      return NextResponse.json({ error: "Your teacher made your login for this class, so only they can remove you." }, { status: 400 });
    }
    await supabaseAdmin.from("class_members").delete().eq("class_id", classId).eq("student_id", account.id);
    return NextResponse.json({ ok: true });
  }

  // Joining by class code has been switched off: pupils join by their teacher's email invitation.
  return NextResponse.json({ error: "Classes are joined by invitation now. Ask your teacher to invite your email.", switchedOff: true }, { status: 410 });
}

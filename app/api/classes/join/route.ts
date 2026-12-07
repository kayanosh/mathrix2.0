import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowRequest } from "@/lib/rate-limit";
import { addToSchool, cleanJoinCode, signedInAccount } from "@/lib/schools";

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
 * POST { code, over13: true }      join the class with that code
 * POST { action: "leave", classId } leave a class
 *
 * For pupils with their own account and email, aged 13 or over: they agree to
 * join by typing the code. Younger pupils are given a login by their teacher
 * (app/api/classes, addPupils), which needs no email at all.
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

  if (account.role !== "student") {
    return NextResponse.json({ error: "This is for pupils. Staff accounts make classes from Teacher tools." }, { status: 400 });
  }
  const { data: login } = await supabaseAdmin.from("pupil_logins").select("pupil_id").eq("pupil_id", account.id).maybeSingle();
  if (login) return NextResponse.json({ error: "Your login was made by your teacher for your class, so it cannot join other classes." }, { status: 400 });
  if (body.over13 !== true) {
    return NextResponse.json({ error: "Tick the box to say you are 13 or over. If you are younger, ask your teacher for a login." }, { status: 400 });
  }
  // Six letters from 31 make guessing a code hopeless, but only at a slow rate.
  if (!allowRequest(`class-join:${account.id}`, 10, 3_600_000)) {
    return NextResponse.json({ error: "Too many tries. Check the code with your teacher and try again later." }, { status: 429 });
  }

  const code = cleanJoinCode(body.code);
  if (code.length < 4) return NextResponse.json({ error: "Type the class code your teacher gave you." }, { status: 400 });
  const { data: cls } = await supabaseAdmin.from("classes").select("id, name, school").eq("join_code", code).maybeSingle();
  if (!cls) return NextResponse.json({ error: "No class has that code. Check it with your teacher." }, { status: 404 });

  const { count } = await supabaseAdmin.from("class_members").select("student_id", { count: "exact", head: true }).eq("class_id", cls.id);
  if ((count ?? 0) >= 60) return NextResponse.json({ error: "That class is full. Tell your teacher." }, { status: 409 });

  const { error } = await supabaseAdmin
    .from("class_members")
    .upsert({ class_id: cls.id, student_id: account.id }, { onConflict: "class_id,student_id" });
  if (error) return NextResponse.json({ error: "Could not join the class. Try again." }, { status: 500 });

  // A school's class makes its pupils the school's pupils, with its access.
  const { data: schoolRow, error: schoolError } = await supabaseAdmin.from("classes").select("school_id").eq("id", cls.id).maybeSingle();
  let school: string | null = (cls.school as string | null) ?? null;
  if (!schoolError && schoolRow?.school_id) {
    const added = await addToSchool(schoolRow.school_id as string, account.id, "student");
    if (!added) school = null;
  }
  if (school) await supabaseAdmin.from("profiles").update({ school }).eq("id", account.id);

  return NextResponse.json({ ok: true, class: { id: cls.id, name: cls.name, school } });
}

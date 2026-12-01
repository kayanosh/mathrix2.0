import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { generatePasscode, hashPasscode, pupilAccountEmail, pupilNames } from "@/lib/homework/passcode";
import {
  attemptsFor,
  classOwnedBy,
  forbidden,
  getCaller,
  homeworkForClasses,
  isSetupMissing,
  notFound,
  pupilsOfClass,
  setupNeeded,
  unauthorised,
} from "@/lib/homework/store";
import { classOverview, homeworkResults, pupilReport } from "@/lib/homework/summary";

function makeJoinCode(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

/**
 * GET /api/classes
 *   (no query)              the teacher's classes, each with its pupils
 *   ?classId=               that class at a glance: pupils against homework
 *   ?classId=&pupilId=      one pupil's report
 */
export async function GET(req: NextRequest) {
  const caller = await getCaller();
  if (!caller) return unauthorised();
  if (!caller.isStaff) return forbidden();

  const classId = req.nextUrl.searchParams.get("classId");
  const pupilId = req.nextUrl.searchParams.get("pupilId");

  if (classId) {
    const cls = await classOwnedBy(caller.id, classId);
    if (!cls) return notFound("Class not found");
    const pupils = await pupilsOfClass(classId);
    const { homework, error } = await homeworkForClasses([classId]);
    if (isSetupMissing(error)) return setupNeeded();
    const attempts = await attemptsFor(homework.map((h) => h.id));

    if (pupilId) {
      const pupil = pupils.find((p) => p.id === pupilId);
      if (!pupil) return notFound("Pupil not found");
      // What they have practised on their own, outside homework.
      const { data: practice } = await supabaseAdmin
        .from("skill_progress")
        .select("skill_key, attempts, correct, mastered_at, last_seen")
        .eq("user_id", pupilId)
        .order("last_seen", { ascending: false })
        .limit(40);
      return NextResponse.json(
        {
          class: { id: cls.id, name: cls.name },
          report: pupilReport({ id: pupil.id, name: pupil.name }, homework, attempts),
          practice: practice ?? [],
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    return NextResponse.json(
      {
        class: { id: cls.id, name: cls.name, joinCode: cls.join_code, school: cls.school },
        pupils,
        homework: homework.map((hw) => {
          const results = homeworkResults(hw, pupils, attempts);
          return {
            id: hw.id,
            title: hw.title,
            topicName: hw.topicName,
            dueDate: hw.dueDate,
            createdAt: hw.createdAt,
            questionCount: hw.questions.length,
            setFor: results.setFor,
            handedIn: results.handedIn,
            average: results.average,
          };
        }),
        overview: classOverview(homework, pupils, attempts),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const { data: classes, error } = await supabaseAdmin
    .from("classes")
    .select("id, name, join_code, school, created_at")
    .eq("teacher_id", caller.id)
    .order("created_at", { ascending: true });
  if (error) {
    console.error("classes GET error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }

  const shaped = await Promise.all(
    (classes ?? []).map(async (c) => ({ ...c, members: await pupilsOfClass(c.id as string) })),
  );
  return NextResponse.json({ classes: shaped }, { headers: { "Cache-Control": "private, no-store" } });
}

/**
 * POST /api/classes
 *   { action: "create", name, school }
 *   { action: "addPupils", classId, names }       names: one to a line
 *   { action: "resetPasscode", classId, pupilId }
 *   { action: "removePupil", classId, pupilId }
 *
 * A pupil used to be added by typing the email of an account that already
 * existed. Primary pupils have no email, and it let a teacher attach anyone's
 * account to their class and read its progress without that person agreeing.
 * Pupils are now made here, by name, and belong to the class that made them.
 */
export async function POST(req: NextRequest) {
  const caller = await getCaller();
  if (!caller) return unauthorised();
  if (!caller.isStaff) return forbidden();

  const body = await req.json().catch(() => ({}));
  const action: string = body.action || "create";

  if (action === "create") {
    const name = String(body.name || "").trim().slice(0, 80);
    if (!name) return NextResponse.json({ error: "Give the class a name." }, { status: 400 });
    // Retry a couple of times in case of a join_code collision.
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data, error } = await supabaseAdmin
        .from("classes")
        .insert({
          teacher_id: caller.id,
          name,
          school: String(body.school || "").trim().slice(0, 120) || null,
          join_code: makeJoinCode(),
        })
        .select("id, name, join_code, school, created_at")
        .single();
      if (!error && data) return NextResponse.json({ class: { ...data, members: [] } });
      if (error && !error.message.includes("duplicate")) {
        console.error("create class error:", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
      }
    }
    return NextResponse.json({ error: "Could not make a class code. Try again." }, { status: 500 });
  }

  const cls = await classOwnedBy(caller.id, String(body.classId || ""));
  if (!cls) return notFound("Class not found");

  if (action === "addPupils") {
    const existing = await pupilsOfClass(cls.id);
    if (existing.length >= 60) return NextResponse.json({ error: "A class can have up to 60 pupils." }, { status: 400 });
    const names = pupilNames(String(body.names || ""), existing.map((p) => p.name), 60 - existing.length);
    if (names.length === 0) return NextResponse.json({ error: "Type at least one name." }, { status: 400 });

    const created: Array<{ id: string; name: string; passcode: string }> = [];
    for (const name of names) {
      const passcode = generatePasscode();
      const { data: made, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: pupilAccountEmail(),
        // Never used: a pupil signs in with their passcode, checked by this site.
        password: randomBytes(24).toString("base64url"),
        email_confirm: true,
        user_metadata: { full_name: name, pupil: true },
      });
      const pupilId = made?.user?.id;
      if (authError || !pupilId) {
        console.error("addPupils: could not create account:", authError?.message);
        break;
      }
      const { error: loginError } = await supabaseAdmin.from("pupil_logins").insert({
        pupil_id: pupilId,
        class_id: cls.id,
        display_name: name,
        passcode_hash: hashPasscode(passcode),
      });
      if (loginError) {
        // Do not leave an account behind that nobody can sign in to.
        await supabaseAdmin.auth.admin.deleteUser(pupilId).catch(() => undefined);
        if (isSetupMissing(loginError)) return setupNeeded();
        console.error("addPupils: could not save login:", loginError.message);
        break;
      }
      await supabaseAdmin.from("profiles").update({ full_name: name, role: "student", school: cls.school }).eq("id", pupilId);
      await supabaseAdmin
        .from("class_members")
        .upsert({ class_id: cls.id, student_id: pupilId }, { onConflict: "class_id,student_id" });
      created.push({ id: pupilId, name, passcode });
    }

    if (created.length === 0) return NextResponse.json({ error: "Could not add pupils. Try again." }, { status: 500 });
    // The passcodes are sent once, here. Only their hashes are kept.
    return NextResponse.json(
      { created, notAdded: names.length - created.length, joinCode: cls.join_code },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const pupilId = String(body.pupilId || body.studentId || "");
  if (!pupilId) return NextResponse.json({ error: "pupilId required" }, { status: 400 });
  const { data: login, error: loginError } = await supabaseAdmin
    .from("pupil_logins")
    .select("pupil_id, class_id, display_name")
    .eq("pupil_id", pupilId)
    .maybeSingle();
  if (isSetupMissing(loginError)) return setupNeeded();

  if (action === "resetPasscode") {
    if (!login || login.class_id !== cls.id) return notFound("Pupil not found");
    const passcode = generatePasscode();
    const { error } = await supabaseAdmin
      .from("pupil_logins")
      .update({ passcode_hash: hashPasscode(passcode), failed_attempts: 0, locked_until: null })
      .eq("pupil_id", pupilId);
    if (error) return NextResponse.json({ error: "Could not reset the passcode." }, { status: 500 });
    return NextResponse.json(
      { pupil: { id: pupilId, name: login.display_name, passcode }, joinCode: cls.join_code },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  if (action === "removePupil" || action === "removeMember") {
    const { data: member } = await supabaseAdmin
      .from("class_members")
      .select("student_id")
      .eq("class_id", cls.id)
      .eq("student_id", pupilId)
      .maybeSingle();
    if (!member) return notFound("Pupil not found");

    if (login && login.class_id === cls.id) {
      // An account made for this class goes with it, and its work with it.
      const { error } = await supabaseAdmin.auth.admin.deleteUser(pupilId);
      if (error) {
        console.error("removePupil: could not delete account:", error.message);
        return NextResponse.json({ error: "Could not remove the pupil." }, { status: 500 });
      }
    } else {
      await supabaseAdmin.from("class_members").delete().eq("class_id", cls.id).eq("student_id", pupilId);
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

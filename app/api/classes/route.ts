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
  quizMarksOf,
  setupNeeded,
  starsOf,
  unauthorised,
} from "@/lib/homework/store";
import { classOverview, homeworkResults, pupilReport } from "@/lib/homework/summary";
import { asLearn, classGaps, learnCells, learnResults, learnRow, starCounts } from "@/lib/homework/learn";
import { addToSchool, membershipOf } from "@/lib/schools";

/** The school a class belongs to. Null when none, or before scripts/sql/schools.sql is run. */
async function schoolOfClass(classId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.from("classes").select("school_id").eq("id", classId).maybeSingle();
  return error ? null : ((data?.school_id as string | null) ?? null);
}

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
      const stars = await starsOf([pupilId]);
      const who = { id: pupil.id, name: pupil.name };
      return NextResponse.json(
        {
          class: { id: cls.id, name: cls.name },
          report: pupilReport(who, homework, attempts),
          // Skills set to learn: done when the star is earned.
          learn: homework
            .filter((hw) => hw.kind === "learn" && (!hw.pupilIds || hw.pupilIds.includes(pupilId)))
            .map((hw) => {
              const row = learnRow(asLearn(hw), who, stars);
              return { id: hw.id, title: hw.title, topicName: hw.topicName, dueDate: hw.dueDate, status: row.status, starred: row.starred, total: row.total, doneAt: row.doneAt };
            }),
          // Every star, newest first, and the quiz marks behind them where they are kept.
          stars: Object.entries(stars[pupilId] ?? {})
            .map(([skillKey, earnedAt]) => ({ skillKey, earnedAt }))
            .sort((a, b) => b.earnedAt.localeCompare(a.earnedAt)),
          quizzes: await quizMarksOf(pupilId),
          practice: practice ?? [],
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    const stars = await starsOf(pupils.map((p) => p.id));

    return NextResponse.json(
      {
        class: { id: cls.id, name: cls.name, joinCode: cls.join_code, school: cls.school },
        pupils,
        homework: homework.map((hw) => {
          const common = { id: hw.id, kind: hw.kind, title: hw.title, topicName: hw.topicName, dueDate: hw.dueDate, createdAt: hw.createdAt };
          if (hw.kind === "learn") {
            const results = learnResults(asLearn(hw), pupils, stars);
            return { ...common, questionCount: 0, setFor: results.setFor, handedIn: results.done, average: null };
          }
          const results = homeworkResults(hw, pupils, attempts);
          return { ...common, questionCount: hw.questions.length, setFor: results.setFor, handedIn: results.handedIn, average: results.average };
        }),
        overview: classOverview(homework, pupils, attempts, learnCells(homework, pupils, stars)),
        // How many stars each pupil has earned, and what the class finds hard.
        starCounts: starCounts(pupils, stars),
        gaps: classGaps(homework, pupils, attempts),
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

  // For each class, what a teacher wants at a glance: how much is set, and
  // how much of it is still to come in.
  const ids = (classes ?? []).map((c) => c.id as string);
  const { homework } = await homeworkForClasses(ids);
  const attempts = await attemptsFor(homework.map((h) => h.id));
  const shaped = await Promise.all(
    (classes ?? []).map(async (c) => {
      const members = await pupilsOfClass(c.id as string);
      const mine = homework.filter((h) => h.classId === c.id);
      const stars = mine.some((h) => h.kind === "learn") ? await starsOf(members.map((m) => m.id)) : {};
      let toComeIn = 0;
      for (const hw of mine) {
        toComeIn +=
          hw.kind === "learn"
            ? learnResults(asLearn(hw), members, stars).rows.filter((r) => r.status === "not_started").length
            : homeworkResults(hw, members, attempts).rows.filter((r) => r.status === "not_started").length;
      }
      return { ...c, members, homeworkSet: mine.length, toComeIn };
    }),
  );
  return NextResponse.json({ classes: shaped }, { headers: { "Cache-Control": "private, no-store" } });
}

/**
 * POST /api/classes
 *   { action: "create", name, school }
 *   { action: "addPupils", classId, names }       names: one to a line
 *   { action: "resetPasscode", classId, pupilId }
 *   { action: "removePupil", classId, pupilId }
 *   { action: "renamePupil", classId, pupilId, name }
 *   { action: "renameClass", classId, name, school? }
 *   { action: "resetAllPasscodes", classId }        new slips for the whole class
 *   { action: "deleteClass", classId, confirm }     confirm is the class's name, typed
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
    // A teacher in a school makes the school's classes.
    const membership = await membershipOf(caller.id);
    const school = membership && membership.role !== "student" && membership.school.approvedAt ? membership.school : null;
    // Retry a couple of times in case of a join_code collision.
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data, error } = await supabaseAdmin
        .from("classes")
        .insert({
          teacher_id: caller.id,
          name,
          school: school?.name ?? (String(body.school || "").trim().slice(0, 120) || null),
          join_code: makeJoinCode(),
          ...(school ? { school_id: school.id } : {}),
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

  if (action === "renameClass") {
    const name = String(body.name || "").trim().slice(0, 80);
    if (!name) return NextResponse.json({ error: "Give the class a name." }, { status: 400 });
    const school = String(body.school ?? cls.school ?? "").trim().slice(0, 120) || null;
    const { error } = await supabaseAdmin.from("classes").update({ name, school }).eq("id", cls.id).eq("teacher_id", caller.id);
    if (error) return NextResponse.json({ error: "Could not rename the class." }, { status: 500 });
    return NextResponse.json({ ok: true, name, school });
  }

  if (action === "deleteClass") {
    // The pupils made for this class go with it, and with them their answers
    // and stars: nothing of the class is left behind. A member who was not
    // made here (there are none now, but the table allows it) keeps their account.
    if (String(body.confirm || "").trim().toLowerCase() !== cls.name.trim().toLowerCase()) {
      return NextResponse.json({ error: "Type the class name to delete it." }, { status: 400 });
    }
    const { data: logins } = await supabaseAdmin.from("pupil_logins").select("pupil_id").eq("class_id", cls.id);
    let failed = 0;
    for (const login of logins ?? []) {
      const { error } = await supabaseAdmin.auth.admin.deleteUser(login.pupil_id as string);
      if (error) failed += 1;
    }
    if (failed > 0) {
      console.error(`deleteClass: ${failed} pupil accounts could not be deleted; the class was kept`);
      return NextResponse.json({ error: "Some pupils could not be removed, so the class was kept. Try again." }, { status: 500 });
    }
    const { error } = await supabaseAdmin.from("classes").delete().eq("id", cls.id).eq("teacher_id", caller.id);
    if (error) return NextResponse.json({ error: "Could not delete the class." }, { status: 500 });
    return NextResponse.json({ ok: true, pupilsRemoved: (logins ?? []).length });
  }

  if (action === "resetAllPasscodes") {
    // New slips for everyone: at the start of a term, or when the old ones are lost.
    const { data: logins, error: listError } = await supabaseAdmin.from("pupil_logins").select("pupil_id, display_name").eq("class_id", cls.id).order("display_name");
    if (isSetupMissing(listError)) return setupNeeded();
    const pupils: Array<{ id: string; name: string; passcode: string }> = [];
    for (const login of logins ?? []) {
      const passcode = generatePasscode();
      const { error } = await supabaseAdmin
        .from("pupil_logins")
        .update({ passcode_hash: hashPasscode(passcode), failed_attempts: 0, locked_until: null })
        .eq("pupil_id", login.pupil_id);
      if (!error) pupils.push({ id: login.pupil_id as string, name: login.display_name as string, passcode });
    }
    if (pupils.length === 0) return NextResponse.json({ error: "This class has no pupils to make slips for." }, { status: 400 });
    return NextResponse.json({ pupils, joinCode: cls.join_code, notDone: (logins ?? []).length - pupils.length }, { headers: { "Cache-Control": "private, no-store" } });
  }

  if (action === "addPupils") {
    const existing = await pupilsOfClass(cls.id);
    if (existing.length >= 60) return NextResponse.json({ error: "A class can have up to 60 pupils." }, { status: 400 });
    const names = pupilNames(String(body.names || ""), existing.map((p) => p.name), 60 - existing.length);
    if (names.length === 0) return NextResponse.json({ error: "Type at least one name." }, { status: 400 });

    const created: Array<{ id: string; name: string; passcode: string }> = [];
    // Pupils of a school's class are the school's pupils, with its access.
    const schoolId = await schoolOfClass(cls.id);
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
      if (schoolId) await addToSchool(schoolId, pupilId, "student");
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

  if (action === "renamePupil") {
    if (!login || login.class_id !== cls.id) return notFound("Pupil not found");
    const others = (await pupilsOfClass(cls.id)).filter((p) => p.id !== pupilId).map((p) => p.name);
    // The same rules as adding: tidied, and not the same as another pupil's.
    const [name] = pupilNames(String(body.name || ""), others, 1);
    if (!name) return NextResponse.json({ error: "Type the pupil's name." }, { status: 400 });
    const { error } = await supabaseAdmin.from("pupil_logins").update({ display_name: name }).eq("pupil_id", pupilId);
    if (error) return NextResponse.json({ error: "Could not change the name." }, { status: 500 });
    await supabaseAdmin.from("profiles").update({ full_name: name }).eq("id", pupilId);
    return NextResponse.json({ ok: true, name });
  }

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

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { pupilNames } from "@/lib/homework/passcode";
import { allowRequest } from "@/lib/rate-limit";
import { invitePupils } from "@/lib/homework/invites";
import {
  attemptsFor,
  classEditableBy,
  classVisibleTo,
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
import { membershipOf, parsePupilLines, siteOrigin } from "@/lib/schools";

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
    // Its teacher, or the school's super admin (to look at only).
    const cls = await classVisibleTo(caller, classId);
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
          class: { id: cls.id, name: cls.name, canEdit: cls.canEdit },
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
        class: { id: cls.id, name: cls.name, joinCode: cls.join_code, school: cls.school, canEdit: cls.canEdit },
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

  // The site's admins can open any school's classes: ?schoolId=. Everyone else gets their own.
  const asSchool = caller.role === "admin" ? req.nextUrl.searchParams.get("schoolId") : null;
  let listQuery = supabaseAdmin.from("classes").select("id, name, join_code, school, teacher_id, created_at");
  listQuery = asSchool ? listQuery.eq("school_id", asSchool) : listQuery.eq("teacher_id", caller.id);
  const { data: classes, error } = await listQuery.order("created_at", { ascending: true });
  if (error) {
    console.error("classes GET error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }

  // For each class, what a teacher wants at a glance: how much is set, and
  // how much of it is still to come in.
  const ids = (classes ?? []).map((c) => c.id as string);
  const { homework } = await homeworkForClasses(ids);
  const attempts = await attemptsFor(homework.map((h) => h.id));
  // Invitations sent to pupils who have not joined yet.
  const { data: invites } = ids.length
    ? await supabaseAdmin
        .from("school_invites")
        .select("id, class_id, email, name, expires_at")
        .in("class_id", ids)
        .is("accepted_at", null)
        .order("created_at", { ascending: true })
    : { data: [] };
  const invitesOf = (classId: string) =>
    (invites ?? [])
      .filter((i) => i.class_id === classId)
      .map((i) => ({ id: i.id as string, email: i.email as string, name: (i.name as string | null) ?? "", expired: new Date(i.expires_at as string) < new Date() }));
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
      return { ...c, members, homeworkSet: mine.length, toComeIn, invites: invitesOf(c.id as string) };
    }),
  );
  // Looking at a whole school: say whose each class is.
  if (asSchool && shaped.length) {
    const { data: teachers } = await supabaseAdmin.from("profiles").select("id, full_name, email").in("id", [...new Set(shaped.map((c) => c.teacher_id as string))]);
    const nameOf = new Map((teachers ?? []).map((t) => [t.id as string, (t.full_name as string) || (t.email as string) || "Teacher"]));
    for (const c of shaped) Object.assign(c, { teacherName: nameOf.get(c.teacher_id as string) ?? "Teacher" });
  }
  // The school decides which topics homework can be set on.
  const membership = asSchool ? null : await membershipOf(caller.id);
  const { data: viewed } = asSchool ? await supabaseAdmin.from("schools").select("name, stage, approved_at").eq("id", asSchool).maybeSingle() : { data: null };
  const school = viewed
    ? { name: viewed.name as string, stage: viewed.stage as string, approved: !!viewed.approved_at }
    : membership
      ? { name: membership.school.name, stage: membership.school.stage, approved: !!membership.school.approvedAt }
      : null;
  return NextResponse.json(
    {
      classes: shaped,
      school,
      // Set when the site's admin is looking at another school's classes.
      viewingSchoolId: asSchool,
      siteAdmin: caller.role === "admin",
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

/**
 * POST /api/classes
 *   { action: "create", name }
 *   { action: "invitePupils", classId, pupils }     pupils: one to a line, "Name, email" or just the email
 *   { action: "invitePupil", classId, pupilId, email }   moves a pupil from a passcode to an email sign-in
 *   { action: "revokePupilInvite", classId, id }
 *   { action: "removePupil", classId, pupilId }
 *   { action: "renamePupil", classId, pupilId, name }
 *   { action: "renameClass", classId, name }
 *   { action: "deleteClass", classId, confirm }     confirm is the class's name, typed
 *
 * Pupils join a class only by an emailed invitation from its teacher, sent to
 * their own email or a parent's. Passcode logins have been switched off.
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
    // A teacher in a school makes the school's classes. Only the site's own
    // admins may make a class outside a school.
    const membership = await membershipOf(caller.id);
    const school = membership && membership.role !== "student" && membership.school.approvedAt ? membership.school : null;
    if (!school && caller.role !== "admin") {
      return NextResponse.json({ error: "Your school needs to be approved before you can make classes." }, { status: 403 });
    }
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

  // The class's teacher, or the site's admins.
  const cls = await classEditableBy(caller, String(body.classId || ""));
  if (!cls) return notFound("Class not found");

  if (action === "renameClass") {
    const name = String(body.name || "").trim().slice(0, 80);
    if (!name) return NextResponse.json({ error: "Give the class a name." }, { status: 400 });
    const school = String(body.school ?? cls.school ?? "").trim().slice(0, 120) || null;
    const { error } = await supabaseAdmin.from("classes").update({ name, school }).eq("id", cls.id).eq("teacher_id", cls.teacher_id);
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
    const { error } = await supabaseAdmin.from("classes").delete().eq("id", cls.id).eq("teacher_id", cls.teacher_id);
    if (error) return NextResponse.json({ error: "Could not delete the class." }, { status: 500 });
    return NextResponse.json({ ok: true, pupilsRemoved: (logins ?? []).length });
  }

  if (action === "addPupils" || action === "resetPasscode" || action === "resetAllPasscodes") {
    return NextResponse.json({ error: "Passcodes have been switched off. Invite pupils by email instead." }, { status: 410 });
  }

  if (action === "invitePupils") {
    // Pupils join by an emailed invitation: their own email, or a parent's.
    const schoolId = await schoolOfClass(cls.id);
    if (!schoolId) return NextResponse.json({ error: "This class is not in a school, so pupils cannot be invited to it." }, { status: 409 });
    const pupils = parsePupilLines(String(body.pupils || ""));
    if (pupils.length === 0) return NextResponse.json({ error: "Type at least one email address." }, { status: 400 });
    if (!allowRequest(`pupil-invite:${caller.id}`, 200, 3_600_000)) {
      return NextResponse.json({ error: "That is a lot of invitations for one hour. Try again later." }, { status: 429 });
    }
    const results = await invitePupils({ classId: cls.id, className: cls.name, schoolId, teacherId: cls.teacher_id, pupils, origin: siteOrigin(req.nextUrl.origin) });
    return NextResponse.json({ results }, { headers: { "Cache-Control": "private, no-store" } });
  }

  if (action === "revokePupilInvite") {
    await supabaseAdmin.from("school_invites").delete().eq("id", String(body.id || "")).eq("class_id", cls.id).is("accepted_at", null);
    return NextResponse.json({ ok: true });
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

  if (action === "invitePupil") {
    // A pupil who signed in with a passcode: the invitation gives the same
    // account an email and password, so their homework and stars are kept.
    if (!login || login.class_id !== cls.id) return notFound("Pupil not found");
    const schoolId = await schoolOfClass(cls.id);
    if (!schoolId) return NextResponse.json({ error: "This class is not in a school, so pupils cannot be invited to it." }, { status: 409 });
    const [pupil] = parsePupilLines(String(body.email || ""), 1);
    if (!pupil) return NextResponse.json({ error: "Type an email address." }, { status: 400 });
    const results = await invitePupils({
      classId: cls.id,
      className: cls.name,
      schoolId,
      teacherId: cls.teacher_id,
      pupils: [{ name: login.display_name as string, email: pupil.email, pupilId }],
      origin: siteOrigin(req.nextUrl.origin),
    });
    return NextResponse.json({ results }, { headers: { "Cache-Control": "private, no-store" } });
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

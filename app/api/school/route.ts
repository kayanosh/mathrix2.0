import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowRequest } from "@/lib/rate-limit";
import { emailLayout, sendEmail } from "@/lib/email";
import { attemptsFor, homeworkForClasses, pupilsOfClass, starsOf } from "@/lib/homework/store";
import { classStats, combineStats } from "@/lib/homework/class-stats";
import { ukToday } from "@/lib/homework/alerts";
import {
  INVITE_DAYS,
  SCHOOL_COLUMNS,
  toSchool,
  type Account,
  type Membership,
  escapeHtml,
  isSchoolsSetupMissing,
  licenceActive,
  licenceLabel,
  membershipOf,
  newInviteToken,
  parseEmails,
  schoolsSetupNeeded,
  signedInAccount,
  siteOrigin,
} from "@/lib/schools";

const noStore = { headers: { "Cache-Control": "private, no-store" } };

/**
 * The school the request is about. The site's own admins may name any school
 * (?schoolId= or { schoolId }) and act as its super admin; everyone else gets
 * their own school.
 */
async function schoolFor(account: Account, schoolId: string | null): Promise<(Membership & { asSiteAdmin?: boolean }) | null> {
  if (schoolId && account.role === "admin") {
    const { data } = await supabaseAdmin.from("schools").select(SCHOOL_COLUMNS).eq("id", schoolId).maybeSingle();
    return data ? { school: toSchool(data), role: "admin", asSiteAdmin: true } : null;
  }
  return membershipOf(account.id);
}

/**
 * GET /api/school   the caller's school.
 *   A pupil: the school and its access.
 *   A teacher: also their own classes, each with how its pupils are doing.
 *   The super admin (the school's admin): every teacher, each with their
 *   classes and how those pupils are doing, the school's totals, and the
 *   invitations waiting.
 *   { school: null } when the caller belongs to none.
 */
export async function GET(req: NextRequest) {
  const account = await signedInAccount();
  if (!account) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const membership = await schoolFor(account, req.nextUrl.searchParams.get("schoolId"));
  if (!membership) return NextResponse.json({ school: null }, noStore);
  const { school, role } = membership;
  const summary = { ...school, access: licenceActive(school), label: licenceLabel(school) };
  if (role === "student") return NextResponse.json({ school: summary, role }, noStore);
  const isAdmin = role === "admin";

  // The classes this person sees: all of the school's for its super admin, their own for a teacher.
  let classQuery = supabaseAdmin.from("classes").select("id, name, teacher_id, created_at").eq("school_id", school.id);
  if (!isAdmin) classQuery = classQuery.eq("teacher_id", account.id);
  const [{ data: members }, { data: classRows }] = await Promise.all([
    supabaseAdmin.from("school_members").select("user_id, role, created_at").eq("school_id", school.id),
    classQuery.order("name"),
  ]);
  const classes = classRows ?? [];

  // How each class is doing.
  const classIds = classes.map((c) => c.id as string);
  const { homework } = await homeworkForClasses(classIds);
  const pupilsByClass = new Map(await Promise.all(classIds.map(async (id) => [id, await pupilsOfClass(id)] as const)));
  const attempts = await attemptsFor(homework.filter((h) => h.kind !== "learn").map((h) => h.id));
  const everyPupil = [...new Set([...pupilsByClass.values()].flat().map((p) => p.id))];
  const stars = homework.some((h) => h.kind === "learn") ? await starsOf(everyPupil) : {};
  const today = ukToday();

  const staffIds = (members ?? []).filter((m) => m.role !== "student").map((m) => m.user_id as string);
  const peopleIds = [...new Set([...staffIds, ...classes.map((c) => c.teacher_id as string)])];
  const { data: profiles } = peopleIds.length
    ? await supabaseAdmin.from("profiles").select("id, full_name, email").in("id", peopleIds)
    : { data: [] };
  const profile = new Map((profiles ?? []).map((p) => [p.id as string, p]));
  const nameOf = (id: string) => (profile.get(id)?.full_name as string) || (profile.get(id)?.email as string) || "Teacher";

  const classLines = classes.map((c) => {
    const id = c.id as string;
    const pupils = pupilsByClass.get(id) ?? [];
    const stats = classStats(
      homework.filter((h) => h.classId === id),
      pupils,
      attempts,
      stars,
      today,
    );
    return { id, name: c.name as string, teacherId: c.teacher_id as string, teacher: nameOf(c.teacher_id as string), mine: c.teacher_id === account.id, ...stats };
  });

  if (!isAdmin) {
    return NextResponse.json({ school: summary, role, classes: classLines, totals: combineStats(classLines) }, noStore);
  }

  // The super admin: every teacher with their classes, staff with no class yet included.
  const staffRole = new Map((members ?? []).filter((m) => m.role !== "student").map((m) => [m.user_id as string, m.role as "admin" | "teacher"]));
  const teachers = peopleIds
    .map((id) => {
      const theirs = classLines.filter((c) => c.teacherId === id);
      return {
        id,
        role: staffRole.get(id) ?? "teacher",
        name: (profile.get(id)?.full_name as string) || "",
        email: (profile.get(id)?.email as string) || "",
        you: id === account.id,
        inSchool: staffRole.has(id),
        classes: theirs,
        totals: combineStats(theirs),
      };
    })
    .sort((a, b) => Number(b.you) - Number(a.you) || (a.name || a.email).localeCompare(b.name || b.email));

  const { data: inviteRows } = await supabaseAdmin
    .from("school_invites")
    .select("id, email, role, expires_at")
    .eq("school_id", school.id)
    .neq("role", "student")
    .is("accepted_at", null)
    .order("created_at", { ascending: false });
  const invites = (inviteRows ?? []).map((i) => ({
    id: i.id as string,
    email: i.email as string,
    role: i.role as string,
    expiresAt: i.expires_at as string,
    expired: new Date(i.expires_at as string) < new Date(),
  }));

  return NextResponse.json(
    {
      school: summary,
      role,
      pupils: (members ?? []).filter((m) => m.role === "student").length,
      teachers,
      classes: classLines,
      totals: combineStats(classLines),
      invites,
      // The site's admin looking at a school that is not their own.
      siteAdmin: membership.asSiteAdmin === true,
    },
    noStore,
  );
}

/**
 * POST /api/school   (the school's admins)
 *   { action: "invite", emails, role? }     emails: one or more; role "teacher" (default) or "admin"
 *   { action: "revokeInvite", id }
 *   { action: "removeMember", userId }
 *   { action: "setRole", userId, role }     "admin" or "teacher"
 */
export async function POST(req: NextRequest) {
  const account = await signedInAccount();
  if (!account) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const membership = await schoolFor(account, body.schoolId ? String(body.schoolId) : null);
  if (!membership) return NextResponse.json({ error: "Your account does not belong to a school." }, { status: 404 });
  if (membership.role !== "admin") return NextResponse.json({ error: "Only the school's admins can do that." }, { status: 403 });
  const { school } = membership;

  if (body.action === "invite") {
    if (!school.approvedAt || school.status === "suspended" || school.status === "declined") {
      return NextResponse.json({ error: "You can invite teachers once Mathrix has approved your school." }, { status: 409 });
    }
    if (!allowRequest(`school-invite:${account.id}`, 60, 3_600_000)) {
      return NextResponse.json({ error: "That is a lot of invitations for one hour. Try again later." }, { status: 429 });
    }
    const role = body.role === "admin" ? "admin" : "teacher";
    const emails = parseEmails(String(body.emails || ""));
    if (emails.length === 0) return NextResponse.json({ error: "Type at least one email address." }, { status: 400 });

    // People already in the school are not invited again.
    const { data: existing } = await supabaseAdmin.from("profiles").select("id, email").in("email", emails);
    const existingIds = (existing ?? []).map((p) => p.id as string);
    const { data: alreadyIn } = existingIds.length
      ? await supabaseAdmin.from("school_members").select("user_id").eq("school_id", school.id).in("user_id", existingIds)
      : { data: [] };
    const inSchool = new Set(
      (alreadyIn ?? []).map((m) => (existing ?? []).find((p) => p.id === m.user_id)?.email?.toLowerCase()).filter(Boolean) as string[],
    );

    const origin = siteOrigin(req.nextUrl.origin);
    const results: Array<{ email: string; link?: string; emailed?: boolean; skipped?: string }> = [];
    for (const email of emails) {
      if (inSchool.has(email)) {
        results.push({ email, skipped: "Already in your school" });
        continue;
      }
      // A new invitation replaces any older one for the same person.
      await supabaseAdmin.from("school_invites").delete().eq("school_id", school.id).eq("email", email).is("accepted_at", null);
      const { token, hash } = newInviteToken();
      const { error } = await supabaseAdmin.from("school_invites").insert({
        school_id: school.id,
        email,
        role,
        token_hash: hash,
        invited_by: account.id,
        expires_at: new Date(Date.now() + INVITE_DAYS * 86_400_000).toISOString(),
      });
      if (isSchoolsSetupMissing(error)) return schoolsSetupNeeded();
      if (error) {
        results.push({ email, skipped: "Could not save the invitation" });
        continue;
      }
      const link = `${origin}/school/invite/${token}`;
      const sent = await sendEmail({
        to: email,
        subject: `Join ${school.name} on Mathrix`,
        html: emailLayout({
          heading: `Join ${escapeHtml(school.name)} on Mathrix`,
          paragraphs: [
            `${escapeHtml(account.fullName || account.email)} has invited you to join ${escapeHtml(school.name)} on Mathrix as ${role === "admin" ? "an admin" : "a teacher"}.`,
            "You will be able to make classes, set homework that Mathrix marks, and use everything on the site.",
            `Sign in or make your account with this email address (${escapeHtml(email)}). The link works for ${INVITE_DAYS} days.`,
          ],
          button: { label: "Accept the invitation", href: link },
        }),
      }).catch(() => ({ ok: false as const }));
      results.push({ email, link, emailed: sent.ok });
    }
    return NextResponse.json({ results }, noStore);
  }

  if (body.action === "revokeInvite") {
    await supabaseAdmin.from("school_invites").delete().eq("id", String(body.id || "")).eq("school_id", school.id).is("accepted_at", null);
    return NextResponse.json({ ok: true });
  }

  const userId = String(body.userId || "");
  const { data: member } = await supabaseAdmin
    .from("school_members")
    .select("user_id, role")
    .eq("school_id", school.id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!member) return NextResponse.json({ error: "That person is not in your school." }, { status: 404 });

  const otherAdmins = async () => {
    const { count } = await supabaseAdmin
      .from("school_members")
      .select("user_id", { count: "exact", head: true })
      .eq("school_id", school.id)
      .eq("role", "admin")
      .neq("user_id", userId);
    return count ?? 0;
  };

  if (body.action === "setRole") {
    const role = body.role === "admin" ? "admin" : "teacher";
    if (member.role === "student") return NextResponse.json({ error: "Pupils cannot be made staff here." }, { status: 400 });
    if (role === "teacher" && member.role === "admin" && (await otherAdmins()) === 0) {
      return NextResponse.json({ error: "A school needs at least one admin." }, { status: 400 });
    }
    await supabaseAdmin.from("school_members").update({ role }).eq("school_id", school.id).eq("user_id", userId);
    return NextResponse.json({ ok: true, role });
  }

  if (body.action === "removeMember") {
    if (userId === account.id) return NextResponse.json({ error: "You cannot remove yourself." }, { status: 400 });
    if (member.role === "admin" && (await otherAdmins()) === 0) {
      return NextResponse.json({ error: "A school needs at least one admin." }, { status: 400 });
    }
    await supabaseAdmin.from("school_members").delete().eq("school_id", school.id).eq("user_id", userId);
    // A teacher's classes leave the school with them. Their pupils stay in the school.
    if (member.role !== "student") await supabaseAdmin.from("classes").update({ school_id: null }).eq("school_id", school.id).eq("teacher_id", userId);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

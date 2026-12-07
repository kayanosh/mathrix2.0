import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowRequest } from "@/lib/rate-limit";
import { emailLayout, sendEmail } from "@/lib/email";
import {
  INVITE_DAYS,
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
 * GET /api/school   the caller's school.
 *   Anyone in it: the school and its access.
 *   Staff: also its teachers and classes. Its admins: also the invitations waiting.
 *   { school: null } when the caller belongs to none.
 */
export async function GET() {
  const account = await signedInAccount();
  if (!account) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const membership = await membershipOf(account.id);
  if (!membership) return NextResponse.json({ school: null }, noStore);
  const { school, role } = membership;
  const summary = { ...school, access: licenceActive(school), label: licenceLabel(school) };
  if (role === "student") return NextResponse.json({ school: summary, role }, noStore);

  const [{ data: members }, { data: classes }] = await Promise.all([
    supabaseAdmin.from("school_members").select("user_id, role, created_at").eq("school_id", school.id),
    supabaseAdmin.from("classes").select("id, name, join_code, teacher_id, created_at").eq("school_id", school.id).order("name"),
  ]);
  const staffIds = (members ?? []).filter((m) => m.role !== "student").map((m) => m.user_id as string);
  const teacherIds = [...new Set([...staffIds, ...(classes ?? []).map((c) => c.teacher_id as string)])];
  const classIds = (classes ?? []).map((c) => c.id as string);
  const [{ data: profiles }, { data: classMembers }] = await Promise.all([
    teacherIds.length ? supabaseAdmin.from("profiles").select("id, full_name, email").in("id", teacherIds) : Promise.resolve({ data: [] }),
    classIds.length ? supabaseAdmin.from("class_members").select("class_id").in("class_id", classIds) : Promise.resolve({ data: [] }),
  ]);
  const profile = new Map((profiles ?? []).map((p) => [p.id as string, p]));
  const pupilsIn = new Map<string, number>();
  for (const m of classMembers ?? []) pupilsIn.set(m.class_id as string, (pupilsIn.get(m.class_id as string) ?? 0) + 1);
  const classesOf = new Map<string, number>();
  for (const c of classes ?? []) classesOf.set(c.teacher_id as string, (classesOf.get(c.teacher_id as string) ?? 0) + 1);

  const staff = (members ?? [])
    .filter((m) => m.role !== "student")
    .map((m) => {
      const p = profile.get(m.user_id as string);
      return {
        id: m.user_id as string,
        role: m.role as "admin" | "teacher",
        name: (p?.full_name as string) || "",
        email: (p?.email as string) || "",
        classes: classesOf.get(m.user_id as string) ?? 0,
        you: m.user_id === account.id,
      };
    })
    .sort((a, b) => Number(b.role === "admin") - Number(a.role === "admin") || a.name.localeCompare(b.name));

  let invites: Array<{ id: string; email: string; role: string; expiresAt: string; expired: boolean }> = [];
  if (role === "admin") {
    const { data } = await supabaseAdmin
      .from("school_invites")
      .select("id, email, role, expires_at")
      .eq("school_id", school.id)
      .is("accepted_at", null)
      .order("created_at", { ascending: false });
    invites = (data ?? []).map((i) => ({
      id: i.id as string,
      email: i.email as string,
      role: i.role as string,
      expiresAt: i.expires_at as string,
      expired: new Date(i.expires_at as string) < new Date(),
    }));
  }

  return NextResponse.json(
    {
      school: summary,
      role,
      pupils: (members ?? []).filter((m) => m.role === "student").length,
      staff,
      classes: (classes ?? []).map((c) => {
        const teacher = profile.get(c.teacher_id as string);
        const mine = c.teacher_id === account.id;
        return {
          id: c.id as string,
          name: c.name as string,
          teacher: (teacher?.full_name as string) || (teacher?.email as string) || "Teacher",
          pupils: pupilsIn.get(c.id as string) ?? 0,
          // The code lets pupils join, so only its teacher and the school's admins see it.
          joinCode: mine || role === "admin" ? (c.join_code as string) : null,
          mine,
        };
      }),
      invites,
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
  const membership = await membershipOf(account.id);
  if (!membership) return NextResponse.json({ error: "Your account does not belong to a school." }, { status: 404 });
  if (membership.role !== "admin") return NextResponse.json({ error: "Only the school's admins can do that." }, { status: 403 });
  const { school } = membership;
  const body = await req.json().catch(() => ({}));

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

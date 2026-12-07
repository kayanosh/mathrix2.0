import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import { notify } from "@/lib/notifications";
import {
  addToSchool,
  hashToken,
  isSchoolsSetupMissing,
  linkTeacherClasses,
  makeTeacher,
  membershipOf,
  signedInAccount,
  text,
} from "@/lib/schools";

const noStore = { headers: { "Cache-Control": "private, no-store" } };

interface InviteRow {
  id: string;
  school_id: string;
  class_id: string | null;
  pupil_id: string | null;
  email: string;
  name: string | null;
  role: string;
  invited_by: string | null;
  expires_at: string;
  accepted_at: string | null;
  schools: { name: string; status: string; stage: string } | Array<{ name: string; status: string; stage: string }> | null;
}

async function findInvite(token: string): Promise<{ invite: InviteRow | null; error: { code?: string; message?: string } | null }> {
  if (!token || token.length < 20) return { invite: null, error: null };
  const { data, error } = await supabaseAdmin
    .from("school_invites")
    .select("id, school_id, class_id, pupil_id, email, name, role, invited_by, expires_at, accepted_at, schools (name, status, stage)")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  return { invite: (data as InviteRow | null) ?? null, error };
}

const schoolOf = (invite: InviteRow) => (Array.isArray(invite.schools) ? invite.schools[0] : invite.schools);

/** The account that already uses this email, if any. */
async function accountWithEmail(email: string): Promise<string | null> {
  const { data } = await supabaseAdmin.from("profiles").select("id").eq("email", email.toLowerCase()).maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

/**
 * GET /api/school/invite?token=   what the invitation is, and whether its email already has an account
 * (so the page knows to ask for a password to sign in, or to set one).
 */
export async function GET(req: NextRequest) {
  if (!allowRequest(`school-invite-look:${requestClientKey(req.headers)}`, 30, 600_000)) {
    return NextResponse.json({ error: "Too many tries. Wait a few minutes." }, { status: 429 });
  }
  const { invite, error } = await findInvite(req.nextUrl.searchParams.get("token") || "");
  if (isSchoolsSetupMissing(error) || !invite) return NextResponse.json({ error: "This invitation link does not work." }, { status: 404 });
  const school = schoolOf(invite);
  const { data: cls } = invite.class_id
    ? await supabaseAdmin.from("classes").select("name").eq("id", invite.class_id).maybeSingle()
    : { data: null };
  return NextResponse.json(
    {
      school: school?.name ?? "your school",
      stage: school?.stage === "ks2" ? "ks2" : "gcse",
      className: (cls?.name as string | undefined) ?? null,
      email: invite.email,
      name: invite.name ?? "",
      role: invite.role,
      // A pupil moving from a passcode always sets a password for their old account.
      hasAccount: !invite.pupil_id && !!(await accountWithEmail(invite.email)),
      accepted: !!invite.accepted_at,
      expired: new Date(invite.expires_at) < new Date(),
    },
    noStore,
  );
}

/**
 * POST /api/school/invite
 *   { token }                    the signed-in account accepts (it must use the invited email)
 *   { token, password, name }    nobody signed in: make the account for the invited email, then accept.
 *                                The page then signs in with that password.
 */
export async function POST(req: NextRequest) {
  if (!allowRequest(`school-invite-accept:${requestClientKey(req.headers)}`, 20, 600_000)) {
    return NextResponse.json({ error: "Too many tries. Wait a few minutes." }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const { invite } = await findInvite(String(body.token || ""));
  if (!invite) return NextResponse.json({ error: "This invitation link does not work." }, { status: 404 });
  if (invite.accepted_at) return NextResponse.json({ error: "This invitation has already been used." }, { status: 409 });
  if (new Date(invite.expires_at) < new Date()) {
    return NextResponse.json({ error: "This invitation has run out. Ask for a new one." }, { status: 410 });
  }
  const school = schoolOf(invite);
  if (!school || school.status === "suspended" || school.status === "declined") {
    return NextResponse.json({ error: "This school's account is not active." }, { status: 409 });
  }
  const email = invite.email.toLowerCase();

  // Who is accepting: the signed-in account, or one made now from the link.
  let userId: string;
  let fullName: string;
  let madeAccount = false;
  const account = await signedInAccount();
  if (account) {
    if (account.email !== email) {
      return NextResponse.json(
        { error: `This invitation is for ${invite.email}. Sign out, then sign in or make an account with that email.`, wrongAccount: true },
        { status: 403 },
      );
    }
    userId = account.id;
    fullName = account.fullName;
  } else {
    const password = String(body.password || "");
    if (password.length < 8) return NextResponse.json({ error: "Choose a password of at least 8 characters." }, { status: 400 });
    fullName = text(body.name, 60) || invite.name || "";
    if (invite.pupil_id) {
      // The pupil's old passcode account gets this email and password: their work stays with it.
      if (await accountWithEmail(email)) {
        return NextResponse.json({ error: "That email already has an account. Ask your teacher to invite a different email." }, { status: 409 });
      }
      const { error } = await supabaseAdmin.auth.admin.updateUserById(invite.pupil_id, {
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName, pupil: false },
      });
      if (error) {
        console.error("invite: could not move pupil to email:", error.message);
        return NextResponse.json({ error: "Could not set up your account. Try again." }, { status: 500 });
      }
      await supabaseAdmin.from("pupil_logins").delete().eq("pupil_id", invite.pupil_id);
      userId = invite.pupil_id;
    } else {
      if (await accountWithEmail(email)) {
        return NextResponse.json({ error: "That email already has an account. Sign in with it instead.", hasAccount: true }, { status: 409 });
      }
      // The link was sent to this address, so it is already confirmed.
      const { data, error } = await supabaseAdmin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: fullName } });
      if (error || !data.user) {
        console.error("invite: could not make account:", error?.message);
        return NextResponse.json({ error: "Could not make your account. Try again." }, { status: 500 });
      }
      userId = data.user.id;
    }
    madeAccount = true;
    // The profile is made by a database trigger; make sure it has the name and email.
    const { data: profile } = await supabaseAdmin.from("profiles").select("id").eq("id", userId).maybeSingle();
    if (profile) await supabaseAdmin.from("profiles").update({ email, ...(fullName ? { full_name: fullName } : {}) }).eq("id", userId);
    else await supabaseAdmin.from("profiles").insert({ id: userId, email, full_name: fullName || null, role: "student" });
  }

  const existing = await membershipOf(userId);
  if (existing && existing.school.id !== invite.school_id) {
    return NextResponse.json({ error: `Your account already belongs to ${existing.school.name}.` }, { status: 409 });
  }
  const { data: profile } = await supabaseAdmin.from("profiles").select("role").eq("id", userId).maybeSingle();

  if (invite.role === "student") {
    if (profile?.role && profile.role !== "student") {
      return NextResponse.json({ error: "This invitation is for a pupil, and you are signed in with a staff account." }, { status: 409 });
    }
    if (!(await addToSchool(invite.school_id, userId, "student"))) {
      return NextResponse.json({ error: "Could not add you to the school. Try again." }, { status: 500 });
    }
    if (invite.class_id) {
      await supabaseAdmin.from("class_members").upsert({ class_id: invite.class_id, student_id: userId }, { onConflict: "class_id,student_id" });
    }
  } else {
    const role = invite.role === "admin" ? "admin" : "teacher";
    if (!(await addToSchool(invite.school_id, userId, role))) {
      return NextResponse.json({ error: "Could not add you to the school. Try again." }, { status: 500 });
    }
    await makeTeacher(userId);
    await linkTeacherClasses(invite.school_id, userId);
  }

  await supabaseAdmin.from("school_invites").update({ accepted_at: new Date().toISOString(), accepted_by: userId }).eq("id", invite.id);
  await supabaseAdmin.from("profiles").update({ school: school.name }).eq("id", userId);

  // Tell whoever is waiting for them: the teacher for a pupil, the school's admins for staff.
  const who = fullName || email;
  if (invite.role === "student") {
    const { data: cls } = invite.class_id ? await supabaseAdmin.from("classes").select("name").eq("id", invite.class_id).maybeSingle() : { data: null };
    if (invite.invited_by) {
      await notify([invite.invited_by], { kind: "school_joined", title: `${who} joined ${(cls?.name as string) ?? "your class"}`, href: "/teacher/classes" });
    }
  } else {
    const { data: admins } = await supabaseAdmin
      .from("school_members")
      .select("user_id")
      .eq("school_id", invite.school_id)
      .eq("role", "admin")
      .neq("user_id", userId);
    await notify((admins ?? []).map((a) => a.user_id as string), {
      kind: "school_joined",
      title: `${who} joined ${school.name}`,
      body: invite.role === "admin" ? "As an admin." : "As a teacher.",
      href: "/school",
    });
  }

  return NextResponse.json({
    ok: true,
    school: school.name,
    stage: school.stage === "ks2" ? "ks2" : "gcse",
    role: invite.role,
    signIn: madeAccount,
  });
}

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
} from "@/lib/schools";

const noStore = { headers: { "Cache-Control": "private, no-store" } };

async function findInvite(token: string) {
  if (!token || token.length < 20) return { invite: null, error: null };
  const { data, error } = await supabaseAdmin
    .from("school_invites")
    .select("id, school_id, email, role, expires_at, accepted_at, schools (name, status, approved_at)")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  return { invite: data, error };
}

/**
 * GET /api/school/invite?token=   what the invitation is: the school, the email it is for, and whether it still works.
 */
export async function GET(req: NextRequest) {
  if (!allowRequest(`school-invite-look:${requestClientKey(req.headers)}`, 30, 600_000)) {
    return NextResponse.json({ error: "Too many tries. Wait a few minutes." }, { status: 429 });
  }
  const { invite, error } = await findInvite(req.nextUrl.searchParams.get("token") || "");
  if (isSchoolsSetupMissing(error) || !invite) return NextResponse.json({ error: "This invitation link does not work." }, { status: 404 });
  const school = Array.isArray(invite.schools) ? invite.schools[0] : invite.schools;
  return NextResponse.json(
    {
      school: school?.name ?? "your school",
      email: invite.email,
      role: invite.role,
      accepted: !!invite.accepted_at,
      expired: new Date(invite.expires_at as string) < new Date(),
    },
    noStore,
  );
}

/**
 * POST /api/school/invite { token }   the signed-in account joins the school.
 * It must be signed in with the email the invitation was sent to.
 */
export async function POST(req: NextRequest) {
  const account = await signedInAccount();
  if (!account) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const { invite } = await findInvite(String(body.token || ""));
  if (!invite) return NextResponse.json({ error: "This invitation link does not work." }, { status: 404 });
  if (invite.accepted_at) return NextResponse.json({ error: "This invitation has already been used." }, { status: 409 });
  if (new Date(invite.expires_at as string) < new Date()) {
    return NextResponse.json({ error: "This invitation has run out. Ask your school's admin to send a new one." }, { status: 410 });
  }
  if (account.email !== String(invite.email).toLowerCase()) {
    return NextResponse.json(
      { error: `This invitation is for ${invite.email}. Sign out, then sign in or make an account with that email.`, wrongAccount: true },
      { status: 403 },
    );
  }
  const school = Array.isArray(invite.schools) ? invite.schools[0] : invite.schools;
  if (!school || school.status === "suspended" || school.status === "declined") {
    return NextResponse.json({ error: "This school's account is not active." }, { status: 409 });
  }

  const existing = await membershipOf(account.id);
  if (existing && existing.school.id !== invite.school_id) {
    return NextResponse.json({ error: `Your account already belongs to ${existing.school.name}.` }, { status: 409 });
  }
  const role = invite.role === "admin" ? "admin" : "teacher";
  if (!(await addToSchool(invite.school_id as string, account.id, role))) {
    return NextResponse.json({ error: "Could not add you to the school. Try again." }, { status: 500 });
  }
  await supabaseAdmin
    .from("school_invites")
    .update({ accepted_at: new Date().toISOString(), accepted_by: account.id })
    .eq("id", invite.id);
  await makeTeacher(account.id);
  await supabaseAdmin.from("profiles").update({ school: school.name }).eq("id", account.id);
  const linked = await linkTeacherClasses(invite.school_id as string, account.id);

  const { data: admins } = await supabaseAdmin
    .from("school_members")
    .select("user_id")
    .eq("school_id", invite.school_id)
    .eq("role", "admin")
    .neq("user_id", account.id);
  await notify((admins ?? []).map((a) => a.user_id as string), {
    kind: "school_joined",
    title: `${account.fullName || account.email} joined ${school.name}`,
    body: role === "admin" ? "As an admin." : "As a teacher.",
    href: "/school",
  });

  return NextResponse.json({ ok: true, school: school.name, role, classesLinked: linked });
}

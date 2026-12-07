import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowRequest } from "@/lib/rate-limit";
import { COMPANY } from "@/lib/company";
import { emailLayout, sendEmail } from "@/lib/email";
import { notify } from "@/lib/notifications";
import {
  SCHOOL_COLUMNS,
  STAGE_NAMES,
  cleanPostcode,
  cleanUrn,
  escapeHtml,
  isSchoolsSetupMissing,
  membershipOf,
  schoolsSetupNeeded,
  signedInAccount,
  siteOrigin,
  text,
  toSchool,
} from "@/lib/schools";

/**
 * POST /api/schools   a school signs up. The caller becomes its first admin.
 *   { name, stage, urn?, postcode, contactName, contactRole, contactPhone?, pupilEstimate? }
 *   stage: "ks2" or "gcse", what the school will use Mathrix for.
 *
 * The school waits for Mathrix to approve it (app/admin/schools); until then
 * it has no extra access. Mathrix is told by email and in the bell.
 */
export async function POST(req: NextRequest) {
  const account = await signedInAccount();
  if (!account) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  if (!account.email) return NextResponse.json({ error: "Your account needs an email address." }, { status: 400 });
  if (!allowRequest(`school-signup:${account.id}`, 3, 3_600_000)) {
    return NextResponse.json({ error: "Too many sign-ups from this account. Try again later." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const name = text(body.name, 120);
  const postcode = cleanPostcode(body.postcode);
  const contactName = text(body.contactName, 80) || account.fullName;
  const contactRole = text(body.contactRole, 80);
  if (name.length < 3) return NextResponse.json({ error: "Type the school's name." }, { status: 400 });
  if (!postcode) return NextResponse.json({ error: "Type the school's postcode." }, { status: 400 });
  if (!contactName) return NextResponse.json({ error: "Type your name." }, { status: 400 });
  if (!contactRole) return NextResponse.json({ error: "Type your role at the school." }, { status: 400 });
  if (body.stage !== "ks2" && body.stage !== "gcse") return NextResponse.json({ error: "Choose KS2 or GCSE." }, { status: 400 });
  const estimate = Math.round(Number(body.pupilEstimate));

  const existing = await membershipOf(account.id);
  if (existing) {
    return NextResponse.json(
      { error: `Your account already belongs to ${existing.school.name}.`, schoolId: existing.school.id },
      { status: 409 },
    );
  }

  const { data: row, error } = await supabaseAdmin
    .from("schools")
    .insert({
      name,
      urn: cleanUrn(body.urn),
      postcode,
      contact_name: contactName,
      contact_role: contactRole,
      contact_email: account.email,
      contact_phone: text(body.contactPhone, 30) || null,
      pupil_estimate: Number.isFinite(estimate) && estimate > 0 ? Math.min(estimate, 10_000) : null,
      status: "pending",
      stage: body.stage,
      created_by: account.id,
    })
    .select(SCHOOL_COLUMNS)
    .single();
  if (isSchoolsSetupMissing(error)) return schoolsSetupNeeded();
  if (error || !row) {
    console.error("school signup error:", error?.message);
    return NextResponse.json({ error: "Could not save the school. Try again." }, { status: 500 });
  }

  const { error: memberError } = await supabaseAdmin
    .from("school_members")
    .insert({ school_id: row.id, user_id: account.id, role: "admin" });
  if (memberError) {
    await supabaseAdmin.from("schools").delete().eq("id", row.id);
    console.error("school signup error (member):", memberError.message);
    return NextResponse.json({ error: "Could not save the school. Try again." }, { status: 500 });
  }
  await supabaseAdmin.from("profiles").update({ school: name }).eq("id", account.id);

  const school = toSchool(row);
  const origin = siteOrigin(req.nextUrl.origin);

  // Tell Mathrix: the admins in the bell, and the company inbox by email.
  const { data: admins } = await supabaseAdmin.from("profiles").select("id").eq("role", "admin");
  await notify((admins ?? []).map((a) => a.id as string), {
    kind: "school_signup",
    title: `New school: ${school.name}`,
    body: `${STAGE_NAMES[school.stage]} school. ${contactName} (${contactRole}) is waiting for approval.`,
    href: "/admin/schools",
  });
  await sendEmail({
    to: process.env.SCHOOL_SIGNUP_EMAIL || COMPANY.email,
    subject: `New school sign-up: ${school.name}`,
    html: emailLayout({
      heading: `${escapeHtml(school.name)} has signed up`,
      paragraphs: [
        `${escapeHtml(contactName)}, ${escapeHtml(contactRole)} (${escapeHtml(account.email)})`,
        `${STAGE_NAMES[school.stage]}. Postcode ${escapeHtml(postcode)}${school.urn ? `, URN ${school.urn}` : ""}${school.pupilEstimate ? `, about ${school.pupilEstimate} pupils` : ""}.`,
      ],
      button: { label: "Review it", href: `${origin}/admin/schools` },
    }),
  }).catch(() => undefined);

  return NextResponse.json({ school });
}

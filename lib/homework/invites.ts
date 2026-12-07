/**
 * Inviting pupils to a class by email. A pupil joins only by opening the
 * link: on app/school/invite/[token] they set a password (or sign in), and
 * are put in the class and its school. The email can be the pupil's own or
 * a parent's, for younger pupils.
 */
import { supabaseAdmin } from "@/lib/supabase/admin";
import { emailLayout, sendEmail } from "@/lib/email";
import { INVITE_DAYS, escapeHtml, newInviteToken } from "@/lib/schools";

export interface PupilInviteResult {
  email: string;
  name: string;
  link?: string;
  emailed?: boolean;
  skipped?: string;
}

export async function invitePupils(opts: {
  classId: string;
  className: string;
  schoolId: string;
  teacherId: string;
  pupils: Array<{ name: string; email: string; pupilId?: string }>;
  origin: string;
}): Promise<PupilInviteResult[]> {
  const { data: school } = await supabaseAdmin.from("schools").select("name").eq("id", opts.schoolId).maybeSingle();
  const { data: teacher } = await supabaseAdmin.from("profiles").select("full_name").eq("id", opts.teacherId).maybeSingle();
  const schoolName = (school?.name as string) || "your school";
  const teacherName = (teacher?.full_name as string) || "Your teacher";

  // Who is in the class already, by email.
  const { data: members } = await supabaseAdmin.from("class_members").select("student_id").eq("class_id", opts.classId);
  const memberIds = (members ?? []).map((m) => m.student_id as string);
  const { data: memberProfiles } = memberIds.length
    ? await supabaseAdmin.from("profiles").select("email").in("id", memberIds)
    : { data: [] };
  const inClass = new Set((memberProfiles ?? []).map((p) => String(p.email ?? "").toLowerCase()));

  const results: PupilInviteResult[] = [];
  for (const pupil of opts.pupils) {
    if (inClass.has(pupil.email)) {
      results.push({ email: pupil.email, name: pupil.name, skipped: "Already in this class" });
      continue;
    }
    // A new invitation replaces an older one for the same email and class.
    await supabaseAdmin.from("school_invites").delete().eq("class_id", opts.classId).eq("email", pupil.email).is("accepted_at", null);
    const { token, hash } = newInviteToken();
    const { error } = await supabaseAdmin.from("school_invites").insert({
      school_id: opts.schoolId,
      class_id: opts.classId,
      email: pupil.email,
      name: pupil.name || null,
      role: "student",
      pupil_id: pupil.pupilId ?? null,
      token_hash: hash,
      invited_by: opts.teacherId,
      expires_at: new Date(Date.now() + INVITE_DAYS * 86_400_000).toISOString(),
    });
    if (error) {
      console.error("invitePupils:", error.message);
      results.push({ email: pupil.email, name: pupil.name, skipped: "Could not save the invitation" });
      continue;
    }
    const link = `${opts.origin}/school/invite/${token}`;
    const who = pupil.name ? escapeHtml(pupil.name) : "you";
    const sent = await sendEmail({
      to: pupil.email,
      subject: `Join ${opts.className} on Mathrix`,
      html: emailLayout({
        heading: `Join ${escapeHtml(opts.className)} on Mathrix`,
        paragraphs: [
          `${escapeHtml(teacherName)} at ${escapeHtml(schoolName)} has invited ${who} to join the class ${escapeHtml(opts.className)} on Mathrix.`,
          "Homework from the class will appear on Mathrix, with a notification each time it is set. Mathrix marks it straight away.",
          `Open the link to set a password and sign in with this email address. If this email belongs to a parent, use it for your child's account. The link works for ${INVITE_DAYS} days.`,
        ],
        button: { label: "Accept the invitation", href: link },
      }),
    }).catch(() => ({ ok: false as const }));
    results.push({ email: pupil.email, name: pupil.name, link, emailed: sent.ok });
  }
  return results;
}

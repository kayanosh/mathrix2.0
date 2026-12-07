import { NextResponse } from "next/server";
import { getCallerProfile } from "@/lib/centre";
import { isStaffRole } from "@/lib/ks2-staff-content";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { licenceActive, stageAccess } from "@/lib/schools";

/**
 * The caller's own role.
 *
 * There was no client-readable role source: `app/teacher/classes/page.tsx`
 * inferred staff-ness by making a request and watching for a 403. That works,
 * but it means any surface wanting to show or hide a staff control either has to
 * provoke an error or — as the KS2 lesson panel did — just trust the client.
 *
 * This is for PRESENTATION only. It decides whether to render a staff control,
 * never whether staff content may be sent: that is enforced server-side in
 * `/api/ks2-lesson` via `lessonForRole`. A client that lies to this endpoint
 * gains a button that reveals nothing.
 */
export async function GET() {
  const profile = await getCallerProfile().catch(() => null);
  // A pupil made by a teacher: signs in with a class code, has no email of
  // their own, and is shown by the name their teacher typed.
  const { data: pupil } = profile
    ? await supabaseAdmin.from("pupil_logins").select("display_name").eq("pupil_id", profile.id).maybeSingle()
    : { data: null };
  // The school decides what the account sees: KS2 is only for KS2 schools.
  const access = await stageAccess(profile?.id, profile?.role);
  const school = access.membership
    ? {
        name: access.membership.school.name,
        stage: access.membership.school.stage,
        role: access.membership.role,
        status: access.membership.school.status,
        access: licenceActive(access.membership.school),
      }
    : null;
  return NextResponse.json(
    {
      signedIn: !!profile,
      role: profile?.role ?? null,
      isStaff: isStaffRole(profile?.role),
      isPupil: !!pupil,
      name: pupil?.display_name ?? profile?.full_name ?? null,
      ks2: access.ks2,
      school,
    },
    // Per-user data — must never land in a shared or CDN cache.
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

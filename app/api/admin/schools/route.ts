import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getCaller, unauthorised } from "@/lib/homework/store";
import { notify } from "@/lib/notifications";
import {
  SCHOOL_COLUMNS,
  TRIAL_DAYS,
  escapeHtml,
  isSchoolsSetupMissing,
  licenceActive,
  licenceLabel,
  linkTeacherClasses,
  makeTeacher,
  schoolsSetupNeeded,
  siteOrigin,
  toSchool,
} from "@/lib/schools";

const noStore = { headers: { "Cache-Control": "private, no-store" } };
const adminsOnly = () => NextResponse.json({ error: "Admins only." }, { status: 403 });

/**
 * Schools, for Mathrix's own admins.
 *
 *   GET    every school, newest first, with how many teachers, pupils and classes it has
 *   POST { id, action: "approve", days? }        start the free trial (30 days unless told)
 *   POST { id, action: "extend", days }          add days to the trial
 *   POST { id, action: "activate", until? }      paid licence, until a date (yyyy-mm-dd) or with no end
 *   POST { id, action: "suspend" | "decline" }   no access
 *   POST { id, action: "setStage", stage }       "ks2" or "gcse"
 */
export async function GET() {
  const caller = await getCaller();
  if (!caller) return unauthorised();
  if (caller.role !== "admin") return adminsOnly();

  const { data: rows, error } = await supabaseAdmin.from("schools").select(SCHOOL_COLUMNS).order("created_at", { ascending: false });
  if (isSchoolsSetupMissing(error)) return schoolsSetupNeeded();
  if (error) return NextResponse.json({ error: "Could not load the schools." }, { status: 500 });

  const ids = (rows ?? []).map((r) => r.id as string);
  const [{ data: members }, { data: classes }] = ids.length
    ? await Promise.all([
        supabaseAdmin.from("school_members").select("school_id, role").in("school_id", ids),
        supabaseAdmin.from("classes").select("school_id").in("school_id", ids),
      ])
    : [{ data: [] }, { data: [] }];

  const counts = new Map<string, { admins: number; teachers: number; pupils: number; classes: number }>();
  for (const id of ids) counts.set(id, { admins: 0, teachers: 0, pupils: 0, classes: 0 });
  for (const m of members ?? []) {
    const c = counts.get(m.school_id as string);
    if (!c) continue;
    if (m.role === "admin") c.admins += 1;
    else if (m.role === "teacher") c.teachers += 1;
    else c.pupils += 1;
  }
  for (const cl of classes ?? []) {
    const c = counts.get(cl.school_id as string);
    if (c) c.classes += 1;
  }

  return NextResponse.json(
    {
      schools: (rows ?? []).map((row) => {
        const school = toSchool(row);
        return { ...school, access: licenceActive(school), label: licenceLabel(school), ...counts.get(school.id)! };
      }),
    },
    noStore,
  );
}

export async function POST(req: NextRequest) {
  const caller = await getCaller();
  if (!caller) return unauthorised();
  if (caller.role !== "admin") return adminsOnly();

  const body = await req.json().catch(() => ({}));
  const { data: row, error: findError } = await supabaseAdmin
    .from("schools")
    .select(SCHOOL_COLUMNS)
    .eq("id", String(body.id || ""))
    .maybeSingle();
  if (isSchoolsSetupMissing(findError)) return schoolsSetupNeeded();
  if (!row) return NextResponse.json({ error: "School not found." }, { status: 404 });
  const school = toSchool(row);
  const now = new Date();
  const days = Math.min(Math.max(Math.round(Number(body.days) || TRIAL_DAYS), 1), 365);

  let update: Record<string, unknown>;
  switch (body.action) {
    case "approve":
      update = {
        status: "trial",
        trial_ends_at: new Date(now.getTime() + days * 86_400_000).toISOString(),
        approved_at: now.toISOString(),
        approved_by: caller.id,
      };
      break;
    case "extend": {
      // From the trial's end if it is still running, otherwise from today.
      const from = school.trialEndsAt && new Date(school.trialEndsAt) > now ? new Date(school.trialEndsAt) : now;
      update = { status: "trial", trial_ends_at: new Date(from.getTime() + days * 86_400_000).toISOString() };
      if (!school.approvedAt) Object.assign(update, { approved_at: now.toISOString(), approved_by: caller.id });
      break;
    }
    case "activate": {
      const until = /^\d{4}-\d{2}-\d{2}$/.test(String(body.until || "")) ? `${body.until}T23:59:59Z` : null;
      if (until && new Date(until) <= now) return NextResponse.json({ error: "Choose a date in the future." }, { status: 400 });
      update = { status: "active", licence_ends_at: until };
      if (!school.approvedAt) Object.assign(update, { approved_at: now.toISOString(), approved_by: caller.id });
      break;
    }
    case "suspend":
      update = { status: "suspended" };
      break;
    case "setStage":
      if (body.stage !== "ks2" && body.stage !== "gcse") return NextResponse.json({ error: "Choose KS2 or GCSE." }, { status: 400 });
      update = { stage: body.stage };
      break;
    case "decline":
      update = { status: "declined" };
      break;
    default:
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  const { data: saved, error } = await supabaseAdmin.from("schools").update(update).eq("id", school.id).select(SCHOOL_COLUMNS).single();
  if (error || !saved) return NextResponse.json({ error: "Could not change the school." }, { status: 500 });
  const next = toSchool(saved);

  // The first approval: its staff become teachers, and the school is told.
  if (!school.approvedAt && next.approvedAt) {
    const { data: staff } = await supabaseAdmin
      .from("school_members")
      .select("user_id, role")
      .eq("school_id", school.id)
      .in("role", ["admin", "teacher"]);
    for (const member of staff ?? []) {
      await makeTeacher(member.user_id as string);
      await linkTeacherClasses(school.id, member.user_id as string);
    }
    const admins = (staff ?? []).filter((m) => m.role === "admin").map((m) => m.user_id as string);
    await notify(
      admins,
      {
        kind: "school_approved",
        title: `${next.name} is approved`,
        body: `${licenceLabel(next)}. Invite your teachers and set up your classes.`,
        href: "/school",
      },
      {
        subject: `${next.name} is ready on Mathrix`,
        heading: `${next.name} is approved`,
        paragraphs: [
          `Your school's account is live. ${escapeHtml(licenceLabel(next))}.`,
          "Next: invite your teachers by email, then each teacher makes their classes and gives pupils the class code.",
        ],
        button: "Open your school",
        origin: siteOrigin(req.nextUrl.origin),
      },
    );
  }

  return NextResponse.json({ school: { ...next, access: licenceActive(next), label: licenceLabel(next) } });
}

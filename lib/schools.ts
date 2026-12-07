/**
 * Schools: who belongs to one, and whether its licence gives them full access.
 *
 * A school signs up (app/schools/signup), Mathrix approves it with a free
 * trial (app/admin/schools), and from then on every member (its admins,
 * teachers and pupils) is treated as being on the Unlimited plan while the
 * trial or the paid licence lasts. Teachers join by an emailed invitation;
 * pupils join by typing a class's code, or are made by their teacher.
 *
 * The tables are in scripts/sql/schools.sql. Until it is run, nobody belongs
 * to a school and everything here quietly says so.
 */
import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { PLANS, planOf, type Plan } from "@/lib/plans";

export type SchoolStatus = "pending" | "trial" | "active" | "suspended" | "declined";
export type SchoolRole = "admin" | "teacher" | "student";
/** What a school teaches on Mathrix: KS2, or GCSE maths. */
export type SchoolStage = "ks2" | "gcse";

export const STAGE_NAMES: Record<SchoolStage, string> = { ks2: "KS2", gcse: "GCSE" };

export const SCHOOL_STATUSES: SchoolStatus[] = ["pending", "trial", "active", "suspended", "declined"];

/** How long a new school's free trial lasts. */
export const TRIAL_DAYS = 30;
/** How long an invitation link works. */
export const INVITE_DAYS = 14;

export interface School {
  id: string;
  name: string;
  urn: string | null;
  postcode: string | null;
  status: SchoolStatus;
  stage: SchoolStage;
  trialEndsAt: string | null;
  licenceEndsAt: string | null;
  contactName: string | null;
  contactRole: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  pupilEstimate: number | null;
  createdAt: string;
  approvedAt: string | null;
}

export const SCHOOL_COLUMNS =
  "id, name, urn, postcode, status, stage, trial_ends_at, licence_ends_at, contact_name, contact_role, contact_email, contact_phone, pupil_estimate, created_at, approved_at";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toSchool(row: any): School {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    urn: row.urn ?? null,
    postcode: row.postcode ?? null,
    status: (SCHOOL_STATUSES as string[]).includes(row.status) ? row.status : "pending",
    stage: row.stage === "ks2" ? "ks2" : "gcse",
    trialEndsAt: row.trial_ends_at ?? null,
    licenceEndsAt: row.licence_ends_at ?? null,
    contactName: row.contact_name ?? null,
    contactRole: row.contact_role ?? null,
    contactEmail: row.contact_email ?? null,
    contactPhone: row.contact_phone ?? null,
    pupilEstimate: typeof row.pupil_estimate === "number" ? row.pupil_estimate : null,
    createdAt: String(row.created_at ?? ""),
    approvedAt: row.approved_at ?? null,
  };
}

/** Whether the school's trial or licence gives its members full access now. */
export function licenceActive(school: Pick<School, "status" | "trialEndsAt" | "licenceEndsAt">, now = new Date()): boolean {
  if (school.status === "trial") return !!school.trialEndsAt && new Date(school.trialEndsAt) > now;
  if (school.status === "active") return !school.licenceEndsAt || new Date(school.licenceEndsAt) > now;
  return false;
}

/** Whole days left until a date, never below 0. */
export function daysLeft(until: string | null, now = new Date()): number {
  if (!until) return 0;
  return Math.max(0, Math.ceil((new Date(until).getTime() - now.getTime()) / 86_400_000));
}

// A licence end is saved as the last second of its day in UTC, so it is read back in UTC:
// in British Summer Time that second is already the next day.
const dateText = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** What a school's access is, in a few words: "Free trial: 12 days left". */
export function licenceLabel(school: Pick<School, "status" | "trialEndsAt" | "licenceEndsAt">, now = new Date()): string {
  switch (school.status) {
    case "pending":
      return "Waiting for approval";
    case "declined":
      return "Not approved";
    case "suspended":
      return "Suspended";
    case "trial": {
      if (!licenceActive(school, now)) return "Free trial ended";
      const days = daysLeft(school.trialEndsAt, now);
      return `Free trial: ${days} day${days === 1 ? "" : "s"} left`;
    }
    case "active":
      if (!school.licenceEndsAt) return "Licence active";
      return licenceActive(school, now) ? `Licence until ${dateText(school.licenceEndsAt)}` : "Licence ended";
  }
}

export interface Membership {
  school: School;
  role: SchoolRole;
}

/** The school this account belongs to, and its role there. Null when none (or the tables are missing). */
export async function membershipOf(userId: string | null | undefined): Promise<Membership | null> {
  if (!userId) return null;
  const { data, error } = await supabaseAdmin
    .from("school_members")
    .select(`role, schools (${SCHOOL_COLUMNS})`)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) return null;
  const row = Array.isArray(data.schools) ? data.schools[0] : data.schools;
  if (!row) return null;
  const role = data.role === "admin" || data.role === "teacher" ? data.role : "student";
  return { school: toSchool(row), role };
}

/**
 * The plan an account has: Unlimited for the site's admins and while its
 * school's licence lasts, otherwise whatever it pays for. `status` is profiles.subscription_status.
 */
export async function effectivePlan(
  userId: string | null | undefined,
  status: string | null | undefined,
): Promise<{ plan: Plan; school: School | null }> {
  const own = planOf(status);
  if (!userId || own.id === "unlimited") return { plan: own, school: null };
  const [membership, { data: profile }] = await Promise.all([
    membershipOf(userId).catch(() => null),
    supabaseAdmin.from("profiles").select("role").eq("id", userId).maybeSingle(),
  ]);
  // The site's own admins run Mathrix: everything, with no limit.
  if (profile?.role === "admin") return { plan: PLANS.unlimited, school: null };
  if (membership && licenceActive(membership.school)) return { plan: PLANS.unlimited, school: membership.school };
  return { plan: own, school: null };
}

/**
 * Put an account in a school. It belongs to one school at most: if it is
 * already in another, it is left there and false comes back.
 */
export async function addToSchool(schoolId: string, userId: string, role: SchoolRole): Promise<boolean> {
  const { data: existing } = await supabaseAdmin.from("school_members").select("school_id, role").eq("user_id", userId).maybeSingle();
  if (existing) {
    if (existing.school_id !== schoolId) return false;
    // Never lower someone: a teacher who joins a class stays a teacher.
    const rank: Record<string, number> = { student: 0, teacher: 1, admin: 2 };
    if ((rank[role] ?? 0) > (rank[String(existing.role)] ?? 0)) {
      await supabaseAdmin.from("school_members").update({ role }).eq("school_id", schoolId).eq("user_id", userId);
    }
    return true;
  }
  const { error } = await supabaseAdmin.from("school_members").insert({ school_id: schoolId, user_id: userId, role });
  return !error;
}

/** A token for an invitation link, and the hash of it that is kept. */
export function newInviteToken(): { token: string; hash: string } {
  const token = randomBytes(24).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** An account a teacher made for a pupil: it has no real inbox. */
export function isPupilLoginEmail(email: string | null | undefined): boolean {
  return !!email && email.toLowerCase().endsWith("@pupil.mathrix.co.uk");
}

/** The emails in what a school admin typed: one or more, split by commas, spaces or lines. */
export function parseEmails(text: string, max = 30): string[] {
  const seen = new Set<string>();
  for (const part of String(text || "").split(/[\s,;]+/)) {
    const email = part.trim().toLowerCase().replace(/^<|>$/g, "");
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !isPupilLoginEmail(email)) seen.add(email);
    if (seen.size >= max) break;
  }
  return [...seen];
}

/** A class code as a pupil might type it: "ab3 k9p" → "AB3K9P". */
export function cleanJoinCode(value: unknown): string {
  return String(value ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
}

/**
 * The pupils a teacher typed, one to a line: "Amara Khan, parent@example.com",
 * "Amara Khan <parent@example.com>" or just the email. Each email once.
 */
export function parsePupilLines(text: string, max = 60): Array<{ name: string; email: string }> {
  const out: Array<{ name: string; email: string }> = [];
  const seen = new Set<string>();
  for (const line of String(text || "").split(/\r?\n/)) {
    const match = line.match(/[^\s<>,;]+@[^\s<>,;]+\.[^\s<>,;]+/);
    if (!match) continue;
    const email = match[0].toLowerCase();
    if (seen.has(email) || isPupilLoginEmail(email)) continue;
    seen.add(email);
    const name = line
      .replace(match[0], "")
      .replace(/[<>(),;]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60);
    out.push({ name, email });
    if (out.length >= max) break;
  }
  return out;
}

/** A URN is six or seven digits. Anything else is dropped. */
export function cleanUrn(value: unknown): string | null {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.length >= 6 && digits.length <= 7 ? digits : null;
}

/** A UK postcode, tidied: "sw1a 1aa" → "SW1A 1AA". Null if it does not look like one. */
export function cleanPostcode(value: unknown): string | null {
  const compact = String(value ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!/^[A-Z]{1,2}[0-9][A-Z0-9]?[0-9][A-Z]{2}$/.test(compact)) return null;
  return `${compact.slice(0, -3)} ${compact.slice(-3)}`;
}

export const text = (value: unknown, max: number) => String(value ?? "").trim().slice(0, max);

/** Whether a Supabase error means scripts/sql/schools.sql has not been run. */
export function isSchoolsSetupMissing(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    error.code === "PGRST200" ||
    error.code === "42703" ||
    /could not find|does not exist|schema cache/i.test(error.message ?? "")
  );
}

export const schoolsSetupNeeded = () =>
  NextResponse.json(
    { error: "Schools are not switched on yet. Run scripts/sql/schools.sql in Supabase.", setupNeeded: true },
    { status: 503 },
  );

/** The site's address, for links in emails. */
export function siteOrigin(fallback?: string): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || fallback || "https://mathrix.co.uk").replace(/\/+$/, "");
}

/** Escape text for an email's HTML. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export interface Account {
  id: string;
  email: string;
  role: string;
  fullName: string;
}

/** Who is signed in, with their email and role. Null when nobody is. */
export async function signedInAccount(): Promise<Account | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabaseAdmin.from("profiles").select("role, full_name").eq("id", user.id).maybeSingle();
  return {
    id: user.id,
    email: (user.email ?? "").toLowerCase(),
    role: profile?.role ?? "student",
    fullName: profile?.full_name || (user.user_metadata?.full_name as string | undefined) || "",
  };
}

/** Make an account a teacher, unless it is already staff of another kind (admin, tutor, centre owner). */
export async function makeTeacher(userId: string): Promise<void> {
  const { data: profile } = await supabaseAdmin.from("profiles").select("role").eq("id", userId).maybeSingle();
  if (!profile?.role || profile.role === "student") {
    await supabaseAdmin.from("profiles").update({ role: "teacher" }).eq("id", userId);
  }
}

/**
 * Bring a teacher's classes into their school: classes that belong to no
 * school yet are linked to it, and their pupils become its pupils (and so
 * get its access). Returns how many classes were linked.
 */
export async function linkTeacherClasses(schoolId: string, teacherId: string): Promise<number> {
  const { data: classes } = await supabaseAdmin
    .from("classes")
    .update({ school_id: schoolId })
    .eq("teacher_id", teacherId)
    .is("school_id", null)
    .select("id");
  const ids = (classes ?? []).map((c) => c.id as string);
  if (ids.length === 0) return 0;
  const { data: members } = await supabaseAdmin.from("class_members").select("student_id").in("class_id", ids);
  for (const pupilId of new Set((members ?? []).map((m) => m.student_id as string))) {
    await addToSchool(schoolId, pupilId, "student");
  }
  return ids.length;
}

/** The stage of the school a class is in. Null when it is in none. */
export async function stageOfClass(classId: string): Promise<SchoolStage | null> {
  const { data, error } = await supabaseAdmin.from("classes").select("school_id, schools (stage)").eq("id", classId).maybeSingle();
  if (error || !data?.school_id) return null;
  const school = Array.isArray(data.schools) ? data.schools[0] : data.schools;
  return school?.stage === "ks2" ? "ks2" : school?.stage === "gcse" ? "gcse" : null;
}

export interface StageAccess {
  /** May open the KS2 pages: a site admin, or anyone in a KS2 school whose licence is live. */
  ks2: boolean;
  membership: Membership | null;
}

/** What the signed-in account may see. KS2 is only for KS2 schools now. */
export async function stageAccess(userId: string | null | undefined, siteRole?: string | null): Promise<StageAccess> {
  if (!userId) return { ks2: false, membership: null };
  const membership = await membershipOf(userId).catch(() => null);
  const inKs2School = !!membership && membership.school.stage === "ks2" && licenceActive(membership.school);
  return { ks2: siteRole === "admin" || inKs2School, membership };
}

/** For a KS2 route: null when the caller may use it, otherwise the response to send. */
export async function ks2Refusal(): Promise<NextResponse | null> {
  const account = await signedInAccount().catch(() => null);
  if (!account) return NextResponse.json({ error: "KS2 is for schools. Sign in with your school account." }, { status: 401 });
  const access = await stageAccess(account.id, account.role);
  if (access.ks2) return null;
  return NextResponse.json({ error: "KS2 is for KS2 schools on Mathrix." }, { status: 403 });
}

/**
 * Reading classes, pupils, homework and attempts for the server routes.
 *
 * Every table here is reached with the service role, which is not held back by
 * row level security. So the checks that matter are in this file and the routes
 * that call it: a teacher is only ever given a class whose teacher_id is their
 * own, and a pupil only ever their own attempts. Nothing below takes an id from
 * a request and returns rows for it without one of those checks before it.
 */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { cleanQuestions, type HomeworkQuestion, type MarkedAnswer } from "./marking";
import type { Attempt, Homework, Pupil } from "./summary";
import type { Stars } from "./learn";
import { membershipOf } from "@/lib/schools";

export interface Caller {
  id: string;
  role: string;
  isStaff: boolean;
}

/** Who is asking, or null when nobody is signed in. */
export async function getCaller(): Promise<Caller | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabaseAdmin.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const role = profile?.role ?? "student";
  return { id: user.id, role, isStaff: role === "teacher" || role === "admin" };
}

export const unauthorised = () => NextResponse.json({ error: "Please sign in." }, { status: 401 });
export const forbidden = () => NextResponse.json({ error: "Teacher access only." }, { status: 403 });
export const notFound = (what = "Not found") => NextResponse.json({ error: what }, { status: 404 });

/**
 * A table from scripts/sql/homework.sql that has not been created yet. The
 * site says so, plainly, instead of failing with "Internal error".
 */
export function isSetupMissing(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    error.code === "42703" ||
    /could not find the table|does not exist|schema cache/i.test(error.message ?? "")
  );
}

export const setupNeeded = () =>
  NextResponse.json(
    {
      error: "Homework is not set up yet. Run scripts/sql/homework.sql in Supabase.",
      setupNeeded: true,
    },
    { status: 503 },
  );

export interface ClassRow {
  id: string;
  name: string;
  join_code: string;
  school: string | null;
  teacher_id: string;
}

/** The class, if this teacher owns it. Admins are not given other teachers' classes either. */
export async function classOwnedBy(teacherId: string, classId: string): Promise<ClassRow | null> {
  if (!classId) return null;
  const { data } = await supabaseAdmin
    .from("classes")
    .select("id, name, join_code, school, teacher_id")
    .eq("id", classId)
    .maybeSingle();
  return data && data.teacher_id === teacherId ? (data as ClassRow) : null;
}

/**
 * A class this member of staff may change: their own, or any class at all for
 * the site's own admins (who run Mathrix and can change anything).
 */
export async function classEditableBy(caller: Caller, classId: string): Promise<ClassRow | null> {
  if (!classId) return null;
  if (caller.role !== "admin") return classOwnedBy(caller.id, classId);
  const { data } = await supabaseAdmin.from("classes").select("id, name, join_code, school, teacher_id").eq("id", classId).maybeSingle();
  return (data as ClassRow | null) ?? null;
}

/**
 * A class a member of staff may look at: their own (and change it), any class
 * for the site's admins (and change it), or, for a school's super admins, any
 * class in their school (to look at, not change).
 */
export async function classVisibleTo(caller: Caller, classId: string): Promise<(ClassRow & { canEdit: boolean }) | null> {
  const editable = await classEditableBy(caller, classId);
  if (editable) return { ...editable, canEdit: true };
  if (!classId) return null;
  const { data, error } = await supabaseAdmin
    .from("classes")
    .select("id, name, join_code, school, teacher_id, school_id")
    .eq("id", classId)
    .maybeSingle();
  if (error || !data?.school_id) return null;
  const membership = await membershipOf(caller.id);
  if (membership?.role !== "admin" || membership.school.id !== data.school_id) return null;
  const { school_id: _schoolId, ...cls } = data;
  void _schoolId;
  return { ...(cls as ClassRow), canEdit: false };
}

/** The pupils of a class, by the name they sign in with. */
export async function pupilsOfClass(classId: string): Promise<Array<Pupil & { hasLogin: boolean }>> {
  const { data: members } = await supabaseAdmin.from("class_members").select("student_id").eq("class_id", classId);
  const ids = (members ?? []).map((m) => m.student_id as string);
  if (ids.length === 0) return [];

  const [{ data: logins }, { data: profiles }] = await Promise.all([
    supabaseAdmin.from("pupil_logins").select("pupil_id, display_name").eq("class_id", classId),
    supabaseAdmin.from("profiles").select("id, full_name").in("id", ids),
  ]);
  const loginName = new Map((logins ?? []).map((l) => [l.pupil_id as string, l.display_name as string]));
  const profileName = new Map((profiles ?? []).map((p) => [p.id as string, (p.full_name as string) || ""]));
  return ids
    .map((id) => ({ id, name: loginName.get(id) || profileName.get(id) || "Pupil", hasLogin: loginName.has(id) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

interface AssignmentRow {
  id: string;
  class_id: string;
  teacher_id: string;
  title: string | null;
  topic_id: string;
  topic_name: string;
  subject: string | null;
  tier: string | null;
  skills: string[] | null;
  pupil_ids: string[] | null;
  due_date: string | null;
  created_at: string;
  kind: string | null;
  target: string | null;
}

const ASSIGNMENT_COLUMNS =
  "id, class_id, teacher_id, title, topic_id, topic_name, subject, tier, skills, pupil_ids, due_date, created_at, kind, target";

/** The kinds of homework this file reads: marked questions, and a skill to earn the star for. */
const KINDS = ["questions", "learn"];

function toHomework(row: AssignmentRow, questions: HomeworkQuestion[]): Homework & { classId: string; topicId: string; subject: string | null; tier: string | null; skills: string[]; kind: "questions" | "learn"; stage: "ks2" | "gcse" } {
  return {
    id: row.id,
    stage: row.target === "gcse" ? "gcse" : "ks2",
    kind: row.kind === "learn" ? "learn" : "questions",
    classId: row.class_id,
    title: row.title || row.topic_name,
    topicId: row.topic_id,
    topicName: row.topic_name,
    subject: row.subject,
    tier: row.tier,
    skills: row.skills ?? [],
    dueDate: row.due_date,
    createdAt: row.created_at,
    pupilIds: row.pupil_ids && row.pupil_ids.length > 0 ? row.pupil_ids : null,
    questions,
  };
}

export type StoredHomework = ReturnType<typeof toHomework>;

/** Marked homework for these classes, newest first, with its questions and answers. Server use only. */
export async function homeworkForClasses(
  classIds: string[],
): Promise<{ homework: StoredHomework[]; error: { code?: string; message?: string } | null }> {
  if (classIds.length === 0) return { homework: [], error: null };
  const { data: rows, error } = await supabaseAdmin
    .from("assignments")
    .select(ASSIGNMENT_COLUMNS)
    .in("class_id", classIds)
    .in("kind", KINDS)
    .order("created_at", { ascending: false });
  if (error) return { homework: [], error };

  const ids = (rows ?? []).map((r) => r.id as string);
  const { data: sets, error: setError } = ids.length
    ? await supabaseAdmin.from("homework_questions").select("assignment_id, questions").in("assignment_id", ids)
    : { data: [], error: null };
  if (setError) return { homework: [], error: setError };

  const bySet = new Map((sets ?? []).map((s) => [s.assignment_id as string, cleanQuestions(s.questions, 40)]));
  return { homework: (rows ?? []).map((r) => toHomework(r as AssignmentRow, bySet.get(r.id as string) ?? [])), error: null };
}

export async function homeworkById(id: string): Promise<StoredHomework | null> {
  const { data: row } = await supabaseAdmin.from("assignments").select(ASSIGNMENT_COLUMNS).eq("id", id).maybeSingle();
  if (!row || !KINDS.includes(String(row.kind))) return null;
  if (row.kind === "learn") return toHomework(row as AssignmentRow, []);
  const { data: set } = await supabaseAdmin.from("homework_questions").select("questions").eq("assignment_id", id).maybeSingle();
  return toHomework(row as AssignmentRow, cleanQuestions(set?.questions, 40));
}

interface AttemptRow {
  id: string;
  assignment_id: string;
  pupil_id: string;
  attempt_no: number;
  answers: MarkedAnswer[] | null;
  score: number;
  total: number;
  submitted_at: string;
}

export function toAttempt(row: AttemptRow): Attempt {
  return {
    id: row.id,
    homeworkId: row.assignment_id,
    pupilId: row.pupil_id,
    attemptNo: row.attempt_no,
    answers: Array.isArray(row.answers) ? row.answers : [],
    score: row.score,
    total: row.total,
    submittedAt: row.submitted_at,
  };
}

/** Attempts at these homeworks. Pass `pupilId` to get only that pupil's. */
export async function attemptsFor(homeworkIds: string[], pupilId?: string): Promise<Attempt[]> {
  if (homeworkIds.length === 0) return [];
  let query = supabaseAdmin
    .from("homework_attempts")
    .select("id, assignment_id, pupil_id, attempt_no, answers, score, total, submitted_at")
    .in("assignment_id", homeworkIds);
  if (pupilId) query = query.eq("pupil_id", pupilId);
  const { data } = await query;
  return (data ?? []).map((row) => toAttempt(row as AttemptRow));
}

/** The classes a pupil is in. */
export async function classesOfPupil(pupilId: string): Promise<string[]> {
  const { data } = await supabaseAdmin.from("class_members").select("class_id").eq("student_id", pupilId);
  return (data ?? []).map((m) => m.class_id as string);
}

/**
 * The stars these pupils have earned: for each pupil, each skill and when.
 * A star is written by the server when it marks a mastery quiz that was passed.
 */
export async function starsOf(pupilIds: string[]): Promise<Stars> {
  const stars: Stars = {};
  if (pupilIds.length === 0) return stars;
  const { data } = await supabaseAdmin
    .from("skill_progress")
    .select("user_id, skill_key, mastered_at")
    .in("user_id", pupilIds)
    .not("mastered_at", "is", null);
  for (const row of data ?? []) {
    (stars[row.user_id as string] ??= {})[row.skill_key as string] = row.mastered_at as string;
  }
  return stars;
}

export interface QuizMark {
  topicName: string;
  skill: string;
  tier: string | null;
  score: number;
  total: number;
  passed: boolean;
  takenAt: string;
}

/**
 * A pupil's mastery quiz marks, newest first. Empty when the optional table
 * (scripts/sql/ks2-school.sql) has not been created: the stars still work.
 */
export async function quizMarksOf(pupilId: string): Promise<QuizMark[]> {
  const { data, error } = await supabaseAdmin
    .from("ks2_quiz_results")
    .select("topic_name, skill, tier, score, total, passed, created_at")
    .eq("user_id", pupilId)
    .order("created_at", { ascending: false })
    .limit(60);
  if (error || !data) return [];
  return data.map((r) => ({ topicName: r.topic_name, skill: r.skill, tier: r.tier, score: r.score, total: r.total, passed: r.passed, takenAt: r.created_at }));
}

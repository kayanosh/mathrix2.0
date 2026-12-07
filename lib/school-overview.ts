/**
 * Every school on Mathrix at a glance, for the site's admin dashboard: who is
 * in each, how much homework is set and handed in, how well it is done, and
 * which classes need a look. Read with the service role: callers must check
 * the person asking is a site admin.
 */
import { supabaseAdmin } from "@/lib/supabase/admin";
import { SCHOOL_COLUMNS, licenceActive, licenceLabel, toSchool, type School } from "@/lib/schools";
import { attemptsFor, homeworkForClasses, starsOf } from "@/lib/homework/store";
import { classStats, combineStats, type ClassStats } from "@/lib/homework/class-stats";
import { ukToday } from "@/lib/homework/alerts";
import type { Pupil } from "@/lib/homework/summary";

type Totals = Omit<ClassStats, "lastSetAt">;

export interface SchoolLine extends School {
  access: boolean;
  label: string;
  superAdmins: Array<{ name: string; email: string }>;
  teachers: number;
  pupils: number;
  classes: number;
  totals: Totals;
  /** Homework set, and first hand-ins, within the period. */
  setInPeriod: number;
  handInsInPeriod: number;
  /** When homework was last set or handed in. */
  lastActivity: string | null;
}

export interface ClassAlert {
  classId: string;
  className: string;
  schoolId: string;
  schoolName: string;
  teacher: string;
  pupils: number;
  overdue: number;
  completion: number | null;
  average: number | null;
}

export interface SchoolsOverview {
  schools: SchoolLine[];
  network: {
    schools: number;
    byStatus: Record<string, number>;
    ks2: number;
    gcse: number;
    teachers: number;
    pupils: number;
    classes: number;
    pendingInvites: number;
    totals: Totals;
    setInPeriod: number;
    handInsInPeriod: number;
  };
  /** Classes with the most overdue homework: the ones to ask a school about. */
  needsALook: ClassAlert[];
}

export async function schoolsOverview(since: string | null): Promise<SchoolsOverview> {
  const [{ data: schoolRows }, { data: members }, { data: classRows }, { count: pendingInvites }] = await Promise.all([
    supabaseAdmin.from("schools").select(SCHOOL_COLUMNS).order("created_at", { ascending: false }),
    supabaseAdmin.from("school_members").select("school_id, user_id, role"),
    supabaseAdmin.from("classes").select("id, name, school_id, teacher_id").not("school_id", "is", null),
    supabaseAdmin.from("school_invites").select("id", { count: "exact", head: true }).is("accepted_at", null),
  ]);
  const schools = (schoolRows ?? []).map(toSchool);
  const classes = classRows ?? [];
  const classIds = classes.map((c) => c.id as string);

  // Who is in each class (their names are not needed for the figures).
  const { data: classMembers } = classIds.length
    ? await supabaseAdmin.from("class_members").select("class_id, student_id").in("class_id", classIds)
    : { data: [] };
  const pupilsOf = new Map<string, Pupil[]>();
  for (const m of classMembers ?? []) {
    const list = pupilsOf.get(m.class_id as string) ?? [];
    list.push({ id: m.student_id as string, name: "" });
    pupilsOf.set(m.class_id as string, list);
  }

  const { homework } = await homeworkForClasses(classIds);
  const attempts = await attemptsFor(homework.filter((h) => h.kind !== "learn").map((h) => h.id));
  const stars = homework.some((h) => h.kind === "learn")
    ? await starsOf([...new Set([...pupilsOf.values()].flat().map((p) => p.id))])
    : {};
  const today = ukToday();

  const staffIds = [...new Set([...(members ?? []).filter((m) => m.role !== "student").map((m) => m.user_id as string), ...classes.map((c) => c.teacher_id as string)])];
  const { data: profiles } = staffIds.length ? await supabaseAdmin.from("profiles").select("id, full_name, email").in("id", staffIds) : { data: [] };
  const person = new Map((profiles ?? []).map((p) => [p.id as string, { name: (p.full_name as string) || "", email: (p.email as string) || "" }]));

  const inPeriod = (iso: string) => !since || iso >= since;
  const firstHandIns = attempts.filter((a) => a.attemptNo === 1);
  const classOfHomework = new Map(homework.map((h) => [h.id, h.classId]));

  const statsByClass = new Map<string, ClassStats>();
  for (const c of classes) {
    const id = c.id as string;
    statsByClass.set(id, classStats(homework.filter((h) => h.classId === id), pupilsOf.get(id) ?? [], attempts, stars, today));
  }

  const lines: SchoolLine[] = schools.map((school) => {
    const mine = classes.filter((c) => c.school_id === school.id);
    const mineIds = new Set(mine.map((c) => c.id as string));
    const theirMembers = (members ?? []).filter((m) => m.school_id === school.id);
    const theirHomework = homework.filter((h) => mineIds.has(h.classId));
    const theirHandIns = firstHandIns.filter((a) => mineIds.has(classOfHomework.get(a.homeworkId) ?? ""));
    const activity = [...theirHomework.map((h) => h.createdAt), ...theirHandIns.map((a) => a.submittedAt)].sort();
    return {
      ...school,
      access: licenceActive(school),
      label: licenceLabel(school),
      superAdmins: theirMembers.filter((m) => m.role === "admin").map((m) => person.get(m.user_id as string) ?? { name: "", email: "" }),
      teachers: theirMembers.filter((m) => m.role !== "student").length,
      pupils: theirMembers.filter((m) => m.role === "student").length,
      classes: mine.length,
      totals: combineStats(mine.map((c) => statsByClass.get(c.id as string)!)),
      setInPeriod: theirHomework.filter((h) => inPeriod(h.createdAt)).length,
      handInsInPeriod: theirHandIns.filter((a) => inPeriod(a.submittedAt)).length,
      lastActivity: activity.length ? activity[activity.length - 1] : null,
    };
  });

  const schoolName = new Map(schools.map((s) => [s.id, s.name]));
  const needsALook: ClassAlert[] = classes
    .map((c) => {
      const stats = statsByClass.get(c.id as string)!;
      const teacher = person.get(c.teacher_id as string);
      return {
        classId: c.id as string,
        className: c.name as string,
        schoolId: c.school_id as string,
        schoolName: schoolName.get(c.school_id as string) ?? "",
        teacher: teacher?.name || teacher?.email || "Teacher",
        pupils: stats.pupils,
        overdue: stats.overdue,
        completion: stats.completion,
        average: stats.average,
      };
    })
    .filter((c) => c.overdue > 0)
    .sort((a, b) => b.overdue - a.overdue || (a.completion ?? 100) - (b.completion ?? 100))
    .slice(0, 10);

  const byStatus: Record<string, number> = {};
  for (const s of schools) byStatus[s.status] = (byStatus[s.status] ?? 0) + 1;

  return {
    schools: lines,
    network: {
      schools: schools.length,
      byStatus,
      ks2: schools.filter((s) => s.stage === "ks2").length,
      gcse: schools.filter((s) => s.stage === "gcse").length,
      teachers: (members ?? []).filter((m) => m.role !== "student").length,
      pupils: (members ?? []).filter((m) => m.role === "student").length,
      classes: classes.length,
      pendingInvites: pendingInvites ?? 0,
      totals: combineStats([...statsByClass.values()]),
      setInPeriod: homework.filter((h) => inPeriod(h.createdAt)).length,
      handInsInPeriod: firstHandIns.filter((a) => inPeriod(a.submittedAt)).length,
    },
    needsALook,
  };
}

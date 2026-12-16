/**
 * Today's study plan, made from the student's learning record
 * (lib/learning-record.ts).
 *
 * The plan is fixed for the day: it is made from the answers given before
 * today, so it doesn't reshuffle while the student works through it. Today's
 * answers on a task's topic tick it off: nothing else is stored.
 *
 * Up to PLAN_TASKS tasks, most needed first:
 *   help      – a topic they're struggling with: re-learn it, then easy questions
 *   review    – a secure topic due a refresher (spaced practice)
 *   practise  – a topic they're still learning
 *   new       – the next topic they haven't started: for GCSE, in the grade
 *               they work at; for A-level, in their year, in teaching order
 *   start     – no record yet: take the grade test to find a starting point,
 *               or the A-level check-in for an A-level student
 *
 * Pure: no database here.
 */
import { GRADE_TOPICS, gradeLabel, gradeTopicById, type GradeTopic } from "@/lib/grade-topics";
import { summariseRecord, type LearningEvent, type TopicSummary } from "@/lib/learning-record";
import { ALEVEL_TOPICS, alevelTopicById, type ALevelTopic, type ALevelYear } from "@/lib/alevel/syllabus";

export const PLAN_TASKS = 4;
const MAX_REVIEWS = 2;
const TIME_ZONE = "Europe/London";

export type TaskKind = "help" | "review" | "practise" | "new" | "start";

export interface PlanTask {
  kind: TaskKind;
  /** gcse:<id>, ks2:<id> or alevel:<id>; none for "start". */
  topicKey: string | null;
  title: string;
  /** What to do, in a sentence. */
  detail: string;
  href: string;
  /** Answers on this topic today that complete the task. */
  target: number;
  /** Answers on this topic so far today. */
  done: number;
  complete: boolean;
}

export interface StudyPlan {
  /** The UK day the plan is for, "2026-12-12". */
  day: string;
  tasks: PlanTask[];
  /** Days in a row, up to today, with at least one answer. Today counts once answered. */
  streak: number;
  /** Answers given today, anywhere. */
  answeredToday: number;
  /** The grade new topics come from, when there is one. */
  workingGrade: number | null;
  /** The A-level year new topics come from, for a student working at A-level. */
  alevelYear: ALevelYear | null;
}

/** The UK calendar day of a time, "2026-12-12". */
export function ukDay(ms: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
}

function previousDay(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** Days in a row with an answer, ending today (or yesterday, if nothing yet today). */
export function streakOf(events: LearningEvent[], today: string): number {
  const days = new Set(events.map((e) => ukDay(Date.parse(e.at))));
  let day = days.has(today) ? today : previousDay(today);
  let streak = 0;
  while (days.has(day)) {
    streak++;
    day = previousDay(day);
  }
  return streak;
}

/**
 * The grade a student works at: the grade they answered most GCSE questions
 * in over their latest 60 answers. Null with no GCSE answers.
 */
export function workingGradeOf(events: LearningEvent[]): number | null {
  const recent = [...events].filter((e) => e.topicKey.startsWith("gcse:")).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 60);
  const counts = new Map<number, number>();
  for (const e of recent) {
    const grade = gradeTopicById(e.topicKey.slice(5))?.grade;
    if (grade) counts.set(grade, (counts.get(grade) ?? 0) + 1);
  }
  let best: number | null = null;
  for (const [grade, n] of counts) if (best === null || n > (counts.get(best) ?? 0) || (n === counts.get(best) && grade < best)) best = grade;
  return best;
}

/** The latest answers, newest first: what a student is working on now. */
function latest(events: LearningEvent[], n = 60): LearningEvent[] {
  return [...events].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, n);
}

/**
 * The A-level year a student works in: the year most of their latest A-level
 * answers are from (Year 12 on a tie). Null unless most of their latest 60
 * answers are A-level, so a GCSE student who tried one A-level question keeps
 * getting GCSE topics.
 */
export function alevelYearOf(events: LearningEvent[]): ALevelYear | null {
  const recent = latest(events);
  const alevel = recent.filter((e) => e.topicKey.startsWith("alevel:"));
  if (alevel.length === 0 || alevel.length * 2 <= recent.length) return null;
  let y12 = 0;
  let y13 = 0;
  for (const e of alevel) {
    const year = alevelTopicById(e.topicKey.slice(7))?.year;
    if (year === 12) y12++;
    if (year === 13) y13++;
  }
  return y13 > y12 ? 13 : 12;
}

/** The next A-level topic in teaching order, from the year up, that has no answers yet. */
export function nextNewALevelTopic(year: ALevelYear, started: Set<string>): ALevelTopic | null {
  return ALEVEL_TOPICS.find((t) => t.year >= year && !started.has(`alevel:${t.id}`)) ?? null;
}

/** The next topic in teaching order, from the working grade up, that has no answers yet. */
export function nextNewTopic(grade: number, started: Set<string>): GradeTopic | null {
  return (
    GRADE_TOPICS.find(
      (t) => t.grade >= grade && !t.boards && !started.has(`gcse:${t.id}`),
    ) ?? null
  );
}

interface TopicInfo {
  name: string;
  href: string;
}

function describe(topicKey: string, set?: "warm-up" | "practice" | "exam"): TopicInfo | null {
  const [kind, id] = topicKey.split(":");
  if (kind === "gcse") {
    const t = gradeTopicById(id);
    return t ? { name: `${t.name} (${gradeLabel(t.grade)})`, href: `/grades/${t.id}${set ? `?set=${set}` : ""}` } : null;
  }
  if (kind === "ks2") return { name: id, href: `/ks2/topic/${id}` };
  if (kind === "alevel") {
    const t = alevelTopicById(id);
    return t ? { name: `${t.name} (A-level Year ${t.year})`, href: `/a-level/topics/${t.id}${set ? `?set=${set}` : ""}` } : null;
  }
  return null;
}

/**
 * Make today's plan. `names` gives KS2 topics their names (the caller has the
 * KS2 catalogue); GCSE names come from the grade topics.
 */
export function buildStudyPlan(
  events: LearningEvent[],
  now = new Date(),
  names: Map<string, string> = new Map(),
  /**
   * Where a student with no record starts, when it isn't the GCSE grade test:
   * a KS2 pupil in KS2, an A-level student at the A-level check-in.
   */
  options: { ks2?: boolean; alevel?: boolean } = {},
): StudyPlan {
  const today = ukDay(now.getTime());
  const before = events.filter((e) => ukDay(Date.parse(e.at)) < today);
  const todays = events.filter((e) => ukDay(Date.parse(e.at)) === today);
  const doneToday = new Map<string, number>();
  for (const e of todays) doneToday.set(e.topicKey, (doneToday.get(e.topicKey) ?? 0) + 1);

  // The record as it stood at the start of today.
  const startOfDay = new Date(`${today}T00:00:00Z`);
  const record: TopicSummary[] = summariseRecord(before, startOfDay);
  const label = (key: string, info: TopicInfo) => names.get(key) ?? info.name;

  const tasks: PlanTask[] = [];
  const add = (kind: TaskKind, topicKey: string, target: number, set: "warm-up" | "practice" | "exam" | undefined, title: (n: string) => string, detail: string) => {
    if (tasks.length >= PLAN_TASKS || tasks.some((t) => t.topicKey === topicKey)) return;
    const info = describe(topicKey, set);
    if (!info) return;
    const done = doneToday.get(topicKey) ?? 0;
    tasks.push({ kind, topicKey, title: title(label(topicKey, info)), detail, href: info.href, target, done: Math.min(done, target), complete: done >= target });
  };

  const help = record.find((s) => s.status === "struggling");
  if (help) {
    add(
      "help",
      help.topicKey,
      3,
      "warm-up",
      (n) => `Get unstuck: ${n}`,
      help.topicKey.startsWith("alevel:")
        ? "Recent answers here were mostly wrong. Read its revision page and worked examples, or watch Mr Mathrix teach it, then answer 3 warm-up questions."
        : "Recent answers here were mostly wrong. Watch Mr Mathrix teach it, then answer 3 warm-up questions.",
    );
  }
  record
    .filter((s) => s.status === "review")
    .slice(0, MAX_REVIEWS)
    .forEach((s) => add("review", s.topicKey, 4, "practice", (n) => `Refresher: ${n}`, "You had this, and it's been a while. 4 questions now stops it slipping."));
  const learning = record.find((s) => s.status === "learning");
  if (learning) add("practise", learning.topicKey, 5, "practice", (n) => `Keep going: ${n}`, "Answer 5 more questions to make this one secure.");

  // A new topic from the course they're working at: A-level when most of their latest answers are.
  const alevelYear = alevelYearOf(before);
  const workingGrade = workingGradeOf(before);
  if (alevelYear !== null && tasks.length < PLAN_TASKS) {
    const started = new Set(record.map((s) => s.topicKey));
    const next = nextNewALevelTopic(alevelYear, started);
    if (next) {
      add("new", `alevel:${next.id}`, 3, "warm-up", (n) => `New topic: ${n}`, "Read its revision page and worked examples, then try 3 warm-up questions.");
      // Start on the revision page: it links on to the questions.
      const task = tasks.find((t) => t.topicKey === `alevel:${next.id}`);
      if (task) task.href = `/a-level/revision/${next.id}`;
    }
  } else if (workingGrade !== null && tasks.length < PLAN_TASKS) {
    const started = new Set(record.map((s) => s.topicKey));
    const next = nextNewTopic(workingGrade, started);
    if (next) add("new", `gcse:${next.id}`, 3, "warm-up", (n) => `New topic: ${n}`, "Learn it with Mr Mathrix, then try 3 warm-up questions.");
  }

  if (before.length === 0 && tasks.length === 0 && options.ks2) {
    const answered = todays.length > 0;
    tasks.push({
      kind: "start",
      topicKey: null,
      title: "Start your first topic",
      detail: "Pick a topic from your year and answer the guided questions. Your plan is made from every answer.",
      href: "/ks2",
      target: 1,
      done: answered ? 1 : 0,
      complete: answered,
    });
  } else if (before.length === 0 && tasks.length === 0 && options.alevel) {
    const answered = todays.some((e) => e.source === "alevel_checkin");
    tasks.push({
      kind: "start",
      topicKey: null,
      title: "Find your starting point",
      detail: "Take the 20-question A-level check-in on the Year 12 basics. Your plan is made from it, and from every answer after it.",
      href: "/a-level/check-in",
      target: 1,
      done: answered ? 1 : 0,
      complete: answered,
    });
  } else if (before.length === 0 && tasks.length === 0) {
    const answered = todays.some((e) => e.source === "grade_test");
    tasks.push({
      kind: "start",
      topicKey: null,
      title: "Find your starting point",
      detail: "Take the 25-question grade test. Your plan is made from it, and from every answer after it.",
      href: "/grade-test",
      target: 1,
      done: answered ? 1 : 0,
      complete: answered,
    });
  }

  return { day: today, tasks, streak: streakOf(events, today), answeredToday: todays.length, workingGrade, alevelYear };
}

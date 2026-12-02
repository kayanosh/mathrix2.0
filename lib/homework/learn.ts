/**
 * Homework that is a skill to learn, not questions to answer.
 *
 * A teacher sets "Equivalent fractions: earn the star by Friday". The pupil
 * works through Learn, Guided and Practise for that skill and takes the
 * mastery quiz; passing it earns the star, and the star is what the teacher
 * sees. The star is written by the server when it marks the quiz
 * (lib/ks2-quiz-session.ts), which is what makes it worth tracking.
 *
 * Also here: the class's weak skills across all its marked homework, the
 * count of stars a pupil has, and the marks as a spreadsheet file.
 */
import { ks2SkillKey } from "@/lib/ks2";
import type { Attempt, Homework, HomeworkStatus, Pupil, SkillGap } from "./summary";
import { homeworkResults, pupilsSet } from "./summary";

/** For each pupil, the skills they have a star for and when they earned it. */
export type Stars = Record<string, Record<string, string>>;

export interface LearnHomework {
  id: string;
  title: string;
  topicName: string;
  dueDate: string | null;
  createdAt: string;
  pupilIds: string[] | null;
  skills: string[];
}

export interface LearnRow {
  pupil: Pupil;
  /** Done once every skill set has its star. */
  status: HomeworkStatus;
  starred: number;
  total: number;
  /** When the last star was earned, once all are. */
  doneAt: string | null;
  skills: Array<{ skill: string; starredAt: string | null }>;
}

const endOfDay = (date: string) => new Date(`${date}T23:59:59`).getTime();

/** How one pupil stands on one piece of learn homework. */
export function learnRow(homework: LearnHomework, pupil: Pupil, stars: Stars): LearnRow {
  const mine = stars[pupil.id] ?? {};
  const skills = homework.skills.map((skill) => ({ skill, starredAt: mine[ks2SkillKey(homework.topicName, skill)] ?? null }));
  const starred = skills.filter((s) => s.starredAt).length;
  const done = skills.length > 0 && starred === skills.length;
  const doneAt = done ? skills.map((s) => s.starredAt as string).sort().slice(-1)[0] : null;
  // A star earned before the homework was set still counts: the pupil can do it.
  const late = done && !!homework.dueDate && new Date(doneAt as string).getTime() > endOfDay(homework.dueDate);
  return { pupil, status: done ? (late ? "done_late" : "done") : "not_started", starred, total: skills.length, doneAt, skills };
}

export interface LearnResults {
  rows: LearnRow[];
  setFor: number;
  done: number;
  /** Pupils with some of the stars but not all. */
  started: number;
}

export function learnResults(homework: LearnHomework, classPupils: Pupil[], stars: Stars): LearnResults {
  const rows = pupilsSet(homework, classPupils)
    .map((pupil) => learnRow(homework, pupil, stars))
    .sort((a, b) => a.pupil.name.localeCompare(b.pupil.name));
  return {
    rows,
    setFor: rows.length,
    done: rows.filter((r) => r.status !== "not_started").length,
    started: rows.filter((r) => r.status === "not_started" && r.starred > 0).length,
  };
}

/** As a learn homework, from a homework of either kind. */
export function asLearn(homework: Homework): LearnHomework {
  return { id: homework.id, title: homework.title, topicName: homework.topicName, dueDate: homework.dueDate, createdAt: homework.createdAt, pupilIds: homework.pupilIds, skills: homework.skills ?? [] };
}

/** The cells of the class grid for learn homework: for each homework, each pupil it was set for. */
export function learnCells(homeworks: Homework[], classPupils: Pupil[], stars: Stars): Record<string, Record<string, { status: HomeworkStatus; stars: string }>> {
  const out: Record<string, Record<string, { status: HomeworkStatus; stars: string }>> = {};
  for (const hw of homeworks) {
    if (hw.kind !== "learn") continue;
    out[hw.id] = Object.fromEntries(learnResults(asLearn(hw), classPupils, stars).rows.map((r) => [r.pupil.id, { status: r.status, stars: `${r.starred}/${r.total}` }]));
  }
  return out;
}

/** How many stars each pupil has, in all. */
export function starCounts(pupils: Pupil[], stars: Stars): Record<string, number> {
  return Object.fromEntries(pupils.map((p) => [p.id, Object.keys(stars[p.id] ?? {}).length]));
}

export interface ClassGap extends SkillGap {
  /** How many pupils got at least one question on this skill wrong. */
  pupils: number;
}

/**
 * The skills the class as a whole finds hard, from first goes at marked
 * homework: at least four answers on the skill, and four in ten of them wrong.
 * Worst first, six at most. This is what to teach again.
 */
export function classGaps(homeworks: Homework[], classPupils: Pupil[], attempts: Attempt[]): ClassGap[] {
  const bySkill = new Map<string, ClassGap & { who: Set<string> }>();
  for (const hw of homeworks) {
    if (hw.questions.length === 0) continue;
    for (const row of homeworkResults(hw, classPupils, attempts).rows) {
      hw.questions.forEach((q, i) => {
        if (row.marks[i] === null) return;
        const skill = q.skill || hw.topicName;
        const gap = bySkill.get(skill) ?? { skill, wrong: 0, asked: 0, pupils: 0, who: new Set<string>() };
        gap.asked += 1;
        if (row.marks[i] === false) {
          gap.wrong += 1;
          gap.who.add(row.pupil.id);
        }
        bySkill.set(skill, gap);
      });
    }
  }
  return [...bySkill.values()]
    .filter((g) => g.asked >= 4 && g.wrong / g.asked >= 0.4)
    .sort((a, b) => b.wrong / b.asked - a.wrong / a.asked || b.wrong - a.wrong)
    .slice(0, 6)
    .map(({ who, ...gap }) => ({ ...gap, pupils: who.size }));
}

/** One value in a spreadsheet file: quoted when it has a comma, a quote or a new line in it. */
function csvCell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value);
  // A cell starting with = + - or @ is run as a formula by a spreadsheet. A
  // pupil's name is typed by a teacher, but nothing typed should be run.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Rows of values as the text of a .csv file a spreadsheet opens. */
export function toCsv(rows: Array<Array<string | number | null | undefined>>): string {
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

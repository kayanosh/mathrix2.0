/**
 * What a teacher sees of their class's homework, worked out from the attempts
 * pupils have handed in. Plain data in, plain data out: nothing here reads a
 * database, so every figure a teacher is shown can be tested.
 */
import type { HomeworkQuestion, MarkedAnswer } from "./marking";

export interface Pupil {
  id: string;
  name: string;
}

export interface Homework {
  id: string;
  title: string;
  topicName: string;
  /** YYYY-MM-DD, or null for no date. */
  dueDate: string | null;
  createdAt: string;
  /** Null: the whole class. */
  pupilIds: string[] | null;
  questions: HomeworkQuestion[];
  /** "learn" is a skill to earn the star for, with no questions. See ./learn.ts. */
  kind?: "questions" | "learn";
  /** For learn homework: the skills to earn a star for. */
  skills?: string[];
}

export interface Attempt {
  id: string;
  homeworkId: string;
  pupilId: string;
  attemptNo: number;
  answers: MarkedAnswer[];
  score: number;
  total: number;
  submittedAt: string;
}

export type HomeworkStatus = "not_started" | "done" | "done_late";

/** The pupils a piece of homework was set for. */
export function pupilsSet(homework: Pick<Homework, "pupilIds">, classPupils: Pupil[]): Pupil[] {
  if (!homework.pupilIds || homework.pupilIds.length === 0) return classPupils;
  const chosen = new Set(homework.pupilIds);
  return classPupils.filter((p) => chosen.has(p.id));
}

/** Handed in after the end of the due day. */
function isLate(dueDate: string | null, submittedAt: string): boolean {
  if (!dueDate) return false;
  return new Date(submittedAt).getTime() > new Date(`${dueDate}T23:59:59`).getTime();
}

const percent = (score: number, total: number) => (total > 0 ? Math.round((score / total) * 100) : 0);

export interface ResultRow {
  pupil: Pupil;
  status: HomeworkStatus;
  /** How many times they have handed it in. */
  attempts: number;
  /** Their first go: what they could do unaided. Null if not started. */
  first: { score: number; total: number; percent: number } | null;
  /** Their best go. */
  best: { score: number; total: number; percent: number } | null;
  /** First-go marks in question order: true, false, or null if not started. */
  marks: Array<boolean | null>;
  /** What they typed on their first go, in question order. */
  responses: string[];
  firstAttemptId: string | null;
  submittedAt: string | null;
}

export interface QuestionStat {
  id: string;
  question: string;
  answer: string;
  skill: string | null;
  /** Pupils who got it right on their first go, of those who handed in. */
  right: number;
  answered: number;
}

export interface HomeworkResults {
  rows: ResultRow[];
  questions: QuestionStat[];
  setFor: number;
  handedIn: number;
  /** The mean first-go score of those who handed in, as a percentage. Null if nobody has. */
  average: number | null;
  /** Questions under half the class got right first time, hardest first. */
  hardest: QuestionStat[];
}

/**
 * The results of one piece of homework.
 *
 * Scores are of the FIRST attempt. A pupil may try again as often as they
 * like, and is shown the answers after each go, so a later score says they
 * have read the answers. The first says what they could do.
 */
export function homeworkResults(homework: Homework, classPupils: Pupil[], attempts: Attempt[]): HomeworkResults {
  const mine = attempts.filter((a) => a.homeworkId === homework.id);
  const byPupil = new Map<string, Attempt[]>();
  for (const attempt of mine) byPupil.set(attempt.pupilId, [...(byPupil.get(attempt.pupilId) ?? []), attempt]);

  const rows: ResultRow[] = pupilsSet(homework, classPupils)
    .map((pupil) => {
      const tries = (byPupil.get(pupil.id) ?? []).sort((a, b) => a.attemptNo - b.attemptNo);
      const first = tries[0];
      if (!first) {
        return {
          pupil,
          status: "not_started" as const,
          attempts: 0,
          first: null,
          best: null,
          marks: homework.questions.map(() => null),
          responses: homework.questions.map(() => ""),
          firstAttemptId: null,
          submittedAt: null,
        };
      }
      const best = tries.reduce((top, a) => (a.score > top.score ? a : top), first);
      const given = new Map(first.answers.map((a) => [a.id, a]));
      return {
        pupil,
        status: isLate(homework.dueDate, first.submittedAt) ? ("done_late" as const) : ("done" as const),
        attempts: tries.length,
        first: { score: first.score, total: first.total, percent: percent(first.score, first.total) },
        best: { score: best.score, total: best.total, percent: percent(best.score, best.total) },
        marks: homework.questions.map((q) => given.get(q.id)?.correct ?? false),
        responses: homework.questions.map((q) => given.get(q.id)?.response ?? ""),
        firstAttemptId: first.id,
        submittedAt: first.submittedAt,
      };
    })
    .sort((a, b) => a.pupil.name.localeCompare(b.pupil.name));

  const done = rows.filter((r) => r.first);
  const questions: QuestionStat[] = homework.questions.map((q, i) => ({
    id: q.id,
    question: q.question,
    answer: q.answer,
    skill: q.skill ?? null,
    right: done.filter((r) => r.marks[i] === true).length,
    answered: done.length,
  }));

  return {
    rows,
    questions,
    setFor: rows.length,
    handedIn: done.length,
    average: done.length ? Math.round(done.reduce((sum, r) => sum + (r.first?.percent ?? 0), 0) / done.length) : null,
    hardest: questions
      // One pupil getting one question wrong is not "most found this hard".
      .filter((q) => q.answered >= 2 && q.right / q.answered < 0.5)
      .sort((a, b) => a.right / a.answered - b.right / b.answered),
  };
}

export interface OverviewCell {
  homeworkId: string;
  /** Null: this homework was not set for this pupil. */
  status: HomeworkStatus | null;
  percent: number | null;
  /** For learn homework, which has no score: how many of its stars are earned, "1/2". */
  stars?: string;
}

export interface OverviewRow {
  pupil: Pupil;
  cells: OverviewCell[];
  /** Mean first-go score over the homework they have handed in. */
  average: number | null;
  /** Homework set for them and not handed in. */
  missing: number;
}

/**
 * The class at a glance: one row for each pupil, one cell for each piece of homework.
 *
 * `learnCells` gives the cells for learn homework, which is tracked by stars
 * and has no score: for each such homework, a cell for each pupil it was set for.
 */
export function classOverview(
  homeworks: Homework[],
  classPupils: Pupil[],
  attempts: Attempt[],
  learnCells: Record<string, Record<string, { status: HomeworkStatus; stars: string }>> = {},
): OverviewRow[] {
  const results = homeworks.map((hw) => ({
    hw,
    rows: hw.kind === "learn" ? null : new Map(homeworkResults(hw, classPupils, attempts).rows.map((r) => [r.pupil.id, r])),
  }));
  return [...classPupils]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((pupil) => {
      const cells: OverviewCell[] = results.map(({ hw, rows }) => {
        if (!rows) {
          const cell = learnCells[hw.id]?.[pupil.id];
          return { homeworkId: hw.id, status: cell ? cell.status : null, percent: null, ...(cell ? { stars: cell.stars } : {}) };
        }
        const row = rows.get(pupil.id);
        return { homeworkId: hw.id, status: row ? row.status : null, percent: row?.first?.percent ?? null };
      });
      const scored = cells.filter((c) => c.percent !== null);
      return {
        pupil,
        cells,
        average: scored.length ? Math.round(scored.reduce((sum, c) => sum + (c.percent ?? 0), 0) / scored.length) : null,
        missing: cells.filter((c) => c.status === "not_started").length,
      };
    });
}

export interface SkillGap {
  skill: string;
  wrong: number;
  asked: number;
}

export interface PupilReport {
  pupil: Pupil;
  homework: Array<{
    id: string;
    title: string;
    topicName: string;
    dueDate: string | null;
    status: HomeworkStatus;
    attempts: number;
    first: ResultRow["first"];
    best: ResultRow["best"];
    submittedAt: string | null;
    /** The questions they got wrong on their first go, with what they typed. */
    wrong: Array<{ question: string; answer: string; response: string }>;
  }>;
  average: number | null;
  missing: number;
  /** Skills they got wrong more often than right, worst first. */
  gaps: SkillGap[];
}

/** Everything about one pupil: each homework, what they got wrong, and where the gaps are. */
export function pupilReport(pupil: Pupil, homeworks: Homework[], attempts: Attempt[]): PupilReport {
  const bySkill = new Map<string, SkillGap>();
  const homework: PupilReport["homework"] = [];

  for (const hw of [...homeworks].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    if (hw.kind === "learn") continue; // tracked by stars; see ./learn.ts
    const row = homeworkResults(hw, [pupil], attempts).rows[0];
    if (!row) continue; // not set for this pupil
    const wrong: PupilReport["homework"][number]["wrong"] = [];
    hw.questions.forEach((q, i) => {
      if (row.marks[i] === null) return;
      const skill = q.skill || hw.topicName;
      const gap = bySkill.get(skill) ?? { skill, wrong: 0, asked: 0 };
      gap.asked += 1;
      if (row.marks[i] === false) {
        gap.wrong += 1;
        wrong.push({ question: q.question, answer: q.answer, response: row.responses[i] });
      }
      bySkill.set(skill, gap);
    });
    homework.push({
      id: hw.id,
      title: hw.title,
      topicName: hw.topicName,
      dueDate: hw.dueDate,
      status: row.status,
      attempts: row.attempts,
      first: row.first,
      best: row.best,
      submittedAt: row.submittedAt,
      wrong,
    });
  }

  const scored = homework.filter((h) => h.first);
  return {
    pupil,
    homework,
    average: scored.length ? Math.round(scored.reduce((sum, h) => sum + (h.first?.percent ?? 0), 0) / scored.length) : null,
    missing: homework.filter((h) => h.status === "not_started").length,
    gaps: [...bySkill.values()]
      .filter((g) => g.asked >= 2 && g.wrong / g.asked >= 0.5)
      .sort((a, b) => b.wrong / b.asked - a.wrong / a.asked || b.wrong - a.wrong),
  };
}

/** What a pupil sees in their own list: is it done, and how did the first go go. */
export function pupilHomeworkList(
  pupilId: string,
  homeworks: Array<Omit<Homework, "questions"> & { questionCount: number }>,
  attempts: Array<Pick<Attempt, "homeworkId" | "pupilId" | "attemptNo" | "score" | "total">>,
) {
  return homeworks
    .filter((hw) => !hw.pupilIds || hw.pupilIds.length === 0 || hw.pupilIds.includes(pupilId))
    .map((hw) => {
      const tries = attempts.filter((a) => a.homeworkId === hw.id && a.pupilId === pupilId);
      const best = tries.reduce<(typeof tries)[number] | null>((top, a) => (!top || a.score > top.score ? a : top), null);
      return {
        id: hw.id,
        title: hw.title,
        topicName: hw.topicName,
        dueDate: hw.dueDate,
        questionCount: hw.questionCount,
        done: tries.length > 0,
        best: best ? { score: best.score, total: best.total } : null,
      };
    })
    .sort((a, b) => Number(a.done) - Number(b.done) || (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));
}

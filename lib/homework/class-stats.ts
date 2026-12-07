/**
 * A class at a glance, for the school's dashboard: how much homework is set,
 * how much of it comes in, and how well it is done.
 *
 * Pure, so it can be tested: it takes what the store has read.
 */
import { homeworkResults, type Attempt, type Homework, type Pupil } from "./summary";
import { asLearn, learnResults, type Stars } from "./learn";

export interface ClassStats {
  pupils: number;
  /** Pieces of homework set for the class. */
  homeworkSet: number;
  /** Of every pupil each piece was set for, how many have done it, as a percentage. Null: nothing set. */
  completion: number | null;
  /** The class's average mark on marked homework, first attempts, as a percentage. Null: nothing marked yet. */
  average: number | null;
  /** Homework past its due date that pupils have not done. One for each pupil and piece. */
  overdue: number;
  /** When homework was last set. */
  lastSetAt: string | null;
}

export function classStats(homework: Homework[], pupils: Pupil[], attempts: Attempt[], stars: Stars, today: string): ClassStats {
  let setFor = 0;
  let done = 0;
  let overdue = 0;
  // Each pupil's first mark on each marked piece, so a big homework counts as much as a small one per pupil.
  let markTotal = 0;
  let markCount = 0;
  let lastSetAt: string | null = null;

  for (const hw of homework) {
    if (!lastSetAt || hw.createdAt > lastSetAt) lastSetAt = hw.createdAt;
    const pastDue = !!hw.dueDate && hw.dueDate < today;
    if (hw.kind === "learn") {
      const results = learnResults(asLearn(hw), pupils, stars);
      setFor += results.setFor;
      done += results.done;
      if (pastDue) overdue += results.rows.filter((r) => r.status === "not_started").length;
      continue;
    }
    const results = homeworkResults(hw, pupils, attempts);
    setFor += results.setFor;
    done += results.handedIn;
    if (pastDue) overdue += results.rows.filter((r) => r.status === "not_started").length;
    for (const row of results.rows) {
      if (row.first) {
        markTotal += row.first.percent;
        markCount += 1;
      }
    }
  }

  return {
    pupils: pupils.length,
    homeworkSet: homework.length,
    completion: setFor ? Math.round((done / setFor) * 100) : null,
    average: markCount ? Math.round(markTotal / markCount) : null,
    overdue,
    lastSetAt,
  };
}

/** Several classes' figures together, for a teacher or the whole school. Averages are weighted by pupils. */
export function combineStats(list: ClassStats[]): Omit<ClassStats, "lastSetAt"> {
  const pupils = list.reduce((n, s) => n + s.pupils, 0);
  const withCompletion = list.filter((s) => s.completion !== null && s.pupils > 0);
  const withAverage = list.filter((s) => s.average !== null && s.pupils > 0);
  const weighted = (items: ClassStats[], pick: (s: ClassStats) => number) => {
    const weight = items.reduce((n, s) => n + s.pupils, 0);
    return weight ? Math.round(items.reduce((n, s) => n + pick(s) * s.pupils, 0) / weight) : null;
  };
  return {
    pupils,
    homeworkSet: list.reduce((n, s) => n + s.homeworkSet, 0),
    completion: weighted(withCompletion, (s) => s.completion ?? 0),
    average: weighted(withAverage, (s) => s.average ?? 0),
    overdue: list.reduce((n, s) => n + s.overdue, 0),
  };
}

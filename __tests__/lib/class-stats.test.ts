/**
 * @jest-environment node
 */
import { classStats, combineStats } from "@/lib/homework/class-stats";
import type { Attempt, Homework, Pupil } from "@/lib/homework/summary";
import { ks2SkillKey } from "@/lib/ks2";

const pupils: Pupil[] = [
  { id: "a", name: "Amara" },
  { id: "b", name: "Ben" },
  { id: "c", name: "Chloe" },
];

const hw = (id: string, dueDate: string | null, questions = 4, extra: Partial<Homework> = {}): Homework => ({
  id,
  title: id,
  topicName: "Fractions",
  dueDate,
  createdAt: `2026-12-0${id === "h1" ? 1 : 3}T09:00:00Z`,
  pupilIds: null,
  questions: Array.from({ length: questions }, (_, i) => ({ id: `${id}q${i}`, question: "?", answer: "1" })),
  ...extra,
});

const attempt = (homeworkId: string, pupilId: string, score: number, total: number, no = 1): Attempt => ({
  id: `${homeworkId}-${pupilId}-${no}`,
  homeworkId,
  pupilId,
  attemptNo: no,
  answers: [],
  score,
  total,
  submittedAt: "2026-12-02T10:00:00Z",
});

describe("a class at a glance", () => {
  it("counts what came in, the average first mark, and what is overdue", () => {
    const homework = [hw("h1", "2026-12-05"), hw("h2", "2026-12-20")];
    const attempts = [
      attempt("h1", "a", 4, 4),
      attempt("h1", "b", 2, 4),
      // A second go does not change the mark counted: the first one is.
      attempt("h1", "b", 4, 4, 2),
      attempt("h2", "a", 3, 4),
    ];
    const stats = classStats(homework, pupils, attempts, {}, "2026-12-07");
    expect(stats).toEqual({
      pupils: 3,
      homeworkSet: 2,
      // 3 of 6 pupil-pieces handed in.
      completion: 50,
      // First marks: 100%, 50%, 75%.
      average: 75,
      // Chloe has not done h1, which was due on the 5th. h2 is not due yet.
      overdue: 1,
      lastSetAt: "2026-12-03T09:00:00Z",
    });
  });

  it("counts homework set for some pupils only against those pupils", () => {
    const stats = classStats([hw("h1", null, 4, { pupilIds: ["a"] })], pupils, [attempt("h1", "a", 2, 4)], {}, "2026-12-07");
    expect(stats.completion).toBe(100);
    expect(stats.average).toBe(50);
  });

  it("says nothing it does not know: no homework, no figures", () => {
    expect(classStats([], pupils, [], {}, "2026-12-07")).toEqual({ pupils: 3, homeworkSet: 0, completion: null, average: null, overdue: 0, lastSetAt: null });
  });

  it("counts a skill to learn as done when its stars are earned", () => {
    const learn = hw("h1", "2026-12-05", 0, { kind: "learn", skills: ["Adding fractions"] });
    const stars = { a: { [ks2SkillKey("Fractions", "Adding fractions")]: "2026-12-02T10:00:00Z" } };
    const stats = classStats([learn], pupils, [], stars, "2026-12-07");
    expect(stats.homeworkSet).toBe(1);
    expect(stats.average).toBeNull();
    expect(stats.overdue).toBe(2);
  });
});

describe("several classes together", () => {
  it("adds counts and weights the percentages by pupils", () => {
    const big = { pupils: 30, homeworkSet: 4, completion: 80, average: 70, overdue: 5, lastSetAt: null };
    const small = { pupils: 10, homeworkSet: 2, completion: 40, average: 50, overdue: 3, lastSetAt: null };
    const empty = { pupils: 0, homeworkSet: 0, completion: null, average: null, overdue: 0, lastSetAt: null };
    expect(combineStats([big, small, empty])).toEqual({ pupils: 40, homeworkSet: 6, completion: 70, average: 65, overdue: 8 });
    expect(combineStats([])).toEqual({ pupils: 0, homeworkSet: 0, completion: null, average: null, overdue: 0 });
  });
});

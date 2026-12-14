import { buildStudyPlan, nextNewTopic, streakOf, ukDay, workingGradeOf } from "@/lib/study-plan";
import { topicsInGrade } from "@/lib/grade-topics";
import type { LearningEvent } from "@/lib/learning-record";

const NOW = new Date("2026-12-12T15:00:00Z");
const daysAgo = (n: number, hour = 12) => new Date(Date.UTC(2026, 11, 12 - n, hour)).toISOString();
const ev = (topicKey: string, correct: boolean, at: string, source: LearningEvent["source"] = "grades"): LearningEvent => ({ topicKey, source, correct, at });
const many = (topicKey: string, pattern: boolean[], at: string) => pattern.map((c) => ev(topicKey, c, at));

describe("today's study plan", () => {
  it("puts the struggling topic first, then refreshers, then one still being learnt, then a new topic", () => {
    const events = [
      ...many("gcse:simultaneous-equations", [false, false, false], daysAgo(1)),
      ...many("gcse:surds", [true, true, true, true, true], daysAgo(10)), // secure, due
      ...many("gcse:pythagoras-theorem", [true, false, true, true], daysAgo(2)), // learning
    ];
    const plan = buildStudyPlan(events, NOW);
    expect(plan.tasks.map((t) => [t.kind, t.topicKey])).toEqual([
      ["help", "gcse:simultaneous-equations"],
      ["review", "gcse:surds"],
      ["practise", "gcse:pythagoras-theorem"],
      ["new", expect.stringMatching(/^gcse:/)],
    ]);
    expect(plan.tasks[0].href).toBe("/grades/simultaneous-equations?set=warm-up");
    expect(plan.tasks.every((t) => !t.complete)).toBe(true);
  });

  it("stays the same all day, and ticks a task off as today's answers come in", () => {
    const base = many("gcse:simultaneous-equations", [false, false, false], daysAgo(1));
    const today = many("gcse:simultaneous-equations", [true, true, true], daysAgo(0, 10));
    const plan = buildStudyPlan([...base, ...today], NOW);
    // Three right today would make it "learning", but the plan was made from yesterday.
    expect(plan.tasks[0]).toMatchObject({ kind: "help", done: 3, target: 3, complete: true });
    expect(plan.answeredToday).toBe(3);
  });

  it("starts someone with no record at the grade test", () => {
    const plan = buildStudyPlan([], NOW);
    expect(plan.tasks).toEqual([expect.objectContaining({ kind: "start", href: "/grade-test", complete: false })]);
    expect(plan.streak).toBe(0);
  });

  it("never gives more than four tasks, or the same topic twice", () => {
    const due = ["surds", "standard-form", "pythagoras-theorem", "bounds"].flatMap((id) => many(`gcse:${id}`, [true, true, true, true, true], daysAgo(20)));
    const plan = buildStudyPlan(due, NOW);
    expect(plan.tasks.length).toBeLessThanOrEqual(4);
    expect(new Set(plan.tasks.map((t) => t.topicKey)).size).toBe(plan.tasks.length);
    expect(plan.tasks.filter((t) => t.kind === "review").length).toBe(2);
  });

  it("names KS2 topics from the catalogue it's given", () => {
    const plan = buildStudyPlan(many("ks2:y5m-fractions", [false, false, false], daysAgo(1)), NOW, new Map([["ks2:y5m-fractions", "Fractions"]]));
    expect(plan.tasks[0]).toMatchObject({ title: "Get unstuck: Fractions", href: "/ks2/topic/y5m-fractions" });
  });
});

describe("the parts of a plan", () => {
  it("counts a streak of days in a row, through yesterday if nothing yet today", () => {
    const events = [ev("gcse:surds", true, daysAgo(1)), ev("gcse:surds", true, daysAgo(2)), ev("gcse:surds", true, daysAgo(4))];
    expect(streakOf(events, ukDay(NOW.getTime()))).toBe(2);
    expect(streakOf([...events, ev("gcse:surds", true, daysAgo(0))], ukDay(NOW.getTime()))).toBe(3);
  });

  it("works out the grade a student works at, and the next topic there they haven't started", () => {
    const grade5 = topicsInGrade(5);
    const events = [...many(`gcse:${grade5[0].id}`, [true, true], daysAgo(1)), ev(`gcse:${topicsInGrade(2)[0].id}`, true, daysAgo(1))];
    expect(workingGradeOf(events)).toBe(5);
    expect(nextNewTopic(5, new Set([`gcse:${grade5[0].id}`]))?.id).toBe(grade5[1].id);
  });
});

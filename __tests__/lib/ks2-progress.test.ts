/**
 * @jest-environment node
 */
import { ks2Progress } from "@/lib/ks2-progress";
import type { SkillData } from "@/lib/skills";

const star = (lastSeen = 1) => ({ attempts: 4, correct: 3, lastSeen, mastered: true });
const tried = (lastSeen = 1) => ({ attempts: 3, correct: 1, lastSeen, mastered: false });

describe("a pupil's own progress", () => {
  it("is empty before they have done anything", () => {
    expect(ks2Progress({})).toEqual({ topics: [], stars: 0, started: 0, next: [] });
  });

  it("counts stars and lists the topics they are in", () => {
    const skills: SkillData = {
      "Fractions — Equivalent fractions": star(),
      "Fractions — Improper fractions to mixed numbers": star(),
      "Statistics — The mean": star(),
    };
    const progress = ks2Progress(skills);
    expect(progress.stars).toBe(3);
    const fractions = progress.topics.find((t) => t.topicId === "y5m-fractions")!;
    expect(fractions.stars).toBe(2);
    expect(fractions.total).toBe(8);
    expect(fractions.skills.find((s) => s.name === "Equivalent fractions")).toEqual({ name: "Equivalent fractions", star: true, started: false });
    // Most stars first.
    expect(progress.topics[0].topicId).toBe("y5m-fractions");
  });

  it("points back to skills started without a star, most recent first, three at most", () => {
    const skills: SkillData = {
      "Fractions — Equivalent fractions": tried(10),
      "Fractions — Fraction of an amount": tried(40),
      "Statistics — The mean": tried(30),
      "Place Value — Powers of 10": tried(20),
      "Fractions — Multiply fractions by integers": star(99),
    };
    const progress = ks2Progress(skills);
    expect(progress.started).toBe(4);
    expect(progress.next.map((n) => n.skill)).toEqual(["Fraction of an amount", "The mean", "Powers of 10"]);
    expect(progress.next[0].topicId).toMatch(/fractions/);
  });

  it("does not count practice as a star, however much of it", () => {
    const progress = ks2Progress({ "Fractions — Equivalent fractions": { attempts: 30, correct: 30, lastSeen: 1, mastered: false } });
    expect(progress.stars).toBe(0);
    expect(progress.started).toBe(1);
  });

  it("counts once a skill that Year 5 and Year 6 share", () => {
    // "Fractions — Add and subtract fractions" is in both years' Fractions topics.
    const progress = ks2Progress({ "Fractions — Add and subtract fractions": star() });
    expect(progress.stars).toBe(1);
    expect(progress.topics.filter((t) => t.topicName === "Fractions").length).toBeGreaterThanOrEqual(1);
  });

  it("ignores a record for a skill that is not in the curriculum", () => {
    expect(ks2Progress({ "Quadratics — Factorising": star() })).toEqual({ topics: [], stars: 0, started: 0, next: [] });
  });
});

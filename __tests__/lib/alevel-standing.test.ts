import { ALEVEL_TOPICS } from "@/lib/alevel/syllabus";
import { GRADE_TOPICS, YEAR_GRADES, gradeName, gradeOfTopic } from "@/lib/alevel/grades";
import {
  alevelStanding,
  mergeStandings,
  standingsFromProgress,
  standingsFromRecord,
  type TopicStanding,
} from "@/lib/alevel/standing";

const secure: TopicStanding = { state: "secure", attempts: 6, accuracy: 1 };
const states = (entries: Array<[string, TopicStanding]>) => new Map(entries);

describe("where an A-level student stands", () => {
  it("has no grade and starts with the first E topics before any answers", () => {
    const s = alevelStanding(new Map());
    expect(s.started).toBe(false);
    expect(s.grade).toBeNull();
    expect(s.target).toBe("E");
    expect(s.topicsTotal).toBe(ALEVEL_TOPICS.length);
    expect(s.next.map((n) => n.reason)).toEqual(["new", "new", "new"]);
    expect(s.next.every((n) => n.grade === "E")).toBe(true);
  });

  it("is working at a grade when two thirds of it, and of every grade below, are secure", () => {
    const e = GRADE_TOPICS.E.slice(0, 4); // 4 of 6
    const d = GRADE_TOPICS.D.slice(0, 4); // 4 of 6
    let s = alevelStanding(states([...e, ...d].map((id) => [id, secure])));
    expect(s.grade).toBe("D");
    expect(s.target).toBe("C");
    expect(s.topicsSecure).toBe(8);

    // D's topics without E's are not a D.
    s = alevelStanding(states(GRADE_TOPICS.D.map((id) => [id, secure])));
    expect(s.grade).toBeNull();
    expect(s.target).toBe("E");
  });

  it("puts struggling topics first, then refreshers, then what was started, then new topics up to the target", () => {
    const s = alevelStanding(
      states([
        ["circles", { state: "learning", attempts: 2, accuracy: 0.5 }],
        ["integration-y13", { state: "struggling", attempts: 4, accuracy: 0.25 }],
        ["quadratics", { state: "review", attempts: 8, accuracy: 0.9 }],
      ]),
    );
    expect(s.next.map((n) => [n.topic.id, n.reason])).toEqual([
      ["integration-y13", "fix"],
      ["quadratics", "review"],
      // Target is E, so the next is the first E topic not yet secure, before C's "circles".
      ["indices-surds", "new"],
    ]);
  });

  it("finishes the gaps below the target before new topics of the target", () => {
    const e = GRADE_TOPICS.E.slice(0, 4);
    const s = alevelStanding(states(e.map((id) => [id, secure])));
    expect(s.grade).toBe("E");
    // The two E topics left, in teaching order, then the first D topic.
    expect(s.next.slice(0, 2).map((n) => n.topic.id).sort()).toEqual(GRADE_TOPICS.E.slice(4).sort());
    expect(s.next.map((n) => n.grade)).toEqual(["E", "E", "D"]);
    expect(s.next.every((n) => n.reason === "new")).toBe(true);
  });

  it("judges this browser's practice by the learning record's lines", () => {
    const ids = { quadratics: ["q1", "q2", "q3", "q4", "q5", "q6"], circles: ["c1", "c2", "c3"], radians: ["r1"] };
    const local = standingsFromProgress({ tried: ["q1", "q2", "q3", "q4", "q5", "c1", "c2", "c3"], right: ["q1", "q2", "q3", "q4", "q5", "c1"] }, ids);
    expect(local.get("quadratics")?.state).toBe("secure");
    expect(local.get("circles")?.state).toBe("struggling");
    expect(local.has("radians")).toBe(false);

    const record = standingsFromRecord([
      { topicKey: "alevel:circles", status: "learning", attempts: 9, recentAccuracy: 0.6 },
      { topicKey: "gcse:fractions", status: "secure", attempts: 9, recentAccuracy: 1 },
    ]);
    expect([...record.keys()]).toEqual(["circles"]);
    const merged = mergeStandings(record, local);
    expect(merged.get("circles")?.state).toBe("learning");
    expect(merged.get("quadratics")?.state).toBe("secure");
  });
});

describe("each year on its own grade scale", () => {
  const year12 = ALEVEL_TOPICS.filter((t) => t.year === 12);
  const year13 = ALEVEL_TOPICS.filter((t) => t.year === 13);

  it("grades Year 12 on the AS scale, E to A, and Year 13 from B to A*", () => {
    for (const t of ALEVEL_TOPICS) expect([t.id, YEAR_GRADES[t.year].includes(gradeOfTopic(t.id)!)]).toEqual([t.id, true]);
    expect(YEAR_GRADES[12].every((g) => year12.some((t) => gradeOfTopic(t.id) === g))).toBe(true);
    expect(YEAR_GRADES[13].every((g) => year13.some((t) => gradeOfTopic(t.id) === g))).toBe(true);
    expect(gradeName("A", 12)).toBe("AS grade A");
    expect(gradeName("A", 13)).toBe("Grade A");
  });

  it("reaches an AS grade A in Year 12 with every Year 12 topic secure", () => {
    const s = alevelStanding(states(year12.map((t) => [t.id, secure])), year12);
    expect(s.bands.map((b) => b.grade)).toEqual(["E", "D", "C", "B", "A"]);
    expect([s.grade, s.target]).toEqual(["A", null]);
  });

  it("starts Year 13 at B", () => {
    const s = alevelStanding(new Map(), year13);
    expect(s.bands.map((b) => b.grade)).toEqual(["B", "A", "A*"]);
    expect(s.target).toBe("B");
  });
});

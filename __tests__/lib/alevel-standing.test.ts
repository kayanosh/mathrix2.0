import { ALEVEL_TOPICS } from "@/lib/alevel/syllabus";
import { GRADE_TOPICS } from "@/lib/alevel/grades";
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
    const d = GRADE_TOPICS.D.slice(0, 6); // 6 of 8
    let s = alevelStanding(states([...e, ...d].map((id) => [id, secure])));
    expect(s.grade).toBe("D");
    expect(s.target).toBe("C");
    expect(s.topicsSecure).toBe(10);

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

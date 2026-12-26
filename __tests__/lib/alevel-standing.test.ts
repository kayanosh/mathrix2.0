import { ALEVEL_TOPICS } from "@/lib/alevel/syllabus";
import { STUDY_ORDER } from "@/lib/alevel/grades";
import { bandFromHash, bandHash, bandName, bandOf, topicBands, YEAR_BANDS, type TopicLevels } from "@/lib/alevel/bands";
import LEVELS from "@/lib/alevel/question-levels.json";
import { levelOf, levelsByTopic } from "@/lib/alevel/question-levels";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { summariseRecord, type LearningEvent } from "@/lib/learning-record";
import {
  alevelStanding,
  mergeProgress,
  mergeStandings,
  standingsFromProgress,
  standingsFromRecord,
  type TopicStanding,
} from "@/lib/alevel/standing";

const LEVEL_IDS = levelsByTopic(ALEVEL_QUESTIONS);
const NONE = { right: [], tried: [] };
const did = (right: string[], wrong: string[] = []) => ({ right, tried: [...right, ...wrong] });
/** The first n questions at a level, for each of these topics. */
const firstOf = (topics: string[], level: number, n: number) => topics.flatMap((t) => LEVEL_IDS[t][level - 1].slice(0, n));
const secure: TopicStanding = { state: "secure", attempts: 6, accuracy: 1 };

describe("question levels", () => {
  it("are set for every question, and for nothing else", () => {
    expect(ALEVEL_QUESTIONS.filter((q) => !q.level).map((q) => q.id)).toEqual([]);
    const ids = new Set(ALEVEL_QUESTIONS.map((q) => q.id));
    expect(Object.keys(LEVELS).filter((id) => !ids.has(id))).toEqual([]);
    expect(Object.values(LEVELS).every((l) => [1, 2, 3, 4].includes(l))).toBe(true);
  });

  it("give every topic enough questions a student can practise to meet every band", () => {
    const visible = levelsByTopic(ALEVEL_QUESTIONS.filter((q) => !q.examOnly));
    const short = ALEVEL_TOPICS.flatMap((t) =>
      YEAR_BANDS[t.year].flatMap((band) => {
        const n = visible[t.id].filter((_, i) => i + 1 >= band.levels[0]).flat().length;
        return n < band.need ? [`${t.id} ${band.name}: ${n}`] : [];
      }),
    );
    expect(short).toEqual([]);
  });
});

describe("grade bands", () => {
  it("are E–D, C–B and A at AS, with no A*, and go up to A–A* on the A level", () => {
    expect(YEAR_BANDS[12].map((b) => b.name)).toEqual(["E–D", "C–B", "A"]);
    expect(YEAR_BANDS[13].map((b) => b.name)).toEqual(["E–D", "C–B", "B–A", "A–A*"]);
    expect(bandOf(12, 4).name).toBe("A");
    expect(bandOf(13, 4).name).toBe("A–A*");
    expect(bandName(YEAR_BANDS[12][1], 12)).toBe("AS grade C–B");
    expect(bandName(YEAR_BANDS[13][1], 13)).toBe("Grade C–B");
  });

  it("have a link that says which year it's for", () => {
    for (const year of [12, 13] as const) for (const band of YEAR_BANDS[year]) expect(bandFromHash(bandHash(band, year))).toEqual({ year, band });
    expect(bandFromHash("grade-b")).toBeNull();
    expect(bandFromHash("as-a-star")).toBeNull();
  });

  const levels: TopicLevels = [
    ["w1", "w2", "w3", "w4", "w5", "w6"],
    ["p1", "p2", "p3", "p4", "p5", "p6", "p7"],
    ["e1", "e2", "e3", "e4", "e5"],
    ["c1", "c2"],
  ];
  const met = (right: string[], wrong: string[] = [], year: 12 | 13 = 13) => topicBands(year, levels, did(right, wrong)).filter((b) => b.met).map((b) => b.band.name);

  it("are met by the questions at that level: warm-ups never show more than E–D", () => {
    expect(met(levels[0])).toEqual(["E–D"]);
    expect(met(levels[1])).toEqual(["E–D", "C–B"]); // harder ones show the easier skill too
    expect(met(levels[2])).toEqual(["E–D", "C–B", "B–A"]);
    expect(met(["p1", "p2", "p3", "p4"])).toEqual([]); // only four
    expect(met(levels.flat(), [], 12)).toEqual(["E–D", "C–B", "A"]);
  });

  it("need the target share right, and a wrong answer counts only against its own band", () => {
    expect(met(["p1", "p2", "p3", "p4", "p5"], ["p6"])).toEqual(["E–D", "C–B"]); // 5 of 6
    expect(met(["p1", "p2", "p3", "p4", "p5"], ["p6", "p7"])).toEqual(["E–D"]); // 5 of 7
    expect(met(["p1", "p2", "p3", "p4", "p5"], ["e1", "e2", "c1", "c2"])).toEqual(["E–D", "C–B"]);
  });

  it("ask for two of the hardest questions at the top, and never lower a grade for a wrong one", () => {
    expect(met(["c1"])).toEqual([]);
    expect(met(["c1", "c2"])).toEqual(["A–A*"]); // the overall band still needs every one below it
    expect(met([...levels[2], "c1"], ["c2"])).toEqual(["E–D", "C–B", "B–A"]);
  });
});

describe("where an A-level student stands", () => {
  const y12 = STUDY_ORDER[12];
  const y13 = STUDY_ORDER[13];

  it("has every topic once in its year's study order", () => {
    for (const year of [12, 13] as const) expect([...STUDY_ORDER[year]].sort()).toEqual(ALEVEL_TOPICS.filter((t) => t.year === year).map((t) => t.id).sort());
  });

  it("has no grade and starts with the first topics before any answers", () => {
    const s = alevelStanding(12, new Map(), LEVEL_IDS, NONE);
    expect(s.started).toBe(false);
    expect(s.at).toBeNull();
    expect(s.target?.name).toBe("E–D");
    expect(s.topicsTotal).toBe(26);
    expect(s.next.map((n) => [n.topic.id, n.band.name, n.reason])).toEqual(y12.slice(0, 3).map((id) => [id, "E–D", "new"]));
  });

  it("never calls five warm-ups a topic grade A*, or secure", () => {
    const progress = did(firstOf(y13, 1, 5));
    const states = standingsFromProgress(progress, LEVEL_IDS);
    const s = alevelStanding(13, states, LEVEL_IDS, progress);
    expect(s.at?.name).toBe("E–D");
    expect(s.target?.name).toBe("C–B");
    expect(s.topicsSecure).toBe(0);
    expect(s.next).toHaveLength(3);
    expect(s.next.every((n) => ["E–D", "C–B"].includes(n.band.name) && n.reason === "continue")).toBe(true);
  });

  it("is working at a band when two thirds of the year's topics meet it, and the bands below", () => {
    const enough = y12.slice(0, 18); // of 26
    expect(alevelStanding(12, new Map(), LEVEL_IDS, did(firstOf(enough.slice(1), 2, 5))).at).toBeNull();
    expect(alevelStanding(12, new Map(), LEVEL_IDS, did(firstOf(enough, 2, 5))).at?.name).toBe("C–B");
    // Enough top questions for the top band alone (2 a topic) are not an A*: the bands below need 5.
    expect(alevelStanding(13, new Map(), LEVEL_IDS, did(firstOf(y13, 4, 2))).at).toBeNull();
    // Five or more a topic are, as a harder question right shows the easier skill too.
    expect(alevelStanding(13, new Map(), LEVEL_IDS, did(firstOf(y13, 4, 5))).at?.name).toBe("A–A*");
  });

  it("always has something to study next until every band is met on every topic", () => {
    const all = did(ALEVEL_QUESTIONS.map((q) => q.id));
    expect(alevelStanding(13, standingsFromProgress(all, LEVEL_IDS), LEVEL_IDS, all).next).toEqual([]);
    const notTop = did(ALEVEL_QUESTIONS.filter((q) => q.level !== 4).map((q) => q.id));
    const s = alevelStanding(13, standingsFromProgress(notTop, LEVEL_IDS), LEVEL_IDS, notTop);
    expect(s.at?.name).toBe("B–A");
    expect(s.next.every((n) => n.band.name === "A–A*")).toBe(true);
    expect(s.next).toHaveLength(3);
  });

  it("puts struggling topics first, then refreshers, then the lowest band not met", () => {
    const progress = did(firstOf(["quadratics"], 1, 5));
    const s = alevelStanding(
      12,
      new Map<string, TopicStanding>([
        ["quadratics", { state: "learning", attempts: 5, accuracy: 1 }],
        ["circles", { state: "learning", attempts: 2, accuracy: 0.5 }],
        ["proof-y12", { state: "struggling", attempts: 4, accuracy: 0.25 }],
        ["vectors-2d", { state: "review", attempts: 8, accuracy: 0.9 }],
      ]),
      LEVEL_IDS,
      progress,
      5,
    );
    expect(s.next.map((n) => [n.topic.id, n.reason, n.band.name])).toEqual([
      ["proof-y12", "fix", "E–D"],
      ["vectors-2d", "review", "E–D"],
      ["circles", "continue", "E–D"], // started, before new ones
      ["indices-surds", "new", "E–D"],
      ["straight-lines", "new", "E–D"], // quadratics has met E–D, so waits
    ]);
  });

  it("keeps the two years apart", () => {
    const progress = did(firstOf(y12, 2, 6));
    const states = standingsFromProgress(progress, LEVEL_IDS);
    expect(alevelStanding(12, states, LEVEL_IDS, progress).at?.name).toBe("C–B");
    const s = alevelStanding(13, states, LEVEL_IDS, progress);
    expect([s.started, s.at, s.topicsTotal]).toEqual([false, null, 21]);
  });

  it("uses the learning record where it knows a topic, and both places' questions for the bands", () => {
    const local = standingsFromProgress(did(firstOf(["quadratics"], 2, 5)), LEVEL_IDS);
    expect(local.get("quadratics")?.state).toBe("secure");
    expect(local.has("radians")).toBe(false);
    const record = standingsFromRecord([
      { topicKey: "alevel:circles", status: "learning", attempts: 9, recentAccuracy: 0.6 },
      { topicKey: "gcse:fractions", status: "secure", attempts: 9, recentAccuracy: 1 },
    ]);
    expect([...record.keys()]).toEqual(["circles"]);
    const merged = mergeStandings(record, new Map([...local, ["circles", secure]]));
    expect([merged.get("circles")?.state, merged.get("quadratics")?.state]).toEqual(["learning", "secure"]);
    expect(mergeProgress(did(["a"], ["b"]), did(["b"], ["c"]))).toEqual({ right: ["a", "b"], tried: ["a", "b", "c"] });
  });
});

describe("the learning record on an A-level topic", () => {
  const now = new Date(Date.UTC(2026, 11, 26, 12));
  const ev = (ref: string, correct: boolean, minute: number): LearningEvent => ({ topicKey: "alevel:quadratics", source: "alevel_practice", correct, questionRef: ref, at: new Date(Date.UTC(2026, 11, 26, 9, minute)).toISOString() });
  const status = (events: LearningEvent[]) => summariseRecord(events, now, levelOf)[0].status;

  it("doesn't count one question five times", () => {
    const id = LEVEL_IDS.quadratics[1][0];
    expect(status([1, 2, 3, 4, 5].map((m) => ev(id, true, m)))).toBe("learning");
  });
  it("is secure from standard questions, not from warm-ups alone", () => {
    expect(status(LEVEL_IDS.quadratics[0].slice(0, 5).map((id, m) => ev(id, true, m)))).toBe("learning");
    expect(status(LEVEL_IDS.quadratics[1].slice(0, 5).map((id, m) => ev(id, true, m)))).toBe("secure");
  });
  it("judges a question by its latest answer", () => {
    const ids = LEVEL_IDS.quadratics[1].slice(0, 5);
    expect(status([...ids.map((id, m) => ev(id, false, m)), ...ids.map((id, m) => ev(id, true, 10 + m))])).toBe("secure");
  });
});

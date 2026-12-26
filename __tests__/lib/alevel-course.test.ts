/**
 * The course around the questions: the frozen mocks, the Challenge set, levels,
 * lesson checks, objectives and the diagnostics.
 */
import KEPT from "@/lib/alevel/mock-papers.generated.json";
import { markALevelAnswer } from "@/lib/alevel/answer";
import { solutionAgrees } from "@/lib/alevel/agree";
import { isChallengeRef } from "@/lib/alevel/challenge";
import { FOCUSES, checkInResult, diagnosticQuestions, readyQuestions, type Focus } from "@/lib/alevel/checkin";
import { allMocks, buildMock } from "@/lib/alevel/exams";
import { GCSE_READY } from "@/lib/alevel/gcse-ready";
import { lessonCheck, lessonStatus } from "@/lib/alevel/lesson-check";
import { levelAdvice, levelStanding } from "@/lib/alevel/mastery";
import { yearOfPaper } from "@/lib/alevel/my-year";
import { OBJECTIVES } from "@/lib/alevel/objectives";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { revisionSections } from "@/lib/alevel/revision";
import { ALEVEL_TOPICS, alevelTopicById } from "@/lib/alevel/syllabus";
import { gradeTopicById } from "@/lib/grade-topics";
import { summariseRecord, type LearningEvent } from "@/lib/learning-record";

const kept = KEPT as Record<string, string[][]>;

describe("the mock papers", () => {
  it("are all kept, so a printed paper is still the same one when it's marked online", () => {
    expect(Object.keys(kept).sort()).toEqual(allMocks().map((m) => `${m.board}/${m.paper}/${m.version}`).sort());
    for (const m of allMocks()) {
      const built = buildMock(m.board, m.paper, m.version, ALEVEL_QUESTIONS)!.built!;
      expect(built.sections.map((s) => s.questions.map((q) => q.id))).toEqual(kept[`${m.board}/${m.paper}/${m.version}`]);
    }
  });

  it("have exactly the marks they say, and no question twice", () => {
    for (const m of allMocks()) {
      const built = buildMock(m.board, m.paper, m.version, ALEVEL_QUESTIONS)!.built!;
      const ids = built.sections.flatMap((s) => s.questions.map((q) => q.id));
      expect([m.board, m.paper, m.version, built.totalMarks]).toEqual([m.board, m.paper, m.version, m.marks]);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.some(isChallengeRef)).toBe(false);
    }
  });

  it("include Edexcel's two AS papers, on AS content, in its marks and times", () => {
    const pure = buildMock("edexcel-as", "1", 1, ALEVEL_QUESTIONS)!.built!;
    const applied = buildMock("edexcel-as", "2", 1, ALEVEL_QUESTIONS)!.built!;
    expect([pure.totalMarks, pure.minutes, applied.totalMarks, applied.minutes]).toEqual([100, 120, 60, 75]);
    expect(applied.sections.map((s) => s.questions.reduce((n, q) => n + q.marks, 0))).toEqual([30, 30]);
    for (const p of [pure, applied]) for (const q of p.sections.flatMap((s) => s.questions)) expect(alevelTopicById(q.topic)!.year).toBe(12);
    expect(buildMock("edexcel-as", "3", 1, ALEVEL_QUESTIONS)?.built).toBeNull();
    expect(yearOfPaper("/a-level/mock/edexcel-as/1?v=2", () => null)).toBe(12);
  });
});

describe("Challenge questions", () => {
  const challenge = ALEVEL_QUESTIONS.filter((q) => q.set === "challenge");
  const at = (i: number) => new Date(Date.UTC(2026, 11, 25, 9, i)).toISOString();
  const ev = (ref: string, correct: boolean, i: number): LearningEvent => ({ topicKey: "alevel:circles", source: "alevel_practice", correct, questionRef: ref, at: at(i) });

  it("are told apart by their id, as the learning record keeps nothing else", () => {
    for (const q of ALEVEL_QUESTIONS) expect([q.id, isChallengeRef(q.id)]).toEqual([q.id, q.set === "challenge"]);
  });

  it("are at least two for every topic, one of them joining topics, never using a later year's", () => {
    for (const t of ALEVEL_TOPICS) {
      const mine = challenge.filter((q) => q.topic === t.id);
      expect([t.id, mine.length >= 2]).toEqual([t.id, true]);
      expect([t.id, mine.some((q) => q.alsoTopics?.length)]).toEqual([t.id, true]);
      for (const q of mine) {
        expect(q.marks).toBeGreaterThanOrEqual(6);
        for (const id of q.alsoTopics ?? []) {
          const other = alevelTopicById(id);
          expect([q.id, id, !!other && other.id !== t.id]).toEqual([q.id, id, true]);
          if (t.year === 12) expect([q.id, other!.year]).toEqual([q.id, 12]);
        }
      }
    }
  });

  it("leave no Year 13 topic short of A–A* questions to practise", () => {
    const short = ALEVEL_TOPICS.filter((t) => t.year === 13).flatMap((t) => {
      const n = ALEVEL_QUESTIONS.filter((q) => q.topic === t.id && q.level === 4 && !q.examOnly).length;
      return n < (t.id === "proof-y13" ? 4 : 6) ? [`${t.id}: ${n}`] : [];
    });
    expect(short).toEqual([]);
  });

  it("never count against a topic", () => {
    const secure = [1, 2, 3, 4, 5].map((n) => ev(`circles-w${n}`, true, n));
    const after = [...secure, ...[1, 2, 3].map((n) => ev(`circles-c${n}`, false, 10 + n))];
    const now = new Date(Date.UTC(2026, 11, 25, 12));
    expect(summariseRecord(after, now)).toEqual(summariseRecord(secure, now));
    expect(summariseRecord(after, now)[0].status).toBe("secure");
  });
});

describe("levels", () => {
  const ids = ["a-w1", "a-w2", "a-w3", "a-w4", "a-w5", "a-w6"];
  it("are met at 70, 75 and 70 per cent of at least five answers", () => {
    const four = { right: ids.slice(0, 4), tried: ids.slice(0, 5) }; // 80%
    expect(levelStanding("warm-up", ids, four).met).toBe(true);
    const more = { right: ids.slice(0, 4), tried: ids }; // 67%
    expect(levelStanding("warm-up", ids, more).met).toBe(false);
    expect(levelStanding("practice", ids, { right: ids.slice(0, 3), tried: ids.slice(0, 4) }).met).toBe(false); // 75%, but only four
    expect(levelAdvice("practice", levelStanding("practice", ids, more))).toContain("75%");
  });
  it("count Challenge as done once each has been tried", () => {
    expect(levelStanding("challenge", ["a-c1", "a-c2"], { right: [], tried: ["a-c1", "a-c2"] }).met).toBe(true);
    expect(levelStanding("challenge", ["a-c1", "a-c2"], { right: ["a-c1"], tried: ["a-c1"] }).met).toBe(false);
  });
});

describe("a topic's lesson", () => {
  const shown = (id: string) => new Set(revisionSections(id).flatMap((s) => s.examples.map((e) => e.question.id)));
  it("ends in three questions it hasn't already worked through", () => {
    for (const t of ALEVEL_TOPICS) {
      const used = shown(t.id);
      const check = lessonCheck(ALEVEL_QUESTIONS, t.id, used);
      expect([t.id, check.length]).toEqual([t.id, 3]);
      expect(check.some((q) => used.has(q.id) || q.examOnly || q.topic !== t.id)).toBe(false);
    }
  });
  it("is started by any answer on the topic, and finished by the check", () => {
    const check = ["circles-w3", "circles-w4", "circles-p1"];
    expect(lessonStatus("circles", check, { right: [], tried: ["quadratics-w1"] })).toBe("new");
    expect(lessonStatus("circles", check, { right: [], tried: ["circles-e2"] })).toBe("started");
    expect(lessonStatus("circles", check, { right: check, tried: check })).toBe("finished");
  });
  it("has objectives for every topic", () => {
    expect(Object.keys(OBJECTIVES).sort()).toEqual(ALEVEL_TOPICS.map((t) => t.id).sort());
    for (const list of Object.values(OBJECTIVES)) expect(list.length).toBeGreaterThanOrEqual(2);
  });
});

describe("the diagnostics", () => {
  it.each(Object.keys(FOCUSES) as Focus[])("ask typed questions on every %s topic of a year", (focus) => {
    for (const year of [12, 13] as const) {
      const items = diagnosticQuestions(ALEVEL_QUESTIONS, focus, year);
      const topics = ALEVEL_TOPICS.filter((t) => t.year === year && t.strand === FOCUSES[focus]).map((t) => t.id);
      expect([...new Set(items.map((i) => i.topic.id))]).toEqual(topics);
      expect(items.length).toBeGreaterThanOrEqual(12);
      expect(items.length).toBeLessThanOrEqual(18);
      expect(items.some((i) => i.question.accept.kind === "self")).toBe(false);
    }
  });

  it("send a student to a topic when any of its questions was wrong", () => {
    const items = diagnosticQuestions(ALEVEL_QUESTIONS, "statistics", 12);
    const right = new Set(items.map((i) => i.question.id));
    right.delete(items[0].question.id);
    const result = checkInResult(items, right);
    expect(result.score).toBe(items.length - 1);
    expect(result.startWith.map((t) => t.id)).toEqual([items[0].topic.id]);
  });

  it("check the GCSE work with real GCSE topics to go back to, and answers that mark right", () => {
    expect(readyQuestions()).toHaveLength(GCSE_READY.length);
    for (const q of GCSE_READY) {
      expect([q.id, !!gradeTopicById(q.topic)]).toEqual([q.id, true]);
      const typed = { "gcse-ready-13": "6.88", "gcse-ready-10": "3", "gcse-ready-14": "7", "gcse-ready-6": "(3, 3.5)", "gcse-ready-16": "2/15" }[q.id] ?? q.answer.replace(/\$/g, "");
      expect([q.id, markALevelAnswer(typed, q.accept) || solutionAgrees(typed, q.accept)]).toEqual([q.id, true]);
      expect(markALevelAnswer("12345", q.accept)).toBe(false);
    }
  });
});

import { estimateGrade, boundaryShares, BOUNDARIES } from "@/lib/alevel/boundaries";
import { markPaper, markQuestion, maxSelfMarks, shorten } from "@/lib/alevel/exam-marking";
import { cleanAttempt, mergeAttempts } from "@/lib/alevel/exam-attempts";
import { onlineTopicExam, buildMock, ONLINE_TOPIC_MARKS } from "@/lib/alevel/exams";
import { ALEVEL_QUESTIONS, alevelQuestionById } from "@/lib/alevel/questions";
import { ALEVEL_TOPICS, alevelTopicById } from "@/lib/alevel/syllabus";
import type { ALevelPaper } from "@/lib/alevel/exams";

const q = (id: string) => alevelQuestionById(id)!;

describe("grade boundaries", () => {
  it("are the boards' June 2026 numbers, best grade first", () => {
    expect(BOUNDARIES["A-level"].Edexcel).toEqual({ max: 300, grades: [["A*", 254], ["A", 210], ["B", 173], ["C", 136], ["D", 100], ["E", 64]] });
    for (const level of ["A-level", "AS"] as const) {
      for (const b of Object.values(BOUNDARIES[level])) {
        const marks = b!.grades.map(([, m]) => m);
        expect([...marks].sort((x, y) => y - x)).toEqual(marks);
      }
    }
  });

  it("estimate a grade from a share of the marks, and say how far the next one is", () => {
    expect(estimateGrade(254, 300, "A-level", "Edexcel").grade).toBe("A*");
    expect(estimateGrade(253, 300, "A-level", "Edexcel")).toMatchObject({ grade: "A", toNext: { grade: "A*", marks: 1 } });
    expect(estimateGrade(70, 100, "A-level", "Edexcel").grade).toBe("A");
    expect(estimateGrade(10, 100, "A-level", "AQA")).toMatchObject({ grade: "U", toNext: { grade: "E" } });
    // AS has no A*; AQA's AS isn't published here, so the boards' average is used.
    expect(estimateGrade(80, 80, "AS").grade).toBe("A");
    expect(estimateGrade(50, 80, "AS", "AQA").from).toMatch(/average/);
    expect(boundaryShares("AS").map(([g]) => g)).toEqual(["A", "B", "C", "D", "E"]);
  });
});

describe("marking a paper sat online", () => {
  const typed = q("differentiation-y12-w1");

  it("gives every mark to a right answer, and method marks the student gives themself to a wrong one", () => {
    expect(markQuestion(typed, { typed: "12x^2 - 10x" })).toMatchObject({ outcome: "right", marks: typed.marks, needsSelfMark: false });
    expect(markQuestion(typed, { typed: "12x^2" })).toMatchObject({ outcome: "wrong", marks: 0, needsSelfMark: true });
    // At most one fewer than full marks: the answer mark needs the right answer.
    expect(markQuestion(typed, { typed: "12x^2", selfMarks: 99 }).marks).toBe(typed.marks - 1);
    expect(maxSelfMarks(typed)).toBe(typed.marks - 1);
  });

  it("lets a proof be marked up to full marks against the model answer", () => {
    const proof = ALEVEL_QUESTIONS.find((x) => x.accept.kind === "self")!;
    expect(maxSelfMarks(proof)).toBe(proof.marks);
    expect(markQuestion(proof, { typed: "written on paper", selfMarks: proof.marks }).marks).toBe(proof.marks);
  });

  it("adds up a paper, worst topic first, with a grade estimate", () => {
    const a = q("differentiation-y12-w1");
    const b = q("moments-w1");
    const paper: ALevelPaper = { title: "t", kicker: "k", sections: [{ questions: [a, b] }], totalMarks: a.marks + b.marks, minutes: 20, calculator: true };
    const result = markPaper(paper, { [a.id]: { typed: "12x^2 - 10x" }, [b.id]: { typed: "1", selfMarks: 0 } });
    expect(result.score).toBe(a.marks);
    expect(result.total).toBe(a.marks + b.marks);
    expect(result.byTopic[0].topic).toBe("moments");
    expect(result.grade.grade).toMatch(/^(A\*|A|B|C|D|E|U)$/);
  });
});

describe("a question shortened for a list", () => {
  it("never ends inside a piece of maths", () => {
    const long = "A closed cylinder has radius $r$ cm and height $h$ cm, and a volume of $250\\pi$ cm³. Show that its surface area is $A = 2\\pi r^2 + \\dfrac{500\\pi}{r}$, and find the value of $r$ that makes $A$ a minimum.";
    for (let n = 40; n < long.length; n += 7) expect([n, ((shorten(long, n).match(/\$/g) ?? []).length % 2)]).toEqual([n, 0]);
    expect(shorten("short", 160)).toBe("short");
  });
});

describe("online papers", () => {
  it("builds every topic's online exam, near its length, from the topic's own questions", () => {
    for (const t of ALEVEL_TOPICS) {
      const paper = onlineTopicExam(t, ALEVEL_QUESTIONS)!;
      const qs = paper.sections.flatMap((s) => s.questions);
      expect(qs.every((x) => x.topic === t.id)).toBe(true);
      expect(paper.totalMarks).toBe(qs.reduce((n, x) => n + x.marks, 0));
      expect([t.id, paper.totalMarks <= ONLINE_TOPIC_MARKS + 12]).toEqual([t.id, true]);
    }
  });

  it("puts the questions kept for exams first", () => {
    const t = alevelTopicById("moments")!;
    const kept = { ...q("moments-e1"), id: "moments-e99", examOnly: true, marks: 3 };
    const qs = onlineTopicExam(t, [...ALEVEL_QUESTIONS, kept])!.sections[0].questions;
    expect(qs.map((x) => x.id)).toContain("moments-e99");
  });

  it("finds a mock from its address, and refuses one that isn't", () => {
    expect(buildMock("aqa", "1", 2, ALEVEL_QUESTIONS)?.built?.title).toMatch(/AQA/);
    expect(buildMock("year-12", "pure", 9, ALEVEL_QUESTIONS)?.version).toBe(1);
    expect(buildMock("nope", "1", 1, ALEVEL_QUESTIONS)).toBeNull();
  });
});

describe("a finished paper, as kept", () => {
  it("is checked before it is saved", () => {
    const ok = cleanAttempt({ kind: "mock", paper: "/a-level/mock/aqa/1?v=2", title: "AQA Paper 1", score: 60, total: 100, grade: "B", minutesUsed: 110, byTopic: [{ topic: "moments", score: 3, total: 6 }], at: "2026-12-19T10:00:00Z" });
    expect(ok).toMatchObject({ kind: "mock", score: 60, total: 100, byTopic: [{ topic: "moments", score: 3, total: 6 }] });
    expect(cleanAttempt({ kind: "mock", paper: "/elsewhere", score: 1, total: 2 })).toBeNull();
    expect(cleanAttempt({ kind: "topic", paper: "/a-level/exam/moments", score: 5, total: 4 })).toBeNull();
  });

  it("merges this browser's results with the server's, once each", () => {
    const a = { kind: "topic" as const, paper: "/a-level/exam/moments", title: "Moments", score: 5, total: 10, grade: "C", minutesUsed: 20, byTopic: [], at: "2026-12-19T10:00:00.000Z" };
    expect(mergeAttempts([a], [a])).toHaveLength(1);
    expect(mergeAttempts([a], [{ ...a, at: "2026-12-18T10:00:00.000Z" }]).map((x) => x.at.slice(0, 10))).toEqual(["2026-12-18", "2026-12-19"]);
  });
});

import { buildGradeExam, examMinutes, sheetSections, EXAM_MAX_QUESTIONS, EXAM_MIN_QUESTIONS } from "@/lib/grade-exam";
import { topicsInGrade } from "@/lib/grade-topics";
import type { GradeSheet } from "@/lib/grade-sheets";
import type { SheetQuestion } from "@/lib/topic-sheets";

const q = (id: number, difficulty: SheetQuestion["difficulty"], marks = 3): SheetQuestion => ({
  id,
  question: `Question ${id} (${difficulty})`,
  marks,
  difficulty,
  answer: String(id),
  method: [],
  markScheme: [],
});

const sheet = (topicId: string, questions: SheetQuestion[], checked = true): GradeSheet => ({
  topicId,
  topicName: topicId,
  grade: 5,
  questions,
  totalMarks: questions.reduce((n, x) => n + x.marks, 0),
  generatedAt: "2026-12-01T00:00:00Z",
  checked,
  removed: 0,
});

const full = [q(1, "easy", 1), q(2, "easy", 1), q(3, "medium", 2), q(4, "hard", 3), q(5, "exam", 4), q(6, "exam", 5)];

describe("the end of grade exam", () => {
  const topics = topicsInGrade(5);

  it("takes each topic's exam-style question first, then tops up to the minimum, in teaching order", () => {
    const sheets = new Map(topics.map((t) => [t.id, sheet(t.id, full)]));
    const exam = buildGradeExam(5, topics, sheets);
    expect(exam.questions.length).toBe(Math.max(topics.length, Math.min(EXAM_MIN_QUESTIONS, EXAM_MAX_QUESTIONS)));
    // Every topic is in it.
    expect(exam.topics).toEqual(topics.map((t) => t.name));
    // Numbered 1 to n, and each question is labelled with its topic.
    expect(exam.questions.map((x) => x.id)).toEqual(exam.questions.map((_, i) => i + 1));
    expect(exam.questions[0].subtopic).toBe(topics[0].name);
    // Exam-style first: no warm-up questions.
    expect(exam.questions.every((x) => x.difficulty === "exam")).toBe(true);
    expect(exam.totalMarks).toBe(exam.questions.reduce((n, x) => n + x.marks, 0));
    expect(exam.minutes).toBe(examMinutes(exam.totalMarks));
    expect(exam.checked).toBe(true);
  });

  it("uses a topic's hardest question when it has no exam-style one, and never pads with easy ones", () => {
    const easyOnly = new Map([[topics[0].id, sheet(topics[0].id, [q(1, "easy"), q(2, "hard"), q(3, "easy")])]]);
    const exam = buildGradeExam(5, topics.slice(0, 1), easyOnly);
    expect(exam.questions.map((x) => x.difficulty)).toEqual(["hard"]);
  });

  it("lists topics with no questions yet, and says when a sheet wasn't checked", () => {
    const sheets = new Map([[topics[0].id, sheet(topics[0].id, full, false)]]);
    const exam = buildGradeExam(5, topics.slice(0, 3), sheets);
    expect(exam.missing).toEqual([topics[1].name, topics[2].name]);
    expect(exam.checked).toBe(false);
  });

  it("allows about a minute and a quarter a mark, at least half an hour", () => {
    expect([10, 40, 64, 80].map(examMinutes)).toEqual([30, 50, 80, 100]);
  });
});

describe("a topic worksheet", () => {
  it("splits the sheet into Warm-up, Practice and Exam-style, numbered straight through", () => {
    const sections = sheetSections(sheet("x", [q(10, "exam"), q(11, "easy"), q(12, "medium"), q(13, "hard")]));
    expect(sections.map((s) => s.heading)).toEqual(["Warm-up", "Practice", "Exam-style"]);
    expect(sections.flatMap((s) => s.questions.map((x) => x.id))).toEqual([1, 2, 3, 4]);
  });
});

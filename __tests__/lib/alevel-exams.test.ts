import { ALEVEL_QUESTIONS, questionsForTopic } from "@/lib/alevel/questions";
import { BOARD_PAPERS, alevelTopicById } from "@/lib/alevel/syllabus";
import { MOCK_VERSIONS, mockPaper, paperMinutes, topicExam, year12Mock } from "@/lib/alevel/exams";
import { BOARD_SLUGS, type BoardSlug } from "@/lib/alevel/boards";

const ids = (p: { sections: { questions: { id: string }[] }[] }) => p.sections.flatMap((s) => s.questions.map((q) => q.id));

describe("A-level end-of-topic exams", () => {
  it("is the topic's exam-style and practice questions, never a warm-up, timed", () => {
    const topic = alevelTopicById("differentiation-y12")!;
    const exam = topicExam(topic, questionsForTopic(topic.id))!;
    expect(ids(exam).length).toBeGreaterThanOrEqual(6);
    expect(ids(exam).every((id) => /-(p|e)\d+$/.test(id))).toBe(true);
    expect(exam.minutes).toBe(paperMinutes(exam.totalMarks));
  });
});

describe("A-level mock papers", () => {
  it("fills every board's paper close to its marks, in a section per strand, with no question twice", () => {
    for (const slug of Object.keys(BOARD_SLUGS) as BoardSlug[]) {
      for (const spec of BOARD_PAPERS[BOARD_SLUGS[slug]].papers) {
        for (const v of MOCK_VERSIONS) {
          const paper = mockPaper(slug, spec.paper, v, ALEVEL_QUESTIONS)!;
          const label = `${slug} ${spec.paper} v${v}`;
          expect([label, paper.totalMarks <= spec.marks, paper.totalMarks >= spec.marks * 0.85]).toEqual([label, true, true]);
          expect([label, paper.sections.length]).toEqual([label, spec.strands.length]);
          expect([label, new Set(ids(paper)).size]).toEqual([label, ids(paper).length]);
        }
      }
    }
  });

  it("gives the same paper for the same version, and a different one for another", () => {
    expect(ids(mockPaper("aqa", "1", 1, ALEVEL_QUESTIONS)!)).toEqual(ids(mockPaper("aqa", "1", 1, ALEVEL_QUESTIONS)!));
    expect(ids(mockPaper("aqa", "1", 1, ALEVEL_QUESTIONS)!)).not.toEqual(ids(mockPaper("aqa", "1", 2, ALEVEL_QUESTIONS)!));
  });

  it("keeps Year 12 mocks to Year 12 topics", () => {
    for (const kind of ["pure", "applied"] as const) {
      const paper = year12Mock(kind, 1, ALEVEL_QUESTIONS)!;
      expect(paper.totalMarks).toBeGreaterThanOrEqual(68);
      expect(paper.totalMarks).toBeLessThanOrEqual(80);
      for (const id of ids(paper)) expect([id, alevelTopicById(ALEVEL_QUESTIONS.find((q) => q.id === id)!.topic)!.year]).toEqual([id, 12]);
    }
  });
});

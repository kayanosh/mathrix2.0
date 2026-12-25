/**
 * A-level questions laid out as a printable paper with the shared paper
 * components (components/grades/GradePaper.tsx), which take GCSE-shaped
 * questions. The picture stays an A-level one: it's drawn by ALevelDiagram.
 */
import type { SheetQuestion } from "@/lib/topic-sheets";
import { ALEVEL_SETS, type ALevelQuestion } from "@/lib/alevel/question";

const DIFFICULTY = { "warm-up": "easy", practice: "medium", exam: "exam", challenge: "exam" } as const;

export function asPaperQuestion(q: ALevelQuestion, number: number): SheetQuestion & { alevelId: string } {
  return {
    id: number,
    alevelId: q.id,
    question: q.question,
    marks: q.marks,
    difficulty: DIFFICULTY[q.set],
    answer: q.answer,
    method: [],
    markScheme: [],
    subtopic: q.subtopic,
    diagram: q.diagram as SheetQuestion["diagram"],
  };
}

/** A topic's questions as Warm-up, Practice and Exam-style sections, numbered straight through. */
export function worksheetSections(questions: ALevelQuestion[]) {
  let n = 0;
  return ALEVEL_SETS.map((set) => ({
    heading: set.name,
    questions: questions.filter((q) => q.set === set.id).map((q) => asPaperQuestion(q, ++n)),
  })).filter((s) => s.questions.length > 0);
}

/**
 * Question sheets for the "Topics by grade" page: ten questions on one topic,
 * at that topic's grade, written once, checked by a second model and saved,
 * the same way as the syllabus topic sheets (lib/topic-sheets.ts), whose
 * reading and checking this uses.
 *
 * A sheet can only be asked for by the id of a topic in lib/grade-topics.ts,
 * so the number of sheets that can ever be written is the length of that list.
 */
import { DIAGRAM_RULES, wantsDiagram } from "./question-diagram";
import { gradeLabel, gradeTier, type GradeTopic } from "./grade-topics";
import { SHEET_QUESTION_COUNT, type SheetQuestion } from "./topic-sheets";

/** Bump to have every saved grade sheet written again. */
const GRADE_SHEET_VERSION = 1;

export interface GradeSheet {
  topicId: string;
  topicName: string;
  grade: number;
  questions: SheetQuestion[];
  totalMarks: number;
  generatedAt: string;
  /** True when a second model solved every question and agreed with its answer. */
  checked: boolean;
  /** How many questions were removed because the check disagreed. */
  removed: number;
}

export function gradeSheetKey(topic: GradeTopic): string {
  return ["grade-sheet", `v${GRADE_SHEET_VERSION}`, topic.id, ...(topic.rev ? [`r${topic.rev}`] : [])].join(":");
}

export function buildGradeSheetPrompt(topic: GradeTopic): string {
  const tier = gradeTier(topic.grade);
  const paper =
    tier === "foundation" ? "Foundation tier" : tier === "both" ? "Foundation or Higher tier" : "Higher tier";
  const level = topic.grade === 8 ? "grade 8 to 9" : `grade ${topic.grade}`;
  return `You write GCSE Mathematics exam questions for UK students (AQA, Edexcel and OCR style).

Write a question sheet on one topic:
Topic: ${topic.name} (${gradeLabel(topic.grade)}, ${paper})
It covers: ${topic.covers}.
${topic.guide ? `\nHOW TO WRITE THIS TOPIC\n${topic.guide}\n` : ""}
Write exactly ${SHEET_QUESTION_COUNT} questions, in this order: 3 easy, 3 medium, 2 hard, 2 exam-style.
• Easy: one step, a little below ${level}, to warm up.
• Medium: two or three steps, at ${level}.
• Hard: at ${level}, the kind that loses marks in the exam.
• Exam-style: multi-step, in a real context, worth 4 or 5 marks, at ${level}.

RULES FOR THE QUESTIONS
• Every question must be on "${topic.name}" and on the GCSE specification.
• Every question uses a different set-up: never the same question again with new numbers, the same shape with new sizes, or the same context in other words. Between them the questions cover the different kinds of question in what the topic covers (a side and an angle, each shape it names, forwards and backwards). A hard question is harder to think through, not an easy one with bigger numbers.
• Give only what the question needs, and nothing that does not fit the rest of it. Every situation must be one that can really happen.
• Say the form the answer takes when it is not a plain number: "in terms of $\\pi$", "as a surd in its simplest form", "as a fraction". Say how to round when the answer must be rounded, and never ask for rounding when the answer comes out exact. When $x$ comes from solving an equation (angles written as $(x + 20)°$), choose numbers so $x$ is a whole number.
• A picture shows only what the question gives: never a size the question does not give, and the unknown is labelled with the same letter or name the question asks for.
${wantsDiagram(topic.name, topic.covers, topic.strand) ? DIAGRAM_RULES : `• Every question must be complete in words and symbols. There are NO diagrams, so never write "the diagram shows", "in the figure" or "as shown". If a shape, graph or table is needed, describe it fully in words with every value given.`}
• Choose numbers so the working is clean and the answer is exact, unless the question says how to round.
• Plain, short sentences, the way a real exam paper is worded. UK spelling and units.
• For a sequence, say what kind it is ("a linear sequence", "an arithmetic sequence", "a geometric sequence"), as exam papers do, so there is only one right answer.
• Each question is worth 1 to 5 marks.
• Wrap all maths in $...$ (for example $3x + 7 = 25$, $\\frac{3}{4}$, $x^2$). Use double backslashes inside JSON strings.
• The answer must be something a pupil can type: a number, a short expression, coordinates, or a word or two. Ask for one thing per question.

RULES FOR THE MARK SCHEME
• "answer" is the final answer only, exactly as it would be written on the answer line, with units. If the question asks for more than one thing, the answer gives every one, labelled (a), (b) and so on.
• "method" is the full working, one short step per item, so a pupil can follow it. Plain everyday words: "work out" (not calculate), "the number in front" (not the coefficient). Say what you do, then show it.
• Give each answer in its simplest usual form.
• "markScheme" lists each mark as on a real mark scheme: M1 for a method step, A1 for a correct answer that follows from it, B1 for a correct value on its own. The number of items must equal "marks".
• Work every question out yourself before you write its answer, and check it by putting it back into the question. A wrong answer makes the sheet useless.

Return ONLY valid JSON, no markdown fences:
{
  "questions": [
    {
      "question": "the question",
      "marks": 3,
      "difficulty": "easy | medium | hard | exam",
      "method": ["step 1", "step 2"],
      "answer": "final answer",
      "markScheme": [{ "mark": "M1", "award": "for …" }, { "mark": "A1", "award": "for …" }]
    }
  ]
}`;
}

/** Put a sheet together from the questions that passed the check, easiest first, renumbered. */
export function assembleGradeSheet(
  topic: GradeTopic,
  questions: SheetQuestion[],
  passed: Set<number> | null,
  now: Date = new Date(),
): GradeSheet {
  const kept = passed ? questions.filter((q) => passed.has(q.id)) : questions;
  const order = { easy: 0, medium: 1, hard: 2, exam: 3 };
  const sorted = [...kept]
    .sort((a, b) => order[a.difficulty] - order[b.difficulty] || a.id - b.id)
    .map((q, index) => ({ ...q, id: index + 1 }));
  return {
    topicId: topic.id,
    topicName: topic.name,
    grade: topic.grade,
    questions: sorted,
    totalMarks: sorted.reduce((sum, q) => sum + q.marks, 0),
    generatedAt: now.toISOString(),
    checked: passed !== null,
    removed: questions.length - kept.length,
  };
}

/** A saved sheet, if it is in a shape this version can show. */
export function readSavedGradeSheet(value: unknown): GradeSheet | null {
  const sheet = value as Partial<GradeSheet> | null;
  if (!sheet || !Array.isArray(sheet.questions) || sheet.questions.length === 0) return null;
  if (typeof sheet.topicId !== "string") return null;
  return sheet as GradeSheet;
}

/**
 * End-of-topic exams: 20 questions across every subtopic of one GCSE topic
 * (Number, Algebra, …), for each board and tier, with a full mark scheme.
 *
 * Written and checked like a topic sheet (lib/topic-sheets.ts): the first
 * visitor's request writes it, a second model solves every question, a wrong
 * one is written again, and the finished exam is saved for everyone after.
 * Only a real topic of a real board's syllabus can be asked for, so the number
 * of exams that can ever be written is 3 boards × 2 tiers × 6 topics.
 *
 * Which subtopic and how hard each question is comes from a plan made here
 * (planExam), not from the model, so every subtopic is covered and the paper
 * climbs from easy to exam-style the way a real one does.
 */
import { DIAGRAM_RULES, wantsDiagram } from "./question-diagram";
import { GCSE_SYLLABUS, getSubtopicsForTier, qualificationFor, tierLabel } from "./syllabus";
import { SHEET_BOARDS, type SheetBoard, type SheetQuestion, type SheetTier } from "./topic-sheets";
import type { SyllabusTopic } from "@/types";

export const EXAM_QUESTION_COUNT = 20;
/** Shown, labelled unchecked or short, but not saved, below this many. */
export const EXAM_MIN_QUESTIONS = 15;
/** Bump to make every saved exam be written again. */
const EXAM_VERSION = 1;

type Difficulty = SheetQuestion["difficulty"];

/** How a 20-question paper climbs: 6 easy, 6 medium, 4 hard, 4 exam-style. */
const BANDS: Array<[Difficulty, number]> = [
  ["easy", 6],
  ["medium", 6],
  ["hard", 4],
  ["exam", 4],
];

export interface ExamRequest {
  board: SheetBoard;
  tier: SheetTier;
  topic: SyllabusTopic;
}

export interface ExamSlot {
  /** 1-based place on the paper. */
  slot: number;
  subtopic: string;
  difficulty: Difficulty;
}

export interface TopicExam {
  board: SheetBoard;
  tier: SheetTier;
  topicId: string;
  topicName: string;
  questions: SheetQuestion[];
  totalMarks: number;
  /** A minute a mark, rounded up to five minutes, as on a GCSE paper. */
  minutes: number;
  generatedAt: string;
  /** True when a second model solved every question and agreed with its answer. */
  checked: boolean;
}

/** The request as a real topic of the syllabus, or null. */
export function resolveExamRequest(input: { board?: unknown; tier?: unknown; topic?: unknown }): ExamRequest | null {
  const board = SHEET_BOARDS.find((b) => b.toLowerCase() === String(input.board ?? "").toLowerCase());
  if (!board) return null;
  const tier: SheetTier | null = input.tier === "foundation" || input.tier === "higher" ? input.tier : null;
  if (!tier) return null;
  const topic = GCSE_SYLLABUS[board].find((t) => t.id === String(input.topic ?? ""));
  if (!topic || getSubtopicsForTier(topic, tier).length === 0) return null;
  return { board, tier, topic };
}

export function topicExamKey(request: ExamRequest): string {
  return ["topic-exam", `v${EXAM_VERSION}`, request.board.toLowerCase(), request.tier, request.topic.id].join(":");
}

/** The address of an exam's page. */
export function examHref(
  board: SheetBoard,
  tier: SheetTier,
  topicId: string,
  view: "questions" | "mark-scheme" = "questions",
): string {
  const params = new URLSearchParams({ board, tier, topic: topicId, view });
  return `/topics/exam?${params.toString()}`;
}

/**
 * Which subtopic each of the 20 questions tests, and how hard it is.
 *
 * Every subtopic gets its share (the later, harder ones take any spare
 * questions), and a stride through that list spreads each subtopic across the
 * difficulty bands, so no topic is only ever asked easily. Within a band the
 * questions keep syllabus order.
 */
export function planExam(topic: SyllabusTopic, tier: SheetTier): ExamSlot[] {
  const subtopics = getSubtopicsForTier(topic, tier);
  const n = subtopics.length;
  const each = Math.floor(EXAM_QUESTION_COUNT / n);
  const spare = EXAM_QUESTION_COUNT % n;
  const pool: Array<{ subtopic: string; order: number }> = [];
  subtopics.forEach((subtopic, i) => {
    const count = each + (i >= n - spare ? 1 : 0);
    for (let k = 0; k < count; k++) pool.push({ subtopic, order: i });
  });

  // 7 shares no factor with 20, so this visits every entry once.
  const spread = pool.map((_, k) => pool[(k * 7) % EXAM_QUESTION_COUNT]);
  const slots: ExamSlot[] = [];
  let start = 0;
  for (const [difficulty, size] of BANDS) {
    const band = spread.slice(start, start + size).sort((a, b) => a.order - b.order);
    for (const entry of band) slots.push({ slot: slots.length + 1, subtopic: entry.subtopic, difficulty });
    start += size;
  }
  return slots;
}

const DIFFICULTY_TEXT: Record<Difficulty, string> = {
  easy: "easy, 1–2 marks",
  medium: "medium, 2–3 marks",
  hard: "hard, 3–4 marks",
  exam: "exam-style: multi-step, in a real-life context, 4–5 marks",
};

export function buildExamPrompt(
  request: ExamRequest,
  slots: ExamSlot[],
  /** Questions already in the exam, when writing replacements. */
  existing: string[] = [],
): string {
  const tier = tierLabel(request.board, request.tier);
  const tierLine =
    request.tier === "higher"
      ? `${tier} tier (grades 4–9). Easy questions are grade 4–5; hard and exam-style questions are grade 7–9, the kind near the end of a ${tier} paper.`
      : `${tier} tier (grades 1–5). Nothing beyond grade 5; hard and exam-style questions are grade 4–5.`;
  const qualification = qualificationFor(request.board);
  const plan = slots.map((s) => `${s.slot}. [${DIFFICULTY_TEXT[s.difficulty]}] ${s.subtopic}`).join("\n");
  const already =
    existing.length > 0
      ? `\nThese questions are already in the exam. Yours must be different from all of them: a different situation and different numbers.\n${existing.map((q) => `- ${q}`).join("\n")}\n`
      : "";
  return `You write ${qualification} Mathematics exam questions, in the style of ${request.board} papers.

Write questions for an end-of-topic exam on "${request.topic.name}" for the ${request.board} ${qualification} Maths syllabus.
${tierLine}

Write exactly ${slots.length} questions, one for each line of this plan. Each line gives the question's number ("slot"), how hard it is, and the subtopic it must test:
${plan}
${already}
RULES FOR THE QUESTIONS
• Each question tests the subtopic on its line, and nothing off the ${request.board} specification.
• Make every question different. Each one has its own situation and its own numbers: never use the same bag, group, shape or set of numbers in two questions, and never ask the same thing twice.
${wantsDiagram(request.topic.name, ...slots.map((s) => s.subtopic)) ? DIAGRAM_RULES : `• Every question must be complete in words and symbols. There are NO diagrams in this exam, so never write "the diagram shows", "in the figure" or "as shown". If a shape, graph or table is needed, describe it fully in words with every value given.`}
• Choose numbers so the working is clean and the answer is exact, unless the question tells the student how to round.
• Plain, short sentences, the way a real exam paper is worded. UK spelling and units.
• For a sequence, say what kind it is ("a linear sequence", "an arithmetic sequence", "a geometric sequence"), as exam papers do, so there is only one right answer.
• Each question is worth 1 to 5 marks.
• Wrap all maths in $...$ (for example $3x + 7 = 25$, $\\frac{3}{4}$, $x^2$). Use double backslashes inside JSON strings.

RULES FOR THE MARK SCHEME
• "answer" is the final answer only, exactly as it would be written on the answer line, with units. If the question asks for more than one thing, the answer gives every one, labelled (a), (b) and so on.
• "method" is the full working, one short step per item, so a student can follow it. Write each step in plain everyday words: "work out" (not calculate or evaluate), "the number in front" (not the coefficient), "the power" (not the exponent). Say what you do, then show it.
• Give each answer in its simplest usual form. A number that is not large or small is written as an ordinary number, not as something times $10^0$.
• "markScheme" lists each mark as on a real mark scheme: M1 for a correct method step, A1 for a correct answer that follows from it, B1 for a correct statement or value on its own. The number of items must equal "marks".
• Work every question out yourself before you write its answer. Check each answer by putting it back into the question. An answer that is wrong makes the exam useless.

Return ONLY valid JSON, no markdown fences:
{
  "questions": [
    {
      "slot": 1,
      "question": "the question",
      "marks": 2,
      "difficulty": "easy | medium | hard | exam",
      "method": ["step 1", "step 2"],
      "answer": "final answer",
      "markScheme": [{ "mark": "M1", "award": "for …" }, { "mark": "A1", "award": "for …" }]
    }
  ]
}`;
}

/**
 * Match written questions to the plan: one per slot, the first that names it,
 * with the plan's subtopic and difficulty (not the model's). Questions with no
 * slot, or a slot not asked for, are dropped.
 */
export function fillSlots(slots: ExamSlot[], written: SheetQuestion[]): Map<number, SheetQuestion> {
  const wanted = new Map(slots.map((s) => [s.slot, s]));
  const filled = new Map<number, SheetQuestion>();
  for (const q of written) {
    const plan = q.slot !== undefined ? wanted.get(q.slot) : undefined;
    if (!plan || filled.has(plan.slot)) continue;
    filled.set(plan.slot, { ...q, subtopic: plan.subtopic, difficulty: plan.difficulty });
  }
  return filled;
}

/** Put the exam together in plan order, numbered 1 to n. */
export function assembleExam(
  request: ExamRequest,
  questions: Map<number, SheetQuestion>,
  checked: boolean,
  now: Date = new Date(),
): TopicExam {
  const ordered = [...questions.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, q], index) => {
      const { slot: _slot, ...rest } = q;
      void _slot;
      return { ...rest, id: index + 1 };
    });
  const totalMarks = ordered.reduce((sum, q) => sum + q.marks, 0);
  return {
    board: request.board,
    tier: request.tier,
    topicId: request.topic.id,
    topicName: request.topic.name,
    questions: ordered,
    totalMarks,
    minutes: Math.max(5, Math.ceil(totalMarks / 5) * 5),
    generatedAt: now.toISOString(),
    checked,
  };
}

/** A saved exam, if it is in a shape this version can show. */
export function readSavedExam(value: unknown): TopicExam | null {
  const exam = value as Partial<TopicExam> | null;
  if (!exam || !Array.isArray(exam.questions) || exam.questions.length === 0) return null;
  if (typeof exam.topicName !== "string" || typeof exam.board !== "string") return null;
  return exam as TopicExam;
}

/** "1 hour 15 minutes", "45 minutes". */
export function examTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const parts = [
    hours > 0 ? `${hours} ${hours === 1 ? "hour" : "hours"}` : "",
    rest > 0 ? `${rest} minutes` : "",
  ].filter(Boolean);
  return parts.join(" ");
}

/**
 * The grade test: 25 questions that place a pupil on the 9–1 scale, then a
 * study plan from where they are to the grade they want.
 *
 * The questions are planned here, five at each grade the tier covers
 * (Foundation grades 1–5, Higher grades 4 to 8–9), each on a topic from the
 * topics-by-grade list (lib/grade-topics.ts), so every grade is measured and
 * the plan can point at the same topics the pupil then practises. They are
 * written and checked like a topic exam and saved, one test per board and
 * tier. Every answer is a number (or a few), so it can be marked as typed.
 *
 * The grade is an estimate from 25 questions, not a GCSE result, and the page
 * says so.
 */
import { DIAGRAM_RULES, wantsDiagram, type QuestionDiagram } from "./question-diagram";
import { answerMatches, plainAnswer } from "./grade-answer";
import { GRADE_TOPICS, gradeTopicById, topicsInGrade, type Grade, type GradeTopic, type Strand } from "./grade-topics";
import type { SheetQuestion } from "./topic-sheets";
import type { ExamSlot } from "./topic-exams";

export const GRADE_TEST_BOARDS = ["AQA", "Edexcel", "OCR", "Eduqas"] as const;
export type GradeTestBoard = (typeof GRADE_TEST_BOARDS)[number];
export type GradeTestTier = "foundation" | "higher";

export const GRADE_TEST_QUESTIONS = 25;
const PER_GRADE = 5;
/** Bump to make every saved test be written again. */
const GRADE_TEST_VERSION = 1;
/**
 * How many different versions of each test there are. A pupil taking the test
 * again gets the next one, so a retake is not the same 25 questions, answered
 * from memory. Version 0 is the test as it was first written.
 */
export const GRADE_TEST_FORMS = 3;

/** The version a pupil's nth attempt (0 for the first) gets. */
export function formForAttempt(attempt: number): number {
  const n = Math.floor(Number(attempt) || 0);
  return ((n % GRADE_TEST_FORMS) + GRADE_TEST_FORMS) % GRADE_TEST_FORMS;
}

/** The grade bands each tier's test measures. Band 8 is grades 8–9. */
export const TEST_BANDS: Record<GradeTestTier, Grade[]> = {
  foundation: [1, 2, 3, 4, 5],
  higher: [4, 5, 6, 7, 8],
};

/**
 * Topics a typed number cannot answer: proofs, writing or simplifying algebra,
 * and describing or drawing (a transformation, a graph's shift, a box plot).
 * The last three came up when retakes reached further along each grade's
 * topics, and no question written on them could be marked by a computer.
 */
const NOT_TYPED = new Set([
  "algebraic-proof",
  "vector-proof",
  "simplifying-expressions",
  "writing-expressions",
  "transformations",
  "graph-transformations",
  "box-plots",
]);

export interface GradeTestSlot extends ExamSlot {
  grade: Grade;
  topicId: string;
}

export interface GradeTestQuestion {
  id: number;
  question: string;
  answer: string;
  method: string[];
  grade: Grade;
  topicId: string;
  topicName: string;
  strand: Strand;
  /** The picture that goes with the question (lib/question-diagram.ts). */
  diagram?: QuestionDiagram;
}

export interface GradeTest {
  board: GradeTestBoard;
  tier: GradeTestTier;
  /** Which version of the test (see GRADE_TEST_FORMS). Missing on the first, which is 0. */
  form?: number;
  questions: GradeTestQuestion[];
  generatedAt: string;
  checked: boolean;
}

export function resolveGradeTest(input: { board?: unknown; tier?: unknown }): { board: GradeTestBoard; tier: GradeTestTier } | null {
  const board = GRADE_TEST_BOARDS.find((b) => b.toLowerCase() === String(input.board ?? "").toLowerCase());
  const tier = input.tier === "foundation" || input.tier === "higher" ? input.tier : null;
  return board && tier ? { board, tier } : null;
}

export function gradeTestKey(board: GradeTestBoard, tier: GradeTestTier, form = 0): string {
  // The first version keeps the key it was saved under.
  return ["grade-test", `v${GRADE_TEST_VERSION}`, board.toLowerCase(), tier, ...(form > 0 ? [`f${form}`] : [])].join(":");
}

/**
 * Five topics at each grade the tier covers, spread across the strands
 * (a Number topic, then Algebra, then Geometry, and round again), so a pupil
 * strong in one strand is not graded on it alone.
 */
export function planGradeTest(tier: GradeTestTier, form = 0): GradeTestSlot[] {
  const slots: GradeTestSlot[] = [];
  for (const grade of TEST_BANDS[tier]) {
    const byStrand = new Map<Strand, GradeTopic[]>();
    // Board-only (International GCSE) topics are left out: the test is for the GCSE boards.
    for (const topic of topicsInGrade(grade).filter((t) => !NOT_TYPED.has(t.id) && !t.boards)) {
      byStrand.set(topic.strand, [...(byStrand.get(topic.strand) ?? []), topic]);
    }
    const chosen: GradeTopic[] = [];
    // Each version starts further along each strand's list, so a retake tests
    // other topics where a grade has them. Version 0 is the original choice.
    for (let round = 0; chosen.length < PER_GRADE && round < 20; round++) {
      for (const list of byStrand.values()) {
        const topic = form === 0 ? list[round] : list[(round + form) % list.length];
        if (chosen.length < PER_GRADE && topic && !chosen.includes(topic)) chosen.push(topic);
      }
    }
    for (const topic of chosen) {
      slots.push({
        slot: slots.length + 1,
        subtopic: topic.name,
        difficulty: grade <= 2 ? "easy" : grade <= 4 ? "medium" : grade <= 6 ? "hard" : "exam",
        grade,
        topicId: topic.id,
      });
    }
  }
  return slots;
}

/**
 * Another topic for a slot whose questions kept failing their checks: the
 * same grade, the same strand if one is free, and not a topic already in the
 * test. Null when the grade has nothing else to offer.
 */
export function replacementSlot(slot: GradeTestSlot, used: Set<string>): GradeTestSlot | null {
  const strand = gradeTopicById(slot.topicId)?.strand;
  const free = topicsInGrade(slot.grade).filter((t) => !used.has(t.id) && !NOT_TYPED.has(t.id) && !t.boards);
  const topic = free.find((t) => t.strand === strand) ?? free[0];
  return topic ? { ...slot, topicId: topic.id, subtopic: topic.name } : null;
}

const gradeName = (grade: Grade) => (grade === 8 ? "grade 8–9" : `grade ${grade}`);

export function buildGradeTestPrompt(board: GradeTestBoard, tier: GradeTestTier, slots: GradeTestSlot[], existing: string[] = []): string {
  const plan = slots
    .map((s) => `${s.slot}. [${gradeName(s.grade)}] ${s.subtopic}: ${gradeTopicById(s.topicId)?.covers ?? ""}`)
    .join("\n");
  const already =
    existing.length > 0
      ? `\nThese questions are already in the test. Yours must be different from all of them: a different situation and different numbers.\n${existing.map((q) => `- ${q}`).join("\n")}\n`
      : "";
  return `You write GCSE Mathematics questions for UK students, in the style of ${board} ${tier === "higher" ? "Higher" : "Foundation"} papers.

These questions make up a test that places a student on the GCSE 9–1 grade scale. Each question must be exactly the standard of the grade on its line: a student working at that grade should usually get it right, and a student below it should usually not.

Write exactly ${slots.length} questions, one for each line of this plan. Each line gives the question's number ("slot"), its grade, and its topic:
${plan}
${already}
THE ANSWER IS MARKED BY A COMPUTER, SO:
• Every answer is a number: one value ("24", "$\\frac{3}{5}$", "$-7$", "$2.5$"), a value of a letter ("$x = 4$"), two or three values ("$x = 2$ or $x = -5$"), coordinates ("$(3, -1)$") or a ratio ("3:1"). Never an expression with a letter in it (not "$12ab$", not "$a^4$"), a word, a sentence, a proof, an inequality or a drawing.
• So ask for a value. Not "factorise $x^2 + 5x + 6$" but "solve $x^2 + 5x + 6 = 0$"; not "simplify $a^7 \\times a^2 \\div a^5$" but "$a^7 \\times a^2 \\div a^5 = a^n$. Work out the value of $n$"; not "describe the correlation" but "use the line of best fit to estimate…"; not "show that" but "work out".
• Say exactly how to give the answer when it is not a whole number: "as a fraction in its simplest form", "correct to 1 decimal place", "in terms of $\\pi$" is NOT allowed (give a decimal instead).
• Units are given in the question ("Give your answer in cm."), so the answer is the number alone.

RULES FOR THE QUESTIONS
• Each question is on the topic on its line, at the grade on its line, and on the ${board} specification.
• One part only, one answer. A student may use a calculator.
${wantsDiagram(...slots.map((s) => `${s.subtopic} ${gradeTopicById(s.topicId)?.covers ?? ""}`)) ? DIAGRAM_RULES : `• Every question is complete in words and symbols. There are NO diagrams, so never write "the diagram shows", "in the figure" or "as shown"; describe any shape, graph, table or chart fully in words with every value given.`}
• Make every question different: its own situation and its own numbers.
• Plain, short sentences, the way a real exam paper is worded. UK spelling and units.
• For a sequence, say what kind it is ("a linear sequence", "a geometric sequence").
• Wrap all maths in $...$. Use double backslashes inside JSON strings.

THE ANSWER AND WORKING
• "answer" is the final answer only, in the form the question asks for.
• "method" is the full working, one short step per item, in plain everyday words.
• Work every question out yourself before you write its answer, and check it by putting it back into the question.

Return ONLY valid JSON, no markdown fences:
{
  "questions": [
    {
      "slot": 1,
      "question": "the question",
      "marks": 1,
      "difficulty": "easy",
      "method": ["step 1", "step 2"],
      "answer": "24",
      "markScheme": [{ "mark": "B1", "award": "for 24" }]
    }
  ]
}`;
}

/**
 * Whether a computer can mark this answer: numbers, a letter equal to a
 * number, coordinates, "or". Anything with other letters left in it (an
 * expression, a word) cannot be, so the question is written again.
 */
export function markableAnswer(answer: string): boolean {
  const plain = plainAnswer(answer)
    .replace(/£/g, "")
    .replace(/or|and/g, ",")
    // "x=4", "x=2,x=-5": the letter is only a label.
    .replace(/(^|,)[a-z]=/g, "$1")
    // A unit after the number: "12cm", "45°".
    .replace(/(?<=\d)(?:cm|mm|km|m|kg|g|ml|l|cm\^?[23]|m\^?[23]|°|\^\\?circ|degrees|seconds|minutes|hours)$/, "");
  if (!/\d/.test(plain)) return false;
  // What is left must be numbers, signs, fractions, decimals, brackets and commas.
  return /^[-+\d.,/():%√π]+$/.test(plain) && answerMatches(answer, answer);
}

/** Put the test together in plan order. */
export function assembleGradeTest(
  board: GradeTestBoard,
  tier: GradeTestTier,
  plan: GradeTestSlot[],
  questions: Map<number, SheetQuestion>,
  checked: boolean,
  now: Date = new Date(),
): GradeTest {
  const ordered: GradeTestQuestion[] = [];
  for (const slot of plan) {
    const q = questions.get(slot.slot);
    const topic = gradeTopicById(slot.topicId);
    if (!q || !topic) continue;
    ordered.push({
      id: ordered.length + 1,
      question: q.question,
      answer: q.answer,
      method: q.method,
      grade: slot.grade,
      topicId: topic.id,
      topicName: topic.name,
      strand: topic.strand,
      ...(q.diagram ? { diagram: q.diagram } : {}),
    });
  }
  return { board, tier, questions: ordered, generatedAt: now.toISOString(), checked };
}

export function readSavedGradeTest(value: unknown): GradeTest | null {
  const test = value as Partial<GradeTest> | null;
  if (!test || !Array.isArray(test.questions) || test.questions.length === 0) return null;
  if (typeof test.board !== "string" || typeof test.tier !== "string") return null;
  return test as GradeTest;
}

// ── The grade ───────────────────────────────────────────────────────────────

export interface TestAnswer {
  questionId: number;
  /** What the pupil typed; empty when they skipped it. */
  given: string;
}

export interface MarkedQuestion extends GradeTestQuestion {
  given: string;
  correct: boolean;
}

export function markTest(test: GradeTest, answers: TestAnswer[]): MarkedQuestion[] {
  const given = new Map(answers.map((a) => [a.questionId, a.given]));
  return test.questions.map((q) => {
    const typed = (given.get(q.id) ?? "").trim();
    return { ...q, given: typed, correct: typed !== "" && answerMatches(typed, q.answer, q.question) };
  });
}

export interface BandScore {
  grade: Grade;
  correct: number;
  total: number;
}

export interface GradeEstimate {
  /** 1 to 9, or 0 for "working towards grade 1". */
  grade: number;
  bands: BandScore[];
  score: number;
  total: number;
  /** A line about the tier, when the result says the pupil should think about the other one. */
  tierAdvice: string | null;
}

/**
 * The highest grade band the pupil is secure at: at least half of that
 * band's questions right, and at least 60% of everything up to it. Strong
 * marks on the 8–9 band make a 9.
 */
export function estimateGrade(tier: GradeTestTier, marked: MarkedQuestion[]): GradeEstimate {
  const bands: BandScore[] = TEST_BANDS[tier].map((grade) => {
    const mine = marked.filter((q) => q.grade === grade);
    return { grade, correct: mine.filter((q) => q.correct).length, total: mine.length };
  });
  let grade = 0;
  let upToCorrect = 0;
  let upToTotal = 0;
  for (const band of bands) {
    upToCorrect += band.correct;
    upToTotal += band.total;
    if (band.total > 0 && band.correct / band.total >= 0.5 && upToCorrect / upToTotal >= 0.6) grade = band.grade;
  }
  const top = bands[bands.length - 1];
  if (grade === 8 && top.total > 0 && top.correct / top.total >= 0.8) grade = 9;

  let tierAdvice: string | null = null;
  if (tier === "higher" && grade === 0) {
    grade = 3;
    tierAdvice =
      "Higher papers start at grade 4. On this test you are working at about a grade 3, so Foundation papers may suit you better for now: they let you show what you know and still reach a 5.";
  }
  const band5 = bands.find((b) => b.grade === 5);
  if (tier === "foundation" && grade === 5 && band5 && band5.correct / band5.total >= 0.8) {
    tierAdvice = "You are at the top of Foundation. Higher papers go up to a 9, so it is worth trying the Higher test next.";
  }
  const score = marked.filter((q) => q.correct).length;
  return { grade, bands, score, total: marked.length, tierAdvice };
}

export function gradeText(grade: number): string {
  return grade === 0 ? "Working towards grade 1" : `Grade ${grade}`;
}

/** The grades a pupil can aim for: above where they are now, up to 9. */
export function targetGrades(current: number): number[] {
  const from = Math.min(9, Math.max(1, current + 1));
  return Array.from({ length: 10 - from }, (_, i) => from + i);
}

// ── The study plan ──────────────────────────────────────────────────────────

export type PlanStatus = "missed" | "new" | "secure";

export interface PlanTopic {
  id: string;
  name: string;
  grade: Grade;
  strand: Strand;
  /** missed: wrong in the test; new: not tested yet; secure: right in the test. */
  status: PlanStatus;
}

export interface PlanStage {
  title: string;
  detail: string;
  topics: PlanTopic[];
}

export interface StudyPlan {
  current: number;
  target: number;
  stages: PlanStage[];
  /** Topics to work through (not counting the ones already secure). */
  toLearn: number;
  /** At three topics a week. */
  weeks: number;
  /** When the target needs the other tier. */
  tierNote: string | null;
}

/**
 * From where the pupil is to the grade they want, in order:
 *   1. the topics they got wrong at or below their grade: gaps cost easy marks;
 *   2. every topic of each grade between their grade and their target, those
 *      they got wrong first, then new ones, then the ones they got right as a
 *      quick check;
 *   3. for a 9, timed exam practice on top.
 */
export function buildStudyPlan(tier: GradeTestTier, marked: MarkedQuestion[], current: number, target: number): StudyPlan {
  const tested = new Map<string, boolean>();
  for (const q of marked) tested.set(q.topicId, (tested.get(q.topicId) ?? true) && q.correct);
  const statusOf = (id: string): PlanStatus => (!tested.has(id) ? "new" : tested.get(id) ? "secure" : "missed");
  const asPlan = (topic: GradeTopic): PlanTopic => ({
    id: topic.id,
    name: topic.name,
    grade: topic.grade,
    strand: topic.strand,
    status: statusOf(topic.id),
  });
  const order: Record<PlanStatus, number> = { missed: 0, new: 1, secure: 2 };

  const stages: PlanStage[] = [];
  const gaps = GRADE_TOPICS.filter((t) => t.grade <= Math.min(current, 8) && statusOf(t.id) === "missed").map(asPlan);
  if (gaps.length > 0) {
    stages.push({
      title: "Start here: close your gaps",
      detail: `You dropped marks on these in the test, and they are at or below your grade. They are the quickest marks to win back.`,
      topics: gaps.sort((a, b) => a.grade - b.grade),
    });
  }

  const reach = Math.min(target, 8);
  for (let grade = Math.max(1, current + 1); grade <= reach; grade++) {
    const topics = topicsInGrade(grade as Grade)
      .filter((t) => !t.boards)
      .map(asPlan)
      .sort((a, b) => order[a.status] - order[b.status]);
    stages.push({
      title: grade === 8 ? "Grade 8–9 topics" : `Grade ${grade} topics`,
      detail:
        grade === 8
          ? "The hardest topics on the paper. Get these and the top grades are open."
          : `Secure these to move up to a ${grade}.`,
      topics,
    });
  }

  if (target === 9) {
    stages.push({
      title: "Polish for a 9",
      detail:
        "A 9 is about accuracy under time pressure as much as topics. Do end of topic exams and full past papers against the clock, and mark them with the mark scheme.",
      topics: [],
    });
  }
  if (target <= current) {
    stages.push({
      title: "Keep your grade",
      detail: "You are already working at this grade. Keep it with an end of topic exam each week and a full past paper before the exam.",
      topics: [],
    });
  }

  const toLearn = stages.reduce((n, s) => n + s.topics.filter((t) => t.status !== "secure").length, 0);
  const tierNote =
    tier === "foundation" && target > 5
      ? "Foundation papers stop at grade 5. To get a " + target + " you need to sit Higher papers, so take the Higher test once you are secure at a 5."
      : null;
  return { current, target, stages, toLearn, weeks: Math.max(1, Math.ceil(toLearn / 3)), tierNote };
}

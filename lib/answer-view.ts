import type { EquationStep, WhiteboardResponse } from "@/types/whiteboard";

/**
 * What a pupil sees in the chat the moment a reply arrives, before they open
 * the whiteboard.
 *
 * It used to be one sentence and a purple bar reading "Step 1 of 5". The bar was
 * a button, though it read as a label, and the answer was seven presses away.
 * Below it a second button, "Watch on Whiteboard", did not say that a teacher
 * would talk the pupil through the question out loud.
 *
 * Now a solved question shows its answer first, then the offer to be taught,
 * then all of the working. The other kinds of reply have no answer to put first,
 * and calling their last line "Answer" was wrong: a hint is not an answer.
 */
export type AnswerKind = "solve" | "hint" | "lesson" | "followup";

export interface AnswerView {
  /** The closing line is the answer, and goes in the green card above the working. */
  answerOnTop: boolean;
  /** What to call the closing line when it is not an answer. Null for no label. */
  closingLabel: string | null;
  /** The heading over the written steps. */
  workingHeading: string | null;
  /** Whether to offer the spoken lesson at all. A two-line hint is not a lesson. */
  offerWatch: boolean;
  /** The large offer to be taught, straight under the answer. */
  teachCard: boolean;
  /** What the offer is called. It names the teacher, so the pupil knows someone will teach them. */
  watchTitle: string;
  /** What will happen when they press it. */
  watchLine: string;
  /** "Try a similar problem". Only worth offering once something has been worked out. */
  offerPractice: boolean;
}

/** The name the pupil knows the AI teacher by. One place, so it is spelled one way. */
export const TEACHER_NAME = "Mr Mathrix";

const WATCH_LINE = "He writes each step on the whiteboard and explains it out loud.";

export function answerView(kind: AnswerKind = "solve"): AnswerView {
  switch (kind) {
    case "lesson":
      return {
        answerOnTop: false,
        closingLabel: "To sum up",
        workingHeading: null,
        offerWatch: true,
        teachCard: true,
        watchTitle: `Watch ${TEACHER_NAME} teach this topic`,
        watchLine: WATCH_LINE,
        offerPractice: true,
      };
    case "hint":
      return {
        answerOnTop: false,
        closingLabel: null,
        workingHeading: null,
        offerWatch: false,
        teachCard: false,
        watchTitle: `Watch ${TEACHER_NAME} explain the hint`,
        watchLine: WATCH_LINE,
        offerPractice: false,
      };
    case "followup":
      return {
        answerOnTop: false,
        closingLabel: null,
        workingHeading: null,
        offerWatch: true,
        teachCard: false,
        watchTitle: `Watch ${TEACHER_NAME} explain this`,
        watchLine: WATCH_LINE,
        offerPractice: false,
      };
    default:
      return {
        answerOnTop: true,
        closingLabel: null,
        workingHeading: "How to work it out",
        offerWatch: true,
        teachCard: true,
        watchTitle: `Watch ${TEACHER_NAME} teach this`,
        watchLine: WATCH_LINE,
        offerPractice: true,
      };
  }
}

const bare = (latex: string | undefined) => (latex ?? "").replace(/\s+/g, "");

/**
 * The first line of working, when all it does is write down what we start with.
 *
 * It was numbered "Step 1" like the others, so a five-step answer opened with a
 * step that did nothing, and the pupil pressed a button to be shown their own
 * question.
 */
export function isStartingLine(step: Pick<EquationStep, "latexBefore" | "latexAfter">, index: number): boolean {
  return index === 0 && bare(step.latexAfter) !== "" && bare(step.latexBefore) === bare(step.latexAfter);
}

export interface StepNumber {
  /** Null for the starting line, which is not a step. */
  number: number | null;
  /** How many real steps there are. */
  count: number;
}

/** Number the steps a pupil has to do, leaving the starting line out of the count. */
export function numberSteps(steps: Array<Pick<EquationStep, "latexBefore" | "latexAfter">>): StepNumber[] {
  const hasStart = steps.length > 1 && isStartingLine(steps[0], 0);
  const count = steps.length - (hasStart ? 1 : 0);
  return steps.map((_, i) => ({
    number: hasStart ? (i === 0 ? null : i) : i + 1,
    count,
  }));
}

/** "4 steps", for the offer to be taught. Null when the board has no written steps to count. */
export function stepsToTeach(data: Pick<WhiteboardResponse, "blocks">): string | null {
  let total = 0;
  for (const block of data.blocks ?? []) {
    if (block.type !== "equation_steps" || !Array.isArray(block.steps)) continue;
    total += numberSteps(block.steps)[0]?.count ?? 0;
  }
  if (total === 0) return null;
  return total === 1 ? "1 step" : `${total} steps`;
}

/**
 * What to say when a question could not be answered.
 *
 * The pupil was shown the server's own words: "Sorry, Failed to get response
 * from tutor. Please try again." Only a message that tells them what to do
 * differently is worth passing on.
 */
export function failureMessage(error: string): string {
  if (/too large/i.test(error)) return "Sorry, that photo is too large. Please try a smaller one.";
  return "Sorry, I couldn't work that one out just now. Please ask it again.";
}

/**
 * What to call a picture in the working.
 *
 * The card was headed with the program's own name for it, so a triangle was
 * captioned "labeled shape".
 */
const PICTURE_NAMES: Record<string, string> = {
  labeled_shape: "Diagram",
  coordinate_graph: "Graph",
  chart: "Chart",
  table: "Table",
  number_line: "Number line",
  probability_tree: "Tree diagram",
  venn_diagram: "Venn diagram",
  bar_model: "Bar model",
  area_model: "Area model",
  column_method: "Written method",
  fraction_bar: "Fraction bar",
  fraction_grid: "Fraction grid",
  fraction_wall: "Fraction wall",
  hundred_square: "Hundred square",
  cuboid_array: "Diagram",
  force_diagram: "Force diagram",
  angle_scale: "Angle",
  protractor: "Protractor",
  key_info: "What we know",
};

export function pictureName(type: string): string {
  return PICTURE_NAMES[type] ?? "Diagram";
}

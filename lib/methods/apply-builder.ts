/**
 * Replace LLM-authored arithmetic working with deterministic method builders
 * so Learn / Guided / Tutor share one correct digit-level script.
 */

import { buildMethodForQuestion } from "@/lib/methods";
import { ESTIMATING_BUILDERS } from "@/lib/methods/builder-guard";
import { builderCannotAnswer } from "@/lib/ks2-maths-accuracy";
import {
  buildColumnMultiplication,
  parseMultiplicationOperands,
} from "@/lib/methods/column-multiplication";
import {
  buildColumnAddition,
  buildColumnSubtraction,
  parseAdditionOperands,
  parseSubtractionOperands,
} from "@/lib/methods/column-addition";
import {
  buildLongDivision,
  parseDivisionOperands,
} from "@/lib/methods/long-division";
import { buildPlaceValueShift, parsePlaceValueShift } from "@/lib/methods/place-value-shift";
import {
  buildPlaceValueChart,
  parsePlaceValueChart,
} from "@/lib/methods/place-value-chart";
import {
  buildRoundingNumberLine,
  buildDecimalRounding,
  parseRoundingQuestion,
  parseDecimalRoundingQuestion,
} from "@/lib/methods/rounding-number-line";
import { buildFractionOps, parseFractionOp } from "@/lib/methods/fraction-ops";
import {
  buildDecimalColumn,
  parseDecimalOp,
} from "@/lib/methods/decimal-column";
import { preferredBuilderId } from "@/lib/ks2-pedagogy/registry";
import { filterFitBlocks } from "@/lib/ks2-visual-fitness";
import {
  compactTeachingSteps,
  teachingStepsToCaptions,
  type MethodBuildResult,
  type MethodBuilderId,
  type TeachingStep,
} from "@/lib/methods/types";
import { normalizeColumnDigits } from "@/lib/column-method-layout";
import { normalizeMathText } from "@/lib/methods/normalize-math-text";
import { planForQuestion } from "@/lib/topic-plans";
import { valuesIn } from "@/lib/accuracy/grade";
import { buildCoordinatePlot } from "@/lib/methods/ks2-topic-builders";
import type {
  ColumnMethodBlock,
  CoordinateGraphBlock,
  EquationStepBlock,
  NumberLineBlock,
  TableBlock,
  VisualBlock,
  WhiteboardResponse,
} from "@/types/whiteboard";

export interface WorkedExampleLike {
  question: string;
  steps: string[];
  answer: string;
  /** Digit-level teaching script from a method builder (Learn renders title + why). */
  teachingSteps?: TeachingStep[];
  whiteboard?: {
    intro: string;
    blocks: VisualBlock[];
    conclusion: string;
  };
}

/**
 * Authoritative sources for the complete worked example.
 * Deliberately excludes step captions/equation steps: those contain small
 * sub-calculations such as 7 × 3, not the worksheet question 23 × 47.
 */
function collectCandidateTexts(example: WorkedExampleLike): string[] {
  const texts: string[] = [];
  if (example.question) texts.push(example.question);
  const wb = example.whiteboard;
  if (wb?.intro) texts.push(wb.intro);
  if (wb?.conclusion) texts.push(wb.conclusion);
  for (const block of wb?.blocks || []) {
    if (block.type === "column_method" && block.question) {
      texts.push(block.question);
    }
    if (block.type === "table" && block.caption) {
      texts.push(block.caption);
    }
  }
  return texts.map(normalizeMathText);
}

/** Rebuild from an existing column_method board when prose has no operands. */
function buildFromColumnBlock(block: ColumnMethodBlock): MethodBuildResult | null {
  // The block question describes the complete calculation. Prefer it over rows:
  // an LLM sometimes puts only the first digit calculation (e.g. 7 × 3) in
  // the rows even though the worked-example question is 23 × 47.
  try {
    switch (block.method) {
      case "column_multiplication": {
        const operands = parseMultiplicationOperands(block.question || "");
        if (operands) return buildColumnMultiplication(operands.a, operands.b);
        break;
      }
      case "column_addition": {
        const operands = parseAdditionOperands(block.question || "");
        if (operands) return buildColumnAddition(operands.a, operands.b);
        break;
      }
      case "column_subtraction": {
        const operands = parseSubtractionOperands(block.question || "");
        if (operands) return buildColumnSubtraction(operands.a, operands.b);
        break;
      }
      case "long_division": {
        const operands = parseDivisionOperands(block.question || "");
        if (operands) return buildLongDivision(operands.a, operands.b);
        break;
      }
    }
  } catch {
    // Fall through to recovering operands from the rows.
  }

  const a = parseInt(normalizeColumnDigits(block.rows[0] || ""), 10);
  const b = parseInt(normalizeColumnDigits(block.rows[1] || ""), 10);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;

  try {
    switch (block.method) {
      case "column_multiplication":
        return buildColumnMultiplication(a, b);
      case "column_addition":
        return buildColumnAddition(a, b);
      case "column_subtraction":
        return a >= b ? buildColumnSubtraction(a, b) : null;
      case "long_division": {
        // Prefer parsing "12)384" style from the bracket row
        const bracket = block.rows.find((r) => r.includes(")"));
        if (bracket) {
          const m = bracket.match(/(\d+)\s*\)\s*(\d+)/);
          if (m) return buildLongDivision(parseInt(m[2], 10), parseInt(m[1], 10));
        }
        const q = parseDivisionOperands(block.question || "");
        return q ? buildLongDivision(q.a, q.b) : null;
      }
      default:
        return null;
    }
  } catch {
    return null;
  }
}

function buildFromTableBlock(block: TableBlock): MethodBuildResult | null {
  const caption = block.caption || "";
  const pv = parsePlaceValueShift(caption);
  if (pv) {
    try {
      return buildPlaceValueShift(pv.value, pv.factor, pv.operation);
    } catch {
      /* fall through */
    }
  }
  const chart = parsePlaceValueChart(caption);
  if (chart) {
    try {
      return buildPlaceValueChart(chart.value, chart.digit);
    } catch {
      return null;
    }
  }
  return null;
}

function buildFromNumberLineBlock(block: NumberLineBlock): MethodBuildResult | null {
  const labelBlob = [
    ...(block.markers || []).map((m) => m.label || String(m.value)),
    block.inequalityLabel || "",
  ].join(" ");
  const parsed = parseRoundingQuestion(`round ${labelBlob} to the nearest`);
  // Prefer reconstructing from marker values when labels are sparse.
  if (Array.isArray(block.range) && block.range.length >= 2) {
    const markers = (block.markers || [])
      .map((m) => m.value)
      .filter((v) => Number.isFinite(v));
    const [lo, hi] = block.range;
    const place = hi - lo;
    if (
      markers.length > 0 &&
      [10, 100, 1000, 10000, 100000, 1000000].includes(place)
    ) {
      // Prefer a filled marker that is strictly between the endpoints.
      const interior = markers.find((v) => v > lo && v < hi);
      if (interior != null) {
        try {
          return buildRoundingNumberLine(interior, place);
        } catch {
          /* ignore */
        }
      }
    }
  }
  if (!parsed) return null;
  try {
    return buildRoundingNumberLine(parsed.value, parsed.place);
  } catch {
    return null;
  }
}

function buildFromEquationBlock(block: EquationStepBlock): MethodBuildResult | null {
  const blob = block.steps
    .map((s) => `${s.latexBefore} ${s.latexAfter} ${s.explanation}`)
    .join(" ");
  const parsed = parseFractionOp(blob);
  if (!parsed) return null;
  try {
    return buildFractionOps(parsed);
  } catch {
    return null;
  }
}

function buildFromCoordinateBlock(
  block: CoordinateGraphBlock,
  question = "",
): MethodBuildResult | null {
  // \$? allows for LaTeX math delimiters, e.g. "point $P$" (common in this
  // codebase's generated question text).
  const questionLabel = question.match(/\bpoint\s+\$?([A-Z])\b/i)?.[1]?.toUpperCase();
  const points = (Array.isArray(block.points) ? block.points : []).flatMap(
    (rawPoint, index) => {
      const candidate = rawPoint as unknown as {
        point?: { x?: unknown; y?: unknown };
        x?: unknown;
        y?: unknown;
        label?: unknown;
      };
      const x = Number(candidate.point?.x ?? candidate.x);
      const y = Number(candidate.point?.y ?? candidate.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return [];
      const rawLabel = String(candidate.label || "");
      // Same LaTeX-delimiter tolerance as questionLabel above — point labels
      // are frequently generated as e.g. "$P$", not a bare "P".
      const label = rawLabel.match(/^\$?([A-Z])\b/i)?.[1]?.toUpperCase() ||
        questionLabel ||
        String.fromCharCode(65 + index);
      return [{ x, y, label }];
    },
  );
  return points.length > 0 ? buildCoordinatePlot(points) : null;
}

/**
 * The line shown in the green "Answer" card.
 *
 * It used to be `${question} = ${answer}` for everything, which is right when
 * the question is a bare sum ("23 × 47 = 1081") and nonsense otherwise:
 *
 *   "Solve 3x + 7 = 25 = x = 6"
 *   "What are the coordinates of point P? = (3, 4)"
 *
 * "Question = answer" is only kept when the question, less a leading
 * instruction word, is nothing but an expression. In every other case the card
 * already says "Answer", so the answer alone is the whole sentence.
 */
export function answerSentence(question: string, answer: string): string {
  const stated = answer.trim();
  if (!stated) return "";
  const body = question
    .trim()
    .replace(/[.?!]+\s*$/, "")
    .replace(
      /^(?:please\s+)?(?:calculate|work\s+out|evaluate|compute|simplify|what\s+is|what's|find\s+the\s+value\s+of)\s*:?\s*/i,
      "",
    );
  // Words left over (ignoring LaTeX commands such as \frac and \times), or an
  // equals sign on either side, mean this is not a bare expression.
  const hasWords = /[a-zA-Z]{2,}/.test(body.replace(/\\[a-zA-Z]+/g, ""));
  if (!body || hasWords || body.includes("=") || stated.includes("=")) return stated;
  return `${body} = ${stated}`;
}

function expectedNumericAnswer(answer: string): string | null {
  const matches = answer.replace(/,/g, "").match(/-?\d+(?:\.\d+)?(?:\s*\/\s*\d+)?/g);
  return matches?.length ? matches[matches.length - 1]!.replace(/\s/g, "") : null;
}

/** Reject a sub-calculation when it clearly disagrees with the stated answer. */
function matchesWorkedAnswer(
  built: MethodBuildResult,
  example: WorkedExampleLike,
): boolean {
  const expected = expectedNumericAnswer(example.answer || "");
  if (!expected) return true;
  const actualRaw =
    built.answer ||
    (built.block.type === "column_method" ? built.block.answer : "") ||
    "";
  const actual = expectedNumericAnswer(actualRaw);
  if (!actual) return true;
  // Fraction string compare
  if (actual.includes("/") || expected.includes("/")) {
    return actual === expected;
  }
  return Number(actual) === Number(expected);
}

/**
 * Whether a graph is there for its points, and not for a line or a curve.
 *
 * The "read the coordinates" lesson used to take over every answer that had a
 * graph with a point marked on it. "Draw the graph of y = 2x - 1 and say where
 * it crosses the x-axis" has one, where the line crosses, so the line was
 * thrown away and the pupil got "X: move 0.5 right" about that single point.
 */
function isAboutReadingPoints(question: string, block: CoordinateGraphBlock): boolean {
  if ((block.plots?.length ?? 0) > 0 || (block.segments?.length ?? 0) > 0) return false;
  return !/\by\s*=|\bx\s*=|graph of|gradient|equation|\bline\b|curve|cross|intersect|parabola|quadratic/i.test(
    question,
  );
}

function resolveBuild(
  example: WorkedExampleLike,
  topic?: string,
  subtopics?: string[],
  /**
   * The test a build must pass when it was recovered from the model's own
   * working rather than from the question. A worksheet example carries its
   * stated answer, and the default compares against that. A chat answer
   * carries none, so the default passed everything. The chat passes a test
   * that accepts nothing: see applyMethodBuilderToWhiteboard.
   */
  acceptRecovered?: (built: MethodBuildResult) => boolean,
): MethodBuildResult | null {
  // A question asking for two forms ("Write 35% as a fraction and a decimal")
  // or for an estimate is answered in a way no builder writes: rebuilt, it
  // kept "0.35" of "35% = 35/100 = 0.35", or the exact product of an estimate.
  // The guard on builders reading the question covered estimates only there;
  // this covers the builders rebuilt from the lesson's own picture too.
  const asked = (example.question || "").replace(/\$/g, "");
  if (/\bas\s+an?\s+\w+\s+and\s+(?:as\s+)?an?\s+\w+/i.test(asked)) return null;
  const built = resolveBuildFromAnyPath(example, topic, subtopics, acceptRecovered);
  if (built && /\b(?:estimat\w*|approximat\w*|roughly)\b/i.test(asked) && !ESTIMATING_BUILDERS.has(built.builderId)) return null;
  // The same questions a builder may not answer when an answer is checked: here
  // it rewrote the whole worked example ("Draw an angle of 60°" became 120°,
  // "Is 29 a prime number?" became 29, the vertically opposite angle to 68°
  // became 112°), and the answer check then refused the lesson every time.
  if (built && builderCannotAnswer(asked, built.builderId)) return null;
  return built;
}

function resolveBuildFromAnyPath(
  example: WorkedExampleLike,
  topic?: string,
  subtopics?: string[],
  acceptRecovered?: (built: MethodBuildResult) => boolean,
): MethodBuildResult | null {
  const accept = (built: MethodBuildResult) =>
    acceptRecovered ? acceptRecovered(built) : matchesWorkedAnswer(built, example);
  const subs = Array.isArray(subtopics) ? subtopics : [];
  const preferred = preferredBuilderId(
    [example.question, topic, ...subs].filter(Boolean).join(" "),
    topic,
    subs,
  );

  // 1. The visible worked-example question is authoritative.
  const fromQuestion =
    buildMethodForQuestion(example.question, preferred) ||
    buildMethodForQuestion(example.question, null);
  // The visible question is authoritative even if an older cached worksheet
  // contains the wrong answer produced by the previous sub-step bug.
  if (fromQuestion) return fromQuestion;

  // 2a. A coordinate_graph block is checked first, regardless of where it
  // sits in the array. The LLM sometimes emits a stray, mismatched extra
  // block (e.g. a number_line) alongside the correct coordinate_graph one
  // for the same worked example; the per-block-type loop below returns on
  // the FIRST matching block type it meets, so a stray block earlier in the
  // array could otherwise win purely by array position and override a
  // correct, more specific coordinate_graph block later in the same array
  // (see DEF-020 — this produced a "read the coordinates" question answered
  // with an unrelated number-line-difference calculation).
  const coordinateBlock = example.whiteboard?.blocks?.find(
    (block) => block.type === "coordinate_graph",
  );
  if (
    coordinateBlock &&
    coordinateBlock.type === "coordinate_graph" &&
    isAboutReadingPoints(example.question, coordinateBlock)
  ) {
    const fromGraph = buildFromCoordinateBlock(coordinateBlock, example.question);
    if (fromGraph && (!acceptRecovered || acceptRecovered(fromGraph))) return fromGraph;
  }

  // 2b. Recover the complete calculation from the main board before scanning
  // explanatory steps, which contain smaller calculations such as 7 × 3.
  for (const block of example.whiteboard?.blocks || []) {
    if (block.type === "column_method") {
      const fromBlock = buildFromColumnBlock(block);
      if (fromBlock && accept(fromBlock)) return fromBlock;
      // Decimal boards: try decimal builder from the question on the block
      const dec = parseDecimalOp(block.question || "");
      if (dec) {
        try {
          const built = buildDecimalColumn(dec);
          if (accept(built)) return built;
        } catch {
          /* ignore */
        }
      }
    }
    if (block.type === "table") {
      const fromTable = buildFromTableBlock(block);
      if (fromTable && (!acceptRecovered || acceptRecovered(fromTable))) return fromTable;
    }
    if (block.type === "number_line") {
      const fromLine = buildFromNumberLineBlock(block);
      if (fromLine && accept(fromLine)) return fromLine;
    }
    if (block.type === "equation_steps") {
      const fromEq = buildFromEquationBlock(block);
      if (fromEq && accept(fromEq)) return fromEq;
    }
    // coordinate_graph already handled in step 2a above.
  }

  // 3. Inspect only complete-problem prose (never digit-level sub-steps).
  for (const text of collectCandidateTexts(example)) {
    const built = buildMethodForQuestion(text, preferred);
    if (built && accept(built)) return built;
    // Also try without preferred lock in case topic mis-routes
    const any = buildMethodForQuestion(text, null);
    if (any && accept(any)) return any;
  }

  // Last resort: parse operands with loose helpers from the joined blob
  const blob = collectCandidateTexts(example).join(" ");
  const mult = parseMultiplicationOperands(blob);
  if (mult && ![10, 100, 1000].includes(mult.b)) {
    try {
      const built = buildColumnMultiplication(mult.a, mult.b);
      if (accept(built)) return built;
    } catch {
      /* ignore */
    }
  }
  const add = parseAdditionOperands(blob);
  if (add) {
    try {
      const built = buildColumnAddition(add.a, add.b);
      if (accept(built)) return built;
    } catch {
      /* ignore */
    }
  }
  const sub = parseSubtractionOperands(blob);
  if (sub) {
    try {
      const built = buildColumnSubtraction(sub.a, sub.b);
      if (accept(built)) return built;
    } catch {
      /* ignore */
    }
  }
  const div = parseDivisionOperands(blob);
  if (div && ![10, 100, 1000].includes(div.b)) {
    try {
      const built = buildLongDivision(div.a, div.b);
      if (accept(built)) return built;
    } catch {
      /* ignore */
    }
  }
  const frac = parseFractionOp(blob);
  if (frac) {
    try {
      const built = buildFractionOps(frac);
      if (accept(built)) return built;
    } catch {
      /* ignore */
    }
  }
  const dec = parseDecimalOp(blob);
  if (dec) {
    try {
      const built = buildDecimalColumn(dec);
      if (accept(built)) return built;
    } catch {
      /* ignore */
    }
  }
  const decRound = parseDecimalRoundingQuestion(blob);
  if (decRound) {
    try {
      const built = buildDecimalRounding(
        decRound.value,
        decRound.decimalPlaces,
      );
      if (accept(built)) return built;
    } catch {
      /* ignore */
    }
  }
  const round = parseRoundingQuestion(blob);
  if (round) {
    try {
      const built = buildRoundingNumberLine(round.value, round.place);
      if (accept(built)) return built;
    } catch {
      /* ignore */
    }
  }
  const chart = parsePlaceValueChart(blob);
  if (chart) {
    try {
      const built = buildPlaceValueChart(chart.value, chart.digit);
      if (accept(built)) return built;
    } catch {
      /* ignore */
    }
  }

  return null;
}

function applyBuiltToExample<T extends WorkedExampleLike>(
  example: T,
  built: MethodBuildResult,
): T & { teachingSteps?: TeachingStep[]; steps: string[]; answer: string } {
  // Merge adjacent micro-actions rather than truncating the method mid-way.
  const compacted = compactTeachingSteps(built.teachingSteps);
  const captions = teachingStepsToCaptions(compacted);
  const answer =
    built.answer ||
    (built.block.type === "column_method"
      ? built.block.answer || example.answer
      : example.answer);

  const teachingSteps =
    compacted.length > 0
      ? compacted
      : example.teachingSteps;

  const fallbackSteps = Array.isArray(example.steps)
    ? example.steps
    : [];
  const next = {
    ...example,
    steps: captions.length > 0 ? captions : fallbackSteps,
    answer,
    teachingSteps,
  };

  const wb = example.whiteboard;
  const boardIntro =
    built.intro ||
    wb?.intro ||
    // Strip trailing punctuation from the question so we never render
    // "Let's work out Change 11/4 into a mixed number.."
    `Let's work out ${example.question.replace(/[.?!]+\s*$/, "")}.`;
  const boardConclusion =
    built.conclusion ||
    (built.block.type === "column_method"
      ? `${built.block.question} = ${built.block.answer}`
      : answerSentence(example.question, String(answer ?? "")));

  const builderBlocks = [
    built.block,
    ...(Array.isArray(built.extraBlocks) ? built.extraBlocks : []),
  ];

  // Multiples/common-multiples builders own the complete comparison visual.
  // Do not retain unrelated AI column calculations beneath the ordered lists.
  if (
    built.builderId === "multiples_number_line" ||
    built.builderId === "order_of_operations" ||
    built.builderId === "coordinate_plot" ||
    built.builderId === "cuboid_volume" ||
    built.builderId === "fraction_equivalent"
  ) {
    return {
      ...next,
      whiteboard: {
        intro: boardIntro,
        blocks: builderBlocks,
        conclusion: boardConclusion,
      },
    };
  }

  if (!wb || !Array.isArray(wb.blocks) || wb.blocks.length === 0) {
    return {
      ...next,
      whiteboard: {
        intro: boardIntro,
        blocks: builderBlocks,
        conclusion: boardConclusion,
      },
    };
  }

  const primaryType = built.block.type;
  let replaced = false;
  const blocks = wb.blocks.map((block) => {
    if (replaced) return block;
    if (block.type === primaryType) {
      replaced = true;
      return built.block;
    }
    return block;
  });

  const dropTypes = new Set<string>([primaryType, "text"]);
  for (const extra of built.extraBlocks || []) dropTypes.add(extra.type);

  if (!replaced) {
    const filtered = blocks.filter((b) => !dropTypes.has(b.type));
    return {
      ...next,
      whiteboard: {
        ...wb,
        intro: boardIntro,
        blocks: [...builderBlocks, ...filtered],
        conclusion: boardConclusion,
      },
    };
  }

  // Drop competing LLM sketches of the same types as extras, keep primary replacement.
  const cleaned = blocks.filter(
    (b) => b.type === primaryType || !dropTypes.has(b.type),
  );
  const out: typeof cleaned = [];
  let extrasInserted = false;
  for (const b of cleaned) {
    out.push(b);
    if (!extrasInserted && b.type === primaryType) {
      out.push(...(built.extraBlocks || []));
      extrasInserted = true;
    }
  }
  if (!extrasInserted) out.push(...(built.extraBlocks || []));

  return {
    ...next,
    whiteboard: {
      ...wb,
      intro: boardIntro,
      blocks: out,
      conclusion: boardConclusion,
    },
  };
}

/**
 * If the worked-example question matches a registered builder, replace
 * column_method / place-value table digits and step captions with builder output.
 */
export function applyMethodBuilderToWorkedExample<T extends WorkedExampleLike>(
  example: T,
  topic?: string,
  subtopics?: string[],
): T & { teachingSteps?: TeachingStep[]; steps: string[]; answer: string } {
  const built = resolveBuild(example, topic, subtopics);
  const next = built ? applyBuiltToExample(example, built) : example;
  if (!next.whiteboard?.blocks) return next as T & {
    teachingSteps?: TeachingStep[];
    steps: string[];
    answer: string;
  };
  const fit = filterFitBlocks(next.whiteboard.blocks, next.question || "");
  if (fit.length === next.whiteboard.blocks.length) {
    return next as T & {
      teachingSteps?: TeachingStep[];
      steps: string[];
      answer: string;
    };
  }
  return {
    ...next,
    whiteboard: fit.length > 0 ? { ...next.whiteboard, blocks: fit } : undefined,
  } as T & { teachingSteps?: TeachingStep[]; steps: string[]; answer: string };
}

/**
 * The built-in methods each GCSE topic may use. See the guard in
 * applyMethodBuilderToWhiteboard for why this list exists.
 */
export const METHODS_FOR_TOPIC: Record<string, MethodBuilderId[]> = {
  "linear-equations": ["linear_equation"],
  "quadratic-equations": ["quadratic_solve"],
  "fractions-decimals-percentages": [
    "fraction_ops",
    "fraction_simplify",
    "fraction_equivalent",
    "fraction_number_line",
    "fdp_equivalence",
    "decimal_column",
  ],
  "integers-place-value": [
    "signed_number_line",
    "column_addition",
    "column_subtraction",
    "column_multiplication",
    "long_division",
    "decimal_column",
    "place_value_chart",
    "place_value_shift",
    "order_of_operations",
    "roman_numerals",
  ],
  "hcf-lcm": ["multiples_number_line"],
  angles: ["angle_diagram", "protractor_measure"],
  "area-perimeter": [
    "rect_perimeter_area",
    "rectilinear_perimeter",
    "counted_squares_area",
    "irregular_area_estimate",
  ],
  "volume-surface-area": ["cuboid_volume"],
  transformations: ["coordinate_plot"],
};

/**
 * For KS2 Ask AI chat: replace arithmetic column_method / place-value tables
 * with builder output when the question text parses cleanly.
 */
/**
 * Overlay a deterministic builder's working onto an LLM whiteboard.
 *
 * `agreesWithGroundTruth` is the safety rail, and it exists because of a real
 * incident: the linear builder mis-parsed "4x + 3 = 2x + 11" as "4x + 3 = 2",
 * REPLACED the model's correct x = 4 with x = -0.25, rewrote step 1 to the
 * equation it had imagined, and the CAS post-check then confirmed that wrong
 * answer against the wrong premise. A builder overriding a correct answer is
 * strictly worse than not running at all, so when an independent CAS result is
 * available and disagrees, the override is refused and the model's answer stands.
 */
export function applyMethodBuilderToWhiteboard(
  data: WhiteboardResponse,
  question: string,
  topic?: string,
  subtopics?: string[],
  opts?: {
    /**
     * Returns false when an independent source contradicts the builder's answer.
     * Omit it (or return true) when there is nothing to compare against — an
     * absent ground truth must not block the overlay, or arrows disappear from
     * every question CAS cannot solve.
     */
    agreesWithGroundTruth?: (builderAnswer: string) => boolean;
    /** "KS2" lets every method run: they were written for primary questions. */
    level?: string | null;
  },
): WhiteboardResponse {
  const fake: WorkedExampleLike = {
    question,
    steps: [],
    answer: "",
    whiteboard: {
      intro: data.intro || "",
      blocks: data.blocks,
      conclusion: data.conclusion || "",
    },
  };
  // In the chat, a built-in method is used only when the QUESTION is the sum.
  // Nothing is recovered from the model's own working.
  //
  // Recovering was written for worksheets, where each example states its
  // answer and a recovered build can be held to it. A chat answer states none,
  // and three times a correct answer was replaced by a piece of its own
  // working: a trapezium's area by "1/2 × 16 = 8", a straight-line graph by a
  // lesson on one of its points, and (3 × 10^4) × (2 × 10^5) by "10", from a
  // place-value table the model had drawn. The second attempt at a guard, that
  // the build's answer must appear in the model's conclusion, let the last one
  // through, because 10 does appear in "6 × 10^9". No guard on the answer can
  // tell a piece of working from the whole question; only the question can.
  const built = resolveBuild(fake, topic, subtopics, () => false);
  if (!built) return data;

  // A built-in method is used only on the topic it was written for.
  //
  // The methods find their numbers with patterns that match anywhere in a
  // sentence, and most were written for primary arithmetic. Asked a GCSE
  // question they still "match", and their working REPLACES the model's:
  //
  //   "Write 60 as a product of its prime factors"      -> a place-value chart of 60
  //   "a = (3, -2) and b = (1, 5). Work out a + 2b"     -> "3 is greater than -2"
  //   "Simplify the ratio 18 : 24"                      -> "the ratio has 42 parts"
  //   "The class 10 to 30 has a frequency of 40..."     -> a bar chart, "total 80"
  //   "Estimate the value of (4.8 x 31.2) / 0.49"       -> 305.6326530612, exactly
  //   "Angle AOB at the centre is 110..."               -> 180 - 110 = 70 (it is 55)
  //
  // Each of those was found one at a time. The topic plan already says what
  // the question is about, so it now decides: a method may run only when the
  // question's topic lists it. A topic with no entry uses none.
  const plan = opts?.level === "KS2" ? null : planForQuestion(question);
  if (/\bestimat/i.test(question)) return data;
  if (plan && !(METHODS_FOR_TOPIC[plan.id] ?? []).includes(built.builderId)) {
    console.warn(
      `[method-builder] ${built.builderId} is not a method for ${plan.id}; keeping the model's answer for: ${question.slice(0, 120)}`,
    );
    return data;
  }

  // Column and division builders keep their answer on the block, not on
  // `built.answer`. Reading only the latter meant this guard never ran for
  // them — which is every builder behind the 62,403 − 27,568 = 376 class.
  const blockAnswer = (built.block as { answer?: unknown }).answer;
  const builderAnswer = String(
    built.answer || (typeof blockAnswer === "string" ? blockAnswer : "") || "",
  );
  if (
    opts?.agreesWithGroundTruth &&
    builderAnswer &&
    !opts.agreesWithGroundTruth(builderAnswer)
  ) {
    console.warn(
      `[method-builder] refusing override: ${built.builderId} answered ` +
        `"${builderAnswer}" but the CAS ground truth disagrees — keeping the ` +
        `model's answer for: ${question.slice(0, 120)}`,
    );
    return data;
  }

  // The model has already answered the question, and so has the method. When
  // their answers differ, one of them misread it, and in every case found so
  // far it was the method (thirteen of them, the last two after the list of
  // topics above was already in place). So unless the algebra engine has
  // confirmed the method's answer, a disagreement keeps the model's.
  //
  // Primary questions are left as they were: there the methods are the
  // teaching, and their sums are checked against the question itself.
  if (opts?.level !== "KS2" && builderAnswer && !opts?.agreesWithGroundTruth) {
    const fromModel = valuesIn(data.conclusion || "", { parts: false }).map((c) => c.value);
    const fromMethod = valuesIn(builderAnswer, { parts: false }).map((c) => c.value);
    const near = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
    if (fromModel.length > 0 && fromMethod.length > 0 && !fromMethod.every((m) => fromModel.some((v) => near(v, m)))) {
      console.warn(
        `[method-builder] ${built.builderId} answered "${builderAnswer}" but the model answered ` +
          `"${(data.conclusion || "").slice(0, 80)}"; keeping the model's answer for: ${question.slice(0, 120)}`,
      );
      return data;
    }
  }

  const applied = applyBuiltToExample(fake, built);
  return {
    ...data,
    intro: applied.whiteboard?.intro || data.intro,
    blocks: applied.whiteboard?.blocks || data.blocks,
    teachingSteps: applied.teachingSteps || data.teachingSteps,
    conclusion: finishChatAnswer(question, applied.whiteboard?.conclusion || data.conclusion || ""),
  };
}

/**
 * The answer line of a built-in method, as the chat's Answer card shows it.
 *
 * The card is headed "Answer", so the answer alone is right (see
 * answerSentence). Two things were not: a fraction arrived as typed text,
 * "17/12", instead of being drawn as one, and when the question asked for a
 * mixed number it was still given top-heavy.
 */
export function finishChatAnswer(question: string, conclusion: string): string {
  const text = conclusion.trim();
  // Already a sentence, or already drawn: leave it.
  if (!text || text.includes("$") || /[A-Za-z]{3,}/.test(text.replace(/\\[a-zA-Z]+/g, ""))) return conclusion;

  const draw = (maths: string) =>
    maths
      .replace(/(-?\d+)\s*\/\s*(\d+)/g, "\\frac{$1}{$2}")
      .replace(/×/g, "\\times ")
      .replace(/÷/g, "\\div ")
      .replace(/°/g, "^{\\circ}")
      .replace(/\s+/g, " ")
      .trim();

  const fraction = text.match(/^(-?\d+)\s*\/\s*(\d+)$/);
  if (fraction) {
    const n = Number(fraction[1]);
    const d = Number(fraction[2]);
    const top = Math.abs(n);
    const drawn = `\\frac{${n}}{${d}}`;
    if (/mixed number/i.test(question) && d > 0 && top > d && top % d !== 0) {
      return `The answer is $${drawn} = ${n < 0 ? "-" : ""}${Math.floor(top / d)}\\frac{${top % d}}{${d}}$.`;
    }
    return `The answer is $${drawn}$.`;
  }

  // "x = 3, x = 2": the two answers to one equation.
  const roots = text.split(/\s*,\s*/);
  if (
    roots.length > 1 &&
    roots.every((r) => /^[a-z]\s*=\s*-?[\d./]+$/i.test(r)) &&
    new Set(roots.map((r) => r[0])).size === 1
  ) {
    return `So ${roots.map((r) => `$${draw(r)}$`).join(" or ")}.`;
  }
  // A sum and what it comes to: "23 × 47 = 1081".
  if (text.includes("=")) return `So $${draw(text)}$.`;
  return `The answer is $${draw(text)}$.`;
}

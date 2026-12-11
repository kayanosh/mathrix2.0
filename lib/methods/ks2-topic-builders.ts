/**
 * Wave 3 KS2 builders: angles, coordinates, bar charts, unit conversion, ratio, function machines.
 */

import type {
  ChartBlock,
  CoordinateGraphBlock,
  EquationStepBlock,
  LabeledShapeBlock,
  ProtractorBlock,
  TableBlock,
} from "@/types/whiteboard";
import type { MethodBuildResult, TeachingStep } from "@/lib/methods/types";
import { normalizeMathText } from "@/lib/methods/normalize-math-text";

export type AngleProblemKind =
  | "triangle"
  | "straight_line"
  | "around_point"
  | "vertically_opposite"
  | "quadrilateral";

/** Triangle / straight line / around a point missing angle. */
export function parseAngleProblem(
  text: string,
): { known: number[]; total: 180 | 360; kind: AngleProblemKind } | null {
  const t = normalizeMathText(text);
  if (!/\bangles?\b/i.test(t) && !/\b(straight line|around a point)\b/i.test(t)) {
    return null;
  }
  // This builder finds a MISSING angle from a known sum. A protractor
  // "measure and classify this angle" question has no missing angle at all —
  // claiming it produced a labeled_shape where the measure_angles contract
  // requires a protractor block (visual_mismatch -> 422), and computed a
  // nonsense "missing" value of 180 - 65. Decline so protractor_measure
  // handles it (DEF-028). Declining is safe: the taxonomy names angle_diagram
  // as preferred for these skills, and a preferred builder that returns null
  // simply falls through to the rest of the order.
  if (
    /protractor/i.test(t) &&
    !/missing|sum of|add up|remaining|find\s+(?:the\s+)?(?:value|size)\s+of/i.test(t)
  ) {
    return null;
  }
  const degrees = [...t.matchAll(/(\d+)\s*°/g)].map((m) => parseInt(m[1], 10));
  // Vertically opposite angles are equal: the angle opposite 68° is 68°.
  // (Read as a straight line, it came out as 112°.)
  // Where two lines cross, left and right (or top and bottom) are opposite
  // too: "The left angle is 47°. The right angle is labelled x" was served 133°.
  const crossing = /\blines?\b[^.]*\b(?:cross|intersect)\w*/i.test(t);
  const facing =
    crossing &&
    ((/\bleft\b/i.test(t) && /\bright\b(?!\s*angle(?:d|s)?\s*(?:triangle|\(|=))/i.test(t) && !/\b(?:top|bottom|upper|lower)\b/i.test(t)) ||
      (/\b(?:top|upper)\b/i.test(t) && /\b(?:bottom|lower)\b/i.test(t) && !/\b(?:left|right)\b/i.test(t)));
  if (/\bopposite\b/i.test(t) || facing) {
    if (degrees.length !== 1 || degrees[0] <= 0 || degrees[0] >= 180) return null;
    return { known: degrees, total: 360, kind: "vertically_opposite" };
  }
  // A quadrilateral's angles add to 360°. Three given, find the fourth.
  if (/\bquadrilateral\b/i.test(t) && !/\b(?:pentagon|hexagon|octagon|polygon)\b/i.test(t)) {
    if (degrees.length !== 3) return null;
    return { known: degrees, total: 360, kind: "quadrilateral" };
  }
  // Other polygons add to more than 360°, and drawing an angle has nothing to
  // find. Each was answered from 180°.
  if (/\b(?:polygon|pentagon|hexagon|octagon|parallelogram|rhombus|trapezium|kite|rectangle|square)\b|^\W*draw\b/i.test(t)) {
    return null;
  }
  // "around point O" too: read as a straight line, 120°, 95° and 65° gave −100°, not 80°.
  const explicitAroundPoint = /\b(around (?:a |the )?point(?: [A-Z]\b)?|at a point|full turn|360)\b/i.test(t);
  const explicitTriangle = /\btriangle\b/i.test(t);
  const explicitStraightLine = /\b(straight line|linear pair)\b/i.test(t);
  const total: 180 | 360 = explicitAroundPoint ? 360 : 180;
  const known = [...t.matchAll(/(\d+)\s*°/g)].map((m) => parseInt(m[1], 10));
  if (known.length === 0) {
    const plain = [...t.matchAll(/\b(\d{2,3})\b/g)].map((m) => parseInt(m[1], 10));
    const filtered = plain.filter((n) => n > 0 && n < total);
    if (filtered.length === 0) return null;
    known.push(...filtered.slice(0, 2));
  }
  const kind: AngleProblemKind = explicitAroundPoint
    ? "around_point"
    : explicitTriangle
      ? "triangle"
      : explicitStraightLine
        ? "straight_line"
        : known.length >= 2
          ? "triangle"
          : "straight_line";
  return { known, total, kind };
}

/**
 * Two straight lines crossing: the angle opposite a is a. Drawn as four rays
 * from O, each label across from its equal pair.
 */
function buildVerticallyOpposite(a: number): MethodBuildResult {
  const b = 180 - a;
  const shape: LabeledShapeBlock = {
    type: "labeled_shape",
    shape: "around_point",
    vertices: [{ label: "O" }],
    angles: [
      { vertex: "O", degrees: a, label: `${a}°` },
      { vertex: "O", degrees: b, label: `${b}°` },
      { vertex: "O", degrees: a, label: `x = ${a}°` },
      { vertex: "O", degrees: b, label: `${b}°` },
    ],
    caption: "Two straight lines crossing at O (not drawn to scale).",
  };
  const steps: EquationStepBlock = {
    type: "equation_steps",
    steps: [
      {
        stepNumber: 1,
        operationLabel: "Vertically opposite angles",
        explanation: "Where two straight lines cross, the angles opposite each other are equal.",
        rule: "Opposite angles are equal",
        latexBefore: `x \\text{ is opposite } ${a}^{\\circ}`,
        latexAfter: `x = ${a}^{\\circ}`,
        arrowDirection: "simplify",
      },
      {
        stepNumber: 2,
        operationLabel: "Check with the straight line",
        explanation: `Next to ${a}° on the straight line is ${b}°, and ${b}° + ${a}° = 180°.`,
        latexBefore: `${b} + ${a}`,
        latexAfter: `180^{\\circ}`,
        arrowDirection: "simplify",
      },
    ],
  };
  return {
    builderId: "angle_diagram",
    block: shape,
    extraBlocks: [steps],
    teachingSteps: [
      {
        title: "Opposite angle",
        explanation: `${a}°`,
        why: "Vertically opposite angles are equal.",
        narration: `The angle opposite ${a} degrees is also ${a} degrees.`,
        cellKeys: [],
        carryKeys: [],
        noteKeys: [],
        showAnswer: true,
      },
    ],
    captions: [`Opposite angle = ${a}°`],
    answer: `${a}°`,
    intro: "Find the vertically opposite angle.",
  };
}

/** A quadrilateral's angles add to 360°: the fourth is 360° minus the other three. */
function buildQuadrilateralAngle(known: number[]): MethodBuildResult {
  const sumKnown = known.reduce((a, b) => a + b, 0);
  const missing = 360 - sumKnown;
  const shape: LabeledShapeBlock = {
    type: "labeled_shape",
    shape: "polygon",
    vertices: [{ label: "A" }, { label: "B" }, { label: "C" }, { label: "D" }],
    angles: [
      ...known.map((d, i) => ({ vertex: ["A", "B", "C"][i], degrees: d, label: `${d}°` })),
      { vertex: "D", degrees: missing, label: "x" },
    ],
    caption: "Not drawn to scale.",
  };
  const steps: EquationStepBlock = {
    type: "equation_steps",
    steps: [
      {
        stepNumber: 1,
        operationLabel: "Angles in a quadrilateral",
        explanation: "The angles inside a quadrilateral add to 360°.",
        rule: "Quadrilateral total",
        latexBefore: known.map((k) => `${k}^{\\circ}`).join(" + ") + ` + x = 360^{\\circ}`,
        latexAfter: `x = 360^{\\circ} - ${sumKnown}^{\\circ}`,
        arrowDirection: "simplify",
      },
      {
        stepNumber: 2,
        operationLabel: "Find the missing angle",
        explanation: `360 − ${sumKnown} = ${missing}°.`,
        latexBefore: `360 - ${sumKnown}`,
        latexAfter: `${missing}^{\\circ}`,
        arrowDirection: "simplify",
      },
    ],
  };
  return {
    builderId: "angle_diagram",
    block: shape,
    extraBlocks: [steps],
    teachingSteps: [
      {
        title: "Missing angle",
        explanation: `${missing}°`,
        why: "Angles in a quadrilateral sum to 360°.",
        narration: `The missing angle is ${missing} degrees.`,
        cellKeys: [],
        carryKeys: [],
        noteKeys: [],
        showAnswer: true,
      },
    ],
    captions: [`Missing angle = ${missing}°`],
    answer: `${missing}°`,
    intro: "Find the missing angle (quadrilateral).",
  };
}

export function buildAngleDiagram(
  known: number[],
  total: 180 | 360,
  kind: AngleProblemKind,
): MethodBuildResult {
  if (kind === "vertically_opposite") return buildVerticallyOpposite(known[0]);
  if (kind === "quadrilateral") return buildQuadrilateralAngle(known);
  const sumKnown = known.reduce((a, b) => a + b, 0);
  const missing = total - sumKnown;
  const labels = [...known.map((d) => `${d}°`), `${missing}°`];
  const shape: LabeledShapeBlock = {
    type: "labeled_shape",
    shape: kind,
    vertices:
      kind === "triangle"
        ? [{ label: "A" }, { label: "B" }, { label: "C" }]
        : kind === "straight_line"
          ? [{ label: "A" }, { label: "O" }, { label: "B" }, { label: "C" }]
          : [{ label: "O" }],
    angles: labels.map((label, i) => ({
      vertex: kind === "triangle" ? (["A", "B", "C"][i] || "C") : "O",
      degrees: i < known.length ? known[i] : missing,
      label,
    })),
  };
  const rule =
    kind === "triangle"
      ? {
          operationLabel: "Angles in a triangle",
          explanation: "Interior angles in a triangle add to 180°.",
          short: "Triangle total",
          why: "Angles in a triangle sum to 180°.",
          intro: "triangle",
        }
      : kind === "around_point"
        ? {
            operationLabel: "Angles around a point",
            explanation: "Angles around a point add to 360°.",
            short: "Around a point",
            why: "Angles around a point sum to 360°.",
            intro: "around a point",
          }
        : {
            operationLabel: "Angles on a straight line",
            explanation: "Angles on a straight line add to 180°.",
            short: "Straight line",
            why: "Angles on a straight line sum to 180°.",
            intro: "straight line",
          };
  const steps: EquationStepBlock = {
    type: "equation_steps",
    steps: [
      {
        stepNumber: 1,
        operationLabel: rule.operationLabel,
        explanation: rule.explanation,
        rule: rule.short,
        latexBefore: known.map((k) => `${k}^{\\circ}`).join(" + ") + ` + x = ${total}^{\\circ}`,
        latexAfter: `x = ${total}^{\\circ} - ${sumKnown}^{\\circ}`,
        arrowDirection: "simplify",
      },
      {
        stepNumber: 2,
        operationLabel: "Find the missing angle",
        explanation: `${total} − ${sumKnown} = ${missing}°.`,
        latexBefore: `${total} - ${sumKnown}`,
        latexAfter: `${missing}^{\\circ}`,
        arrowDirection: "simplify",
      },
    ],
  };
  return {
    builderId: "angle_diagram",
    block: shape,
    extraBlocks: [steps],
    teachingSteps: [
      {
        title: "Missing angle",
        explanation: `${missing}°`,
        why: rule.why,
        narration: `The missing angle is ${missing} degrees.`,
        cellKeys: [],
        carryKeys: [],
        noteKeys: [],
        showAnswer: true,
      },
    ],
    captions: [`Missing angle = ${missing}°`],
    answer: `${missing}°`,
    intro: `Find the missing angle (${rule.intro}).`,
  };
}

export function parseCoordinatePlot(
  text: string,
): { points: { x: number; y: number; label: string }[] } | null {
  const t = normalizeMathText(text);
  if (!/\b(coordinate|plot|grid|quadrant|translate|reflect)\b/i.test(t)) return null;
  const pts: { x: number; y: number; label: string }[] = [];
  const re = /\(?\s*(-?\d+)\s*,\s*(-?\d+)\s*\)?/g;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(t)) !== null) {
    pts.push({
      x: parseInt(m[1], 10),
      y: parseInt(m[2], 10),
      label: String.fromCharCode(65 + i),
    });
    i++;
    if (i >= 6) break;
  }
  if (pts.length === 0) return null;
  return { points: pts };
}

export type CoordinateProblem =
  | { kind: "quadrant"; point: { x: number; y: number; label: string } }
  | {
      kind: "select_quadrant";
      quadrant: "I" | "II" | "III" | "IV";
      points: { x: number; y: number; label: string }[];
    }
  | { kind: "position"; point: { x: number; y: number; label: string } }
  | {
      kind: "translate";
      starts: { x: number; y: number; label: string }[];
      dx: number;
      dy: number;
    }
  | {
      kind: "translation_vector";
      start: { x: number; y: number };
      end: { x: number; y: number };
    }
  | {
      kind: "reflect";
      starts: { x: number; y: number; label: string }[];
      axis: "x" | "y";
      axisValue: number;
    };

function coordinatePairs(text: string): { x: number; y: number }[] {
  return [...text.matchAll(/\(?\s*(-?\d+)\s*,\s*(-?\d+)\s*\)?/g)].map(
    (match) => ({ x: Number(match[1]), y: Number(match[2]) }),
  );
}

function labelledCoordinatePairs(
  text: string,
): { x: number; y: number; label: string }[] {
  return [
    ...text.matchAll(/(?:\b([A-Z])\s*)?\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)/gi),
  ].map((match, index) => ({
    x: Number(match[2]),
    y: Number(match[3]),
    label: match[1]?.toUpperCase() || String.fromCharCode(65 + index),
  }));
}

function parseTranslationVector(text: string): { x: number; y: number } | null {
  const matrix = text.match(
    /\\begin\{(?:p|b)?matrix\}\s*(-?\d+)\s*\\\\+\s*(-?\d+)\s*\\end\{(?:p|b)?matrix\}/i,
  );
  if (matrix) return { x: Number(matrix[1]), y: Number(matrix[2]) };
  const binomial = text.match(
    /\\binom\s*\{\s*(-?\d+)\s*\}\s*\{\s*(-?\d+)\s*\}/i,
  );
  if (binomial) return { x: Number(binomial[1]), y: Number(binomial[2]) };
  const inline = text.match(
    /\b(?:by|vector)\s*(?:the\s+vector\s*)?\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)/i,
  );
  return inline ? { x: Number(inline[1]), y: Number(inline[2]) } : null;
}

function signedMovement(
  text: string,
  positiveWord: "right" | "up",
  negativeWord: "left" | "down",
): number | null {
  const words = `${positiveWord}|${negativeWord}`;
  const numberFirst = text.match(
    new RegExp(`(\\d+)\\s*(?:squares?|places?|units?)?\\s*(${words})`, "i"),
  );
  const wordFirst = text.match(
    new RegExp(`(${words})\\s*(?:by\\s*)?(\\d+)`, "i"),
  );
  const amount = Number(numberFirst?.[1] ?? wordFirst?.[2]);
  const direction = (numberFirst?.[2] ?? wordFirst?.[1] ?? "").toLowerCase();
  if (!Number.isFinite(amount) || !direction) return null;
  return direction === negativeWord ? -amount : amount;
}

/** Parse coordinate tasks before generic signed-number logic sees negative values. */
export function parseCoordinateProblem(text: string): CoordinateProblem | null {
  const t = normalizeMathText(text);
  if (!/\b(coordinate|point|quadrant|translate|translation|reflect|reflection)\b/i.test(t)) {
    return null;
  }
  const pairs = coordinatePairs(t);
  const labelledPairs = labelledCoordinatePairs(t);
  const label = t.match(/\bpoint\s+([A-Z])\b/i)?.[1]?.toUpperCase() || "P";

  const selectQuadrant = t.match(
    /\bwhich coordinate\b[\s\S]*?\bquadrant\s*(IV|III|II|I|[1-4])\b/i,
  );
  if (selectQuadrant && pairs.length > 0) {
    const quadrant = ({
      "1": "I",
      "2": "II",
      "3": "III",
      "4": "IV",
      I: "I",
      II: "II",
      III: "III",
      IV: "IV",
    } as const)[selectQuadrant[1].toUpperCase() as "1" | "2" | "3" | "4" | "I" | "II" | "III" | "IV"];
    return {
      kind: "select_quadrant",
      quadrant,
      points: pairs.map((point, index) => ({
        ...point,
        label: String.fromCharCode(65 + index),
      })),
    };
  }

  if (/\bwhich quadrant|\bwhat quadrant|\bquadrant contains\b/i.test(t) && pairs[0]) {
    return { kind: "quadrant", point: { ...pairs[0], label } };
  }

  if (
    /\b(?:write|find)\s+(?:the\s+)?translation vector\b|\bmoves?\s+from\b/i.test(t) &&
    pairs.length >= 2
  ) {
    return { kind: "translation_vector", start: pairs[0], end: pairs[1] };
  }

  if (/\btranslat(?:e|ed|ion)\b/i.test(t) && pairs[0]) {
    const horizontal = signedMovement(t, "right", "left");
    const vertical = signedMovement(t, "up", "down");
    const vector = parseTranslationVector(t);
    if (vector) {
      const starts = labelledPairs.filter(
        (point, index) =>
          !(
            index === labelledPairs.length - 1 &&
            labelledPairs.length > 1 &&
            point.x === vector.x &&
            point.y === vector.y &&
            /\b(?:by|vector)\s*(?:the\s+vector\s*)?\(\s*-?\d+\s*,/i.test(t)
          ),
      );
      return {
        kind: "translate",
        starts,
        dx: vector.x,
        dy: vector.y,
      };
    }
    if (horizontal !== null || vertical !== null) {
      return {
        kind: "translate",
        starts: labelledPairs,
        dx: horizontal || 0,
        dy: vertical || 0,
      };
    }
  }

  if (/\breflect(?:ed|ion)?\b/i.test(t) && pairs[0]) {
    const line = t.match(/\b(?:line\s+)?([xy])\s*=\s*(-?\d+)\b/i);
    const axisMatch = t.match(/\b([xy])[- ]?axis\b/i);
    if (line || axisMatch) {
      return {
        kind: "reflect",
        starts: labelledPairs,
        // Store the coordinate held constant by the mirror-line equation.
        // x-axis means y=0; y-axis means x=0.
        axis: (line?.[1]
          ? line[1].toLowerCase()
          : axisMatch?.[1]?.toLowerCase() === "x"
            ? "y"
            : "x") as "x" | "y",
        axisValue: line ? Number(line[2]) : 0,
      };
    }
  }

  const horizontal = signedMovement(t, "right", "left");
  const vertical = signedMovement(t, "up", "down");
  if (horizontal !== null && vertical !== null) {
    return {
      kind: "position",
      point: { x: horizontal, y: vertical, label },
    };
  }

  return null;
}

export function coordinateQuadrant(x: number, y: number): string {
  if (x === 0 && y === 0) return "the origin";
  if (x === 0) return "the y-axis";
  if (y === 0) return "the x-axis";
  if (x > 0 && y > 0) return "Quadrant I";
  if (x < 0 && y > 0) return "Quadrant II";
  if (x < 0 && y < 0) return "Quadrant III";
  return "Quadrant IV";
}

function coordinateGraph(
  points: { x: number; y: number; label: string }[],
  segments: CoordinateGraphBlock["segments"] = [],
): CoordinateGraphBlock {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const padding = 1;
  return {
    type: "coordinate_graph",
    xRange: [Math.min(0, ...xs) - padding, Math.max(0, ...xs) + padding],
    yRange: [Math.min(0, ...ys) - padding, Math.max(0, ...ys) + padding],
    plots: [],
    points: points.map((point) => ({
      point: { x: point.x, y: point.y },
      label: point.label,
    })),
    segments,
    grid: true,
    xLabel: "x",
    yLabel: "y",
  };
}

export function buildCoordinateProblem(problem: CoordinateProblem): MethodBuildResult {
  if (problem.kind === "select_quadrant") {
    const target = `Quadrant ${problem.quadrant}`;
    const selected = problem.points.find(
      (point) => coordinateQuadrant(point.x, point.y) === target,
    );
    if (!selected) throw new Error(`No coordinate lies in ${target}`);
    const answer = `(${selected.x},${selected.y})`;
    const teachingSteps: TeachingStep[] = [
      {
        title: "Recall the quadrant signs",
        explanation: `${target} has ${problem.quadrant === "I" || problem.quadrant === "IV" ? "positive" : "negative"} x and ${problem.quadrant === "I" || problem.quadrant === "II" ? "positive" : "negative"} y.`,
        why: "The signs identify the quadrant before you plot anything.",
        narration: `Recall the signs for ${target}.`,
        cellKeys: [], carryKeys: [], noteKeys: [],
      },
      {
        title: "Check each ordered pair",
        explanation: problem.points
          .map((point) => `(${point.x}, ${point.y}) is in ${coordinateQuadrant(point.x, point.y)}`)
          .join("; "),
        why: "Read x first and y second.",
        narration: `Check the signs in each ordered pair.`,
        cellKeys: [], carryKeys: [], noteKeys: [],
      },
      {
        title: "Choose the matching coordinate",
        explanation: `${answer} is in ${target}.`,
        why: "Its x and y signs match the target quadrant.",
        narration: `${answer} is the matching coordinate.`,
        cellKeys: [], carryKeys: [], noteKeys: [], showAnswer: true,
      },
    ];
    return {
      builderId: "coordinate_plot",
      block: coordinateGraph(
        problem.points.map((point) => ({
          ...point,
          label: `${point.label}(${point.x},${point.y})`,
        })),
      ),
      teachingSteps,
      captions: teachingSteps.map((step) => `${step.title}: ${step.explanation}`),
      answer,
      intro: `Match each coordinate's signs to ${target}.`,
    };
  }

  if (problem.kind === "quadrant") {
    const { x, y, label } = problem.point;
    const answer = coordinateQuadrant(x, y);
    const block = coordinateGraph([{ x, y, label: `${label}(${x},${y})` }]);
    const teachingSteps: TeachingStep[] = [
      {
        title: "Read the x-coordinate",
        explanation: `${x} is ${x < 0 ? "negative, so the point is left of the y-axis" : x > 0 ? "positive, so the point is right of the y-axis" : "zero, so the point is on the y-axis"}.`,
        why: "The first coordinate controls the horizontal position.",
        narration: `The x-coordinate is ${x}.`,
        cellKeys: [], carryKeys: [], noteKeys: [],
      },
      {
        title: "Read the y-coordinate",
        explanation: `${y} is ${y < 0 ? "negative, so the point is below the x-axis" : y > 0 ? "positive, so the point is above the x-axis" : "zero, so the point is on the x-axis"}.`,
        why: "The second coordinate controls the vertical position.",
        narration: `The y-coordinate is ${y}.`,
        cellKeys: [], carryKeys: [], noteKeys: [],
      },
      {
        title: "Name the region",
        explanation: `(${x}, ${y}) lies in ${answer}.`,
        why: "Match the signs of x and y to the four quadrants.",
        narration: `The point lies in ${answer}.`,
        cellKeys: [], carryKeys: [], noteKeys: [], showAnswer: true,
      },
    ];
    return {
      builderId: "coordinate_plot",
      block,
      teachingSteps,
      captions: teachingSteps.map((step) => `${step.title}: ${step.explanation}`),
      answer,
      intro: `Use the signs of (${x}, ${y}) to identify its quadrant.`,
    };
  }

  if (problem.kind === "position") {
    return buildCoordinatePlot([problem.point]);
  }

  if (problem.kind === "translation_vector") {
    const dx = problem.end.x - problem.start.x;
    const dy = problem.end.y - problem.start.y;
    const answer = `(${dx},${dy})`;
    const teachingSteps: TeachingStep[] = [
      {
        title: "Compare the x-coordinates",
        explanation: `${problem.end.x} − (${problem.start.x}) = ${dx}.`,
        why: "The horizontal change is the top number of the vector.",
        narration: `The horizontal change is ${dx}.`,
        cellKeys: [], carryKeys: [], noteKeys: [],
      },
      {
        title: "Compare the y-coordinates",
        explanation: `${problem.end.y} − (${problem.start.y}) = ${dy}.`,
        why: "The vertical change is the bottom number of the vector.",
        narration: `The vertical change is ${dy}.`,
        cellKeys: [], carryKeys: [], noteKeys: [],
      },
      {
        title: "Write the vector",
        explanation: `The translation vector is ${answer}.`,
        why: "Write horizontal change first, then vertical change.",
        narration: `The translation vector is ${dx}, ${dy}.`,
        cellKeys: [], carryKeys: [], noteKeys: [], showAnswer: true,
      },
    ];
    return {
      builderId: "coordinate_plot",
      block: coordinateGraph(
        [
          { ...problem.start, label: `Start (${problem.start.x},${problem.start.y})` },
          { ...problem.end, label: `End (${problem.end.x},${problem.end.y})` },
        ],
        [{ from: problem.start, to: problem.end, color: "#f59e0b", style: "dashed", label: "translation" }],
      ),
      teachingSteps,
      captions: teachingSteps.map((step) => `${step.title}: ${step.explanation}`),
      answer,
      intro: "Subtract the start coordinates from the end coordinates.",
    };
  }

  if (problem.kind === "translate") {
    const images = problem.starts.map((start) => ({
      x: start.x + problem.dx,
      y: start.y + problem.dy,
      label: `${start.label}′`,
      source: start,
    }));
    const answer = images.length === 1
      ? `(${images[0].x},${images[0].y})`
      : images.map((point) => `${point.label}=(${point.x},${point.y})`).join(", ");
    const block = coordinateGraph(
      [
        ...problem.starts.map((point) => ({
          ...point,
          label: `${point.label}(${point.x},${point.y})`,
        })),
        ...images.map((point) => ({
          x: point.x,
          y: point.y,
          label: `${point.label}(${point.x},${point.y})`,
        })),
      ],
      images.map((point) => ({
        from: point.source,
        to: { x: point.x, y: point.y },
        color: "#f59e0b",
        style: "dashed" as const,
        label: "translation",
      })),
    );
    const teachingSteps: TeachingStep[] = [
      {
        title: "Identify every starting vertex",
        explanation: problem.starts.map((point) => `${point.label}(${point.x}, ${point.y})`).join("; "),
        why: "A translation moves a point without turning or reflecting it.",
        narration: `Identify every starting vertex.`,
        cellKeys: [], carryKeys: [], noteKeys: [],
      },
      {
        title: "Apply the horizontal move",
        explanation: images.map((point) => `${point.source.label}: ${point.source.x} ${problem.dx < 0 ? "−" : "+"} ${Math.abs(problem.dx)} = ${point.x}`).join("; "),
        why: "The first vector number changes x.",
        narration: `Apply the horizontal move to every vertex.`,
        cellKeys: [], carryKeys: [], noteKeys: [],
      },
      {
        title: "Apply the vertical move",
        explanation: `${images.map((point) => `${point.source.label}: ${point.source.y} ${problem.dy < 0 ? "−" : "+"} ${Math.abs(problem.dy)} = ${point.y}`).join("; ")}. Final image: ${answer}.`,
        why: "The second vector number changes y.",
        narration: `Apply the vertical move and write every image coordinate.`,
        cellKeys: [], carryKeys: [], noteKeys: [], showAnswer: true,
      },
    ];
    return {
      builderId: "coordinate_plot", block, teachingSteps,
      captions: teachingSteps.map((step) => `${step.title}: ${step.explanation}`),
      answer,
      intro: `Add the translation vector to the point, x first and then y.`,
    };
  }

  const { starts, axis, axisValue } = problem;
  const images = starts.map((start) => ({
    x: axis === "x" ? 2 * axisValue - start.x : start.x,
    y: axis === "y" ? 2 * axisValue - start.y : start.y,
    label: `${start.label}′`,
    source: start,
  }));
  const answer = images.length === 1
    ? `(${images[0].x},${images[0].y})`
    : images.map((point) => `${point.label}=(${point.x},${point.y})`).join(", ");
  const unchanged = axis === "x" ? "y" : "x";
  const changed = axis;
  const teachingSteps: TeachingStep[] = [
    {
      title: "Find the mirror line",
      explanation: `Reflect in ${axis} = ${axisValue}.`,
      why: "The image must be the same perpendicular distance from the mirror line.",
      narration: `The mirror line is ${axis} equals ${axisValue}.`,
      cellKeys: [], carryKeys: [], noteKeys: [],
    },
    {
      title: `Keep ${unchanged} unchanged`,
      explanation: starts.map((point) => `${point.label}: ${unchanged} stays ${point[unchanged]}`).join("; "),
      why: `Moving perpendicular to this mirror line does not change ${unchanged}.`,
      narration: `Keep the ${unchanged}-coordinate the same.`,
      cellKeys: [], carryKeys: [], noteKeys: [],
    },
    {
      title: `Reflect the ${changed}-coordinate`,
      explanation: `The image coordinates are ${answer}.`,
      why: "The original point and image are equally far from the mirror line.",
      narration: `Write every reflected image coordinate.`,
      cellKeys: [], carryKeys: [], noteKeys: [], showAnswer: true,
    },
  ];
  const reflectionBlock = coordinateGraph(
    [
      ...starts.map((point) => ({ ...point, label: `${point.label}(${point.x},${point.y})` })),
      ...images.map((point) => ({ x: point.x, y: point.y, label: `${point.label}(${point.x},${point.y})` })),
    ],
    images.map((point) => ({
      from: point.source,
      to: { x: point.x, y: point.y },
      color: "#f59e0b",
      style: "dashed" as const,
      label: "reflection",
    })),
  );
  const mirrorSegment = axis === "x"
    ? {
        from: { x: axisValue, y: reflectionBlock.yRange[0] },
        to: { x: axisValue, y: reflectionBlock.yRange[1] },
        color: "#ef4444",
        style: "solid" as const,
        label: `x = ${axisValue}`,
      }
    : {
        from: { x: reflectionBlock.xRange[0], y: axisValue },
        to: { x: reflectionBlock.xRange[1], y: axisValue },
        color: "#ef4444",
        style: "solid" as const,
        label: `y = ${axisValue}`,
      };
  reflectionBlock.segments = [mirrorSegment, ...(reflectionBlock.segments || [])];
  return {
    builderId: "coordinate_plot",
    block: reflectionBlock,
    teachingSteps,
    captions: teachingSteps.map((step) => `${step.title}: ${step.explanation}`),
    answer,
    intro: `Reflect the point the same distance across ${axis} = ${axisValue}.`,
  };
}

export function buildCoordinatePlot(
  points: { x: number; y: number; label: string }[],
): MethodBuildResult {
  const block = coordinateGraph(
    points.map((point) => ({
      ...point,
      label: `${point.label}(${point.x},${point.y})`,
    })),
  );
  const teachingSteps: TeachingStep[] = [
    {
      title: "Read the x-coordinate",
      explanation: points.map((p) => `${p.label}: move ${Math.abs(p.x)} ${p.x < 0 ? "left" : "right"}`).join("; "),
      why: "The first coordinate is the horizontal movement from the origin.",
      narration: `Read the x-coordinate first.`,
      cellKeys: [],
      carryKeys: [],
      noteKeys: [],
    },
    {
      title: "Read the y-coordinate",
      explanation: points.map((p) => `${p.label}: move ${Math.abs(p.y)} ${p.y < 0 ? "down" : "up"}`).join("; "),
      why: "The second coordinate is the vertical movement.",
      narration: `Now read the y-coordinate.`,
      cellKeys: [], carryKeys: [], noteKeys: [],
    },
    {
      title: "Write the ordered pair",
      explanation: points.map((p) => `${p.label} = (${p.x}, ${p.y})`).join("; "),
      why: "Coordinates are always written in the order (x, y).",
      narration: `Write x first, then y.`,
      cellKeys: [], carryKeys: [], noteKeys: [], showAnswer: true,
    },
  ];
  return {
    builderId: "coordinate_plot",
    block,
    teachingSteps,
    captions: teachingSteps.map((s) => s.explanation),
    answer: points.map((p) => `(${p.x},${p.y})`).join(", "),
    intro: `Let's plot these coordinates on a grid.`,
  };
}

export function parseBarChart(
  text: string,
): { bars: { label: string; value: number }[] } | null {
  const t = normalizeMathText(text);
  if (!/\b(bar chart|bar graph|pictogram|frequency)\b/i.test(t)) return null;
  const bars: { label: string; value: number }[] = [];
  const re = /([A-Za-z][A-Za-z\s]{0,12}?)\s*[:=]\s*(\d+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t)) !== null) {
    bars.push({ label: m[1].trim(), value: parseInt(m[2], 10) });
  }
  if (bars.length < 2) {
    // fallback demo-ish parse of "Red 3, Blue 5"
    const re2 = /([A-Za-z]+)\s+(\d+)/g;
    while ((m = re2.exec(t)) !== null) {
      bars.push({ label: m[1], value: parseInt(m[2], 10) });
    }
  }
  return bars.length >= 2 ? { bars: bars.slice(0, 8) } : null;
}

export function buildBarChart(
  bars: { label: string; value: number }[],
): MethodBuildResult {
  const chart: ChartBlock = {
    type: "chart",
    chartType: "bar",
    title: "Bar chart",
    xLabel: "Category",
    yLabel: "Frequency",
    bars: bars.map((b, i) => ({
      label: b.label,
      value: b.value,
      color: ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"][i % 5],
    })),
  };
  const table: TableBlock = {
    type: "table",
    headers: ["Category", "Frequency"],
    rows: bars.map((b) => [b.label, String(b.value)]),
  };
  const total = bars.reduce((s, b) => s + b.value, 0);
  return {
    builderId: "bar_chart_stats",
    block: chart,
    extraBlocks: [table],
    teachingSteps: [
      {
        title: "Read the chart",
        explanation: `Total frequency = ${total}. Tallest bar is ${
          [...bars].sort((a, b) => b.value - a.value)[0].label
        }.`,
        narration: `Here's the bar chart from the data.`,
        cellKeys: [],
        carryKeys: [],
        noteKeys: [],
        showAnswer: true,
      },
    ],
    captions: [`Total = ${total}`],
    answer: `total ${total}`,
    intro: `Let's show this data on a bar chart.`,
  };
}

/**
 * Unit tokens, LONGEST FIRST. Order is load-bearing: regex alternation is
 * ordered, so listing "m" before "millimetres" made "Convert 5 m to
 * millimetres" parse as m -> m and answer "5 m" instead of 5000 mm — a silently
 * wrong conversion, not a miss (DEF-027). Spelled-out names are included
 * because the model writes "Convert 3 l to millilitres" far more often than
 * "3 l to ml", and those were previously invisible to the builder entirely.
 */
const UNIT_ALTERNATION = [
  "kilometres", "kilometers", "kilometre", "kilometer",
  "millimetres", "millimeters", "millimetre", "millimeter",
  "centimetres", "centimeters", "centimetre", "centimeter",
  "millilitres", "milliliters", "millilitre", "milliliter",
  "kilograms", "kilogram",
  "metres", "meters", "metre", "meter",
  "litres", "liters", "litre", "liter",
  "grams", "gram",
  "km", "mm", "cm", "ml", "kg", "m", "g", "l",
].join("|");

/** Canonical abbreviation for any accepted spelling. */
function canonicalUnit(raw: string): string | null {
  const u = raw.toLowerCase();
  if (/^kilometre|^kilometer|^km$/.test(u)) return "km";
  if (/^millimetre|^millimeter|^mm$/.test(u)) return "mm";
  if (/^centimetre|^centimeter|^cm$/.test(u)) return "cm";
  if (/^millilitre|^milliliter|^ml$/.test(u)) return "ml";
  if (/^kilogram|^kg$/.test(u)) return "kg";
  if (/^metre|^meter|^m$/.test(u)) return "m";
  if (/^litre|^liter|^l$/.test(u)) return "l";
  if (/^gram|^g$/.test(u)) return "g";
  return null;
}

/** "3", "0.25", "1/4" or "2 1/2" as a number; null if it is none of those. */
function amountToNumber(raw: string): number | null {
  const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(raw.trim());
  if (mixed) {
    const denominator = Number(mixed[3]);
    return denominator === 0 ? null : Number(mixed[1]) + Number(mixed[2]) / denominator;
  }
  const fraction = /^(\d+)\/(\d+)$/.exec(raw.trim());
  if (fraction) {
    const denominator = Number(fraction[2]);
    return denominator === 0 ? null : Number(fraction[1]) / denominator;
  }
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

export function parseUnitConversion(
  text: string,
): { value: number; from: string; to: string; factor: number } | null {
  const t = normalizeMathText(text);

  // The whole amount, not just the digits touching the unit. This used to be
  // `\d+(?:\.\d+)?`, which in "1/4 kg" matched only the "4" — so a quarter of
  // a kilogram was converted as 4 kg and answered 4000 g. The lookbehind stops
  // a match from starting part-way through a number or fraction.
  const AMOUNT = String.raw`(?<![\d/.])(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)`;

  // "Convert 3 l to millilitres" / "3l into ml" / "5 m = ? cm"
  let m = t.match(
    new RegExp(
      `${AMOUNT}\\s*(${UNIT_ALTERNATION})\\b\\s*(?:to|into|=|in)\\s*(${UNIT_ALTERNATION})\\b`,
      "i",
    ),
  );
  let rawFrom = m?.[2];
  let rawTo = m?.[3];
  let rawValue = m?.[1];

  // "How many metres are in 5 kilometres?" — target unit stated FIRST, so the
  // capture order is reversed relative to the pattern above.
  if (!m) {
    m = t.match(
      new RegExp(
        `how many\\s+(${UNIT_ALTERNATION})\\b[^.?]*?\\b(?:are\\s+|is\\s+)?in\\s+${AMOUNT}\\s*(${UNIT_ALTERNATION})\\b`,
        "i",
      ),
    );
    if (m) { rawTo = m[1]; rawValue = m[2]; rawFrom = m[3]; }
  }

  if (!m || !rawFrom || !rawTo || !rawValue) return null;
  const value = amountToNumber(rawValue);
  if (value === null) return null;
  const from = canonicalUnit(rawFrom);
  const to = canonicalUnit(rawTo);
  if (!from || !to || from === to) return null;
  const scale: Record<string, number> = {
    km: 1000,
    m: 1,
    cm: 0.01,
    mm: 0.001,
    kg: 1000,
    g: 1,
    l: 1000,
    ml: 1,
  };
  // Convert via base unit within family
  const length = new Set(["km", "m", "cm", "mm"]);
  const mass = new Set(["kg", "g"]);
  const vol = new Set(["l", "ml"]);
  const sameFamily =
    (length.has(from) && length.has(to)) ||
    (mass.has(from) && mass.has(to)) ||
    (vol.has(from) && vol.has(to));
  if (!sameFamily) return null;
  const factor = scale[from] / scale[to];
  return { value, from, to, factor };
}

/**
 * Metric conversions are all powers of ten, so any repeating tail is an IEEE754
 * artefact rather than real precision: 4.6 x 100 evaluates to
 * 459.99999999999994, and 0.01 / 0.001 to 9.999999999999998. Left raw, a Year 5
 * pupil would be shown "459.99999999999994 cm" and told to "multiply by
 * 9.999999999999998" (DEF-027).
 */
function tidyMetric(n: number): number {
  return Number(n.toPrecision(12));
}

export function buildUnitConversion(
  value: number,
  from: string,
  to: string,
  factorRaw: number,
): MethodBuildResult {
  const factor = tidyMetric(factorRaw);
  const result = tidyMetric(value * factor);
  const multiply = factor >= 1;
  const steps: EquationStepBlock = {
    type: "equation_steps",
    steps: [
      {
        stepNumber: 1,
        operationLabel: multiply ? "Multiply" : "Divide",
        explanation: multiply
          ? `Going to a smaller unit: multiply by ${factor}.`
          : `Going to a larger unit: multiply by ${factor} (or divide by ${tidyMetric(1 / factor)}).`,
        latexBefore: `${value}\\,\\mathrm{${from}}`,
        latexAfter: `${value} \\times ${factor} = ${result}\\,\\mathrm{${to}}`,
        arrowDirection: "simplify",
      },
    ],
  };
  const table: TableBlock = {
    type: "table",
    headers: ["From", "Operation", "To"],
    rows: [[`${value} ${from}`, `× ${factor}`, `${result} ${to}`]],
  };
  return {
    builderId: "unit_conversion",
    block: table,
    extraBlocks: [steps],
    teachingSteps: [
      {
        title: "Convert",
        explanation: `${value} ${from} = ${result} ${to}`,
        why: multiply
          ? "Smaller units need a bigger number."
          : "Larger units need a smaller number.",
        narration: `${value} ${from} equals ${result} ${to}.`,
        cellKeys: [],
        carryKeys: [],
        noteKeys: [],
        showAnswer: true,
      },
    ],
    captions: [`${value} ${from} = ${result} ${to}`],
    answer: `${result} ${to}`,
    intro: `Convert ${value} ${from} into ${to}.`,
  };
}

export function parseRatio(
  text: string,
): { parts: number[]; total?: number } | null {
  const t = normalizeMathText(text);
  if (!/\bratio\b|\bproportion\b|\bshare\b/i.test(t)) return null;
  const m = t.match(/(\d+)\s*:\s*(\d+)(?:\s*:\s*(\d+))?/);
  if (!m) return null;
  const parts = [parseInt(m[1], 10), parseInt(m[2], 10)];
  if (m[3]) parts.push(parseInt(m[3], 10));
  const totalM = t.match(/(?:total|altogether|shared?)\s*(\d+)/i);
  return { parts, total: totalM ? parseInt(totalM[1], 10) : undefined };
}

export function buildRatioTable(
  parts: number[],
  total?: number,
): MethodBuildResult {
  const sum = parts.reduce((a, b) => a + b, 0);
  const rows: string[][] = [
    ["Parts", ...parts.map(String), `Total ${sum}`],
  ];
  let shares: number[] | undefined;
  if (total != null && sum > 0) {
    const unit = total / sum;
    shares = parts.map((p) => p * unit);
    rows.push(["Share", ...shares.map(String), String(total)]);
  }
  const table: TableBlock = {
    type: "table",
    headers: ["", ...parts.map((_, i) => `Part ${i + 1}`), "Total"],
    rows,
    caption: `Ratio ${parts.join(":")}`,
  };
  return {
    builderId: "ratio_table",
    block: table,
    teachingSteps: [
      {
        title: "Ratio parts",
        explanation:
          total != null && shares
            ? `Unit = ${total}/${sum}. Shares: ${shares.join(", ")}.`
            : `The ratio has ${sum} parts altogether.`,
        why: "Each 'part' is the same size.",
        narration: `Let's share in the ratio ${parts.join(" to ")}.`,
        cellKeys: [],
        carryKeys: [],
        noteKeys: [],
        showAnswer: true,
      },
    ],
    captions: [`Ratio ${parts.join(":")}`],
    answer:
      shares != null ? shares.join(", ") : parts.join(":"),
    intro: `Share in the ratio ${parts.join(":")}.`,
  };
}

export function parseFunctionMachine(
  text: string,
): { input: number; inputs: number[]; ops: { op: string; n: number }[] } | null {
  const t = normalizeMathText(text);
  if (!/\b(function machine|inputs?|outputs?|then|the rule is)\b/i.test(t)) return null;
  // "inputs 1, 2, 3 and 4" — note the PLURAL. `input\s*(\d+)` cannot match
  // "inputs 1" (the "s" is not whitespace), so these fell through to
  // column_addition, which showed a column-arithmetic board for a function
  // machine question (DEF-029). Take the first stated input here; the
  // multi-input table is produced by parseFunctionMachineTable below.
  const inputM =
    t.match(/inputs?\s*(?:of\s*)?(-?\d+)/i) || t.match(/\b(-?\d+)\s*(?:→|->|then)/);
  if (!inputM) return null;
  const input = parseInt(inputM[1], 10);
  const ops: { op: string; n: number }[] = [];
  const re = /([++\-−×x*÷/]|plus|minus|times|divide(?:d)?\s+by)\s*(\d+)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t)) !== null) {
    const raw = m[1].toLowerCase();
    let op = "+";
    if (raw.includes("minus") || raw === "-" || raw === "−") op = "-";
    else if (raw.includes("times") || raw === "×" || raw === "x" || raw === "*")
      op = "×";
    else if (raw.includes("div") || raw === "÷" || raw === "/") op = "÷";
    else op = "+";
    ops.push({ op, n: parseInt(m[2], 10) });
  }
  if (ops.length === 0) return null;
  // "for inputs 1, 2, 3 and 4" — collect the whole list so the table can show
  // every input/output pair the question actually asks for, rather than
  // silently answering only the first (DEF-029).
  let inputs = [input];
  const listM = t.match(/inputs?\s*(?:of\s*)?((?:-?\d+\s*(?:,|and|&)\s*)+-?\d+)/i);
  if (listM) {
    const parsed = listM[1]
      .split(/\s*(?:,|and|&)\s*/)
      .map((v) => parseInt(v, 10))
      .filter((v) => Number.isFinite(v));
    if (parsed.length > 1) inputs = parsed.slice(0, 8);
  }
  return { input: inputs[0], inputs, ops };
}

function applyOps(start: number, ops: { op: string; n: number }[]): number {
  let v = start;
  for (const o of ops) {
    if (o.op === "+") v += o.n;
    else if (o.op === "-") v -= o.n;
    else if (o.op === "×") v *= o.n;
    else if (o.op === "÷") v /= o.n;
  }
  return v;
}

/**
 * "The rule is x3 + 2. Find the output values for inputs 1, 2, 3 and 4" asks
 * for FOUR outputs. Showing a single-input trace would answer a question that
 * wasn't asked, so when several inputs are stated the board becomes an
 * input/output table — which is also exactly what the `algebra` visual
 * contract wants (table | equation_steps). See DEF-029.
 */
export function buildFunctionMachineTable(
  inputs: number[],
  ops: { op: string; n: number }[],
): MethodBuildResult {
  const ruleText = ops.map((o) => `${o.op} ${o.n}`).join(" then ");
  const pairs = inputs.map((i) => [i, applyOps(i, ops)] as const);
  const table: TableBlock = {
    type: "table",
    headers: ["Input", "Output"],
    rows: pairs.map(([i, o]) => [String(i), String(o)]),
    caption: `Rule: ${ruleText}`,
  };
  const teachingSteps: TeachingStep[] = [
    {
      title: "Read the rule",
      explanation: `The rule is ${ruleText}. Apply it to each input in turn.`,
      why: "The same rule is used for every input.",
      narration: `The rule is ${ruleText}.`,
      cellKeys: [], carryKeys: [], noteKeys: [],
    },
    {
      title: "Work through one input",
      explanation: `Input ${pairs[0][0]}: ${ops
        .reduce<{ text: string[]; v: number }>((acc, o) => {
          const before = acc.v;
          const after = applyOps(before, [o]);
          acc.text.push(`${before} ${o.op} ${o.n} = ${after}`);
          return { text: acc.text, v: after };
        }, { text: [], v: pairs[0][0] })
        .text.join(", then ")}.`,
      why: "Doing one input carefully shows the pattern for the rest.",
      narration: `Start with input ${pairs[0][0]}.`,
      cellKeys: [], carryKeys: [], noteKeys: [],
    },
    {
      title: "Complete the table",
      explanation: pairs.map(([i, o]) => `${i} → ${o}`).join("; ") + ".",
      why: "Every input follows the same rule, so the outputs form a pattern.",
      narration: "Fill in the remaining outputs.",
      cellKeys: [], carryKeys: [], noteKeys: [], showAnswer: true,
    },
  ];
  return {
    builderId: "function_machine",
    block: table,
    teachingSteps,
    captions: teachingSteps.map((s) => s.explanation),
    answer: pairs.map(([, o]) => String(o)).join(", "),
    intro: `Apply the rule ${ruleText} to each input.`,
  };
}

export function buildFunctionMachine(
  input: number,
  ops: { op: string; n: number }[],
): MethodBuildResult {
  let current = input;
  const rows: string[][] = [["Input", String(input)]];
  const steps: EquationStepBlock["steps"] = [];
  ops.forEach((o, i) => {
    const before = current;
    if (o.op === "+") current += o.n;
    else if (o.op === "-") current -= o.n;
    else if (o.op === "×") current *= o.n;
    else if (o.op === "÷") current /= o.n;
    rows.push([`${o.op} ${o.n}`, String(current)]);
    steps.push({
      stepNumber: i + 1,
      operationLabel: `${o.op} ${o.n}`,
      explanation: `${before} ${o.op} ${o.n} = ${current}`,
      latexBefore: String(before),
      latexAfter: String(current),
      arrowDirection: "simplify",
    });
  });
  rows.push(["Output", String(current)]);
  const table: TableBlock = {
    type: "table",
    headers: ["Stage", "Value"],
    rows,
    caption: "Function machine",
  };
  return {
    builderId: "function_machine",
    block: table,
    extraBlocks: [{ type: "equation_steps", steps }],
    teachingSteps: [
      {
        title: "Output",
        explanation: String(current),
        why: "Do each machine step in order.",
        narration: `The output is ${current}.`,
        cellKeys: [],
        carryKeys: [],
        noteKeys: [],
        showAnswer: true,
      },
    ],
    captions: [`Output = ${current}`],
    answer: String(current),
    intro: `Follow the function machine from input ${input}.`,
  };
}

// silence unused import warning if any
void normalizeMathText;

/**
 * Measuring an angle with a protractor (DEF-028).
 *
 * The `measure_angles` visual contract requires a `protractor` block, but no
 * deterministic builder ever emitted one — buildAngleDiagram() solves a
 * different problem (missing angles in a shape) and returns a labeled_shape.
 * So every "measure this angle" question depended entirely on the LLM
 * volunteering a protractor block, and produced `visual_mismatch` -> 422 when
 * it did not, with no repair path.
 *
 * Teaching order follows lib/ks2-required-visuals.ts: ESTIMATE against a right
 * angle first (revealReading: false), then reveal the reading.
 */
export interface ProtractorMeasureProblem {
  degrees: number;
  vertex?: string;
  /** The question asks for a CLASSIFICATION, not just a reading. */
  classify: boolean;
}

export function classifyAngle(deg: number): string {
  if (deg < 90) return "acute";
  if (deg === 90) return "a right angle";
  if (deg < 180) return "obtuse";
  if (deg === 180) return "a straight line";
  return "reflex";
}

export function parseProtractorMeasure(
  text: string,
): ProtractorMeasureProblem | null {
  const t = normalizeMathText(text);
  // Must be a MEASURING question, not "find the missing angle in a triangle".
  if (!/protractor|measure\w*\s+(?:the\s+)?angle|angle[^.?]*\bmeasure/i.test(t)) {
    return null;
  }
  if (/missing|sum of|add up|remaining/i.test(t)) return null;
  // Prefer the largest stated reading that is a plausible protractor value;
  // "one arm starts at 0°, the other reaches 120°" states both 0 and 120.
  const all = [...t.matchAll(/(\d+(?:\.\d+)?)\s*(?:°|degrees?)/gi)]
    .map((m) => Number(m[1]))
    .filter((d) => d > 0 && d <= 180);
  if (all.length === 0) return null;
  const degrees = Math.max(...all);
  const vertex = t.match(/\bvertex\s+([A-Z])\b/i)?.[1]?.toUpperCase()
    ?? t.match(/\bangle\s+([A-Z])([A-Z])([A-Z])\b/)?.[2];
  return { degrees, vertex, classify: /\bclassif\w*/i.test(t) };
}

export function buildProtractorMeasure(
  problem: ProtractorMeasureProblem,
): MethodBuildResult {
  const { degrees, vertex } = problem;
  const family = classifyAngle(degrees);
  const compare =
    degrees < 90 ? "smaller than a right angle" :
    degrees === 90 ? "exactly a right angle" :
    degrees === 180 ? "a straight line" : "larger than a right angle";

  const estimateBlock: ProtractorBlock = {
    type: "protractor",
    angle: degrees,
    vertex,
    revealReading: false,
    caption: "Estimate first: is it bigger or smaller than a right angle?",
  };
  const measureBlock: ProtractorBlock = {
    type: "protractor",
    angle: degrees,
    vertex,
    revealReading: true,
    caption: `The angle measures ${degrees}°.`,
  };

  const teachingSteps: TeachingStep[] = [
    {
      title: "Line up the protractor",
      explanation: `Put the centre of the protractor on the vertex${vertex ? ` ${vertex}` : ""} and one arm along 0°.`,
      why: "A reading is only correct if the centre sits exactly on the vertex.",
      narration: "Line the protractor up with the vertex and the zero line.",
      cellKeys: [], carryKeys: [], noteKeys: [],
    },
    {
      title: "Estimate before measuring",
      explanation: `This angle looks ${compare}, so expect ${family === "a right angle" ? "about 90°" : family === "acute" ? "less than 90°" : "more than 90°"}.`,
      why: "Estimating first catches reading the wrong scale.",
      narration: `Compare it with a right angle: it is ${compare}.`,
      cellKeys: [], carryKeys: [], noteKeys: [],
    },
    {
      title: "Read the correct scale",
      explanation: `Following the arm from 0°, the reading is ${degrees}°, so the angle is ${family}.`,
      why: "Use the scale that starts at 0° on your baseline arm.",
      narration: `The angle measures ${degrees} degrees.`,
      cellKeys: [], carryKeys: [], noteKeys: [], showAnswer: true,
    },
  ];

  return {
    builderId: "protractor_measure",
    block: estimateBlock,
    extraBlocks: [measureBlock],
    teachingSteps,
    captions: teachingSteps.map((s) => s.explanation),
    // "Classify it" wants the CLASSIFICATION, not a bare reading. Answering
    // such a question with "45°" would have overwritten correct pupil-facing
    // prose ("It is an acute angle because 42° < 90°") with a number — the
    // exact DEF-025 failure mode. A full sentence is correct for the classify
    // form and at least as rich as what it replaces (DEF-028).
    answer: problem.classify
      ? `It is ${family}, because ${degrees}° is ${
          degrees < 90 ? "less than" : degrees === 90 ? "exactly" : "greater than"
        } 90°.`
      : `${degrees}°`,
    intro: "Estimate the angle first, then measure it with the protractor.",
  };
}

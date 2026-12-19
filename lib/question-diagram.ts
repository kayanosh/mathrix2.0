/**
 * A picture with a question: a shape, a graph, a chart, a table, a Venn
 * diagram, a tree or a number line, for the questions on topic tests, the
 * end-of-topic exams, the questions by grade and the grade test.
 *
 * The writer never draws. It describes the picture as data, in the same blocks
 * the chat's answers use, and the site draws it (components/whiteboard/blocks):
 * a graph from its equation, a triangle from its sides and angles. So the
 * lines are exact. What can still go wrong is the description itself, and that
 * is what this file checks before a question is kept:
 *
 *   - it is a picture the site can draw, with what each kind needs;
 *   - it can exist: a triangle's sides fit together and its angles make 180°,
 *     a right-angled triangle obeys Pythagoras, an L-shape's cut-out fits,
 *     a graph's equation and the line drawn are the same line, a tree's
 *     branches add up to 1;
 *   - it agrees with the question: a length the question gives for AB is the
 *     length labelled on AB;
 *   - it does not give the answer away: the value asked for is not written on it.
 *
 * A question whose picture fails is dropped and written again, like a question
 * whose answer the checker disagrees with. Pure, so it can be tested.
 */
import type {
  ChartBlock,
  CoordinateGraphBlock,
  LabeledShapeBlock,
  NumberLineBlock,
  ParallelLines,
  ProbabilityTreeBlock,
  TableBlock,
  TreeBranch,
  VennDiagramBlock,
} from "@/types/whiteboard";
import { describeShape, heightText, isAlgebraLabel, isHeightMark, labelLength, tidyShapeBlock, vennRegionKey } from "@/lib/shape-geometry";
import { CIRCLE_RULE, circleLabels, circleProblems, describeCircle, fitCircle, readCircleDiagram, type CircleTheoremBlock } from "@/lib/circle-diagram";

/* eslint-disable @typescript-eslint/no-require-imports */
const nerdamer = require("nerdamer");
/* eslint-enable @typescript-eslint/no-require-imports */

export type QuestionDiagram =
  | LabeledShapeBlock
  | CoordinateGraphBlock
  | ChartBlock
  | TableBlock
  | VennDiagramBlock
  | ProbabilityTreeBlock
  | NumberLineBlock
  | CircleTheoremBlock;

const SHAPES = new Set([
  "triangle",
  "circle",
  "rectangle",
  "square",
  "parallelogram",
  "trapezium",
  "polygon",
  "rectilinear",
  "cuboid",
  "parallel_lines",
]);
const CHARTS = new Set(["bar", "histogram", "box_plot", "cumulative_frequency", "pie", "line"]);

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v.replace(/,/g, "")) : Number(v);
  return Number.isFinite(n) ? n : null;
};
const range = (v: unknown): [number, number] | null => {
  if (!Array.isArray(v) || v.length < 2) return null;
  const a = num(v[0]);
  const b = num(v[1]);
  return a !== null && b !== null && b > a ? [a, b] : null;
};

/**
 * The diagram in a writer's reply, if it is one the site can draw. Anything
 * else is null: the question is then judged as if it had no picture.
 */
const PICTURE_TYPES = new Set(["labeled_shape", "coordinate_graph", "chart", "table", "venn_diagram", "probability_tree", "number_line", "circle_theorem"]);

/**
 * A question's picture: its "diagram", or a picture the writer put under
 * another name ("shape", "graph"…), which it sometimes does.
 */
export function pictureOf(question: Record<string, unknown>): unknown {
  if (question.diagram) return question.diagram;
  return Object.values(question).find((v) => isObject(v) && PICTURE_TYPES.has(String(v.type)));
}

export function readDiagram(raw: unknown): QuestionDiagram | null {
  if (!isObject(raw)) return null;
  switch (raw.type) {
    case "labeled_shape": {
      if (!SHAPES.has(String(raw.shape))) return null;
      const block = raw as unknown as LabeledShapeBlock;
      if (block.shape === "parallel_lines") {
        const parallel = placeParallelAngles(raw.parallel);
        return parallel ? { ...block, parallel } : null;
      }
      return tidyShapeBlock(block);
    }
    case "coordinate_graph": {
      const xRange = range(raw.xRange);
      const yRange = range(raw.yRange);
      if (!xRange || !yRange) return null;
      const plots = (Array.isArray(raw.plots) ? raw.plots : [])
        .filter(isObject)
        .filter((p) => typeof p.fn === "string" && p.fn.trim())
        .map((p) => ({ equation: String(p.equation ?? ""), fn: inX(String(p.fn)), ...(p.label ? { label: String(p.label) } : {}) }));
      // Points as the graph draws them: { point: { x, y }, label }. Written either way.
      const points = (Array.isArray(raw.points) ? raw.points : [])
        .filter(isObject)
        .map((p) => {
          const at = isObject(p.point) ? p.point : p;
          return { x: num(at.x), y: num(at.y), label: p.label === undefined ? "" : String(p.label) };
        })
        .filter((p): p is { x: number; y: number; label: string } => p.x !== null && p.y !== null)
        .map((p) => ({ point: { x: p.x, y: p.y }, label: p.label }));
      if (plots.length === 0 && points.length === 0) return null;
      // A graph made of straight pieces (a distance–time journey): its points
      // joined in order. Without this a journey was drawn as loose dots, and the
      // checker rightly turned down every question that said they were joined.
      const segments =
        raw.joined === true && points.length >= 2
          ? points.slice(1).map((p, i) => ({ from: points[i].point, to: p.point }))
          : [];
      return {
        type: "coordinate_graph",
        xRange,
        yRange,
        plots,
        ...(points.length ? { points } : {}),
        ...(segments.length ? { segments } : {}),
        grid: raw.grid !== false,
        ...(raw.xLabel ? { xLabel: String(raw.xLabel) } : {}),
        ...(raw.yLabel ? { yLabel: String(raw.yLabel) } : {}),
      } as CoordinateGraphBlock;
    }
    case "chart":
      return CHARTS.has(String(raw.chartType)) ? (raw as unknown as ChartBlock) : null;
    case "table": {
      const headers = Array.isArray(raw.headers) ? raw.headers.map(String) : [];
      const rows = Array.isArray(raw.rows) ? raw.rows.filter(Array.isArray).map((r) => (r as unknown[]).map(String)) : [];
      return headers.length > 0 && rows.length > 0 ? { type: "table", headers, rows, ...(raw.caption ? { caption: String(raw.caption) } : {}) } : null;
    }
    case "venn_diagram":
      return Array.isArray(raw.sets) && Array.isArray(raw.regions) && raw.sets.length >= 1 ? (raw as unknown as VennDiagramBlock) : null;
    case "probability_tree":
      return Array.isArray(raw.branches) && raw.branches.length >= 2 ? (raw as unknown as ProbabilityTreeBlock) : null;
    case "circle_theorem":
      return readCircleDiagram(raw);
    case "number_line": {
      const r = range(raw.range);
      return r ? ({ ...(raw as unknown as NumberLineBlock), range: r } as NumberLineBlock) : null;
    }
    default:
      return null;
  }
}

const FUNCTION_NAMES = new Set(["Math", "sin", "cos", "tan", "sec", "csc", "cosec", "cot", "ln", "sqrt", "abs", "log", "exp", "pow", "PI", "pi", "NaN"]);

/** A line written in one other letter ("12 - t**2/4") is drawn against x, the only letter the graph knows. */
function inX(fn: string): string {
  const letters = new Set((fn.match(/[A-Za-z_]+/g) ?? []).filter((w) => !FUNCTION_NAMES.has(w)));
  if (letters.size !== 1) return fn;
  const [letter] = [...letters];
  return letter.length === 1 && letter !== "x" ? fn.replace(new RegExp(`\\b${letter}\\b`, "g"), "x") : fn;
}

// ── Checks ────────────────────────────────────────────────────────────────────

// The reciprocal trig functions and ln, which Math doesn't have.
const sec = (t: number) => 1 / Math.cos(t);
const cosec = (t: number) => 1 / Math.sin(t);
const cot = (t: number) => Math.cos(t) / Math.sin(t);

/**
 * A plot written with a guard, "x <= 2*Math.PI && Math.abs(Math.cos(x)) >= 0.2 ? 1/Math.cos(x) : NaN",
 * as Mr Mathrix sometimes writes one near an asymptote: the value part. The graph leaves out what
 * falls off the picture anyway.
 */
function withoutGuard(fn: string): string {
  const m = fn.match(/^[^?]*\?\s*([^:]+?)\s*:\s*(?:NaN|null|undefined)\s*$/);
  return m ? m[1] : fn;
}

/** y for a graph's JavaScript expression, as the graph draws it. NaN when it cannot be worked out. */
export function evaluatePlot(fn: string, x: number): number {
  const plot = withoutGuard(fn.trim());
  // Only arithmetic, x and the usual functions: nothing else is run.
  if (!/^[\dx+\-*/^().,\s]*(?:(?:Math\.)?(?:sin|cos|tan|sec|csc|cosec|cot|ln|sqrt|abs|log|exp|pow|PI|pi|E|e)[\dx+\-*/^().,\s]*)*$/.test(plot)) return Number.NaN;
  const expr = plot
    .replace(/Math\./g, "")
    .replace(/\b[eE]\b/g, String(Math.E))
    .replace(/\bx\b/g, `(${x})`)
    .replace(/\bpi\b|\bPI\b/g, String(Math.PI))
    .replace(/\bcsc\b/g, "cosec")
    .replace(/\bln\b/g, "log")
    .replace(/\b(sin|cos|tan|sqrt|abs|log|exp|pow)\b/g, "Math.$1")
    .replace(/\^/g, "**");
  try {
    const y = new Function("Math", "sec", "cosec", "cot", `return ${expr}`)(Math, sec, cosec, cot);
    return typeof y === "number" ? y : Number.NaN;
  } catch {
    return Number.NaN;
  }
}

/** The right-hand side of "y = 2x + 1" (in LaTeX or plain), as nerdamer reads it. Null when it is not y = something. */
function rightHandSide(equation: string): string | null {
  const plain = equation
    .replace(/\$/g, "")
    .replace(/\\left|\\right/g, "")
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "(($1)/($2))")
    .replace(/\\cdot|\\times/g, "*")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, "");
  const m = plain.match(/^y=(.+)$/i) ?? plain.match(/^(.+)=y$/i);
  return m ? m[1] : null;
}

/** Whether a graph's written equation and the line it draws are the same, at a few points across it. */
export function plotMatchesEquation(plot: { equation: string; fn: string }, xRange: [number, number]): boolean | null {
  const rhs = rightHandSide(plot.equation);
  if (!rhs) return null;
  const [lo, hi] = xRange;
  let compared = 0;
  for (const t of [0.15, 0.4, 0.65, 0.9]) {
    const x = Math.round((lo + (hi - lo) * t) * 100) / 100;
    let expected: number;
    try {
      expected = Number(nerdamer(rhs, { x: String(x) }).evaluate().text("decimals"));
    } catch {
      return null;
    }
    const drawn = evaluatePlot(plot.fn, x);
    if (!Number.isFinite(expected) || !Number.isFinite(drawn)) continue;
    compared += 1;
    if (Math.abs(expected - drawn) > 1e-6 * Math.max(1, Math.abs(expected))) return false;
  }
  return compared > 0 ? true : null;
}

/** Every number written in a piece of text, $…$ included. */
function numbersIn(text: string): number[] {
  return (String(text).replace(/(\d),(?=\d{3}\b)/g, "$1").match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
}

/** The labels written on a diagram: the words a pupil can read on it. */
export function diagramLabels(d: QuestionDiagram): string[] {
  switch (d.type) {
    case "labeled_shape": {
      const out = [
        ...(d.sides ?? []).map((s) => s.label),
        ...(d.angles ?? []).map((a) => a.label),
        d.circle?.radius ?? "",
        d.circle?.diameter ?? "",
        ...(d.parallel?.angles ?? []).map((a) => a.label),
      ];
      if (d.rectilinear) out.push(String(d.rectilinear.width), String(d.rectilinear.height));
      if (d.dimensions) out.push(...d.dimensions.map(String));
      return out.filter(Boolean);
    }
    case "coordinate_graph":
      return [...d.plots.map((p) => p.equation), ...(d.points ?? []).map((p) => p.label ?? "")].filter(Boolean);
    case "number_line":
      return (d.markers ?? []).map((m) => m.label ?? "").filter(Boolean);
    case "circle_theorem":
      return circleLabels(d);
    case "chart": {
      // A question's pie chart prints its angles when they add up to 360 (ChartRenderer's QuestionPieChart).
      const slices = d.chartType === "pie" ? (d.slices ?? []) : [];
      const total = slices.reduce((sum, s) => sum + s.value, 0);
      return Math.abs(total - 360) < 0.5 ? slices.map((s) => `${s.value}°`) : [];
    }
    default:
      return [];
  }
}

/** The single number an answer gives, if it gives one: "13 cm" → 13, "x = 4" → 4. */
function answerNumber(answer: string): number | null {
  const found = numbersIn(answer.replace(/\^\s*\{?\s*[23]\s*\}?|[²³]/g, ""));
  return found.length === 1 ? found[0] : null;
}

/** The answer's single number, and whether it is an angle in degrees ("48°") or a letter's value ("x = 32"). */
function answerAngle(answer: string): { value: number; inDegrees: boolean } | null {
  const value = answerNumber(answer);
  return value === null ? null : { value, inDegrees: /°|\\circ|\bdegrees?\b/i.test(answer) };
}

/** A label that names something to find: a letter, a letter in degrees, or "?". */
const UNKNOWN_LABEL = /^\s*\$?\s*(?:\\theta|[a-zθ?])\s*(?:°|\^\s*\{?\s*\\circ\s*\}?)?\s*\$?\s*$/i;

const FRACTION = String.raw`\\[dt]?frac\s*\{\s*(\d+)\s*\}\s*\{\s*(\d+)\s*\}|(\d*\.\d+)`;
const BOLD = String.raw`\\(?:mathbf|boldsymbol|bm|vec|underline)\s*\{([a-z])\}`;

/**
 * The points a vector question puts part-way along a shape's sides or
 * diagonals, drawn where it says: "P lies on OA with
 * $\overrightarrow{OP}=\frac{1}{3}\mathbf{a}$" puts P a third of the way from
 * O to A; "M is the midpoint of AB" and "P lies on AB with AP : PB = 1 : 2"
 * are read too. A diagonal with a point on it is drawn, and so is a line the
 * question names from a new point (PQ, OM). A writer gives the corners of
 * triangle OAB but never P and Q, so the picture left out the very points the
 * question is about. Read from the words, so a saved question gets its points too.
 */
export function markPointsOnSides(question: string, d: QuestionDiagram): QuestionDiagram {
  if (d.type !== "labeled_shape") return d;
  const corners = (d.vertices ?? []).map((v) => v.label);
  if (corners.length < 3 || !["triangle", "parallelogram", "square", "rectangle", "trapezium", "polygon"].includes(d.shape)) return d;
  const text = String(question ?? "").replace(/\$/g, " ").replace(/\\(?:,|;|\s)/g, " ");
  const isCorner = (c: string) => corners.includes(c);
  const isSide = (p: string, q: string) => {
    const i = corners.indexOf(p);
    const j = corners.indexOf(q);
    return i >= 0 && j >= 0 && i !== j && (Math.abs(i - j) === 1 || Math.abs(i - j) === corners.length - 1);
  };

  // A saved picture may have some of its points already: keep them, add the rest.
  const placed: NonNullable<LabeledShapeBlock["pointsOnSides"]> = [...(d.pointsOnSides ?? [])];
  const before = placed.length;
  const LINE = String.raw`(?:the\s+)?(?:(?:side|line|diagonal)\s+)?`;
  const place = (label: string, from: string | undefined, to: string | undefined, t: number) => {
    if (!from || !to || from === to || !isCorner(from) || !isCorner(to) || isCorner(label)) return;
    if (!(t > 0 && t < 1) || placed.some((p) => p.label === label)) return;
    placed.push({ label, from, to, t });
  };

  // "M is the midpoint of AB".
  for (const m of text.matchAll(new RegExp(String.raw`\b([A-Z])\s+is\s+the\s+mid-?point\s+of\s+${LINE}([A-Z])([A-Z])\b`, "g"))) place(m[1], m[2], m[3], 0.5);

  // "P lies on AB with AP : PB = 1 : 2", "P divides AB in the ratio 1 : 2".
  for (const m of text.matchAll(new RegExp(String.raw`\b([A-Z])\s+(?:lies\s+on|divides)\s+${LINE}([A-Z])([A-Z])\b[^.]*?\b(?:ratio\s+|\2\1\s*:\s*\1\3\s*=\s*)(\d+)\s*:\s*(\d+)`, "g"))) {
    place(m[1], m[2], m[3], Number(m[4]) / (Number(m[4]) + Number(m[5])));
  }

  // Which corner each bold letter runs to: "\overrightarrow{OA} = \mathbf{a}".
  const runsTo = new Map<string, string>();
  for (const m of text.matchAll(new RegExp(String.raw`\\overrightarrow\s*\{([A-Z])([A-Z])\}\s*=\s*${BOLD}`, "g"))) runsTo.set(`${m[1]}:${m[3]}`, m[2]);

  // "\overrightarrow{OP} = \frac{1}{3}\mathbf{a}" or "= \frac{1}{3}\overrightarrow{OA}".
  const along = new RegExp(String.raw`\\overrightarrow\s*\{([A-Z])([A-Z])\}\s*=\s*(?:${FRACTION})\s*(?:${BOLD}|\\overrightarrow\s*\{([A-Z])([A-Z])\})`, "g");
  for (const m of text.matchAll(along)) {
    const [, from, label, num, den, decimal, letter, lineFrom, lineTo] = m;
    if (!isCorner(from)) continue;
    const t = num ? Number(num) / Number(den) : Number(decimal);
    // The line: the arrow it is a fraction of, the words ("P lies on OA", "P on OA"), or the corner its letter runs to.
    const said = new RegExp(String.raw`\b${label}\s+(?:lies\s+)?on\s+${LINE}([A-Z])([A-Z])\b`).exec(text);
    let to: string | undefined;
    if (lineFrom) to = lineFrom === from ? lineTo : undefined;
    else if (said && said[1] === from) to = said[2];
    else if (said && said[2] === from) to = said[1];
    else to = runsTo.get(`${from}:${letter}`);
    place(label, from, to, t);
  }
  if (placed.length === before) return d;

  // A diagonal with a point on it is drawn; so is a line the question names
  // between a new point and another point (PQ, OM), unless it lies along the
  // point's own side.
  const joins: NonNullable<LabeledShapeBlock["joins"]> = [...(d.joins ?? [])];
  const join = (from: string, to: string) => {
    if (!joins.some((j) => (j.from === from && j.to === to) || (j.from === to && j.to === from))) joins.push({ from, to });
  };
  for (const p of placed) if (!isSide(p.from, p.to)) join(p.from, p.to);
  const named = (x: string, y: string) => new RegExp(String.raw`(?:\b|\{)(?:${x}${y}|${y}${x})(?:\b|\})`).test(text);
  for (const p of placed) {
    for (const other of [...placed.map((q) => q.label), ...corners]) {
      if (other === p.label || other === p.from || other === p.to) continue;
      if (named(p.label, other)) join(p.label, other);
    }
  }
  return { ...d, pointsOnSides: placed, ...(joins.length ? { joins } : {}) };
}

/**
 * An angle's label as a + b·x, in its one letter: "$(x + 40)°$" is
 * { a: 40, b: 1, letter: "x" }, "65°" is { a: 65, b: 0 }. Null for anything else.
 */
function linearLabel(label: string): { a: number; b: number; letter?: string } | null {
  const plain = String(label ?? "")
    .replace(/\$|°|\\circ|\^\s*\{?\s*\}?|\s+/g, "")
    .replace(/[−–]/g, "-");
  if (/^\d+(?:\.\d+)?$/.test(plain)) return { a: Number(plain), b: 0 };
  const letters = [...new Set(plain.match(/[a-z]/gi) ?? [])];
  if (letters.length !== 1 || !/^[\da-z.+\-()*]+$/i.test(plain)) return null;
  const letter = letters[0];
  const fn = plain
    .replace(new RegExp(letter, "g"), "x")
    .replace(/(\d)\s*(?=[x(])/g, "$1*")
    .replace(/\)\s*(?=[\dx(])/g, ")*");
  const [v0, v1, v2] = [0, 1, 2].map((x) => evaluatePlot(fn, x));
  if (![v0, v1, v2].every(Number.isFinite) || Math.abs(v2 - v0 - 2 * (v1 - v0)) > 1e-9) return null;
  return { a: v0, b: v1 - v0, letter };
}

/**
 * How big to draw two marked angles whose labels are algebra: solved from how
 * they are placed (equal, or adding to 180°), so "3x°" next to "(x + 40)°" on
 * a straight line is drawn as 105° and 75°, not as 3° from its first number.
 */
function sizeMarkedAngles(p: ParallelLines): ParallelLines {
  if (p.angles.length !== 2 || p.angles.every((a) => a.size !== undefined)) return p;
  const [l1, l2] = p.angles.map((a) => linearLabel(a.label));
  if (!l1 || !l2 || (l1.letter && l2.letter && l1.letter !== l2.letter) || (l1.b === 0 && l2.b === 0)) return p;
  const { equal } = parallelRelation(p.angles[0], p.angles[1]);
  const denominator = equal ? l1.b - l2.b : l1.b + l2.b;
  if (Math.abs(denominator) < 1e-12) return p;
  const x = equal ? (l2.a - l1.a) / denominator : (180 - l1.a - l2.a) / denominator;
  const sizes = [l1.a + l1.b * x, l2.a + l2.b * x];
  if (!sizes.every((v) => v > 0 && v < 180)) return p;
  return { ...p, angles: p.angles.map((a, i) => ({ ...a, size: Number(sizes[i].toFixed(6)) })) };
}

/** A triangle's angles, when they are given as algebra in one letter: sized so they add to 180°. */
/** An edge labelled with a letter ("h", "2x"), not a length: the length to find. */
function lengthToFind(n: unknown): boolean {
  const label = String(n ?? "");
  return /[a-zθ]/i.test(label.replace(/\\text\{[^{}]*\}|(?<![a-z])(?:cm|mm|km|m)(?![a-z])/gi, "")) && labelLength(label) === null;
}

/**
 * Two sides labelled "equal" are drawn as an exam paper marks them, with a
 * tick on each, and the triangle to its true angles: printed "equal" and
 * drawn equilateral, a 40° apex looked like 67°. With the angle at the apex
 * or at the foot of an equal side given, the other two are worked out and
 * kept for the drawing only (no label, so nothing is printed).
 */
function isoscelesMarks(d: LabeledShapeBlock): LabeledShapeBlock {
  const sides = d.sides ?? [];
  const equal = sides.filter((s) => /^\s*(?:equal|equal length|=)\s*$/i.test(String(s.label ?? "")));
  if (d.shape !== "triangle" || equal.length !== 2) return d;
  const marked = { ...d, sides: sides.map((s) => (equal.includes(s) ? { ...s, label: "", parallelMarks: 1 } : s)) };
  const apex = [equal[0].from, equal[0].to].find((v) => v === equal[1].from || v === equal[1].to);
  const names = (d.vertices ?? []).map((v) => v.label);
  if (!apex || names.length !== 3) return marked;
  const bases = names.filter((n) => n !== apex);
  const angles = d.angles ?? [];
  const known = (v: string) => angles.find((a) => a.vertex === v && a.degrees > 0)?.degrees;
  const sizes: Record<string, number> = {};
  if (known(apex)) {
    sizes[apex] = known(apex)!;
    for (const b of bases) sizes[b] = (180 - sizes[apex]) / 2;
  } else {
    const base = bases.map(known).find((x) => x);
    if (!base || base >= 90) return marked;
    for (const b of bases) sizes[b] = base;
    sizes[apex] = 180 - 2 * base;
  }
  const missing = names.filter((n) => !angles.some((a) => a.vertex === n));
  return { ...marked, angles: [...angles, ...missing.map((v) => ({ vertex: v, label: "", degrees: Number(sizes[v].toFixed(6)) }))] };
}

/**
 * A polygon's angles sized from their labels, so it is drawn to them: "85°"
 * is 85, and with every corner labelled, a letter is solved from the angle
 * sum, (n − 2) × 180°: "x" beside 85°, 110° and 95° in a quadrilateral is 70°,
 * and (x + 10)° to (x + 60)° round a hexagon is 95° to 145°. Only the sizes
 * change; the labels printed stay as they are.
 */
function sizePolygonAngles(d: LabeledShapeBlock): LabeledShapeBlock {
  const names = (d.vertices ?? []).map((v) => v.label);
  const angles = d.angles ?? [];
  if (d.shape !== "polygon" || names.length < 4 || angles.length === 0 || angles.every((a) => a.degrees > 0)) return d;
  const forms = angles.map((a) => (a.degrees > 0 && !isAlgebraLabel(a.label) ? { a: a.degrees, b: 0 } : linearLabel(a.label)));
  if (forms.some((f) => !f) || new Set(forms.map((f) => f!.letter).filter(Boolean)).size > 1) return d;
  const b = forms.reduce((s, f) => s + f!.b, 0);
  let x = 0;
  if (Math.abs(b) > 1e-12) {
    if (!names.every((v) => angles.some((a) => a.vertex === v))) return d;
    x = ((names.length - 2) * 180 - forms.reduce((s, f) => s + f!.a, 0)) / b;
  }
  const sizes = forms.map((f) => f!.a + f!.b * x);
  if (!sizes.every((v) => v > 0 && v < 360)) return d;
  return { ...d, angles: angles.map((a, i) => ({ ...a, degrees: Number(sizes[i].toFixed(6)) })) };
}

function sizeTriangleAngles(d: LabeledShapeBlock): LabeledShapeBlock {
  const angles = d.angles ?? [];
  if (d.shape !== "triangle" || angles.length !== 3 || angles.every((a) => a.degrees > 0)) return d;
  const forms = angles.map((a) => (a.degrees > 0 && !isAlgebraLabel(a.label) ? { a: a.degrees, b: 0 } : linearLabel(a.label)));
  if (forms.some((f) => !f) || new Set(forms.map((f) => f!.letter).filter(Boolean)).size !== 1) return d;
  const b = forms.reduce((s, f) => s + f!.b, 0);
  if (Math.abs(b) < 1e-12) return d;
  const x = (180 - forms.reduce((s, f) => s + f!.a, 0)) / b;
  const sizes = forms.map((f) => f!.a + f!.b * x);
  if (!sizes.every((v) => v > 0 && v < 180)) return d;
  return { ...d, angles: angles.map((a, i) => ({ ...a, degrees: Number(sizes[i].toFixed(6)) })) };
}

/**
 * The lengths a question's words give, each a number with its unit: "$3$ cm
 * by $4\text{ cm}$" gives 3 and 4. Not an area or a volume ("343 cm³"), and
 * not a number without a unit (the 1 of a scale of 1 : 20).
 */
function lengthsInQuestion(question: string): number[] {
  const text = String(question ?? "")
    .replace(/\\text\{([^{}]*)\}|\\mathrm\{([^{}]*)\}/g, " $1$2 ")
    .replace(/\$/g, " ")
    .replace(/(?<=\d),(?=\d{3})/g, "");
  return [...text.matchAll(/(\d+(?:\.\d+)?)\s*(?:mm|cm|km|m|metres?|centimetres?)(?![a-z])(?!\s*(?:\^|²|³))/gi)].map((m) => Number(m[1]));
}

/**
 * A circle centred at the origin with one point on it ("the tangent at
 * (5, 12)"), the point placed where its coordinates put it. The writer gives
 * its position as a bearing, and often gave 360° minus it: (5, 12) was drawn
 * at the top left. Read from "(a, b)" on the circle, or from the tangent
 * "ax + by = r²", whose point of contact is (a, b).
 */
function placeByCoordinates(question: string, d: CircleTheoremBlock): CircleTheoremBlock {
  if (!d.centre || d.points.length !== 1) return d;
  const text = String(question ?? "").replace(/\$|\\left|\\right|\s+/g, "").replace(/[−–]/g, "-");
  const circle = /x\^\{?2\}?\+y\^\{?2\}?=(\d+(?:\.\d+)?)/.exec(text);
  const radius = /radius(?:of)?(\d+(?:\.\d+)?)/i.exec(text);
  const r2 = circle ? Number(circle[1]) : radius ? Number(radius[1]) ** 2 : null;
  const onCircle = (a: number, b: number) => (r2 === null ? /origin/i.test(text) : Math.abs(a * a + b * b - r2) < 1e-6);
  let at: [number, number] | null = null;
  for (const m of text.matchAll(/\((-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\)/g)) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (onCircle(a, b) && (a !== 0 || b !== 0)) {
      at = [a, b];
      break;
    }
  }
  if (!at && r2 !== null) {
    const tangent = /(-?\d*)x([+-]\d*)y=(\d+(?:\.\d+)?)/.exec(text);
    const coefficient = (c: string) => (c === "" || c === "+" ? 1 : c === "-" ? -1 : Number(c));
    if (tangent && Math.abs(Number(tangent[3]) - r2) < 1e-6) {
      const [a, b] = [coefficient(tangent[1]), coefficient(tangent[2])];
      if (onCircle(a, b)) at = [a, b];
    }
  }
  if (!at) return d;
  const bearing = Number((((Math.atan2(at[0], at[1]) * 180) / Math.PI + 360) % 360).toFixed(1));
  return bearing === d.points[0].at ? d : { ...d, points: [{ ...d.points[0], at: bearing }] };
}

/**
 * A picture put right by its question's words, so it says what the question
 * says and no more. Run when a sheet is written (repairDiagram) and again when
 * a picture is shown, so a saved sheet is put right too.
 *
 * - Points part-way along sides (markPointsOnSides).
 * - Angles written as algebra drawn their true size, not their first number.
 * - "Two straight lines cross" (or one straight line) drawn as one line
 *   crossed by another, not as two parallel lines.
 * - A cuboid's edge labelled only with sizes the question gives: a writer made
 *   up the rest, and a cuboid "of volume 343 cm³" was labelled 3, 4 and 5.
 * - A circle labelled with its diameter when the question gives the diameter:
 *   labelled with the radius, the picture halved it for the pupil.
 */
export function fitDiagramToQuestion(question: string, given: QuestionDiagram): QuestionDiagram {
  if (given.type === "circle_theorem") return placeByCoordinates(question, given);
  const d = markPointsOnSides(question, given);
  if (d.type === "chart" && d.chartType === "pie" && !d.sliceValues) return pieValuesFor(question, d);
  if (d.type === "venn_diagram") return blankWorkedRegions(question, d);
  if (d.type !== "labeled_shape") return d;
  const text = String(question ?? "");

  if (d.shape === "parallel_lines" && d.parallel) {
    const sized = sizeMarkedAngles(d.parallel);
    const crossing = sized.angles.every((a) => a.at === "top") && !/parallel/i.test(text);
    return sized === d.parallel && !crossing ? d : { ...d, parallel: crossing ? { ...sized, crossing: true } : sized };
  }

  if (d.shape === "triangle") return sizeTriangleAngles(isoscelesMarks(d));
  if (d.shape === "polygon") return sizePolygonAngles(d);

  // A length to find, written as a letter ("h"), is always drawn on its edge:
  // hidden with the lengths the words do not give, the edge asked for was blank.
  if (d.shape === "cuboid" && d.dimensions && d.dimensionsShown) {
    const shown = d.dimensionsShown.map((s, i) => s || lengthToFind(d.dimensions![i])) as [boolean, boolean, boolean];
    return shown.every((s, i) => s === d.dimensionsShown![i]) ? d : shown.every(Boolean) ? { ...d, dimensionsShown: undefined } : { ...d, dimensionsShown: shown };
  }
  if (d.shape === "cuboid" && d.dimensions && !d.dimensionsShown) {
    const given = lengthsInQuestion(text);
    // A length may be written with its unit ("4 cm"): read as Number() it was
    // NaN, and every length of the cuboid was hidden.
    const shown = d.dimensions.map((n) => {
      if (lengthToFind(n)) return true;
      const length = labelLength(String(n)) ?? Number(n);
      return given.some((g) => Math.abs(g - length) < 1e-9);
    }) as [boolean, boolean, boolean];
    // With none of its lengths in the words and the question pointing at the picture
    // ("the diagram shows a cuboid"), the picture is where they are given: all are shown.
    const fromPicture = !shown.some(Boolean) && /\b(?:diagram|picture|shown)\b/i.test(text);
    return shown.every(Boolean) || fromPicture ? d : { ...d, dimensionsShown: shown };
  }

  if (d.shape === "circle" && d.circle?.radius && !d.circle.diameter && /diameter/i.test(text)) {
    const r = labelLength(d.circle.radius);
    const given = lengthsInQuestion(text);
    if (r && given.includes(2 * r) && !given.includes(r)) {
      const diameter = d.circle.radius.replace(/\d+(?:\.\d+)?/, String(2 * r));
      return { ...d, circle: { ...d.circle, radius: undefined, showRadius: false, diameter, showDiameter: true } };
    }
  }
  return d;
}

/**
 * A two-set Venn diagram leaves empty the regions its question gives the pupil
 * to work out. "48 swim, 42 cycle and 18 do both, of 80" with a diagram that
 * printed 30, 24 and 8 turned "cycle but not swim" into reading off 24. When
 * the words give both sets' sizes and the overlap, the "only" regions are
 * left empty, and the outside one too when the words give the total: unless
 * the words give that region's number themselves.
 */
function blankWorkedRegions(question: string, d: VennDiagramBlock): VennDiagramBlock {
  if (d.sets.length !== 2) return d;
  const labels = d.sets.map((set) => String(set.label ?? ""));
  const value = (key: string) => {
    const region = d.regions.find((r) => vennRegionKey(r.region, labels) === key);
    const n = Number(region?.value);
    return region && String(region.value).trim() !== "" && Number.isFinite(n) ? n : null;
  };
  const a = value("A_only");
  const b = value("B_only");
  const both = value("A_and_B");
  const outside = value("neither");
  if (a === null || b === null || both === null) return d;
  const given = [...String(question ?? "").replace(/(?<=\d),(?=\d{3})/g, "").matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
  const said = (n: number) => given.some((g) => Math.abs(g - n) < 1e-9);
  if (!said(a + both) || !said(b + both) || !said(both)) return d;
  const total = d.universalTotal ?? (outside !== null ? a + b + both + outside : null);
  const blank = new Set<string>();
  if (!said(a)) blank.add("A_only");
  if (!said(b)) blank.add("B_only");
  if (outside !== null && total !== null && said(total) && !said(outside)) blank.add("neither");
  if (blank.size === 0) return d;
  return { ...d, regions: d.regions.map((r) => (blank.has(vennRegionKey(r.region, labels)) ? { ...r, value: "" } : r)) };
}

/**
 * What a question's pie chart prints in its slices. A pie of counts used to
 * show only the names, so "work out the angle for apples" could not be done:
 * the pupil never saw that 5 of the 20 chose apples. Asked for an angle, the
 * chart prints the counts (unless the question gives them); asked anything
 * else (how many, what fraction), it prints the angles, as an exam paper marks
 * them. A pie drawn from angles prints its angles, as before.
 */
function pieValuesFor(question: string, d: ChartBlock): ChartBlock {
  const slices = (d.slices ?? []).filter((s) => Number(s.value) > 0);
  const total = slices.reduce((sum, s) => sum + Number(s.value), 0);
  if (slices.length === 0 || Math.abs(total - 360) < 0.5) return d;
  const text = String(question ?? "");
  const given = [...text.replace(/(?<=\d),(?=\d{3})/g, "").matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
  const countsGiven = slices.every((s) => given.some((g) => Math.abs(g - Number(s.value)) < 1e-9));
  if (/\bangles?\b|degrees|°/i.test(text)) return countsGiven ? d : { ...d, sliceValues: "count" };
  return { ...d, sliceValues: "angle" };
}

const near = (a: number, b: number, tolerance = 0.01) => Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(a), Math.abs(b));

/**
 * Put right what the writer most often gets wrong in a picture whose numbers
 * are right. A right-angled triangle with two sides given and the third to
 * find: the writer often marks the right angle at the wrong corner, so the side
 * asked for becomes the hypotenuse. When the sides and the answer fit
 * Pythagoras at exactly one corner, the right angle is moved there.
 */
export function repairDiagram(question: string, answer: string, given: QuestionDiagram): QuestionDiagram {
  // A circle's points are placed so its angles are the sizes the question says.
  if (given.type === "circle_theorem") return fitCircle(placeByCoordinates(question, given), answerAngle(answer));
  const d = fitDiagramToQuestion(question, given);
  if (d.type !== "labeled_shape" || d.shape !== "triangle") return d;
  const corners = (d.vertices ?? []).map((v) => v.label);
  const angles = d.angles ?? [];
  const right = angles.find((a) => a.isRightAngle || a.degrees === 90);
  // Only the right angle marked, and the words do not say where it is.
  if (corners.length !== 3 || !right || angles.length !== 1 || /90|right angle at|angle\s+[A-Z]{3}/i.test(question)) return d;
  const wanted = answerNumber(answer);
  if (wanted === null || wanted <= 0) return d;
  const lengthOf = (a: string, b: string) => {
    const side = (d.sides ?? []).find((x) => (x.from === a && x.to === b) || (x.from === b && x.to === a));
    if (!side) return null;
    return labelLength(side.label) ?? (/^\s*\$?\s*[a-z?]\s*\$?\s*$/i.test(side.label) ? wanted : null);
  };
  const unknowns = (d.sides ?? []).filter((x) => labelLength(x.label) === null).length;
  if (unknowns !== 1 || (d.sides ?? []).length !== 3) return d;
  // The answer is given rounded, to a decimal place or so.
  const fits = (corner: string) => {
    const [p, q] = corners.filter((c) => c !== corner);
    const legs = [lengthOf(corner, p), lengthOf(corner, q)];
    const hyp = lengthOf(p, q);
    if (!hyp || !legs[0] || !legs[1]) return false;
    return Math.abs(Math.sqrt(legs[0] ** 2 + legs[1] ** 2) - hyp) <= 0.051 + 0.002 * hyp;
  };
  if (fits(right.vertex)) return d;
  const fitting = corners.filter(fits);
  if (fitting.length !== 1) return d;
  return { ...d, angles: [{ ...right, vertex: fitting[0] }] };
}

type MarkedAngle = ParallelLines["angles"][number];
type Corner = MarkedAngle["corner"];

const CORNERS: Corner[] = ["above-left", "above-right", "below-left", "below-right"];
const RELATIONS = ["corresponding", "alternate", "co-interior", "vertically opposite", "on a straight line"] as const;
const flipUpDown = (c: Corner): Corner => (c.startsWith("above") ? c.replace("above", "below") : c.replace("below", "above")) as Corner;
const flipSides = (c: Corner): Corner => (c.endsWith("left") ? c.replace("left", "right") : c.replace("right", "left")) as Corner;

/**
 * The angles marked on parallel lines. The writer may name how two angles are
 * related ("relation": "co-interior") and the site places the second angle,
 * which it gets right where the writer, placing both corners itself, often did not.
 */
function placeParallelAngles(raw: unknown): ParallelLines | null {
  if (!isObject(raw) || !Array.isArray(raw.angles)) return null;
  const lines = Array.isArray(raw.lines) && raw.lines.length === 2 ? (raw.lines.map(String) as [string, string]) : undefined;
  const given = raw.angles.filter(isObject).map((a) => ({
    at: (a.at === "bottom" ? "bottom" : "top") as MarkedAngle["at"],
    corner: (CORNERS.includes(a.corner as Corner) ? a.corner : "below-right") as Corner,
    label: String(a.label ?? "").trim(),
  }));
  if (given.length === 0 || given.some((a) => !a.label)) return null;
  const said = String(raw.relation ?? "").trim().toLowerCase().replace(/[\s_-]+/g, " ");
  const relation = RELATIONS.find((r) => r.replace("-", " ") === said);
  if (!relation || given.length !== 2) return { ...(lines ? { lines } : {}), angles: given };

  const first = { ...given[0] };
  const other = first.at === "top" ? "bottom" : "top";
  // Alternate and co-interior angles lie between the lines: the top one below its line, the bottom one above.
  if (relation === "alternate" || relation === "co-interior") {
    const inside = first.at === "top" ? "below" : "above";
    if (!first.corner.startsWith(inside)) first.corner = flipUpDown(first.corner);
  }
  const second: MarkedAngle =
    relation === "corresponding"
      ? { at: other, corner: first.corner, label: given[1].label }
      : relation === "alternate"
        ? { at: other, corner: flipSides(flipUpDown(first.corner)), label: given[1].label }
        : relation === "co-interior"
          ? { at: other, corner: flipUpDown(first.corner), label: given[1].label }
          : relation === "vertically opposite"
            ? { at: first.at, corner: flipSides(flipUpDown(first.corner)), label: given[1].label }
            : { at: first.at, corner: flipSides(first.corner), label: given[1].label };
  return { ...(lines ? { lines } : {}), angles: [first, second] };
}

/**
 * How two angles marked on parallel lines are related. At every crossing the
 * angles above-left and below-right are one size and the other two another,
 * the two sizes adding to 180°, and both crossings are alike.
 */
export function parallelRelation(a: MarkedAngle, b: MarkedAngle): { name: string; equal: boolean } {
  const kind = (c: string) => (c === "above-left" || c === "below-right" ? 0 : 1);
  const equal = kind(a.corner) === kind(b.corner);
  if (a.at === b.at) return { name: equal ? "vertically opposite" : "on a straight line", equal };
  const [top, bottom] = a.at === "top" ? [a, b] : [b, a];
  if (top.corner === bottom.corner) return { name: "corresponding", equal };
  if (top.corner.startsWith("below") && bottom.corner.startsWith("above")) return { name: equal ? "alternate" : "co-interior", equal };
  return { name: "", equal };
}

function describeParallel(p: ParallelLines): string {
  const name = (a: MarkedAngle) => `the ${a.at} crossing's ${a.corner} angle ("${a.label}")`;
  const marked = p.angles.map((a) => `at the ${a.at} crossing, the angle ${a.corner} of the crossing point is labelled "${a.label}"`).join("; ");
  const pairs = p.angles.flatMap((a, i) =>
    p.angles.slice(i + 1).map((b) => {
      const r = parallelRelation(a, b);
      return `${name(a)} and ${name(b)} are ${r.name ? `${r.name}, so ` : ""}${r.equal ? "equal" : "add to 180°"}`;
    }),
  );
  // How the marked angles are related is what the pupil must work out, so it
  // is told to the checker as a fact about where they are drawn, not as words
  // on the picture: said plainly, the checker read it as the picture giving
  // the answer away, and turned down every right answer.
  return `Two parallel lines${p.lines ? ` (${p.lines[0]} on top, ${p.lines[1]} below)` : ""} crossed by one straight line. Marked: ${marked}.${
    pairs.length ? ` Not written on the picture, but true of where the angles are drawn (for checking the answer): ${pairs.join(". ")}.` : ""
  }`;
}

function shapeProblems(question: string, d: LabeledShapeBlock): string[] {
  const problems: string[] = [];
  const sides = (d.sides ?? []).map((s) => ({ ...s, length: labelLength(s.label) }));
  const lengthOf = (a: string, b: string) =>
    sides.find((s) => (s.from === a && s.to === b) || (s.from === b && s.to === a))?.length ?? null;

  if (d.shape === "triangle") {
    const v = (d.vertices ?? []).map((x) => x.label);
    if (v.length === 3) {
      const [A, B, C] = v;
      const ab = lengthOf(A, B);
      const bc = lengthOf(B, C);
      const ca = lengthOf(C, A);
      if (ab && bc && ca) {
        const [p, q, r] = [ab, bc, ca].sort((m, n) => m - n);
        if (p + q <= r) problems.push(`the sides ${ab}, ${bc} and ${ca} cannot make a triangle`);
        const right = (d.angles ?? []).find((a) => a.isRightAngle || a.degrees === 90);
        if (right) {
          const others = v.filter((x) => x !== right.vertex);
          const hyp = lengthOf(others[0], others[1]);
          const legs = [lengthOf(right.vertex, others[0]), lengthOf(right.vertex, others[1])];
          if (hyp && legs[0] && legs[1] && !near(hyp * hyp, legs[0] * legs[0] + legs[1] * legs[1])) {
            problems.push(`the right-angled triangle's sides ${legs[0]}, ${legs[1]} and ${hyp} do not fit Pythagoras`);
          }
          if (hyp && legs.some((l) => l && l >= hyp)) problems.push("the longest side is not opposite the right angle");
        }
      }
      const angles = (d.angles ?? []).map((a) => num(String(a.label).replace(/°/g, "")) ?? null);
      if (angles.length === 3 && angles.every((a) => a !== null) && !near(angles.reduce((s, a) => s + (a ?? 0), 0), 180, 0.003)) {
        problems.push(`the triangle's angles ${angles.join(", ")} do not add to 180°`);
      }
    }
  }

  // A rectangle's diagonal is fixed by its sides.
  if ((d.shape === "rectangle" || d.shape === "square") && d.vertices?.length === 4) {
    const [A, B, C, D] = d.vertices.map((x) => x.label);
    const w = lengthOf(A, B) ?? lengthOf(C, D);
    const h = lengthOf(B, C) ?? lengthOf(D, A);
    for (const diag of [lengthOf(A, C), lengthOf(B, D)]) {
      if (diag && w && h && !near(diag * diag, w * w + h * h)) problems.push(`the rectangle's diagonal ${diag} does not fit its sides ${w} and ${h}`);
      if (diag && ((w && diag <= w) || (h && diag <= h))) problems.push("the rectangle's diagonal is not its longest line");
    }
  }

  // The site draws a circle with its centre, radius and diameter, not points on it
  // joined by chords: a circle theorem's picture would show angles hanging in the air.
  if (d.shape === "circle" && ((d.angles ?? []).length > 0 || (d.vertices ?? []).length > 1 || (d.sides ?? []).length > 0)) {
    problems.push("points and chords on a circle are drawn as a circle theorem picture, not a plain circle");
  }

  // The site draws whole circles only: a semicircle or sector drawn whole is a different shape.
  if (d.shape === "circle" && /\b(semi-?circles?|semicircular|quarter[- ]circles?|quadrants?|sectors?|arc length)\b/i.test(question)) {
    problems.push("the question is about part of a circle but a whole circle is drawn");
  }

  // Two angles given in degrees on parallel lines must be related as they are drawn.
  if (d.shape === "parallel_lines" && d.parallel) {
    const given = d.parallel.angles.filter((a) => /^\s*\$?\s*\d+(?:\.\d+)?\s*(?:°|\^\\circ|\^\{\\circ\})\s*\$?\s*$/.test(a.label));
    given.forEach((a, i) =>
      given.slice(i + 1).forEach((b) => {
        const [x, y] = [num(a.label.replace(/[^\d.]/g, "")), num(b.label.replace(/[^\d.]/g, ""))];
        if (x === null || y === null) return;
        const r = parallelRelation(a, b);
        if (r.equal ? !near(x, y) : !near(x + y, 180)) problems.push(`the angles ${a.label} and ${b.label} cannot both be right where they are drawn`);
      }),
    );
  }

  if ((d.shape === "polygon" || d.shape === "trapezium" || d.shape === "parallelogram") && d.vertices && d.angles) {
    const n = d.vertices.length;
    const angles = d.angles.map((a) => num(String(a.label).replace(/°/g, "")));
    if (n >= 3 && angles.length === n && angles.every((a) => a !== null)) {
      const sum = angles.reduce((s, a) => s + (a ?? 0), 0);
      if (!near(sum, (n - 2) * 180, 0.003)) problems.push(`the ${n} angles add to ${sum}°, not ${(n - 2) * 180}°`);
    }
  }

  if (d.shape === "rectilinear" && d.rectilinear) {
    const r = d.rectilinear;
    if (!(r.notchWidth > 0 && r.notchWidth < r.width && r.notchHeight > 0 && r.notchHeight < r.height)) {
      problems.push("the L-shape's cut-out does not fit inside it");
    }
  }

  // A length the question states for a side is the length written on that side.
  for (const s of sides) {
    if (!s.length) continue;
    const said = new RegExp(`\\b(?:${s.from}${s.to}|${s.to}${s.from})\\s*(?:=|is|of)\\s*\\$?\\s*(\\d+(?:\\.\\d+)?)`).exec(question.replace(/\$/g, ""));
    if (said && !near(Number(said[1]), s.length)) problems.push(`the question says ${s.from}${s.to} is ${said[1]} but the diagram says ${s.label}`);
  }
  return problems;
}

function graphProblems(question: string, d: CoordinateGraphBlock): string[] {
  const problems: string[] = [];
  const [lo, hi] = d.xRange;
  if (hi - lo > 1e5 || d.yRange[1] - d.yRange[0] > 1e7) problems.push("the axes are too long to read");
  for (const plot of d.plots) {
    const xs = Array.from({ length: 21 }, (_, i) => lo + ((hi - lo) * i) / 20);
    const drawn = xs.filter((x) => Number.isFinite(evaluatePlot(plot.fn, x))).length;
    if (drawn < 10) problems.push(`the line ${plot.equation || plot.fn} cannot be drawn`);
    if (plotMatchesEquation(plot, d.xRange) === false) problems.push(`the line drawn is not ${plot.equation}`);
  }
  for (const { point: p } of d.points ?? []) {
    if (p.x < lo || p.x > hi || p.y < d.yRange[0] || p.y > d.yRange[1]) problems.push(`the point (${p.x}, ${p.y}) is off the grid`);
  }
  // An equation the question gives is one of the lines drawn.
  for (const m of question.matchAll(/\$\s*(y\s*=\s*[^$]+)\$/g)) {
    if (d.plots.length === 0) break;
    const matches = d.plots.some((p) => plotMatchesEquation({ equation: m[1], fn: p.fn }, d.xRange) === true);
    const readable = plotMatchesEquation({ equation: m[1], fn: d.plots[0].fn }, d.xRange) !== null;
    if (readable && !matches) problems.push(`the question's ${m[1].trim()} is not drawn`);
  }
  return problems;
}

function treeProblems(branches: TreeBranch[], where = "first"): string[] {
  const values = branches.map((b) => num(b.probabilityValue));
  const problems: string[] = [];
  if (values.every((v) => v !== null) && !near(values.reduce((s, v) => s + (v ?? 0), 0), 1, 0.001)) {
    problems.push(`the ${where} set of branches does not add to 1`);
  }
  branches.forEach((b) => {
    if (b.children?.length) problems.push(...treeProblems(b.children, `"${b.event}"`));
  });
  return problems;
}

/** A frequency tree's counts: where every count at a split is given, they add up to the count before it. */
function frequencyTreeProblems(branches: TreeBranch[], total: number, where = "first"): string[] {
  const counts = branches.map((b) => (String(b.probability ?? "").trim() === "" ? null : Number(b.probability)));
  const problems: string[] = [];
  if (counts.some((c) => c !== null && !(Number.isFinite(c) && c >= 0))) problems.push(`a count in the ${where} split is not a number`);
  else if (Number.isFinite(total) && counts.every((c) => c !== null) && counts.reduce((s, c) => s + (c ?? 0), 0) !== total) {
    problems.push(`the counts in the ${where} split do not add up to ${total}`);
  }
  branches.forEach((b, i) => {
    if (b.children?.length) problems.push(...frequencyTreeProblems(b.children, counts[i] ?? NaN, `"${b.event}"`));
  });
  return problems;
}

function chartProblems(d: ChartBlock): string[] {
  const values = [
    ...(d.bars ?? []).map((b) => b.value),
    ...(d.slices ?? []).map((s) => s.value),
    ...(d.classIntervals ?? []).map((c) => c.frequency),
  ];
  if (values.some((v) => !Number.isFinite(Number(v)) || Number(v) < 0)) return ["a value on the chart is not a number of 0 or more"];
  if (d.chartType === "box_plot" && d.boxPlot) {
    const { min, q1, median, q3, max } = d.boxPlot;
    if (!(min <= q1 && q1 <= median && median <= q3 && q3 <= max)) return ["the box plot's values are not in order"];
  }
  if (d.chartType === "histogram" && d.classIntervals?.length) {
    const classes = d.classIntervals;
    if (classes.some((c) => !(Number(c.to) > Number(c.from)))) return ["a histogram class ends before it starts"];
    if (classes.some((c, i) => i > 0 && Number(c.from) < Number(classes[i - 1].to))) return ["the histogram's classes overlap or are out of order"];
  }
  const empty =
    (d.chartType === "bar" && !d.bars?.length) ||
    (d.chartType === "pie" && !d.slices?.length) ||
    (d.chartType === "histogram" && !d.classIntervals?.length) ||
    (d.chartType === "box_plot" && !d.boxPlot) ||
    (d.chartType === "cumulative_frequency" && !d.cumulativePoints?.length);
  return empty ? ["the chart has nothing to draw"] : [];
}

/**
 * What is wrong with a question's picture, in words for the log. Empty when
 * it can be drawn, can exist, agrees with the question and does not give the
 * answer away.
 */
export function diagramProblems(question: string, answer: string, d: QuestionDiagram): string[] {
  const problems: string[] = [];
  switch (d.type) {
    case "labeled_shape":
      problems.push(...shapeProblems(question, d));
      break;
    case "coordinate_graph":
      problems.push(...graphProblems(question, d));
      break;
    case "probability_tree":
      problems.push(...(d.frequencies ? frequencyTreeProblems(d.branches, Number(d.rootCount)) : treeProblems(d.branches)));
      break;
    case "chart":
      problems.push(...chartProblems(d));
      break;
    case "circle_theorem":
      problems.push(...circleProblems(question, answerAngle(answer), d));
      break;
    case "number_line":
      if (!(Number(d.tickInterval) > 0)) problems.push("the number line has no steps");
      if (/\b(show|represent|draw|illustrate|mark)\b[^.?]*\bnumber line\b/i.test(question) && ((d.markers ?? []).length > 0 || (d.shading ?? []).length > 0)) {
        problems.push("the number line already shows what the pupil must draw on it");
      }
      break;
  }

  // The answer must not be written on the picture, unless the question gives it too.
  // When the picture names what to find with a letter, a number equal to the
  // answer is a given (corresponding angles, angles in the same segment), not the answer.
  const wanted = answerNumber(answer);
  const marksTheUnknown = diagramLabels(d).some((label) => UNKNOWN_LABEL.test(label));
  if (wanted !== null && !marksTheUnknown && d.type !== "table" && (d.type !== "chart" || d.chartType === "pie")) {
    const given = new Set(numbersIn(question).map((n) => Math.abs(n)));
    const shown = diagramLabels(d).flatMap(numbersIn).map((n) => Math.abs(n));
    if (shown.some((n) => near(n, Math.abs(wanted), 1e-9)) && !given.has(Math.abs(wanted))) problems.push("the diagram shows the answer");
  }
  return problems;
}

// ── For the checker ───────────────────────────────────────────────────────────

/** The picture in words, so the checker answers the question the pupil sees. */
export function describeDiagram(d: QuestionDiagram): string {
  switch (d.type) {
    case "labeled_shape": {
      if (d.shape === "parallel_lines" && d.parallel) return describeParallel(d.parallel);
      // A height is drawn as a dashed perpendicular from its corner, not as the side
      // it names: told "AB labelled h (height)", the checker took AB for the height.
      const names = (d.vertices ?? []).map((v) => v.label);
      const sides = (d.sides ?? [])
        .map((s) =>
          isHeightMark(s, names, d.shape)
            ? `a dashed perpendicular height from ${s.from} to the opposite side, labelled "${heightText(s.label) || "h"}"`
            : `${s.from}${s.to} labelled "${s.label}"`,
        )
        .join("; ");
      const angles = (d.angles ?? []).map((a) => `angle at ${a.vertex} labelled "${a.label}"${a.isRightAngle ? " (right angle)" : ""}`).join("; ");
      return [describeShape(d), sides && `Sides: ${sides}.`, angles && `Angles: ${angles}.`].filter(Boolean).join(" ");
    }
    case "coordinate_graph": {
      // The axis labels carry the units ("Velocity (m/s)"): without them a
      // checker cannot tell 16 from 16 m, and turns down a right answer.
      const axes = [d.xLabel && `the axis across is labelled "${d.xLabel}"`, d.yLabel && `the axis up the side is labelled "${d.yLabel}"`].filter(Boolean);
      return `A graph with x from ${d.xRange[0]} to ${d.xRange[1]} and y from ${d.yRange[0]} to ${d.yRange[1]}${
        axes.length ? `; ${axes.join(" and ")}` : ""
      }. Lines: ${(d.plots ?? []).map((p) => p.equation || p.fn).join("; ") || "none"}. Points: ${
        (d.points ?? []).map((p) => `${p.label ? `${p.label} ` : ""}(${p.point.x}, ${p.point.y})`).join("; ") || "none"
      }.${d.segments?.length ? " The points are joined in order by straight lines." : ""}`;
    }
    case "table":
      return `A table. Headings: ${d.headers.join(" | ")}. Rows: ${d.rows.map((r) => r.join(" | ")).join(" / ")}.`;
    case "chart": {
      const axes = [d.xLabel && `the axis across is labelled "${d.xLabel}"`, d.yLabel && `the axis up the side is labelled "${d.yLabel}"`].filter(Boolean);
      const axesSaid = axes.length ? ` ${axes.join(" and ")}.` : d.chartType === "pie" ? "" : " Its axes have no labels.";
      // What the pupil reads off a histogram is each bar's frequency density, not its frequency.
      if (d.chartType === "histogram" && d.classIntervals?.length) {
        return `A histogram${d.title ? ` titled "${d.title}"` : ""}, with frequency density up the side and no frequencies printed.${axesSaid} Bars: ${d.classIntervals
          .map((c) => `${c.from} to ${c.to}, frequency density ${Math.round((c.frequency / (c.to - c.from)) * 1000) / 1000}`)
          .join("; ")}.`;
      }
      if (d.chartType === "box_plot" && d.boxPlot) {
        const b = d.boxPlot;
        return `A box plot drawn over a scale, its values not printed (they are read off the scale): lowest ${b.min}, lower quartile ${b.q1}, median ${b.median}, upper quartile ${b.q3}, highest ${b.max}.${axesSaid}`;
      }
      return `A ${d.chartType.replace("_", " ")} chart${d.title ? ` titled "${d.title}"` : ""}, drawn on a grid with a scale on each axis.${axesSaid} Values: ${JSON.stringify(
        d.bars ?? d.slices ?? d.classIntervals ?? d.boxPlot ?? d.cumulativePoints ?? { labels: d.labels, series: d.series },
      )}.`;
    }
    case "venn_diagram":
    {
      // Each region by the names of its sets ("French only", "French and Spanish"):
      // named "A_only" for sets called French and Spanish, the checker took the
      // picture for a different one and turned down right questions.
      const labels = d.sets.map((set) => String(set.label ?? ""));
      const name = (region: string) => {
        const key = vennRegionKey(region, labels);
        if (key === "neither") return labels.length > 2 ? "in none of the sets" : "in neither set";
        const sets = key.replace(/_only$/, "").split("_and_").map((p) => labels[["A", "B", "C"].indexOf(p)] ?? p);
        return /_only$/.test(key) ? `${sets[0]} only` : sets.join(" and ");
      };
      return `A Venn diagram of ${labels.join(" and ")}${d.universalTotal ? `, ${d.universalTotal} in all` : ""}. Regions: ${d.regions
        .map((r) => `${name(r.region)} = ${String(r.value ?? "").trim() || "(left empty, for the pupil to work out)"}`)
        .join("; ")}.`;
    }
    case "probability_tree": {
      const walk = (bs: TreeBranch[], depth: number): string =>
        bs.map((b) => `${"  ".repeat(depth)}${b.event}: ${b.probability}${b.children?.length ? `\n${walk(b.children, depth + 1)}` : ""}`).join("\n");
      if (d.frequencies) {
        const counts = (bs: TreeBranch[], depth: number): string =>
          bs.map((b) => `${"  ".repeat(depth)}${b.event}: ${String(b.probability ?? "").trim() || "(blank, for the pupil)"}${b.children?.length ? `\n${counts(b.children, depth + 1)}` : ""}`).join("\n");
        return `A frequency tree (${d.rootLabel}), ${d.rootCount ?? "?"} in all:\n${counts(d.branches, 0)}`;
      }
      return `A probability tree (${d.rootLabel}):\n${walk(d.branches, 0)}`;
    }
    case "circle_theorem":
      return describeCircle(d);
    case "number_line": {
      const marks = (d.markers ?? []).map((m) => `${m.value}${m.style === "open" ? " (open circle)" : " (filled circle)"}`);
      const shaded = (d.shading ?? []).map((s) => `${s.fromInfinity ? "everything below" : s.from} to ${s.toInfinity ? "everything above" : s.to}`);
      return `A number line from ${d.range[0]} to ${d.range[1]} in steps of ${d.tickInterval}${
        marks.length ? `, marked at ${marks.join(", ")}` : ", with nothing marked on it (for the pupil to draw on)"
      }${shaded.length ? `, with a line drawn from ${shaded.join(" and ")}` : ""}.`;
    }
  }
}

// ── For the writer ────────────────────────────────────────────────────────────

/** Topics where a question on a GCSE paper usually comes with a picture. */
const PICTURE_TOPIC =
  /\b(area|perimeter|triangle|angle|angles|polygon|circle|circumference|arc|sector|shape|quadrilateral|parallelogram|trapezium|rectangle|pythagoras|trigonometr|sohcahtoa|sine rule|cosine rule|bearing|similar|congruen|volume|surface area|cuboid|prism|cylinder|graph|gradient|coordinate|straight line|plot|chart|pie|bar|histogram|frequency polygon|scatter|box plot|cumulative frequency|venn|tree diagram|probability tree|two-way table|frequency table|number line|inequalit|geometry|measures|statistics)/i;

export function wantsDiagram(...about: Array<string | undefined | null>): boolean {
  return about.some((text) => !!text && PICTURE_TOPIC.test(text));
}

/**
 * What the writer is told about pictures, for a topic that has them. It goes in
 * place of the "there are NO diagrams" rule.
 */
export const DIAGRAM_RULES = `• PICTURES: where a GCSE paper would show a picture (a shape, a graph, a chart, a table, a Venn diagram, a probability tree, a number line), give the question a "diagram" for the site to draw. In this topic most questions should have one: every question about a particular shape, angle, graph or chart gets its picture, even when its numbers are in the words too (a circle with its radius or diameter marked, a triangle with its sides). Leave it out only when there is nothing to draw (a rule for any regular polygon, a sum), or the shape is not in the list below (there is no semicircle, sector or arc: those questions have no picture and give everything in words). A plain circle shows only its radius or diameter; points, chords and tangents on a circle use the circle theorem picture.
• You do not draw: you describe, and the site draws it exactly from your numbers. So every number must be right and agree with the question. Label what the pupil is given; label what they must find with a letter (x, y, θ) and never with its value. The answer must NOT appear on the diagram.
• Never ask for something the pupil just reads off the picture as it is drawn (a histogram's frequency density, a plotted point's value): ask for what is worked out from it. Call the picture what it is (a graph is not a table).
• The picture must show everything the question says it shows. If it cannot (a shape cut out of another, two shapes together, a shape not in the list below), leave the picture out and give every number in the words.
• A question with a diagram may say "The diagram shows…", and may give the lengths and angles only on the diagram, as exam papers do. The question must still say clearly what to find.
• A shape must be able to exist: a triangle's sides must fit together and its angles add to 180°; a right-angled triangle's sides must fit Pythagoras with the longest side opposite the right angle.
• Put the picture in the question's "diagram" field, as one of these, exactly as written (only the fields shown):
  shape: { "type": "labeled_shape", "shape": "triangle" | "rectangle" | "square" | "parallelogram" | "trapezium" | "polygon" | "circle", "vertices": [{ "label": "A" }, …], "sides": [{ "from": "A", "to": "B", "label": "5 cm" }], "angles": [{ "vertex": "B", "degrees": 90, "label": "90°", "isRightAngle": true }], "circle": { "radius": "4 cm", "showRadius": true } }   (a circle whose diameter is marked: "circle": { "diameter": "10 cm", "showDiameter": true })
${CIRCLE_RULE}
  L-shape: { "type": "labeled_shape", "shape": "rectilinear", "rectilinear": { "width": 10, "height": 8, "notchWidth": 4, "notchHeight": 3, "unit": "cm" } }
  cuboid: { "type": "labeled_shape", "shape": "cuboid", "dimensions": [length, width, height] }
  parallel lines: { "type": "labeled_shape", "shape": "parallel_lines", "parallel": { "relation": "co-interior", "angles": [{ "at": "top", "corner": "below-right", "label": "70°" }, { "label": "x" }] } }   (for two marked angles, give "relation": "corresponding" | "alternate" | "co-interior" | "vertically opposite" | "on a straight line" and the site places the second angle; it must be the relation the question relies on)
  graph: { "type": "coordinate_graph", "xRange": [-5, 5], "yRange": [-5, 10], "plots": [{ "equation": "y = 2x + 1", "fn": "2*x + 1" }], "points": [{ "x": 1, "y": 3, "label": "A" }], "xLabel": "…", "yLabel": "…" }   ("fn" is the same line in JavaScript, in x, using * and **; a scatter graph is "points" with no "plots", and its axes are labelled with what they measure and the units; a graph made of straight pieces, such as a distance–time journey, is its corner "points" in order with "joined": true and no "plots")
  chart: { "type": "chart", "chartType": "bar" | "pie" | "histogram" | "box_plot" | "cumulative_frequency", "title": "…", "bars": [{ "label": "Mon", "value": 12 }], "slices": [{ "label": "Red", "value": 30 }], "classIntervals": [{ "from": 0, "to": 10, "frequency": 5 }], "boxPlot": { "min": 2, "q1": 5, "median": 8, "q3": 12, "max": 20 }, "cumulativePoints": [{ "upperBound": 10, "cumulativeFrequency": 4 }], "xLabel": "Time (minutes)", "yLabel": "Cumulative frequency" }   (only the field for its chartType; label the axes, with units, so an answer's units come from the picture. A pupil reads values off a scale: a box plot and a cumulative frequency graph print none of their values)
  table: { "type": "table", "headers": ["Score", "Frequency"], "rows": [["1", "4"], ["2", "7"]] }
  Venn: { "type": "venn_diagram", "sets": [{ "label": "A" }, { "label": "B" }], "regions": [{ "region": "A_only", "value": "12" }, { "region": "A_and_B", "value": "5" }, { "region": "B_only", "value": "8" }, { "region": "neither", "value": "3" }], "universalTotal": 28 }
  tree: { "type": "probability_tree", "rootLabel": "First pick", "branches": [{ "event": "Red", "probability": "\\\\frac{3}{5}", "probabilityValue": 0.6, "children": [ … the same … ] }, { "event": "Blue", "probability": "\\\\frac{2}{5}", "probabilityValue": 0.4 }] }   (a branch the pupil must find has "probability": "x")
  frequency tree: { "type": "probability_tree", "frequencies": true, "rootLabel": "50 people", "rootCount": "50", "branches": [{ "event": "Pasta", "probability": "28", "probabilityValue": 28, "children": [{ "event": "Salad", "probability": "17", "probabilityValue": 17 }, { "event": "No salad", "probability": "", "probabilityValue": 0 }] }, { "event": "Rice", "probability": "", "probabilityValue": 0 }] }   (each "probability" is the count at the end of the branch; "" leaves an empty box for the pupil. Draw one whenever a question says "a frequency tree shows…")
  number line: { "type": "number_line", "range": [-3, 6], "tickInterval": 1, "markers": [{ "value": 2, "style": "open" }], "shading": [{ "from": 2, "to": 6, "toInfinity": true }] }   (when the pupil must show an inequality on the number line, give it with no markers and no shading, and say in the answer what they draw: "open circle at 4, filled circle at 9, joined by a line")`;

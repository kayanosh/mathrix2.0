/**
 * Pictures for A-level questions, drawn by the site from data, so they are
 * exact: components/alevel/ALevelDiagram.tsx.
 *
 *   graph   – curves y = f(x) from expressions (read by lib/alevel/expr.ts),
 *             marked points, dashed asymptotes and lines, and a shaded area
 *             between a curve and the x-axis or another curve.
 *   forces  – a particle or block, on the flat or on a slope, with labelled
 *             force arrows; or two particles over a pulley.
 *
 * GCSE pictures (lib/question-diagram.ts) can be used as well; these are the
 * two kinds A-level needs that GCSE doesn't. `diagramProblemsALevel` checks a
 * picture can be drawn; the content tests run it on every question.
 */
import { evaluate, parseMath, variablesOf } from "@/lib/alevel/expr";
import { describeDiagram, type QuestionDiagram } from "@/lib/question-diagram";

export interface GraphCurve {
  /** y in terms of x, e.g. "x^3 - 3x", "ln(x)", "2sin(x)". */
  expr: string;
  label?: string;
  /** Draw only for x in this range. */
  domain?: [number, number];
  dashed?: boolean;
}

export interface ALevelGraph {
  type: "graph";
  xRange: [number, number];
  yRange: [number, number];
  curves: GraphCurve[];
  points?: Array<{ x: number; y: number; label: string }>;
  /** Dashed vertical (x = …) and horizontal (y = …) lines, e.g. asymptotes. */
  asymptotes?: { x?: number[]; y?: number[] };
  /** Straight lines through two points (tangents, chords). */
  lines?: Array<{ from: [number, number]; to: [number, number]; label?: string }>;
  /** Shade between curve `curve` and the x-axis (or curve `to`), for x from `from` to `toX`. */
  shade?: { curve: number; from: number; toX: number; to?: number };
  /** Labels for the axes; default x and y. */
  axes?: { x?: string; y?: string };
  /** Mark tick values on the axes; default off. */
  ticks?: boolean;
}

export interface Force {
  label: string;
  /** Direction in degrees anticlockwise from the positive x direction (east). */
  angle: number;
  /** Relative arrow length, 1 = normal. */
  size?: number;
}

export interface ALevelForces {
  type: "forces";
  /** "particle" (a dot), "block" (a box) or "pulley" (two particles over a fixed pulley). */
  body: "particle" | "block" | "pulley";
  /** A slope rising to the right at this angle (degrees), with the body on it. */
  slope?: number;
  /** A horizontal surface under the body. */
  surface?: boolean;
  forces?: Force[];
  /** For a pulley: the two masses' labels, e.g. ["2 kg", "3 kg"]. */
  masses?: [string, string];
  /** Labels for marked angles, e.g. the slope's "30°" or "α". */
  slopeLabel?: string;
}

export type ALevelPicture = ALevelGraph | ALevelForces;
export type AnyPicture = ALevelPicture | QuestionDiagram;

export function isALevelPicture(d: AnyPicture | undefined | null): d is ALevelPicture {
  return !!d && (d.type === "graph" || d.type === "forces");
}

/** A curve's points for drawing, broken where it is undefined or jumps off the page. */
export function curvePoints(curve: GraphCurve, xRange: [number, number], yRange: [number, number], steps = 400): Array<Array<[number, number]>> {
  const node = parseMath(curve.expr);
  if (!node) return [];
  const [a, b] = curve.domain ?? xRange;
  const lo = Math.max(a, xRange[0]);
  const hi = Math.min(b, xRange[1]);
  const span = yRange[1] - yRange[0];
  const runs: Array<Array<[number, number]>> = [];
  let run: Array<[number, number]> = [];
  let prev: number | null = null;
  for (let i = 0; i <= steps; i++) {
    const x = lo + ((hi - lo) * i) / steps;
    const y = evaluate(node, { x });
    const off = !Number.isFinite(y) || y < yRange[0] - span || y > yRange[1] + span;
    const jump = prev !== null && Number.isFinite(y) && Math.abs(y - prev) > span * 0.9;
    if (off || jump) {
      if (run.length > 1) runs.push(run);
      run = [];
      prev = Number.isFinite(y) ? y : null;
      if (off) continue;
    }
    run.push([x, Math.max(yRange[0] - span * 0.2, Math.min(yRange[1] + span * 0.2, y))]);
    prev = y;
  }
  if (run.length > 1) runs.push(run);
  return runs;
}

/** What's wrong with a picture, if anything: empty when it can be drawn. */
export function diagramProblemsALevel(d: ALevelPicture): string[] {
  const problems: string[] = [];
  if (d.type === "graph") {
    if (!(d.xRange[1] > d.xRange[0]) || !(d.yRange[1] > d.yRange[0])) problems.push("the axes' ranges are back to front");
    // A graph of points or straight lines alone (a scatter, a distribution's sticks) is fine.
    if (d.curves.length === 0 && !d.points?.length && !d.lines?.length) problems.push("a graph with nothing on it");
    d.curves.forEach((c, i) => {
      const node = parseMath(c.expr);
      if (!node) problems.push(`curve ${i + 1} can't be read: ${c.expr}`);
      else if ([...variablesOf(node)].some((v) => v !== "x")) problems.push(`curve ${i + 1} uses a letter other than x: ${c.expr}`);
      else if (curvePoints(c, d.xRange, d.yRange).flat().length < 20) problems.push(`curve ${i + 1} barely shows in the window: ${c.expr}`);
    });
    for (const p of d.points ?? []) {
      if (p.x < d.xRange[0] || p.x > d.xRange[1] || p.y < d.yRange[0] || p.y > d.yRange[1]) problems.push(`point ${p.label} is off the graph`);
    }
    if (d.shade) {
      if (!d.curves[d.shade.curve]) problems.push("the shaded area names a curve that isn't there");
      if (d.shade.to !== undefined && !d.curves[d.shade.to]) problems.push("the shaded area's second curve isn't there");
      if (!(d.shade.toX > d.shade.from)) problems.push("the shaded area runs backwards");
    }
  } else {
    if (d.body === "pulley" && !d.masses) problems.push("a pulley needs its two masses");
    if (d.body !== "pulley" && !(d.forces?.length)) problems.push("a force diagram with no forces");
    if (d.slope !== undefined && !(d.slope > 0 && d.slope < 90)) problems.push("a slope's angle must be between 0° and 90°");
    for (const f of d.forces ?? []) if (!f.label.trim()) problems.push("a force with no label");
  }
  return problems;
}

/** The picture in words, for Mr Mathrix when he writes a worked solution: he can't see it. */
export function describeALevelPicture(d: AnyPicture): string {
  if (!isALevelPicture(d)) return describeDiagram(d);
  if (d.type === "graph") {
    const curves = d.curves.map((c) => `y = ${c.expr}${c.label ? ` (labelled ${c.label})` : ""}${c.domain ? ` for ${c.domain[0]} ≤ x ≤ ${c.domain[1]}` : ""}`);
    const points = (d.points ?? []).map((p) => `${p.label} (${p.x}, ${p.y})`);
    const lines = (d.lines ?? []).map((l) => `a straight line from (${l.from.join(", ")}) to (${l.to.join(", ")})${l.label ? ` labelled ${l.label}` : ""}`);
    const asymptotes = [...(d.asymptotes?.x ?? []).map((x) => `x = ${x}`), ...(d.asymptotes?.y ?? []).map((y) => `y = ${y}`)];
    const shade = d.shade && `The region between ${d.curves[d.shade.curve]?.expr ? `y = ${d.curves[d.shade.curve].expr}` : "the curve"} and ${
      d.shade.to !== undefined && d.curves[d.shade.to] ? `y = ${d.curves[d.shade.to].expr}` : "the x-axis"
    } from x = ${d.shade.from} to x = ${d.shade.toX} is shaded.`;
    return [
      `A graph with x from ${d.xRange[0]} to ${d.xRange[1]} and y from ${d.yRange[0]} to ${d.yRange[1]}${d.axes?.x || d.axes?.y ? ` (axes labelled ${d.axes?.x ?? "x"} and ${d.axes?.y ?? "y"})` : ""}.`,
      `Curves: ${curves.join("; ") || "none"}.`,
      points.length && `Points: ${points.join("; ")}.`,
      lines.length && `Lines: ${lines.join("; ")}.`,
      asymptotes.length && `Dashed lines: ${asymptotes.join(", ")}.`,
      shade,
    ].filter(Boolean).join(" ");
  }
  const where = d.slope !== undefined ? `on a slope at ${d.slopeLabel ?? `${d.slope}°`} to the horizontal` : d.surface ? "on a horizontal surface" : "";
  if (d.body === "pulley") return `Two particles${d.masses ? ` of ${d.masses.join(" and ")}` : ""} hanging over a fixed pulley${where ? `, ${where}` : ""}.`;
  const forces = (d.forces ?? []).map((f) => `${f.label} at ${f.angle}° anticlockwise from the direction to the right`);
  return `A ${d.body}${where ? ` ${where}` : ""}${d.slopeLabel && d.slope === undefined ? ` (angle ${d.slopeLabel})` : ""}. Forces: ${forces.join("; ") || "none"}.`;
}

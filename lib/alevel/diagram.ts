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
 * And the Mechanics drawings (components/alevel/MechanicsDiagram.tsx): every
 * Mechanics question shows one, so a student can see the situation.
 *   motion     – a straight line (or a vertical drop or throw) with marked
 *                points, distances, and speeds or accelerations.
 *   rod        – a rod, beam or plank on supports, strings or a hinge, with
 *                forces at marked distances (moments).
 *   ladder     – a ladder against a wall, with the forces on it.
 *   projectile – a projectile's path from its speed and angle, from level
 *                ground or a cliff or tower.
 *   vectors    – i and j vectors as arrows (forces, velocities, positions),
 *                points, and a path r(t).
 *   tow        – a car towing a trailer: driving force, resistances, tension.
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
  /** Written by the body, e.g. its mass "4 kg". */
  bodyLabel?: string;
}

/** A labelled position on a line or rod. */
export interface Mark {
  at: number;
  label: string;
}

/** A labelled distance between two positions, drawn as a dimension line. */
export interface Gap {
  from: number;
  to: number;
  label: string;
}

export interface ALevelMotion {
  type: "motion";
  /** Up the page (dropped, thrown up): positions are heights, 0 at the bottom. Default: along, left to right. */
  vertical?: boolean;
  /** Marked positions on the line, e.g. O, A, B, or the cliff top. */
  points: Mark[];
  gaps?: Gap[];
  /** Arrows along the line at a position: a velocity (blue), acceleration (green) or force (red); dir 1 is right (or up). */
  arrows?: Array<{ at: number; label: string; dir: 1 | -1; kind?: "velocity" | "acceleration" | "force" }>;
  /** What moves, drawn at `bodyAt`: a particle (default), a car or a ball. */
  body?: "particle" | "car" | "ball";
  bodyAt?: number;
  bodyLabel?: string;
  /** Vertical only: what is at the bottom, and what it falls from. */
  ground?: "ground" | "sea" | "water";
  structure?: "cliff" | "bridge" | "tower";
}

export interface ALevelRod {
  type: "rod";
  length: number;
  /** The ends' labels, left then right; default A and B. */
  ends?: [string, string];
  /** Other named points on the rod: C, D, the midpoint M, the centre of mass G. */
  marks?: Mark[];
  /** What holds it: a support under it, a vertical string above it, or a hinge at a wall (at an end). */
  supports?: Array<{ at: number; kind: "support" | "string" | "hinge" }>;
  /** Forces at points: up, down, or at an angle in degrees anticlockwise from along the rod to the right. */
  forces?: Array<{ at: number; label: string; dir: "up" | "down" | number }>;
  /** Distances along the rod, drawn under it. */
  dims?: Gap[];
  /** A string from a point on the rod up to the wall at the left end, at `angle` degrees to the rod. */
  tie?: { at: number; angle: number; label?: string; angleLabel?: string };
}

export interface ALevelLadder {
  type: "ladder";
  /** The angle with the ground, in degrees, and its label. */
  angle: number;
  angleLabel?: string;
  /** The foot's and the top's labels; default A and B. */
  ends?: [string, string];
  lengthLabel?: string;
  /** Forces at a point a share of the way up (0 the foot, 1 the top). */
  forces?: Array<{ at: number; label: string; dir: "up" | "down" | "left" | "right" }>;
  /** A person on the ladder, a share of the way up. */
  person?: { at: number; label: string };
  /** Written on the ground and wall, e.g. "rough", "smooth". */
  groundLabel?: string;
  wallLabel?: string;
}

export interface ALevelProjectile {
  type: "projectile";
  /** The speed (m s⁻¹) and angle above the horizontal (degrees) the path is drawn from, and how they are labelled. */
  u: number;
  angle: number;
  uLabel: string;
  angleLabel?: string;
  /** The launch point's height above where it lands (a cliff or tower); 0 for level ground. */
  height?: number;
  heightLabel?: string;
  /** What it is launched from, and what it lands on. */
  from?: "ground" | "cliff" | "tower";
  below?: "ground" | "sea";
  /** The launch point's label (O, A), the horizontal distance to landing, and the greatest height. */
  start?: string;
  rangeLabel?: string;
  maxHeightLabel?: string;
  /** A marked point at horizontal distance `x` (m) along the path, with a label. */
  mark?: { x: number; label: string };
}

export interface ALevelVectors {
  type: "vectors";
  /** Arrows from a point (default the origin) to a point. */
  arrows?: Array<{ from?: [number, number]; to: [number, number]; label?: string; kind?: "force" | "velocity" | "acceleration" | "position" | "result" }>;
  points?: Array<{ x: number; y: number; label: string }>;
  /** A path r = x(t) i + y(t) j, from expressions in t, for t in the range. */
  path?: { x: string; y: string; t: [number, number]; label?: string };
  /** Axis labels; default the i and j directions. */
  axes?: { x?: string; y?: string };
  /** The origin's label; default O. */
  origin?: string;
}

export interface ALevelTow {
  type: "tow";
  /** The two vehicles, back then front; they move to the right. */
  bodies: [string, string];
  /** Horizontal forces on a body (0 the back one, 1 the front one). */
  forces: Array<{ body: 0 | 1; label: string; dir: "left" | "right" }>;
  /** The towbar or rope's tension label. */
  link?: string;
  /** The direction of motion, labelled, e.g. "a m s⁻²". */
  motion?: string;
}

export type MechanicsPicture = ALevelMotion | ALevelRod | ALevelLadder | ALevelProjectile | ALevelVectors | ALevelTow;
export type ALevelPicture = ALevelGraph | ALevelForces | MechanicsPicture;
export type AnyPicture = ALevelPicture | QuestionDiagram;

const MECHANICS_TYPES = new Set(["motion", "rod", "ladder", "projectile", "vectors", "tow"]);

export function isMechanicsPicture(d: AnyPicture | undefined | null): d is MechanicsPicture {
  return !!d && MECHANICS_TYPES.has(d.type);
}

export function isALevelPicture(d: AnyPicture | undefined | null): d is ALevelPicture {
  return !!d && (d.type === "graph" || d.type === "forces" || isMechanicsPicture(d));
}

/** A projectile's path, (x, y) in metres from the launch point, until it lands `height` below it. g = 9.8. */
export function projectilePath(u: number, angle: number, height = 0, steps = 80): Array<[number, number]> {
  const r = (angle * Math.PI) / 180;
  const ux = u * Math.cos(r);
  const uy = u * Math.sin(r);
  // Time to land: uy t − 4.9 t² = −height.
  const tLand = (uy + Math.sqrt(uy * uy + 4 * 4.9 * height)) / 9.8;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = (tLand * i) / steps;
    return [ux * t, uy * t - 4.9 * t * t] as [number, number];
  });
}

/** Points of a path r(t), or null when its expressions can't be read. */
export function vectorPath(path: { x: string; y: string; t: [number, number] }, steps = 80): Array<[number, number]> | null {
  const xn = parseMath(path.x.replace(/(?<![a-z])t(?![a-z])/gi, "x"));
  const yn = parseMath(path.y.replace(/(?<![a-z])t(?![a-z])/gi, "x"));
  if (!xn || !yn) return null;
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const t = path.t[0] + ((path.t[1] - path.t[0]) * i) / steps;
    const p: [number, number] = [evaluate(xn, { x: t }), evaluate(yn, { x: t })];
    if (!p.every(Number.isFinite)) return null;
    out.push(p);
  }
  return out;
}

/** A number as a label prints it: "5π/6" for a simple multiple of π, otherwise to 3 decimal places at most. */
export function axisNumber(v: number): string {
  const short = Math.round(v * 1000) / 1000;
  if (Math.abs(v - short) < 1e-9) return String(short).replace("-", "−");
  for (const d of [1, 2, 3, 4, 6, 12]) {
    const n = Math.round((v * d) / Math.PI);
    if (n !== 0 && Math.abs(n * Math.PI - v * d) < 1e-6) {
      const top = `${n < 0 ? "−" : ""}${Math.abs(n) === 1 ? "" : Math.abs(n)}π`;
      return d === 1 ? top : `${top}/${d}`;
    }
  }
  return String(short).replace("-", "−");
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
  } else if (isMechanicsPicture(d)) {
    problems.push(...mechanicsProblems(d));
  } else {
    if (d.body === "pulley" && !d.masses) problems.push("a pulley needs its two masses");
    if (d.body !== "pulley" && !(d.forces?.length)) problems.push("a force diagram with no forces");
    if (d.slope !== undefined && !(d.slope > 0 && d.slope < 90)) problems.push("a slope's angle must be between 0° and 90°");
    for (const f of d.forces ?? []) if (!f.label.trim()) problems.push("a force with no label");
  }
  return problems;
}

function mechanicsProblems(d: MechanicsPicture): string[] {
  const problems: string[] = [];
  const blank = (label: string | undefined, what: string) => {
    if (label !== undefined && !label.trim()) problems.push(`${what} has an empty label`);
  };
  switch (d.type) {
    case "motion": {
      if (d.points.length === 0 && d.bodyAt === undefined) problems.push("a line with nothing on it");
      d.points.forEach((p) => blank(p.label, `point at ${p.at}`));
      const ats = [...d.points.map((p) => p.at), ...(d.bodyAt !== undefined ? [d.bodyAt] : [])];
      const lo = Math.min(...ats);
      const hi = Math.max(...ats);
      for (const a of d.arrows ?? []) if (a.at < lo || a.at > hi) problems.push(`the arrow ${a.label} is off the line`);
      for (const g of d.gaps ?? []) if (g.from < lo || g.to > hi || !(g.to > g.from)) problems.push(`the distance ${g.label} is off the line or backwards`);
      if (!d.vertical && (d.ground || d.structure)) problems.push("ground and structures are for vertical motion");
      break;
    }
    case "rod": {
      if (!(d.length > 0)) problems.push("a rod needs a length");
      const on = (at: number) => at >= 0 && at <= d.length;
      for (const m of d.marks ?? []) if (!on(m.at)) problems.push(`point ${m.label} is off the rod`);
      for (const f of d.forces ?? []) if (!on(f.at)) problems.push(`the force ${f.label} is off the rod`);
      for (const s of d.supports ?? []) {
        if (!on(s.at)) problems.push("a support is off the rod");
        if (s.kind === "hinge" && s.at !== 0) problems.push("a hinge goes at the left end, on the wall");
      }
      for (const g of d.dims ?? []) if (!on(g.from) || !on(g.to) || !(g.to > g.from)) problems.push(`the distance ${g.label} is off the rod or backwards`);
      if (d.tie && (!on(d.tie.at) || !(d.tie.angle > 0 && d.tie.angle < 90))) problems.push("the string to the wall is off the rod or at a bad angle");
      if (d.tie && !(d.supports ?? []).some((s) => s.kind === "hinge")) problems.push("a string to the wall needs the rod hinged at the wall");
      break;
    }
    case "ladder":
      if (!(d.angle > 10 && d.angle < 85)) problems.push("a ladder's angle must be between 10° and 85°");
      for (const f of d.forces ?? []) if (f.at < 0 || f.at > 1) problems.push(`the force ${f.label} is off the ladder`);
      if (d.person && (d.person.at < 0 || d.person.at > 1)) problems.push("the person is off the ladder");
      break;
    case "projectile":
      if (!(d.u > 0)) problems.push("a projectile needs a speed");
      if (!(d.angle >= 0 && d.angle < 90)) problems.push("a projectile's angle must be from 0° to under 90°");
      if (!(d.angle > 0 || (d.height ?? 0) > 0)) problems.push("launched horizontally from the ground, it never leaves it");
      if ((d.from === "cliff" || d.from === "tower") && !((d.height ?? 0) > 0)) problems.push("a cliff or tower needs a height");
      if (d.mark) {
        const path = projectilePath(d.u, d.angle, d.height ?? 0);
        if (d.mark.x <= 0 || d.mark.x >= path[path.length - 1][0]) problems.push("the marked point is not on the path");
      }
      blank(d.uLabel, "the speed");
      break;
    case "vectors":
      if (!(d.arrows?.length || d.points?.length || d.path)) problems.push("a vector diagram with nothing on it");
      if (d.path && !vectorPath(d.path)) problems.push(`the path can't be read: ${d.path.x}, ${d.path.y}`);
      for (const a of d.arrows ?? []) if (a.from && a.from[0] === a.to[0] && a.from[1] === a.to[1]) problems.push(`the arrow ${a.label ?? ""} has no length`);
      break;
    case "tow":
      if (d.forces.length === 0) problems.push("a tow with no forces");
      d.bodies.forEach((b, i) => blank(b, `vehicle ${i + 1}`));
      break;
  }
  return problems;
}

function describeMechanics(d: MechanicsPicture): string {
  const list = (xs: string[]) => xs.join("; ") || "none";
  switch (d.type) {
    case "motion": {
      const along = d.vertical ? "a vertical line (heights measured up from the bottom)" : "a straight horizontal line";
      return [
        `Motion along ${along}${d.structure ? `, from a ${d.structure}` : ""}${d.ground ? `, down to the ${d.ground}` : ""}.`,
        `Marked: ${list(d.points.map((p) => `${p.label} at ${p.at}`))}.`,
        d.gaps?.length && `Distances: ${list(d.gaps.map((g) => `${g.label} from ${g.from} to ${g.to}`))}.`,
        d.arrows?.length && `Arrows: ${list(d.arrows.map((a) => `${a.kind ?? "velocity"} ${a.label} at ${a.at}, pointing ${d.vertical ? (a.dir > 0 ? "up" : "down") : a.dir > 0 ? "right" : "left"}`))}.`,
        d.body && d.body !== "particle" ? `The moving body is a ${d.body}${d.bodyLabel ? ` (${d.bodyLabel})` : ""}.` : d.bodyLabel ? `The particle is labelled ${d.bodyLabel}.` : "",
      ].filter(Boolean).join(" ");
    }
    case "rod": {
      const [a, b] = d.ends ?? ["A", "B"];
      return [
        `A horizontal rod ${a}${b} of length ${d.length}, ${a} on the left.`,
        d.marks?.length && `Points: ${list(d.marks.map((m) => `${m.label} at ${m.at} from ${a}`))}.`,
        d.supports?.length && `Held by: ${list(d.supports.map((s) => `${s.kind === "support" ? "a support underneath" : s.kind === "string" ? "a vertical string" : "a hinge at the wall"} at ${s.at} from ${a}`))}.`,
        `Forces: ${list((d.forces ?? []).map((f) => `${f.label} at ${f.at} from ${a}, ${typeof f.dir === "number" ? `at ${f.dir}° anticlockwise from the direction ${a} to ${b}` : f.dir}`))}.`,
        d.dims?.length && `Distances marked: ${list(d.dims.map((g) => `${g.label} from ${g.from} to ${g.to}`))}.`,
        d.tie && `A string from ${d.tie.at} along the rod to the wall above ${a}, at ${d.tie.angleLabel ?? `${d.tie.angle}°`} to the rod${d.tie.label ? `, tension ${d.tie.label}` : ""}.`,
      ].filter(Boolean).join(" ");
    }
    case "ladder": {
      const [foot, top] = d.ends ?? ["A", "B"];
      return [
        `A ladder ${foot}${top}${d.lengthLabel ? ` of length ${d.lengthLabel}` : ""} with its foot ${foot} on the ground${d.groundLabel ? ` (${d.groundLabel})` : ""} and its top ${top} against a vertical wall${d.wallLabel ? ` (${d.wallLabel})` : ""}, at ${d.angleLabel ?? `${d.angle}°`} to the ground.`,
        `Forces: ${list((d.forces ?? []).map((f) => `${f.label} ${f.dir} at ${f.at === 0 ? "the foot" : f.at === 1 ? "the top" : `${f.at} of the way up`}`))}.`,
        d.person && `${d.person.label} on the ladder ${d.person.at} of the way up.`,
      ].filter(Boolean).join(" ");
    }
    case "projectile":
      return [
        `A projectile launched${d.start ? ` from ${d.start}` : ""}${d.from === "cliff" || d.from === "tower" ? ` at the top of a ${d.from}${d.heightLabel ? ` of height ${d.heightLabel}` : ""}` : ""} with speed ${d.uLabel} ${d.angle === 0 ? "horizontally" : `at ${d.angleLabel ?? `${d.angle}°`} above the horizontal`}, landing on the ${d.below ?? "ground"}.`,
        d.rangeLabel && `The horizontal distance to where it lands is marked ${d.rangeLabel}.`,
        d.maxHeightLabel && `The greatest height is marked ${d.maxHeightLabel}.`,
        d.mark && `A point on the path ${d.mark.x} m along horizontally is marked ${d.mark.label}.`,
      ].filter(Boolean).join(" ");
    case "vectors":
      return [
        `A diagram with ${d.axes?.x ?? "i"} to the right and ${d.axes?.y ?? "j"} up.`,
        d.arrows?.length && `Arrows: ${list(d.arrows.map((a) => `${a.label ?? "an arrow"} from (${(a.from ?? [0, 0]).join(", ")}) to (${a.to.join(", ")})`))}.`,
        d.points?.length && `Points: ${list(d.points.map((p) => `${p.label} (${p.x}, ${p.y})`))}.`,
        d.path && `The path r = (${d.path.x}) i + (${d.path.y}) j for ${d.path.t[0]} ≤ t ≤ ${d.path.t[1]}.`,
      ].filter(Boolean).join(" ");
    case "tow":
      return `${d.bodies[1]} towing ${d.bodies[0]} to the right${d.link ? `, the tension in the coupling labelled ${d.link}` : ""}. Forces: ${list(d.forces.map((f) => `${f.label} on the ${d.bodies[f.body]}, to the ${f.dir}`))}.`;
  }
}

/** The picture in words, for Mr Mathrix when he writes a worked solution: he can't see it. */
export function describeALevelPicture(d: AnyPicture): string {
  if (!isALevelPicture(d)) return describeDiagram(d);
  if (isMechanicsPicture(d)) return describeMechanics(d);
  if (d.type === "graph") {
    const curves = d.curves.map((c) => `y = ${c.expr}${c.label ? ` (labelled ${c.label})` : ""}${c.domain ? ` for ${c.domain[0]} ≤ x ≤ ${c.domain[1]}` : ""}`);
    const points = (d.points ?? []).map((p) => `${p.label} (${p.x}, ${p.y})`);
    const lines = (d.lines ?? []).map((l) => `a straight line from (${l.from.join(", ")}) to (${l.to.join(", ")})${l.label ? ` labelled ${l.label}` : ""}`);
    const asymptotes = [...(d.asymptotes?.x ?? []).map((x) => `x = ${axisNumber(x)}`), ...(d.asymptotes?.y ?? []).map((y) => `y = ${axisNumber(y)}`)];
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
  return `A ${d.body}${d.bodyLabel ? ` (${d.bodyLabel})` : ""}${where ? ` ${where}` : ""}${d.slopeLabel && d.slope === undefined ? ` (angle ${d.slopeLabel})` : ""}. Forces: ${forces.join("; ") || "none"}.`;
}

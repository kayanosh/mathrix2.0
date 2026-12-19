/**
 * Where a triangle's corners go when it is drawn, from what its picture gives:
 * three angles, a right angle, three sides, two sides and an angle, or less.
 * Plain geometry with no drawing, so it can be tested and checked against
 * every saved picture; components/whiteboard/blocks/LabeledShapeRenderer.tsx draws it.
 */
import type { LabeledShapeBlock } from "@/types/whiteboard";
import { labelLength } from "@/lib/shape-geometry";

export function scaleAndCenter(
  pts: { x: number; y: number }[],
  cx: number,
  cy: number,
  r: number,
): { x: number; y: number }[] {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const w = maxX - minX || 1;
  const h = maxY - minY || 1;
  const scale = Math.min((r * 2) / w, (r * 1.6) / h);
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;
  return pts.map((p) => ({
    x: cx + (p.x - midX) * scale,
    y: cy + (p.y - midY) * scale,
  }));
}

/** A side's length from its label: "5 cm" is 5; "x" and "2x cm" are not lengths. */
function parseSideLength(label: string): number | null {
  return labelLength(label);
}

/** Build a triangle from 3 known angles (degrees) using the sine rule. */
function buildTriangleFromAngles(
  labels: string[],
  angleMap: Record<string, number>,
  cx: number, cy: number, r: number,
): { x: number; y: number }[] {
  const [A, B] = labels;
  const bRad = (angleMap[B] * Math.PI) / 180;
  const aRad = (angleMap[A] * Math.PI) / 180;
  const cRad = (angleMap[labels[2]] * Math.PI) / 180;
  const sideBC = 1; // normalised base
  const sideAB = Math.sin(cRad) > 0.001 ? (sideBC * Math.sin(cRad)) / Math.sin(aRad) : 1;
  const bPos = { x: 0, y: 0 };
  const cPos = { x: sideBC, y: 0 };
  const aPos = { x: sideAB * Math.cos(bRad), y: -sideAB * Math.sin(bRad) };
  return scaleAndCenter([aPos, bPos, cPos], cx, cy, r);
}

/** Build a right-angled triangle: right angle vertex gets the 90° corner. */
function buildRightTriangle(
  labels: string[],
  rightVertex: string,
  others: string[],
  len0: number,
  len1: number,
  cx: number, cy: number, r: number,
): { x: number; y: number }[] {
  const rvPos = { x: 0, y: 0 };
  const v0Pos = { x: len0, y: 0 };       // horizontal leg
  const v1Pos = { x: 0, y: -len1 };      // vertical leg
  const posMap: Record<string, { x: number; y: number }> = {};
  posMap[rightVertex] = rvPos;
  posMap[others[0]] = v0Pos;
  posMap[others[1]] = v1Pos;
  return scaleAndCenter(labels.map((l) => posMap[l]), cx, cy, r);
}

/**
 * Compute geometrically accurate triangle vertices from angle / side data.
 * Returns null when there's not enough info (caller falls back to equilateral).
 */
export function computeTriangleFromData(
  angleDefs: LabeledShapeBlock["angles"],
  sideDefs: LabeledShapeBlock["sides"],
  vertexLabels: string[],
  cx: number, cy: number, r: number,
): { x: number; y: number }[] | null {
  if (vertexLabels.length !== 3) return null;
  const labels = vertexLabels;

  // Collect known angles
  const angleMap: Record<string, number> = {};
  if (angleDefs) {
    for (const a of angleDefs) {
      if (a.degrees > 0 && labels.includes(a.vertex)) angleMap[a.vertex] = a.degrees;
    }
  }

  // Parse numeric side lengths
  const sideMap: Record<string, number> = {};
  if (sideDefs) {
    for (const s of sideDefs) {
      const val = parseSideLength(s.label);
      if (val !== null) {
        sideMap[`${s.from}-${s.to}`] = val;
        sideMap[`${s.to}-${s.from}`] = val;
      }
    }
  }

  // Infer third angle from two known
  const knownVerts = labels.filter((l) => l in angleMap);
  if (knownVerts.length === 2) {
    const sum = knownVerts.reduce((s, l) => s + angleMap[l], 0);
    const missing = labels.find((l) => !(l in angleMap));
    if (missing && sum < 180) angleMap[missing] = 180 - sum;
  }

  // Strategy 1: all 3 angles known → sine-rule triangle
  if (labels.every((l) => l in angleMap)) {
    return buildTriangleFromAngles(labels, angleMap, cx, cy, r);
  }

  // Strategy 2: right-angle marker (even with only 1 angle given)
  const rightDef = angleDefs?.find((a) => a.isRightAngle);
  if (rightDef && labels.includes(rightDef.vertex)) {
    const rv = rightDef.vertex;
    const others = labels.filter((l) => l !== rv);
    let l0: number | undefined = sideMap[`${rv}-${others[0]}`];
    let l1: number | undefined = sideMap[`${rv}-${others[1]}`];
    // One leg to find and the hypotenuse given: the leg is drawn its true
    // length. Drawn 3 units long, a 15 cm leg looked shorter than an 8 cm one.
    const hyp = sideMap[`${others[0]}-${others[1]}`];
    if (hyp && l0 && !l1 && hyp > l0) l1 = Math.sqrt(hyp * hyp - l0 * l0);
    if (hyp && l1 && !l0 && hyp > l1) l0 = Math.sqrt(hyp * hyp - l1 * l1);
    l0 ??= 3;
    l1 ??= 4;
    return buildRightTriangle(labels, rv, others, l0, l1, cx, cy, r);
  }

  // Strategy 3: 3 numeric sides → cosine rule to get angles
  const [A, B, C] = labels;
  const sAB = sideMap[`${A}-${B}`];
  const sBC = sideMap[`${B}-${C}`];
  const sAC = sideMap[`${A}-${C}`];
  if (sAB && sBC && sAC) {
    const cosB = (sAB * sAB + sBC * sBC - sAC * sAC) / (2 * sAB * sBC);
    const cosA = (sAB * sAB + sAC * sAC - sBC * sBC) / (2 * sAB * sAC);
    angleMap[B] = (Math.acos(Math.max(-1, Math.min(1, cosB))) * 180) / Math.PI;
    angleMap[A] = (Math.acos(Math.max(-1, Math.min(1, cosA))) * 180) / Math.PI;
    angleMap[C] = 180 - angleMap[A] - angleMap[B];
    return buildTriangleFromAngles(labels, angleMap, cx, cy, r);
  }

  // Strategy 4: two sides and one angle, or less. Drawn equilateral, a 120°
  // angle between sides of 5 cm and 7 cm looked like 60° with equal sides.
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const side = (p: string, q: string): number | undefined => sideMap[`${p}-${q}`];
  const known = labels.filter((l) => l in angleMap && angleMap[l] > 0 && angleMap[l] < 180);
  const fromSides = (a: number, b: number, c: number) => {
    // a = BC (opposite A), b = AC (opposite B), c = AB (opposite C), as strategy 3 does.
    const cosB = (c * c + a * a - b * b) / (2 * c * a);
    const cosA = (c * c + b * b - a * a) / (2 * c * b);
    angleMap[B] = toDeg(Math.acos(Math.max(-1, Math.min(1, cosB))));
    angleMap[A] = toDeg(Math.acos(Math.max(-1, Math.min(1, cosA))));
    angleMap[C] = 180 - angleMap[A] - angleMap[B];
    return angleMap[C] > 0 ? buildTriangleFromAngles(labels, angleMap, cx, cy, r) : null;
  };
  const sideOpposite = (v: string) => {
    const [p, q] = labels.filter((l) => l !== v);
    return side(p, q);
  };
  // The three sides, by the corner each is opposite, once the missing one is known.
  const withThird = (v: string, third: number) => {
    const lengths: Record<string, number> = {};
    for (const l of labels) lengths[l] = l === v ? third : sideOpposite(l)!;
    return fromSides(lengths[A], lengths[B], lengths[C]);
  };

  if (known.length === 1) {
    const v = known[0];
    const others = labels.filter((l) => l !== v);
    const [p, q] = others;
    const vp = side(v, p);
    const vq = side(v, q);
    const pq = side(p, q);
    const angle = toRad(angleMap[v]);
    // Two sides and the angle between them: the third side by the cosine rule.
    if (vp && vq) {
      const third = Math.sqrt(vp * vp + vq * vq - 2 * vp * vq * Math.cos(angle));
      const drawn = withThird(v, third);
      if (drawn) return drawn;
    }
    // Two sides and an angle opposite one of them: the sine rule, the acute answer.
    if (pq && (vp || vq)) {
      const adjacent = (vp ?? vq)!;
      const across = vp ? q : p; // the corner opposite the adjacent side
      const sinAcross = (adjacent * Math.sin(angle)) / pq;
      if (sinAcross > 0 && sinAcross <= 1) {
        angleMap[across] = toDeg(Math.asin(sinAcross));
        const last = others.find((l) => l !== across)!;
        angleMap[last] = 180 - angleMap[v] - angleMap[across];
        if (angleMap[last] > 0) return buildTriangleFromAngles(labels, angleMap, cx, cy, r);
      }
    }
    // One angle and no more to go on: drawn its true size, the other two equal.
    angleMap[p] = (180 - angleMap[v]) / 2;
    angleMap[q] = angleMap[p];
    return buildTriangleFromAngles(labels, angleMap, cx, cy, r);
  }

  // Two sides that meet and no angle: a general triangle (70° between them),
  // so sides of 5 cm and 7 cm do not look the same length.
  if (known.length === 0) {
    for (const v of labels) {
      const [p, q] = labels.filter((l) => l !== v);
      const vp = side(v, p);
      const vq = side(v, q);
      if (vp && vq) {
        const third = Math.sqrt(vp * vp + vq * vq - 2 * vp * vq * Math.cos(toRad(70)));
        const drawn = withThird(v, third);
        if (drawn) return drawn;
      }
    }
  }

  return null; // fall back to equilateral
}

/**
 * Where a polygon's corners go, from the interior angles and side lengths its
 * picture gives. Drawn regular, a quadrilateral with angles of 85°, 110°, 95°
 * and 70° was a square on its corner with those numbers written on it.
 *
 * The angles not given share what is left of the angle sum, (n − 2) × 180°.
 * Walking round the shape, each corner turns by its exterior angle; the sides
 * keep their labelled lengths (1 when not labelled), and two sides without a
 * labelled length are stretched so the shape closes. With no angle given (a
 * regular polygon), or when the shape cannot close, null: the caller draws it
 * regular.
 */
export function polygonFromData(
  angleDefs: LabeledShapeBlock["angles"],
  sideDefs: LabeledShapeBlock["sides"],
  vertexLabels: string[],
  cx: number, cy: number, r: number,
): { x: number; y: number }[] | null {
  const n = vertexLabels.length;
  if (n < 4) return null;
  const interior: (number | null)[] = vertexLabels.map((v) => {
    const a = (angleDefs ?? []).find((d) => d.vertex === v && d.degrees > 0 && d.degrees < 360);
    return a ? a.degrees : null;
  });
  const given = interior.filter((a): a is number => a !== null);
  if (given.length === 0) return null;
  const total = (n - 2) * 180;
  const missing = interior.filter((a) => a === null).length;
  const left = total - given.reduce((s, a) => s + a, 0);
  if (missing === 0 ? Math.abs(left) > 1 : left / missing <= 0 || left / missing >= 360) return null;
  const angles = interior.map((a) => a ?? left / missing);

  // Side i runs from corner i to corner i + 1.
  const lengthOf = (i: number): number | null => {
    const [p, q] = [vertexLabels[i], vertexLabels[(i + 1) % n]];
    const side = (sideDefs ?? []).find((s) => (s.from === p && s.to === q) || (s.from === q && s.to === p));
    return side ? labelLength(side.label) : null;
  };
  const labelled = vertexLabels.map((_, i) => lengthOf(i));
  const known = labelled.filter((l): l is number => l !== null);
  const usual = known.length ? known.reduce((s, l) => s + l, 0) / known.length : 1;
  const lengths = labelled.map((l) => l ?? usual);

  // Heading of each side: the first along the x-axis, then turning left by
  // each exterior angle (180° minus the interior) at the corners in order.
  const headings: number[] = [0];
  for (let i = 1; i < n; i++) headings.push(headings[i - 1] + (180 - angles[i]) * (Math.PI / 180));

  // Two sides without a labelled length (or, failing that, the last two) are
  // solved so the walk ends where it began.
  const free = labelled.map((l, i) => (l === null ? i : -1)).filter((i) => i >= 0);
  const pairs: [number, number][] = [];
  for (let a = 0; a < free.length; a++) for (let b = a + 1; b < free.length; b++) pairs.push([free[a], free[b]]);
  pairs.push([n - 2, n - 1]);
  for (const [i, j] of pairs) {
    let sx = 0;
    let sy = 0;
    for (let k = 0; k < n; k++) {
      if (k === i || k === j) continue;
      sx += lengths[k] * Math.cos(headings[k]);
      sy += lengths[k] * Math.sin(headings[k]);
    }
    // Li·ui + Lj·uj = −(sx, sy)
    const [ax, ay] = [Math.cos(headings[i]), Math.sin(headings[i])];
    const [bx, by] = [Math.cos(headings[j]), Math.sin(headings[j])];
    const det = ax * by - ay * bx;
    if (Math.abs(det) < 1e-9) continue;
    const li = (-sx * by + sy * bx) / det;
    const lj = (-ax * sy + ay * sx) / det;
    // A side squashed to nothing, or stretched far past the others, is no drawing.
    if (li <= usual * 0.15 || lj <= usual * 0.15 || li > usual * 8 || lj > usual * 8) continue;
    const sized = lengths.map((l, k) => (k === i ? li : k === j ? lj : l));
    const pts: { x: number; y: number }[] = [{ x: 0, y: 0 }];
    for (let k = 0; k < n - 1; k++) {
      // y grows downwards on the page: turning left in maths is turning right on screen, so flip.
      pts.push({ x: pts[k].x + sized[k] * Math.cos(headings[k]), y: pts[k].y - sized[k] * Math.sin(headings[k]) });
    }
    return scaleAndCenter(pts, cx, cy, r);
  }
  return null;
}

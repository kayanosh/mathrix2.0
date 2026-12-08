/**
 * The picture for a circle theorem question: points on a circle, chords,
 * radii, tangents, and the angles marked between them.
 *
 * The writer says where each point is around the circle (a bearing: degrees
 * clockwise from the top) and which lines and angles are drawn; the site works
 * out every position from that. So the site can measure each marked angle in
 * the drawing and check it against its label and the answer, which keeps the
 * picture looking like the question. Pure, so it can be tested; drawn by
 * components/CircleTheoremDiagram.tsx.
 */

export interface CircleTheoremBlock {
  type: "circle_theorem";
  /** The centre's name, drawn only when given. */
  centre?: string;
  /** Points on the circle, by bearing: degrees clockwise from the top. */
  points: { label: string; at: number }[];
  /** Straight lines between named points: on the circle, the centre, a tangent's end or where tangents meet. */
  lines: [string, string][];
  /**
   * A tangent touching the circle at a point. "ends" names its two ends, the
   * first on the clockwise side; "meet" names the point outside the circle
   * where it meets the other tangent with the same "meet".
   */
  tangents?: { at: string; ends?: [string, string]; meet?: string }[];
  /** An angle at "at", between the lines to "from" and to "to". A reflex angle says so. */
  angles: { at: string; from: string; to: string; label: string; reflex?: boolean }[];
}

type Raw = Record<string, unknown>;
const isObject = (v: unknown): v is Raw => !!v && typeof v === "object" && !Array.isArray(v);
const name = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");

/** A pair of names, written as ["A", "B"], "AB" or { "from": "A", "to": "B" }. */
function pair(v: unknown): [string, string] | null {
  if (Array.isArray(v) && v.length === 2 && name(v[0]) && name(v[1])) return [name(v[0]), name(v[1])];
  if (isObject(v) && name(v.from) && name(v.to)) return [name(v.from), name(v.to)];
  if (typeof v === "string" && /^[A-Z]{2}$/.test(v.trim())) return [v.trim()[0], v.trim()[1]];
  return null;
}

const bearing = (v: number) => ((v % 360) + 360) % 360;

/** The picture as the writer gave it, tidied: null when it cannot be drawn at all. */
export function readCircleDiagram(raw: Raw): CircleTheoremBlock | null {
  const points = (Array.isArray(raw.points) ? raw.points : [])
    .filter(isObject)
    .map((p) => ({ label: name(p.label), at: Number(p.at) }))
    .filter((p) => p.label && Number.isFinite(p.at))
    .map((p) => ({ ...p, at: bearing(p.at) }));
  if (points.length < 1) return null;

  const lines = (Array.isArray(raw.lines) ? raw.lines : []).map(pair).filter((l): l is [string, string] => !!l);
  // A diameter is drawn through the centre: its far end is put exactly opposite.
  for (const d of (Array.isArray(raw.diameters) ? raw.diameters : []).map(pair)) {
    if (!d) continue;
    const a = points.find((p) => p.label === d[0]);
    const b = points.find((p) => p.label === d[1]);
    if (a && b) b.at = bearing(a.at + 180);
    lines.push(d);
  }
  const tangents = (Array.isArray(raw.tangents) ? raw.tangents : []).filter(isObject).flatMap((t) => {
    const at = name(t.at);
    if (!at) return [];
    const ends = Array.isArray(t.ends) && t.ends.length === 2 && name(t.ends[0]) && name(t.ends[1]) ? ([name(t.ends[0]), name(t.ends[1])] as [string, string]) : undefined;
    return [{ at, ...(ends ? { ends } : {}), ...(name(t.meet) ? { meet: name(t.meet) } : {}) }];
  });
  const angles = (Array.isArray(raw.angles) ? raw.angles : []).filter(isObject).flatMap((a) => {
    const [at, from, to, label] = [name(a.at), name(a.from), name(a.to), name(a.label)];
    return at && from && to && label ? [{ at, from, to, label, ...(a.reflex === true ? { reflex: true } : {}) }] : [];
  });

  // The arms of a marked angle are drawn, whether or not the writer listed them.
  const known = new Set(lines.map(([a, b]) => [a, b].sort().join("")));
  const tangentEnds = new Set(tangents.flatMap((t) => [...(t.ends ?? []), ...(t.meet ? [t.meet] : [])]));
  for (const a of angles) {
    for (const end of [a.from, a.to]) {
      const key = [a.at, end].sort().join("");
      if (!known.has(key) && !tangentEnds.has(end) && !tangentEnds.has(a.at)) {
        known.add(key);
        lines.push([a.at, end]);
      }
    }
  }

  return {
    type: "circle_theorem",
    ...(name(raw.centre) ? { centre: name(raw.centre) } : {}),
    points,
    lines,
    ...(tangents.length ? { tangents } : {}),
    angles,
  };
}

export type Spot = { x: number; y: number };

/** Where a bearing is on the circle: a circle of radius 1 about (0, 0), y downwards as on the page. */
const onCircle = (at: number): Spot => ({ x: Math.sin((at * Math.PI) / 180), y: -Math.cos((at * Math.PI) / 180) });

/** How far along a tangent its named ends are drawn, in radii. */
const TANGENT_REACH = 0.95;

/**
 * Where every named point is: on the circle, the centre, a tangent's ends,
 * and where two tangents meet. Shared by the drawing and the checks, so what
 * is measured is what is drawn.
 */
export function circleSpots(d: CircleTheoremBlock): Map<string, Spot> {
  const spots = new Map<string, Spot>();
  for (const p of d.points) spots.set(p.label, onCircle(p.at));
  if (d.centre) spots.set(d.centre, { x: 0, y: 0 });
  const bearingOf = (label: string) => d.points.find((p) => p.label === label)?.at;

  const byMeet = new Map<string, number[]>();
  for (const t of d.tangents ?? []) {
    const at = bearingOf(t.at);
    if (at === undefined) continue;
    const A = onCircle(at);
    // Clockwise along the circle at that point.
    const along = { x: Math.cos((at * Math.PI) / 180), y: Math.sin((at * Math.PI) / 180) };
    if (t.ends) {
      spots.set(t.ends[0], { x: A.x + along.x * TANGENT_REACH, y: A.y + along.y * TANGENT_REACH });
      spots.set(t.ends[1], { x: A.x - along.x * TANGENT_REACH, y: A.y - along.y * TANGENT_REACH });
    }
    if (t.meet) byMeet.set(t.meet, [...(byMeet.get(t.meet) ?? []), at]);
  }
  for (const [meet, bearings] of byMeet) {
    if (bearings.length >= 2) {
      // Two tangents meet on the line through the centre halfway between them.
      const [a, b] = bearings;
      let gap = bearing(b - a);
      let mid = a + gap / 2;
      if (gap > 180) {
        gap = 360 - gap;
        mid = b + gap / 2;
      }
      const far = 1 / Math.cos((gap / 2) * (Math.PI / 180));
      const m = onCircle(mid);
      spots.set(meet, { x: m.x * far, y: m.y * far });
    } else {
      // One tangent from a point outside: the point is out along it, on the clockwise side.
      const at = bearings[0];
      const A = onCircle(at);
      spots.set(meet, { x: A.x + Math.cos((at * Math.PI) / 180) * 1.4, y: A.y + Math.sin((at * Math.PI) / 180) * 1.4 });
    }
  }
  return spots;
}

/** The size of a marked angle as drawn, in degrees: the reflex one when it says so. */
export function drawnAngle(spots: Map<string, Spot>, a: CircleTheoremBlock["angles"][number]): number | null {
  const [V, F, T] = [spots.get(a.at), spots.get(a.from), spots.get(a.to)];
  if (!V || !F || !T) return null;
  const u = { x: F.x - V.x, y: F.y - V.y };
  const v = { x: T.x - V.x, y: T.y - V.y };
  const lengths = Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y);
  if (lengths < 1e-9) return null;
  const inside = (Math.acos(Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y) / lengths))) * 180) / Math.PI;
  const given = degreesIn(a.label);
  return a.reflex || (given !== null && given > 180) ? 360 - inside : inside;
}

/** "35°", "$124^\circ$" → 35, 124; null for a letter or an expression. */
export function degreesIn(label: string): number | null {
  const m = /^\s*\$?\s*(\d+(?:\.\d+)?)\s*(?:°|\^\s*\{?\s*\\circ\s*\}?|\\degree)?\s*\$?\s*$/.exec(label);
  return m ? Number(m[1]) : null;
}

/** The letter an angle is named by ("x", "$y$", "θ"), or null. */
const letterIn = (label: string) => /^\s*\$?\s*(\\theta|[a-zθ])\s*\$?\s*(?:°|\^\s*\{?\s*\\circ\s*\}?)?\s*$/i.exec(label)?.[1] ?? null;

/** "3x + 20" with x = 32 → 116; null when the label is not that letter's arithmetic. */
function valueAt(label: string, letter: string, value: number): number | null {
  const plain = label
    .replace(/\$/g, "")
    .replace(/\^\s*\{?\s*\\circ\s*\}?|°|\\degree/g, "")
    .replace(/\\left|\\right/g, "")
    .replace(/\\times|×/g, "*")
    .trim();
  const expr = plain.replace(/(\d|\))\s*(?=[a-z(])/gi, "$1*").split(letter).join(`(${value})`);
  if (!/^[\d+\-*/(). ]+$/.test(expr)) return null;
  try {
    const v = Number(new Function(`return (${expr})`)());
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

/**
 * The size each marked angle should be. A label in degrees gives its own; an
 * angle named by the letter the answer gives a value for ("x = 32", or "48°"
 * for the one angle to find) is worked out from it, "3x°" and "2x + 20°" too.
 */
export function angleTargets(d: CircleTheoremBlock, answer: { value: number; inDegrees: boolean } | null): (number | null)[] {
  const letters = new Set(d.angles.flatMap((a) => (degreesIn(a.label) === null ? (a.label.replace(/\\[a-z]+/gi, "").match(/[a-zθ]/gi) ?? []) : [])));
  const letter = letters.size === 1 ? [...letters][0] : null;
  return d.angles.map((a) => {
    const given = degreesIn(a.label);
    if (given !== null) return given;
    // "?" marks the one angle to find when the question names it by its letters ("angle ACB").
    if (a.label.trim() === "?") return answer?.inDegrees && d.angles.filter((b) => b.label.trim() === "?").length === 1 ? answer.value : null;
    if (!answer || !letter) return null;
    // An answer in degrees is the size of the angle to find; otherwise it is the letter's value.
    if (answer.inDegrees && letterIn(a.label) !== letter) return null;
    const v = valueAt(a.label, letter, answer.value);
    return v !== null && v > 0 && v < 360 ? v : null;
  });
}

/** The points' names in order round the circle, starting from the first. */
function cyclicOrder(points: CircleTheoremBlock["points"]): string {
  const names = [...points].sort((a, b) => a.at - b.at).map((p) => p.label);
  const first = names.indexOf(points[0].label);
  return [...names.slice(first), ...names.slice(0, first)].join(",");
}

/**
 * Move the points round the circle, keeping their order and any diameter, until
 * every marked angle is the size its label says and the angle to find is the
 * size of the answer. The writer places the points roughly; this makes the
 * picture accurate whenever its numbers can all be true at once. When they
 * cannot, the picture comes back as near as it gets and the checks refuse it.
 */
export function fitCircle(d: CircleTheoremBlock, answer: { value: number; inDegrees: boolean } | null): CircleTheoremBlock {
  const want = angleTargets(d, answer);
  if (want.every((t) => t === null)) return d;
  const at = (label: string) => d.points.findIndex((p) => p.label === label);
  // A diameter's ends stay opposite.
  const partner = new Map<number, number>();
  for (const [a, b] of d.lines) {
    const [i, j] = [at(a), at(b)];
    if (i >= 0 && j >= 0 && Math.abs(bearing(d.points[i].at - d.points[j].at) - 180) < 0.5) {
      partner.set(i, j);
      partner.set(j, i);
    }
  }
  const order = cyclicOrder(d.points);
  const error = (points: CircleTheoremBlock["points"]) => {
    const spots = circleSpots({ ...d, points });
    const misfit = d.angles.reduce((sum, a, i) => {
      if (want[i] === null) return sum;
      const drawn = drawnAngle(spots, a);
      return sum + (drawn === null ? 1e6 : (drawn - want[i]!) ** 2);
    }, 0);
    // A little push apart for points closer than 30°: small enough never to
    // bend an angle, enough to move a point whose place the angles leave free.
    const sorted = points.map((p) => p.at).sort((a, b) => a - b);
    const crowding = sorted.length < 2 ? 0 : sorted.reduce((sum, v, i) => sum + Math.max(0, 30 - bearing(sorted[(i + 1) % sorted.length] - v)) ** 2 * 0.002, 0);
    return misfit + crowding;
  };
  const fits = (points: CircleTheoremBlock["points"]) => {
    if (cyclicOrder(points) !== order) return false;
    const sorted = points.map((p) => p.at).sort((a, b) => a - b);
    return sorted.every((v, i) => bearing(sorted[(i + 1) % sorted.length] - v) >= 8);
  };

  let points = d.points.map((p) => ({ ...p }));
  let best = error(points);
  for (const step of [24, 12, 6, 3, 1.5, 0.75, 0.25]) {
    for (let moved = true, rounds = 0; moved && rounds < 60; rounds++) {
      moved = false;
      for (let i = 0; i < points.length; i++) {
        for (const way of [1, -1]) {
          const trial = points.map((p) => ({ ...p }));
          trial[i].at = bearing(trial[i].at + way * step);
          const j = partner.get(i);
          if (j !== undefined) trial[j].at = bearing(trial[i].at + 180);
          if (!fits(trial)) continue;
          const e = error(trial);
          if (e < best - 1e-9) {
            points = trial;
            best = e;
            moved = true;
          }
        }
      }
    }
  }
  return { ...d, points: points.map((p) => ({ ...p, at: Math.round(p.at * 100) / 100 })) };
}

/** How far a drawn angle may be from its label and still look right. */
const LOOKS_RIGHT = 10;

/** What is wrong with the picture, in words. `answer` is the answer's single number, if it has one. */
export function circleProblems(question: string, answer: { value: number; inDegrees: boolean } | null, d: CircleTheoremBlock): string[] {
  const problems: string[] = [];
  // The picture shows what the question says: its tangents, and every angle it gives.
  if (/\btangents?\b/i.test(question) && !(d.tangents ?? []).length) problems.push("the question's tangent is not drawn");
  const labelled = new Set(d.angles.map((a) => degreesIn(a.label)).filter((v): v is number => v !== null));
  for (const m of question.replace(/\$/g, "").matchAll(/(\d+(?:\.\d+)?)\s*(?:°|\^\s*\{?\s*\\circ\s*\}?|degrees)/g)) {
    if (!labelled.has(Number(m[1]))) problems.push(`the ${m[1]}° the question gives is not on the picture`);
  }
  const spots = circleSpots(d);
  const sorted = [...d.points].sort((a, b) => a.at - b.at);
  if (sorted.length > 1) sorted.forEach((p, i) => {
    const next = sorted[(i + 1) % sorted.length];
    if (bearing(next.at - p.at) < 6) problems.push(`${p.label} and ${next.label} are drawn on top of each other`);
  });
  if (new Set(d.points.map((p) => p.label)).size !== d.points.length) problems.push("two points have the same name");

  const unknown = new Set<string>();
  for (const [a, b] of d.lines) for (const n of [a, b]) if (!spots.has(n)) unknown.add(n);
  for (const a of d.angles) for (const n of [a.at, a.from, a.to]) if (!spots.has(n)) unknown.add(n);
  for (const t of d.tangents ?? []) if (!d.points.some((p) => p.label === t.at)) unknown.add(t.at);
  if (unknown.size) problems.push(`${[...unknown].join(", ")} ${unknown.size === 1 ? "is" : "are"} not on the picture`);

  for (const spot of spots.values()) if (Math.hypot(spot.x, spot.y) > 4) problems.push("two tangents are too nearly parallel to meet on the page");

  // Every marked angle looks the size the question makes it.
  const want = angleTargets(d, answer);
  d.angles.forEach((a, i) => {
    const drawn = drawnAngle(spots, a);
    if (want[i] === null || drawn === null || Math.abs(drawn - want[i]!) <= LOOKS_RIGHT) return;
    const name = `angle ${a.from}${a.at}${a.to}`;
    if (degreesIn(a.label) !== null) problems.push(`${name} is labelled ${want[i]}° but drawn as ${Math.round(drawn)}°`);
    else if (letterIn(a.label)) problems.push(`the angle to find is drawn as ${Math.round(drawn)}° but the answer is ${Math.round(want[i]! * 10) / 10}°`);
    else problems.push(`${name} (${a.label}) should be ${Math.round(want[i]! * 10) / 10}° but is drawn as ${Math.round(drawn)}°`);
  });
  return problems;
}

/** The picture in words, for the checker. */
export function describeCircle(d: CircleTheoremBlock): string {
  const spots = circleSpots(d);
  const onCircleNames = new Set(d.points.map((p) => p.label));
  const order = [...d.points].sort((a, b) => a.at - b.at).map((p) => p.label);
  const bearingOf = (l: string) => d.points.find((p) => p.label === l)?.at;
  const lineWords = d.lines.map(([a, b]) => {
    const [pa, pb] = [bearingOf(a), bearingOf(b)];
    if (pa !== undefined && pb !== undefined && Math.abs(bearing(pa - pb) - 180) < 1) return `${a}${b} (a diameter, through the centre)`;
    if (d.centre && (a === d.centre || b === d.centre) && (onCircleNames.has(a) || onCircleNames.has(b))) return `${a}${b} (a radius)`;
    return `${a}${b}`;
  });
  // Which side of the line through the centre and the touching point each tangent end is on.
  const side = (at: string, end: string) => {
    const A = spots.get(at)!;
    const E = spots.get(end)!;
    const cross = (p: Spot) => A.x * (p.y - A.y) - A.y * (p.x - A.x);
    const s = Math.sign(cross(E));
    const same = d.points.filter((p) => p.label !== at && Math.sign(cross(onCircle(p.at))) === s).map((p) => p.label);
    return same.length ? `${end} is on the same side as ${same.join(", ")}` : `${end} is on the side with no other point`;
  };
  const meets = new Map<string, string[]>();
  const tangentWords = (d.tangents ?? []).flatMap((t) => {
    if (t.meet) meets.set(t.meet, [...(meets.get(t.meet) ?? []), t.at]);
    if (!t.ends || !spots.has(t.at)) return t.meet ? [] : [`a tangent touches the circle at ${t.at}`];
    return [`a tangent touches the circle at ${t.at} and runs from ${t.ends[0]} to ${t.ends[1]} (${side(t.at, t.ends[0])}; ${side(t.at, t.ends[1])})`];
  });
  for (const [meet, at] of meets) {
    tangentWords.push(at.length >= 2 ? `the tangents at ${at.join(" and ")} meet at ${meet}, outside the circle` : `a tangent from ${meet}, outside the circle, touches it at ${at[0]}`);
  }
  const angleWords = d.angles.map((a) => `${a.reflex || (degreesIn(a.label) ?? 0) > 180 ? "the reflex angle" : "angle"} ${a.from}${a.at}${a.to} (at ${a.at}) labelled "${a.label}"`);
  return [
    `A circle${d.centre ? ` with centre ${d.centre}` : ""}.`,
    `Points on the circle, in order going clockwise: ${order.join(", ")}.`,
    lineWords.length ? `Lines drawn: ${lineWords.join("; ")}.` : "",
    tangentWords.length ? `${tangentWords.map((w) => w[0].toUpperCase() + w.slice(1)).join(". ")}.` : "",
    angleWords.length ? `Marked: ${angleWords.join("; ")}.` : "",
    "It is drawn to look right, not exactly to scale.",
  ]
    .filter(Boolean)
    .join(" ");
}

/** The words written on the picture. */
export const circleLabels = (d: CircleTheoremBlock) => d.angles.map((a) => a.label);

/** What the writer is told about this picture. */
export const CIRCLE_RULE = `  circle theorem: { "type": "circle_theorem", "centre": "O", "points": [{ "label": "A", "at": 200 }, { "label": "B", "at": 320 }, { "label": "C", "at": 80 }], "lines": [["A", "C"], ["B", "C"], ["O", "A"], ["O", "B"]], "diameters": [["P", "Q"]], "tangents": [{ "at": "A", "ends": ["T", "S"] }, { "at": "B", "meet": "P" }], "angles": [{ "at": "O", "from": "A", "to": "B", "label": "120°" }, { "at": "C", "from": "A", "to": "B", "label": "x" }] }   (for every circle theorem question. "at" is where the point is round the circle, in degrees clockwise from the top. Place the points so the picture is accurate: an angle at the centre is the gap between the two bearings; an angle at the circumference is half the arc it stands on, and the point making it lies on the other arc; opposite angles of a cyclic quadrilateral add to 180°. Give only the parts you need; the arms of each marked angle are drawn for you. "diameters" puts its second point opposite the first. A tangent's "ends" are its two named ends, the first on the clockwise side; tangents at two points with the same "meet" meet at that point outside the circle. "centre" only when the question names the centre. Mark a reflex angle with "reflex": true.)`;

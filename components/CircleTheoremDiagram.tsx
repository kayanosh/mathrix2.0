"use client";

import { circleSpots, degreesIn, type CircleTheoremBlock, type Spot } from "@/lib/circle-diagram";
import { inlineMathToPlainText } from "@/lib/inline-math";

/** Pixels to a radius. */
const R = 110;
/** Room round the drawing for the names, in radii. */
const ROOM = 0.42;
const INK = "#334155";
const LINE = "#4f46e5";
const MARK = "#c2410c";

/**
 * A circle theorem question's picture, drawn from the points, lines, tangents
 * and angles in lib/circle-diagram.ts: the same positions the site measured
 * when it checked the picture against the question.
 */
export default function CircleTheoremDiagram({ diagram }: { diagram: CircleTheoremBlock }) {
  const spots = circleSpots(diagram);
  const xs = [-1, 1, ...[...spots.values()].map((s) => s.x)];
  const ys = [-1, 1, ...[...spots.values()].map((s) => s.y)];
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const width = (maxX - minX + 2 * ROOM) * R;
  const height = (maxY - minY + 2 * ROOM) * R;
  const px = (s: Spot) => ({ x: (s.x - minX + ROOM) * R, y: (s.y - minY + ROOM) * R });
  const centre = px({ x: 0, y: 0 });
  const onCircle = new Set(diagram.points.map((p) => p.label));
  const at = (label: string) => {
    const s = spots.get(label);
    return s ? px(s) : null;
  };

  const tangentSegments = (diagram.tangents ?? []).flatMap((t) => {
    const A = at(t.at);
    if (!A) return [];
    const out: [{ x: number; y: number }, { x: number; y: number }][] = [];
    if (t.ends) {
      const [e0, e1] = [at(t.ends[0]), at(t.ends[1])];
      if (e0 && e1) out.push([e1, e0]);
    }
    if (t.meet) {
      const P = at(t.meet);
      if (P) {
        // From the point outside to the circle, and a little past it.
        const len = Math.hypot(A.x - P.x, A.y - P.y) || 1;
        out.push([P, { x: A.x + ((A.x - P.x) / len) * 0.35 * R, y: A.y + ((A.y - P.y) / len) * 0.35 * R }]);
      }
    }
    return out;
  });

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto w-full" style={{ maxWidth: Math.min(380, width) }} role="img" aria-label="Circle diagram">
      <circle cx={centre.x} cy={centre.y} r={R} fill="rgba(99,102,241,0.04)" stroke={INK} strokeWidth="2" />
      {tangentSegments.map(([a, b], i) => (
        <line key={`t${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={INK} strokeWidth="2" />
      ))}
      {diagram.lines.map(([from, to], i) => {
        const [a, b] = [at(from), at(to)];
        return a && b ? <line key={`l${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={LINE} strokeWidth="2" strokeLinecap="round" /> : null;
      })}
      {diagram.angles.map((a, i) => (
        <AngleMark key={`a${i}`} vertex={at(a.at)} from={at(a.from)} to={at(a.to)} label={a.label} reflex={a.reflex || (degreesIn(a.label) ?? 0) > 180} />
      ))}
      {diagram.centre && (
        <g>
          <circle cx={centre.x} cy={centre.y} r={3.5} fill={INK} />
          <text x={centre.x + 9} y={centre.y + 17} fill={INK} fontSize="15" fontWeight="700" stroke="#fff" strokeWidth="4" paintOrder="stroke">
            {diagram.centre}
          </text>
        </g>
      )}
      {[...spots.entries()].map(([label, s]) => {
        if (label === diagram.centre) return null;
        const p = px(s);
        // Names sit outside the circle, straight out from the centre.
        const out = Math.hypot(s.x, s.y) || 1;
        const reach = onCircle.has(label) ? 0.16 * R : 0.14 * R;
        const lx = p.x + (s.x / out) * reach;
        const ly = p.y + (s.y / out) * reach;
        return (
          <g key={label}>
            {onCircle.has(label) && <circle cx={p.x} cy={p.y} r={3.5} fill={INK} />}
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fill={INK} fontSize="15" fontWeight="700" stroke="#fff" strokeWidth="4" paintOrder="stroke">
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** An angle's arc (or a square for a right angle) and its label, between the lines to `from` and `to`. */
function AngleMark({
  vertex,
  from,
  to,
  label,
  reflex,
}: {
  vertex: { x: number; y: number } | null;
  from: { x: number; y: number } | null;
  to: { x: number; y: number } | null;
  label: string;
  reflex: boolean;
}) {
  if (!vertex || !from || !to) return null;
  const a1 = Math.atan2(from.y - vertex.y, from.x - vertex.x);
  const a2 = Math.atan2(to.y - vertex.y, to.x - vertex.x);
  let sweep = a2 - a1;
  while (sweep <= -Math.PI) sweep += 2 * Math.PI;
  while (sweep > Math.PI) sweep -= 2 * Math.PI;
  if (reflex) sweep = sweep > 0 ? sweep - 2 * Math.PI : sweep + 2 * Math.PI;
  const shortest = Math.min(Math.hypot(from.x - vertex.x, from.y - vertex.y), Math.hypot(to.x - vertex.x, to.y - vertex.y));
  const r = Math.min(24, shortest * 0.35);
  const point = (angle: number, d: number) => ({ x: vertex.x + Math.cos(angle) * d, y: vertex.y + Math.sin(angle) * d });
  const mid = a1 + sweep / 2;
  const half = Math.abs(sweep) / 2;
  const labelAt = point(mid, Math.min(70, Math.max(r + 15, 13 / Math.max(Math.sin(Math.min(half, Math.PI / 2)), 0.2))));
  const text = inlineMathToPlainText(label);

  if (degreesIn(label) === 90 && !reflex) {
    const s = Math.min(12, r);
    const u = { x: Math.cos(a1), y: Math.sin(a1) };
    const v = { x: Math.cos(a2), y: Math.sin(a2) };
    const d = `M ${vertex.x + u.x * s},${vertex.y + u.y * s} L ${vertex.x + (u.x + v.x) * s},${vertex.y + (u.y + v.y) * s} L ${vertex.x + v.x * s},${vertex.y + v.y * s}`;
    return <path d={d} fill="none" stroke={MARK} strokeWidth="1.8" />;
  }

  const start = point(a1, r);
  const end = point(a1 + sweep, r);
  return (
    <g>
      <path
        d={`M ${start.x},${start.y} A ${r},${r} 0 ${Math.abs(sweep) > Math.PI ? 1 : 0} ${sweep > 0 ? 1 : 0} ${end.x},${end.y}`}
        fill="none"
        stroke={MARK}
        strokeWidth="1.8"
      />
      <text x={labelAt.x} y={labelAt.y} textAnchor="middle" dominantBaseline="middle" fill={MARK} fontSize="14" fontWeight="700" stroke="#fff" strokeWidth="4" paintOrder="stroke">
        {text}
      </text>
    </g>
  );
}

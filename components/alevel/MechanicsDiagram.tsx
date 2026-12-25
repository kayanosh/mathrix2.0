"use client";

/**
 * The Mechanics drawings (lib/alevel/diagram.ts): straight-line motion, rods,
 * ladders, projectiles, i–j vectors and towing. Every Mechanics question shows
 * one, so a student can see the situation before working on it. Drawn from the
 * question's numbers, but to fit the box: labelled "Not drawn accurately".
 */
import {
  projectilePath,
  vectorPath,
  type ALevelLadder,
  type ALevelMotion,
  type ALevelProjectile,
  type ALevelRod,
  type ALevelTow,
  type ALevelVectors,
  type MechanicsPicture,
} from "@/lib/alevel/diagram";
import SvgLabel from "@/components/alevel/SvgLabel";

const W = 360;
const H = 260;
const INK = "#374151";
const SOFT = "#6b7280";
const KIND = {
  force: "#dc2626",
  velocity: "#2563eb",
  acceleration: "#059669",
  position: "#4f46e5",
  result: "#111827",
} as const;
type Kind = keyof typeof KIND;

/** To a tenth of a pixel: sin and cos differ in their last digits between the server and the browser. */
const q = (v: number) => Math.round(v * 10) / 10;

function Markers() {
  return (
    <defs>
      {(Object.keys(KIND) as Kind[]).map((k) => (
        <marker key={k} id={`mech-${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={KIND[k]} />
        </marker>
      ))}
      <marker id="mech-dim" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill={SOFT} />
      </marker>
      <pattern id="mech-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="6" stroke="#9ca3af" strokeWidth="1.5" />
      </pattern>
    </defs>
  );
}

/** An arrow from (x1, y1) to (x2, y2), coloured by what it shows, labelled at its tip. */
function Vec(props: { x1: number; y1: number; x2: number; y2: number; kind?: Kind; label?: string; labelAt?: "tip" | "side" }) {
  const { kind = "force", label, labelAt = "tip" } = props;
  const [x1, y1, x2, y2] = [q(props.x1), q(props.y1), q(props.x2), q(props.y2)];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  // At the tip, a little beyond it; at the side, off the middle of the arrow (to its left as drawn).
  const [ox, oy] = labelAt === "tip" ? [dx / len, dy / len] : [dy / len, -dx / len];
  const lx = q((labelAt === "tip" ? x2 : (x1 + x2) / 2) + ox * 10);
  const ly = q((labelAt === "tip" ? y2 : (y1 + y2) / 2) + oy * 10);
  const anchor = ox > 0.35 ? "start" : ox < -0.35 ? "end" : "middle";
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={KIND[kind]} strokeWidth={2} markerEnd={`url(#mech-${kind})`} />
      {label && (
        <text x={lx} y={q(ly + 4 + (anchor === "middle" ? oy * 4 : 0))} fontSize={11.5} fill={KIND[kind]} textAnchor={anchor}>
          <SvgLabel text={label} />
        </text>
      )}
    </g>
  );
}

/** A dimension line between two points, its label in the middle. */
function Dim(props: { x1: number; y1: number; x2: number; y2: number; label: string; side?: 1 | -1 }) {
  const { label, side = 1 } = props;
  const [x1, y1, x2, y2] = [q(props.x1), q(props.y1), q(props.x2), q(props.y2)];
  const vertical = Math.abs(x2 - x1) < Math.abs(y2 - y1);
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={SOFT} strokeWidth={1} markerStart="url(#mech-dim)" markerEnd="url(#mech-dim)" />
      <text
        x={(x1 + x2) / 2 + (vertical ? 6 * side : 0)}
        y={(y1 + y2) / 2 + (vertical ? 4 : 14 * side) - (vertical || side > 0 ? 0 : -8)}
        fontSize={11}
        fill={INK}
        textAnchor={vertical ? (side > 0 ? "start" : "end") : "middle"}
      >
        {label}
      </text>
    </g>
  );
}

/** A car, its front at the right, its bottom-centre at (x, y). */
function Car({ x, y, w = 56 }: { x: number; y: number; w?: number }) {
  const h = w * 0.32;
  return (
    <g>
      <path
        d={`M${x - w / 2},${y - 7} v${-h * 0.55} h${w * 0.2} l${w * 0.12},${-h * 0.45} h${w * 0.36} l${w * 0.14},${h * 0.45} h${w * 0.18} v${h * 0.55} z`}
        fill="#e0e7ff"
        stroke="#4338ca"
      />
      <circle cx={x - w * 0.27} cy={y - 6} r={6} fill={INK} />
      <circle cx={x + w * 0.27} cy={y - 6} r={6} fill={INK} />
    </g>
  );
}

function Body({ kind, x, y }: { kind: ALevelMotion["body"]; x: number; y: number }) {
  if (kind === "car") return <Car x={x} y={y} />;
  if (kind === "ball") return <circle cx={x} cy={y - 8} r={8} fill="#fde68a" stroke="#b45309" />;
  return <circle cx={x} cy={y - 6} r={6} fill="#111827" />;
}

function Motion({ d }: { d: ALevelMotion }) {
  const ats = [...d.points.map((p) => p.at), ...(d.bodyAt !== undefined ? [d.bodyAt] : [])];
  const lo = Math.min(...ats);
  // One position alone (a car with its speed) sits in the middle of the line.
  const alone = Math.max(...ats) === lo;
  const hi = alone ? lo + 1 : Math.max(...ats);
  const arrowsAt = (at: number) => (d.arrows ?? []).filter((a) => a.at === at);

  if (d.vertical) {
    const top = 46;
    const bottom = d.ground ? 212 : 226;
    const sy = (at: number) => q(bottom - ((at - lo) / (hi - lo)) * (bottom - top));
    const lineX = d.structure === "cliff" ? 150 : 170;
    const water = d.ground === "sea" || d.ground === "water";
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Vertical motion">
        <Markers />
        {d.structure === "cliff" && <path d={`M20,${sy(hi)} H${lineX - 8} V${bottom} H20 Z`} fill="#e7e5e4" stroke="#78716c" />}
        {d.structure === "tower" && <rect x={lineX - 34} y={sy(hi)} width={26} height={bottom - sy(hi)} fill="#e7e5e4" stroke="#78716c" />}
        {d.structure === "bridge" && (
          <g>
            <rect x={40} y={sy(hi) - 6} width={lineX - 30} height={8} fill="#e7e5e4" stroke="#78716c" />
            <rect x={70} y={sy(hi) + 2} width={14} height={bottom - sy(hi) - 2} fill="#e7e5e4" stroke="#78716c" />
          </g>
        )}
        {d.ground &&
          (water ? (
            <path d={`M20,${bottom} ${Array.from({ length: 16 }, (_, i) => `q 10,${i % 2 ? 5 : -5} 20,0`).join(" ")}`} fill="none" stroke="#0284c7" strokeWidth={2} />
          ) : (
            <g>
              <rect x={20} y={bottom} width={320} height={10} fill="url(#mech-hatch)" />
              <line x1={20} y1={bottom} x2={340} y2={bottom} stroke={INK} strokeWidth={2} />
            </g>
          ))}
        {d.ground && <text x={336} y={bottom - 5} fontSize={10.5} fill={water ? "#0369a1" : SOFT} textAnchor="end">{d.ground}</text>}
        <line x1={lineX} y1={sy(hi)} x2={lineX} y2={sy(lo)} stroke="#9ca3af" strokeDasharray="4 4" />
        {d.points.map((p) => (
          <g key={`p${p.label}${p.at}`}>
            <line x1={lineX - 5} y1={sy(p.at)} x2={lineX + 5} y2={sy(p.at)} stroke={INK} strokeWidth={1.5} />
            {/* Beside the line, away from a cliff, tower or bridge drawn on its left. The ground (or sea) is already named on it. */}
            {p.label !== d.ground && (
              <text x={d.structure ? lineX + 16 : lineX - 14} y={sy(p.at) + 4} fontSize={11.5} fill={INK} textAnchor={d.structure ? "start" : "end"}>
                {p.label}
              </text>
            )}
          </g>
        ))}
        {d.bodyAt !== undefined && <Body kind={d.body} x={lineX} y={sy(d.bodyAt) + 6} />}
        {[...new Set((d.arrows ?? []).map((a) => a.at))].map((at) =>
          arrowsAt(at).map((a, i) => {
            const x = lineX + 30 + i * 100;
            const y = sy(at);
            return <Vec key={`a${at}${i}`} x1={x} y1={y} x2={x} y2={y - a.dir * 42} kind={a.kind ?? "velocity"} label={a.label} />;
          }),
        )}
        {(d.gaps ?? []).map((g, i) => (
          <Dim key={`g${i}`} x1={292 - i * 4} y1={sy(g.from)} x2={292 - i * 4} y2={sy(g.to)} label={g.label} side={1} />
        ))}
        {d.bodyLabel && (
          <text x={lineX + 12} y={d.bodyAt !== undefined ? sy(d.bodyAt) - 14 : top} fontSize={11} fill={INK}>
            {d.bodyLabel}
          </text>
        )}
      </svg>
    );
  }

  // Room to the right of the last point for an arrow and its label.
  const left = 50;
  const right = 262;
  const lineY = 140;
  const sx = (at: number) => (alone ? W / 2 : q(left + ((at - lo) / (hi - lo)) * (right - left)));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Motion in a straight line">
      <Markers />
      <line x1={20} y1={lineY} x2={340} y2={lineY} stroke={INK} strokeWidth={2} />
      {d.points.map((p) => (
        <g key={`p${p.label}${p.at}`}>
          <line x1={sx(p.at)} y1={lineY - 5} x2={sx(p.at)} y2={lineY + 5} stroke={INK} strokeWidth={1.5} />
          <text x={sx(p.at)} y={lineY + 19} fontSize={11.5} fill={INK} textAnchor="middle">{p.label}</text>
        </g>
      ))}
      {d.bodyAt !== undefined && <Body kind={d.body} x={sx(d.bodyAt)} y={lineY} />}
      {d.bodyLabel && <text x={sx(d.bodyAt ?? lo)} y={lineY - (d.body === "car" ? 34 : 18)} fontSize={11} fill={INK} textAnchor="middle">{d.bodyLabel}</text>}
      {[...new Set((d.arrows ?? []).map((a) => a.at))].map((at) =>
        arrowsAt(at).map((a, i) => {
          const y = lineY - 52 - i * 30;
          const x = Math.min(Math.max(sx(at), 60), 300);
          return <Vec key={`a${at}${i}`} x1={x} y1={y} x2={x + a.dir * 44} y2={y} kind={a.kind ?? "velocity"} label={a.label} labelAt="side" />;
        }),
      )}
      {(d.gaps ?? []).map((g, i) => (
        <Dim key={`g${i}`} x1={sx(g.from)} y1={lineY + 38 + i * 30} x2={sx(g.to)} y2={lineY + 38 + i * 30} label={g.label} />
      ))}
    </svg>
  );
}

function Rod({ d }: { d: ALevelRod }) {
  const [endA, endB] = d.ends ?? ["A", "B"];
  const hinged = (d.supports ?? []).some((s) => s.kind === "hinge");
  const x0 = hinged ? 62 : 44;
  // A string to the wall must stay on the page: a shorter rod for a steep string.
  const span = d.tie ? Math.min(270, 118 / Math.tan((d.tie.angle * Math.PI) / 180) / (d.tie.at / d.length)) : 316 - x0;
  const y = d.tie ? 140 : 100;
  const sx = (at: number) => q(x0 + (at / d.length) * span);
  const x1 = sx(d.length);
  const strings = (d.supports ?? []).filter((s) => s.kind === "string");
  const ceiling = 26;
  // Below the rod: weights (and any force pointing down), then the distances, a row each.
  const downs = (d.forces ?? []).filter((f) => f.dir === "down" || (typeof f.dir === "number" && Math.sin((f.dir * Math.PI) / 180) < -0.2));
  const dimTop = y + (downs.length ? 92 : supportsUnder(d) ? 46 : 28);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Rod ${endA}${endB}`}>
      <Markers />
      {hinged && <rect x={x0 - 22} y={20} width={14} height={H - 36} fill="url(#mech-hatch)" stroke={INK} />}
      {strings.length > 0 && <rect x={sx(Math.min(...strings.map((s) => s.at))) - 30} y={ceiling - 10} width={sx(Math.max(...strings.map((s) => s.at))) - sx(Math.min(...strings.map((s) => s.at))) + 60} height={10} fill="url(#mech-hatch)" stroke={INK} />}
      {strings.map((s, i) => (
        <line key={`s${i}`} x1={sx(s.at)} y1={ceiling} x2={sx(s.at)} y2={y - 4} stroke={KIND.force} strokeWidth={1.5} />
      ))}
      {d.tie && (
        <g>
          <line x1={sx(d.tie.at)} y1={y - 4} x2={x0 - 8} y2={q(y - 4 - (sx(d.tie.at) - x0 + 8) * Math.tan((d.tie.angle * Math.PI) / 180))} stroke={SOFT} strokeWidth={1.5} />
          <path
            d={`M${sx(d.tie.at) - 30},${y - 4} A30,30 0 0 1 ${q(sx(d.tie.at) - 30 * Math.cos((d.tie.angle * Math.PI) / 180))},${q(y - 4 - 30 * Math.sin((d.tie.angle * Math.PI) / 180))}`}
            fill="none"
            stroke={INK}
          />
          <text x={sx(d.tie.at) - 44} y={y - 10} fontSize={11} fill={INK} textAnchor="end">{d.tie.angleLabel ?? `${d.tie.angle}°`}</text>
          {d.tie.label && (
            <text x={(sx(d.tie.at) + x0) / 2 + 6} y={q(y - 10 - ((sx(d.tie.at) - x0) / 2) * Math.tan((d.tie.angle * Math.PI) / 180))} fontSize={11.5} fill={KIND.force}>
              {d.tie.label}
            </text>
          )}
        </g>
      )}
      <rect x={x0} y={y - 4} width={x1 - x0} height={8} rx={2} fill="#fde68a" stroke="#b45309" />
      {(d.supports ?? [])
        .filter((s) => s.kind === "support")
        .map((s, i) => (
          <polygon key={`sp${i}`} points={`${sx(s.at)},${y + 4} ${sx(s.at) - 11},${y + 24} ${sx(s.at) + 11},${y + 24}`} fill="#d1d5db" stroke={INK} />
        ))}
      {hinged && <circle cx={x0} cy={y} r={4} fill="#fff" stroke={INK} strokeWidth={1.5} />}
      <text x={x0 - (hinged ? -4 : 6)} y={y - 10} fontSize={12} fontWeight={600} fill={INK} textAnchor={hinged ? "start" : "end"}>{endA}</text>
      <text x={x1 + 6} y={y - 10} fontSize={12} fontWeight={600} fill={INK}>{endB}</text>
      {(d.marks ?? []).map((m) => (
        <g key={`m${m.label}`}>
          <line x1={sx(m.at)} y1={y - 7} x2={sx(m.at)} y2={y + 7} stroke={INK} />
          <text x={sx(m.at) + 4} y={y - 9} fontSize={11.5} fontWeight={600} fill={INK}>{m.label}</text>
        </g>
      ))}
      {(d.forces ?? []).map((f, i) => {
        const x = sx(f.at);
        // A string's tension acts along the string: label the string rather than draw over it.
        if (f.dir === "up" && strings.some((s) => s.at === f.at))
          return (
            <text key={`f${i}`} x={x + 6} y={(ceiling + y) / 2 + 4} fontSize={11.5} fill={KIND.force}>
              <SvgLabel text={f.label} />
            </text>
          );
        if (f.dir === "up") return <Vec key={`f${i}`} x1={x} y1={y - 5} x2={x} y2={y - 58} label={f.label} />;
        if (f.dir === "down") return <Vec key={`f${i}`} x1={x} y1={y + 5} x2={x} y2={y + 56} label={f.label} />;
        const r = (f.dir * Math.PI) / 180;
        return <Vec key={`f${i}`} x1={x} y1={y} x2={q(x + 54 * Math.cos(r))} y2={q(y - 54 * Math.sin(r))} label={f.label} />;
      })}
      {(d.dims ?? []).map((g, i) => (
        <Dim key={`d${i}`} x1={sx(g.from)} y1={dimTop + i * 23} x2={sx(g.to)} y2={dimTop + i * 23} label={g.label} side={-1} />
      ))}
    </svg>
  );
}

function supportsUnder(d: ALevelRod): boolean {
  return (d.supports ?? []).some((s) => s.kind === "support");
}

function Ladder({ d }: { d: ALevelLadder }) {
  const [foot, top] = d.ends ?? ["A", "B"];
  const r = (d.angle * Math.PI) / 180;
  const groundY = 222;
  const wallX = 292;
  const len = Math.min(200, 186 / Math.sin(r));
  const fx = q(wallX - len * Math.cos(r));
  const tx = wallX;
  const ty = q(groundY - len * Math.sin(r));
  const at = (s: number) => [q(fx + (tx - fx) * s), q(groundY + (ty - groundY) * s)] as const;
  const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Ladder ${foot}${top} against a wall`}>
      <Markers />
      <rect x={20} y={groundY} width={wallX - 20} height={10} fill="url(#mech-hatch)" />
      <line x1={20} y1={groundY} x2={wallX} y2={groundY} stroke={INK} strokeWidth={2} />
      <rect x={wallX} y={16} width={12} height={groundY - 16 + 10} fill="url(#mech-hatch)" />
      <line x1={wallX} y1={16} x2={wallX} y2={groundY} stroke={INK} strokeWidth={2} />
      <line x1={fx} y1={groundY} x2={tx} y2={ty} stroke="#b45309" strokeWidth={5} strokeLinecap="round" />
      <path d={`M${fx + 34},${groundY} A34,34 0 0 0 ${q(fx + 34 * Math.cos(r))},${q(groundY - 34 * Math.sin(r))}`} fill="none" stroke={INK} />
      <text x={fx + 42} y={groundY - 8} fontSize={11.5} fill={INK}>{d.angleLabel ?? `${d.angle}°`}</text>
      <text x={fx - 6} y={groundY + 16} fontSize={12} fontWeight={600} fill={INK} textAnchor="end">{foot}</text>
      <text x={tx - 8} y={ty - 6} fontSize={12} fontWeight={600} fill={INK} textAnchor="end">{top}</text>
      {d.lengthLabel && (
        <text x={(fx + tx) / 2 - 12} y={(groundY + ty) / 2} fontSize={11} fill={INK} textAnchor="end">{d.lengthLabel}</text>
      )}
      {d.groundLabel && <text x={36} y={groundY - 6} fontSize={10.5} fill={SOFT}>{d.groundLabel}</text>}
      {d.wallLabel && (
        <text x={wallX + 26} y={60} fontSize={10.5} fill={SOFT} transform={`rotate(90 ${wallX + 26} 60)`}>{d.wallLabel}</text>
      )}
      {d.person && (
        <g>
          <circle cx={at(d.person.at)[0]} cy={at(d.person.at)[1] - 10} r={6} fill="#c7d2fe" stroke="#4338ca" />
          <text x={at(d.person.at)[0] - 12} y={at(d.person.at)[1] - 12} fontSize={11} fill="#3730a3" textAnchor="end">{d.person.label}</text>
        </g>
      )}
      {(d.forces ?? []).map((f, i) => {
        const [x, y] = at(f.at);
        const [ux, uy] = dirs[f.dir];
        return <Vec key={`f${i}`} x1={x} y1={y} x2={x + ux * 46} y2={y + uy * 46} label={f.label} />;
      })}
    </svg>
  );
}

function Projectile({ d }: { d: ALevelProjectile }) {
  const h = d.height ?? 0;
  const path = projectilePath(d.u, d.angle, h);
  const xEnd = path[path.length - 1][0];
  const yTop = Math.max(0, ...path.map(([, y]) => y));
  const raised = d.from === "cliff" || d.from === "tower";
  const left = raised ? 104 : 48;
  const right = 318;
  const top = 34;
  const bottom = 212;
  // Up to twice as tall as true, as a textbook draws it ("not drawn accurately"), so a low path still shows its shape.
  const kx = Math.min((right - left) / xEnd, (bottom - top) / (yTop + h || 1));
  const ky = Math.min(kx * 2, (bottom - top) / (yTop + h || 1));
  const sx = (x: number) => q(left + x * kx);
  const sy = (y: number) => q(bottom - (y + h) * ky);
  const ox = sx(0);
  const oy = sy(0);
  const landY = sy(-h);
  // The launch direction as drawn, so the arrow runs along the path.
  const r = Math.atan2(Math.sin((d.angle * Math.PI) / 180) * ky, Math.cos((d.angle * Math.PI) / 180) * kx);
  const apex = path.reduce((a, b) => (b[1] > a[1] ? b : a));
  const sea = d.below === "sea";
  // The marked point's height: at time t = x / (u cos θ).
  const theta = (d.angle * Math.PI) / 180;
  const markT = d.mark ? d.mark.x / (d.u * Math.cos(theta)) : 0;
  const markY = d.mark ? d.u * Math.sin(theta) * markT - 4.9 * markT * markT : 0;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="A projectile's path">
      <Markers />
      {d.from === "cliff" && <path d={`M14,${oy} H${ox} V${landY} H14 Z`} fill="#e7e5e4" stroke="#78716c" />}
      {d.from === "tower" && <rect x={ox - 26} y={oy} width={26} height={landY - oy} fill="#e7e5e4" stroke="#78716c" />}
      {sea ? (
        <path d={`M${raised ? ox : 14},${landY} ${Array.from({ length: 16 }, (_, i) => `q 9,${i % 2 ? 4 : -4} 18,0`).join(" ")}`} fill="none" stroke="#0284c7" strokeWidth={2} />
      ) : (
        <g>
          <rect x={14} y={landY} width={332} height={9} fill="url(#mech-hatch)" />
          <line x1={14} y1={landY} x2={346} y2={landY} stroke={INK} strokeWidth={2} />
        </g>
      )}
      <polyline points={path.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(" ")} fill="none" stroke="#4f46e5" strokeWidth={2} strokeDasharray="6 4" />
      <circle cx={ox} cy={oy} r={4} fill="#111827" />
      {d.start && <text x={ox - 6} y={oy - 8} fontSize={12} fontWeight={600} fill={INK} textAnchor="end">{d.start}</text>}
      <Vec x1={ox} y1={oy} x2={q(ox + 52 * Math.cos(r))} y2={q(oy - 52 * Math.sin(r))} kind="velocity" />
      <text
        x={q(ox + 30 * Math.cos(r) - 14 * Math.sin(r))}
        y={q(oy - 30 * Math.sin(r) - 14 * Math.cos(r))}
        fontSize={11.5}
        fill={KIND.velocity}
        textAnchor={d.angle > 0 ? "end" : "middle"}
      >
        {d.uLabel}
      </text>
      {d.angle > 0 && (
        <g>
          <line x1={ox} y1={oy} x2={ox + 70} y2={oy} stroke="#9ca3af" strokeDasharray="3 3" />
          <path d={`M${ox + 30},${oy} A30,30 0 0 0 ${q(ox + 30 * Math.cos(r))},${q(oy - 30 * Math.sin(r))}`} fill="none" stroke={INK} />
          <text x={ox + 36} y={oy - 6} fontSize={11.5} fill={INK}>{d.angleLabel ?? `${d.angle}°`}</text>
        </g>
      )}
      {raised && d.heightLabel && <Dim x1={ox - 40} y1={oy} x2={ox - 40} y2={landY} label={d.heightLabel} side={1} />}
      {d.rangeLabel && <Dim x1={raised ? ox : sx(0)} y1={landY + 22} x2={sx(xEnd)} y2={landY + 22} label={d.rangeLabel} />}
      {d.maxHeightLabel && (
        <g>
          <line x1={sx(apex[0])} y1={sy(apex[1])} x2={sx(apex[0])} y2={oy} stroke="#9ca3af" strokeDasharray="3 3" />
          <text x={sx(apex[0]) + 5} y={(sy(apex[1]) + oy) / 2} fontSize={11} fill={INK}>{d.maxHeightLabel}</text>
        </g>
      )}
      {d.mark && (
        <g>
          <circle cx={sx(d.mark.x)} cy={sy(markY)} r={3.5} fill="#111827" />
          <line x1={sx(d.mark.x)} y1={sy(markY)} x2={sx(d.mark.x)} y2={oy} stroke="#9ca3af" strokeDasharray="3 3" />
          <text x={sx(d.mark.x) + 6} y={sy(markY) + 16} fontSize={11} fill={INK}>{d.mark.label}</text>
        </g>
      )}
    </svg>
  );
}

function Vectors({ d }: { d: ALevelVectors }) {
  const path = d.path ? vectorPath(d.path) : null;
  const pts: Array<[number, number]> = [[0, 0]];
  for (const a of d.arrows ?? []) pts.push(a.from ?? [0, 0], a.to);
  for (const p of d.points ?? []) pts.push([p.x, p.y]);
  if (path) pts.push(...path);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  let [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const padX = Math.max((x1 - x0) * 0.15, 1);
  const padY = Math.max((y1 - y0) * 0.15, 1);
  [x0, x1, y0, y1] = [x0 - padX, x1 + padX, y0 - padY, y1 + padY];
  // One scale both ways, so angles look right.
  const k = Math.min((W - 60) / (x1 - x0), (H - 50) / (y1 - y0));
  const ox = (W - k * (x1 - x0)) / 2 - k * x0;
  const oy = (H + k * (y1 - y0)) / 2 + k * y0;
  const sx = (x: number) => q(ox + k * x);
  const sy = (y: number) => q(oy - k * y);
  const step = [1, 2, 5, 10, 20, 50].find((s) => (x1 - x0) / s <= 16 && (y1 - y0) / s <= 12) ?? 100;
  const grid: number[][] = [[], []];
  for (let v = Math.ceil(x0 / step) * step; v <= x1; v += step) grid[0].push(v);
  for (let v = Math.ceil(y0 / step) * step; v <= y1; v += step) grid[1].push(v);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Vector diagram">
      <Markers />
      {grid[0].map((v) => <line key={`gx${v}`} x1={sx(v)} y1={sy(y0)} x2={sx(v)} y2={sy(y1)} stroke="#f1f5f9" />)}
      {grid[1].map((v) => <line key={`gy${v}`} x1={sx(x0)} y1={sy(v)} x2={sx(x1)} y2={sy(v)} stroke="#f1f5f9" />)}
      <line x1={sx(x0)} y1={sy(0)} x2={sx(x1)} y2={sy(0)} stroke={SOFT} markerEnd="url(#mech-dim)" />
      <line x1={sx(0)} y1={sy(y0)} x2={sx(0)} y2={sy(y1)} stroke={SOFT} markerEnd="url(#mech-dim)" />
      <text x={sx(x1) - 2} y={sy(0) - 6} fontSize={12} fontStyle="italic" fontWeight={600} fill={SOFT} textAnchor="end">{d.axes?.x ?? "i"}</text>
      <text x={sx(0) + 6} y={sy(y1) + 10} fontSize={12} fontStyle="italic" fontWeight={600} fill={SOFT}>{d.axes?.y ?? "j"}</text>
      <text x={sx(0) - 5} y={sy(0) + 13} fontSize={11} fill={SOFT} textAnchor="end">{d.origin ?? "O"}</text>
      {path && (
        <g>
          <polyline points={path.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(" ")} fill="none" stroke="#4f46e5" strokeWidth={2} strokeDasharray="6 4" />
          {d.path?.label && (
            <text x={sx(path[path.length - 1][0]) + 5} y={sy(path[path.length - 1][1]) - 5} fontSize={11} fill="#4f46e5">{d.path.label}</text>
          )}
        </g>
      )}
      {(d.arrows ?? []).map((a, i) => {
        const [fx, fy] = a.from ?? [0, 0];
        return <Vec key={`a${i}`} x1={sx(fx)} y1={sy(fy)} x2={sx(a.to[0])} y2={sy(a.to[1])} kind={a.kind ?? "force"} label={a.label} labelAt="side" />;
      })}
      {(d.points ?? []).map((p) => (
        <g key={`p${p.label}`}>
          <circle cx={sx(p.x)} cy={sy(p.y)} r={3.5} fill="#111827" />
          <text x={sx(p.x) + 6} y={sy(p.y) - 6} fontSize={11.5} fontWeight={600} fill={INK}>{p.label}</text>
        </g>
      ))}
    </svg>
  );
}

function Tow({ d }: { d: ALevelTow }) {
  const road = 214;
  const bar = 190;
  // The trailer behind, the car in front; each force starts at the edge it acts on, a row each.
  const trailer = { x: 50, w: 86 };
  const car = { x: 214, w: 94 };
  const boxes = [trailer, car];
  const count = new Map<string, number>();
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${d.bodies[1]} towing ${d.bodies[0]}`}>
      <Markers />
      <rect x={10} y={road} width={340} height={9} fill="url(#mech-hatch)" />
      <line x1={10} y1={road} x2={350} y2={road} stroke={INK} strokeWidth={2} />
      <line x1={trailer.x + trailer.w} y1={bar} x2={car.x} y2={bar} stroke={INK} strokeWidth={2.5} />
      <rect x={trailer.x} y={road - 48} width={trailer.w} height={38} rx={3} fill="#e0e7ff" stroke="#4338ca" />
      <circle cx={trailer.x + trailer.w / 2} cy={road - 7} r={7} fill={INK} />
      <path
        d={`M${car.x},${road - 10} v-28 h26 l14,-16 h30 l14,16 h10 v28 z`}
        fill="#e0e7ff"
        stroke="#4338ca"
      />
      <circle cx={car.x + 20} cy={road - 7} r={7} fill={INK} />
      <circle cx={car.x + car.w - 20} cy={road - 7} r={7} fill={INK} />
      <text x={trailer.x + trailer.w / 2} y={road - 25} fontSize={10} fill="#1e1b4b" textAnchor="middle">{d.bodies[0]}</text>
      <text x={car.x + car.w / 2} y={road - 18} fontSize={10} fill="#1e1b4b" textAnchor="middle">{d.bodies[1]}</text>
      {d.forces.map((f, i) => {
        const key = `${f.body}${f.dir}`;
        const row = count.get(key) ?? 0;
        count.set(key, row + 1);
        const box = boxes[f.body];
        const sign = f.dir === "right" ? 1 : -1;
        const x1 = sign > 0 ? box.x + box.w : box.x;
        // Between the vehicles there is less room.
        const inner = (f.body === 0 && sign > 0) || (f.body === 1 && sign < 0);
        const x2 = x1 + sign * (inner ? 30 : 36);
        const y = bar - row * 26;
        return (
          <g key={`f${i}`}>
            <Vec x1={x1} y1={y} x2={x2} y2={y} />
            <text x={inner ? (x1 + x2) / 2 : x1 + sign * 3} y={y - 6} fontSize={11} fill={KIND.force} textAnchor={inner ? "middle" : sign > 0 ? "start" : "end"}>
              <SvgLabel text={f.label} />
            </text>
          </g>
        );
      })}
      {d.motion && (
        <g>
          <Vec x1={120} y1={64} x2={240} y2={64} kind="velocity" />
          <text x={180} y={56} fontSize={11.5} fill={KIND.velocity} textAnchor="middle">{d.motion}</text>
        </g>
      )}
    </svg>
  );
}

/** A Mechanics question's drawing. */
export default function MechanicsDiagram({ d }: { d: MechanicsPicture }) {
  switch (d.type) {
    case "motion":
      return <Motion d={d} />;
    case "rod":
      return <Rod d={d} />;
    case "ladder":
      return <Ladder d={d} />;
    case "projectile":
      return <Projectile d={d} />;
    case "vectors":
      return <Vectors d={d} />;
    case "tow":
      return <Tow d={d} />;
  }
}

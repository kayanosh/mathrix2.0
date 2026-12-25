"use client";

import QuestionDiagram from "@/components/QuestionDiagram";
import MechanicsDiagram from "@/components/alevel/MechanicsDiagram";
import SvgLabel from "@/components/alevel/SvgLabel";
import { axisNumber, curvePoints, isALevelPicture, isMechanicsPicture, type ALevelForces, type ALevelGraph, type AnyPicture } from "@/lib/alevel/diagram";
import { evaluate, parseMath } from "@/lib/alevel/expr";

const W = 360;
const H = 260;
const PAD = 26;
const COLOURS = ["#4f46e5", "#dc2626", "#059669", "#d97706"];

function Graph({ d }: { d: ALevelGraph }) {
  const [x0, x1] = d.xRange;
  const [y0, y1] = d.yRange;
  const sx = (x: number) => PAD + ((x - x0) / (x1 - x0)) * (W - 2 * PAD);
  const sy = (y: number) => H - PAD - ((y - y0) / (y1 - y0)) * (H - 2 * PAD);
  const axisX = y0 <= 0 && y1 >= 0 ? sy(0) : H - PAD;
  const axisY = x0 <= 0 && x1 >= 0 ? sx(0) : PAD;

  // The shaded area: down to the x-axis, or to a second curve.
  let shadePath: string | null = null;
  if (d.shade && d.curves[d.shade.curve]) {
    const top = parseMath(d.curves[d.shade.curve].expr);
    const bottom = d.shade.to !== undefined ? parseMath(d.curves[d.shade.to].expr) : null;
    if (top) {
      const n = 120;
      const xs = Array.from({ length: n + 1 }, (_, i) => d.shade!.from + ((d.shade!.toX - d.shade!.from) * i) / n);
      const upper = xs.map((x) => [x, evaluate(top, { x })] as [number, number]);
      const lower = xs.map((x) => [x, bottom ? evaluate(bottom, { x }) : 0] as [number, number]).reverse();
      if ([...upper, ...lower].every(([, y]) => Number.isFinite(y))) {
        shadePath = [...upper, ...lower].map(([x, y], i) => `${i ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(" ") + " Z";
      }
    }
  }

  const ticks = (lo: number, hi: number) => {
    const step = Math.pow(10, Math.floor(Math.log10((hi - lo) / 2)));
    const out: number[] = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) if (Math.abs(v) > 1e-9) out.push(Number(v.toFixed(6)));
    return out.length > 12 ? out.filter((_, i) => i % 2 === 0) : out;
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={d.curves.length ? `Graph of ${d.curves.map((c) => `y = ${c.expr}`).join(" and ")}` : "Graph"}>
      <defs>
        <clipPath id="alevel-plot">
          <rect x={PAD} y={PAD - 6} width={W - 2 * PAD} height={H - 2 * PAD + 12} />
        </clipPath>
        <marker id="alevel-axis-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#374151" />
        </marker>
      </defs>
      {shadePath && <path d={shadePath} fill="#c7d2fe" opacity={0.7} clipPath="url(#alevel-plot)" />}
      {/* Axes */}
      <line x1={PAD - 6} y1={axisX} x2={W - PAD + 8} y2={axisX} stroke="#374151" strokeWidth={1.2} markerEnd="url(#alevel-axis-arrow)" />
      <line x1={axisY} y1={H - PAD + 6} x2={axisY} y2={PAD - 8} stroke="#374151" strokeWidth={1.2} markerEnd="url(#alevel-axis-arrow)" />
      <text x={W - PAD + 10} y={axisX + 4} fontSize={12} fill="#374151">{d.axes?.x ?? "x"}</text>
      <text x={axisY + 4} y={PAD - 10} fontSize={12} fill="#374151">{d.axes?.y ?? "y"}</text>
      <text x={axisY - 10} y={axisX + 13} fontSize={11} fill="#6b7280">O</text>
      {d.ticks &&
        ticks(x0, x1).map((v) => (
          <g key={`tx${v}`}>
            <line x1={sx(v)} y1={axisX - 3} x2={sx(v)} y2={axisX + 3} stroke="#6b7280" />
            <text x={sx(v)} y={axisX + 14} fontSize={9} fill="#6b7280" textAnchor="middle">{v}</text>
          </g>
        ))}
      {d.ticks &&
        ticks(y0, y1).map((v) => (
          <g key={`ty${v}`}>
            <line x1={axisY - 3} y1={sy(v)} x2={axisY + 3} y2={sy(v)} stroke="#6b7280" />
            <text x={axisY - 5} y={sy(v) + 3} fontSize={9} fill="#6b7280" textAnchor="end">{v}</text>
          </g>
        ))}
      {/* Asymptotes */}
      {(d.asymptotes?.x ?? []).map((x) => (
        <g key={`ax${x}`}>
          <line x1={sx(x)} y1={PAD - 6} x2={sx(x)} y2={H - PAD + 6} stroke="#9ca3af" strokeDasharray="5 4" />
          <text x={sx(x) + (sx(x) > W - 60 ? -3 : 3)} y={PAD + 4} fontSize={10} fill="#6b7280" textAnchor={sx(x) > W - 60 ? "end" : "start"}>x = {axisNumber(x)}</text>
        </g>
      ))}
      {(d.asymptotes?.y ?? []).map((y) => (
        <g key={`ay${y}`}>
          <line x1={PAD - 6} y1={sy(y)} x2={W - PAD + 6} y2={sy(y)} stroke="#9ca3af" strokeDasharray="5 4" />
          <text x={W - PAD - 30} y={sy(y) - 4} fontSize={10} fill="#6b7280">y = {axisNumber(y)}</text>
        </g>
      ))}
      {/* Curves */}
      <g clipPath="url(#alevel-plot)">
        {d.curves.map((c, i) =>
          curvePoints(c, d.xRange, d.yRange).map((run, j) => (
            <polyline
              key={`c${i}-${j}`}
              points={run.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={COLOURS[i % COLOURS.length]}
              strokeWidth={2}
              strokeDasharray={c.dashed ? "6 4" : undefined}
            />
          )),
        )}
        {(d.lines ?? []).map((l, i) => (
          <line key={`l${i}`} x1={sx(l.from[0])} y1={sy(l.from[1])} x2={sx(l.to[0])} y2={sy(l.to[1])} stroke="#6b7280" strokeWidth={1.5} />
        ))}
      </g>
      {d.curves.map((c, i) => {
        if (!c.label) return null;
        const runs = curvePoints(c, d.xRange, d.yRange);
        const last = runs[runs.length - 1]?.[runs[runs.length - 1].length - 1];
        if (!last) return null;
        // Near the right edge, end the label there (above the curve) rather than run off the picture.
        const x = sx(last[0]) + 4;
        const tooWide = x + c.label.length * 6.2 > W - 4;
        return (
          <text
            key={`cl${i}`}
            x={tooWide ? W - 4 : x}
            y={Math.max(12, Math.min(H - 8, sy(last[1]) - (tooWide ? 10 : 0)))}
            fontSize={11}
            fill={COLOURS[i % COLOURS.length]}
            textAnchor={tooWide ? "end" : "start"}
          >
            {c.label}
          </text>
        );
      })}
      {(d.lines ?? []).map((l, i) =>
        l.label ? (
          <text key={`ll${i}`} x={sx(l.to[0]) + 3} y={sy(l.to[1]) - 3} fontSize={10} fill="#6b7280">
            {l.label}
          </text>
        ) : null,
      )}
      {(d.points ?? []).map((p) => (
        <g key={`p${p.label}`}>
          <circle cx={sx(p.x)} cy={sy(p.y)} r={3.2} fill="#111827" />
          {/* To the point's right, or its left where the label would run off the edge. */}
          {sx(p.x) + 5 + p.label.length * 6 > W ? (
            <text x={sx(p.x) - 5} y={sy(p.y) - 5} textAnchor="end" fontSize={11} fill="#111827">{p.label}</text>
          ) : (
            <text x={sx(p.x) + 5} y={sy(p.y) - 5} fontSize={11} fill="#111827">{p.label}</text>
          )}
        </g>
      ))}
    </svg>
  );
}

/** To a tenth of a pixel: sin and cos differ in their last digits between the server and the browser. */
const q = (v: number) => Math.round(v * 10) / 10;

/** An arrow from (x, y) at an angle (degrees, anticlockwise from east), with its label at the tip. */
function Arrow({ x, y, angle, size = 1, label }: { x: number; y: number; angle: number; size?: number; label: string }) {
  const len = 62 * size;
  const r = (angle * Math.PI) / 180;
  const tx = q(x + len * Math.cos(r));
  const ty = q(y - len * Math.sin(r));
  // Beside a sideways arrow the label starts at the tip, so "250 N" doesn't sit on the arrowhead.
  const side = Math.cos(r) > 0.7 ? 1 : Math.cos(r) < -0.7 ? -1 : 0;
  const lx = q(x + (len + (side ? 6 : 16)) * Math.cos(r));
  const ly = q(y - (len + 16) * Math.sin(r) + 4);
  return (
    <g>
      <line x1={x} y1={y} x2={tx} y2={ty} stroke="#dc2626" strokeWidth={2} markerEnd="url(#alevel-force-arrow)" />
      <text x={lx} y={ly} fontSize={12} fill="#991b1b" textAnchor={side > 0 ? "start" : side < 0 ? "end" : "middle"}><SvgLabel text={label} /></text>
    </g>
  );
}

function Forces({ d }: { d: ALevelForces }) {
  const cx = W / 2;
  const cy = H / 2 + 10;
  const defs = (
    <defs>
      <marker id="alevel-force-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="#dc2626" />
      </marker>
    </defs>
  );

  if (d.body === "pulley") {
    const [m1, m2] = d.masses ?? ["A", "B"];
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Two particles, ${m1} and ${m2}, over a fixed pulley`}>
        {defs}
        <line x1={cx - 60} y1={20} x2={cx + 60} y2={20} stroke="#374151" strokeWidth={3} />
        <line x1={cx} y1={20} x2={cx} y2={48} stroke="#374151" strokeWidth={2} />
        <circle cx={cx} cy={60} r={16} fill="#fff" stroke="#374151" strokeWidth={2} />
        <line x1={cx - 16} y1={60} x2={cx - 16} y2={150} stroke="#374151" strokeWidth={1.5} />
        <line x1={cx + 16} y1={60} x2={cx + 16} y2={190} stroke="#374151" strokeWidth={1.5} />
        <rect x={cx - 36} y={150} width={40} height={32} fill="#e0e7ff" stroke="#4338ca" />
        <text x={cx - 16} y={171} fontSize={11} textAnchor="middle" fill="#1e1b4b">{m1}</text>
        <rect x={cx - 4} y={190} width={40} height={32} fill="#e0e7ff" stroke="#4338ca" />
        <text x={cx + 16} y={211} fontSize={11} textAnchor="middle" fill="#1e1b4b">{m2}</text>
      </svg>
    );
  }

  const slope = d.slope ?? 0;
  const r = (slope * Math.PI) / 180;
  const baseLen = 280;
  const baseLeft = cx - baseLen / 2;
  // On flat ground, room underneath for the weight's arrow.
  const baseY = !slope && d.surface ? H - 84 : H - 30;
  // The body sits on the slope (or the flat), half-way along.
  const surfaceY = (x: number) => q(baseY - (x - baseLeft) * Math.tan(r));
  const bodyX = cx;
  const bodyY = slope ? surfaceY(bodyX) : d.surface ? baseY : cy;
  const half = 16;
  const centreX = q(bodyX - (d.body === "block" ? half * Math.sin(r) : 0));
  const centreY = q(bodyY - (d.body === "block" ? half * Math.cos(r) : 0));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Force diagram: ${(d.forces ?? []).map((f) => f.label).join(", ")}`}>
      {defs}
      {slope > 0 && (
        <g>
          <polygon
            points={`${baseLeft},${baseY} ${baseLeft + baseLen},${baseY} ${baseLeft + baseLen},${surfaceY(baseLeft + baseLen)}`}
            fill="#f3f4f6"
            stroke="#374151"
          />
          <path d={`M ${baseLeft + 34},${baseY} A 34 34 0 0 0 ${q(baseLeft + 34 * Math.cos(r))},${q(baseY - 34 * Math.sin(r))}`} fill="none" stroke="#374151" />
          <text x={baseLeft + 44} y={baseY - 6} fontSize={11} fill="#374151">{d.slopeLabel ?? `${slope}°`}</text>
        </g>
      )}
      {!slope && d.surface && <line x1={baseLeft} y1={baseY} x2={baseLeft + baseLen} y2={baseY} stroke="#374151" strokeWidth={2} />}
      {d.body === "block" ? (
        <rect
          x={centreX - half}
          y={centreY - half}
          width={half * 2}
          height={half * 2}
          fill="#e0e7ff"
          stroke="#4338ca"
          transform={`rotate(${-slope} ${centreX} ${centreY})`}
        />
      ) : (
        <circle cx={centreX} cy={centreY} r={5} fill="#111827" />
      )}
      {d.bodyLabel && (
        <text x={centreX + (d.body === "block" ? half + 6 : 10)} y={centreY + (d.body === "block" ? half + 14 : 16)} fontSize={11.5} fill="#1e1b4b">
          {d.bodyLabel}
        </text>
      )}
      {(d.forces ?? []).map((f) => (
        <Arrow key={`${f.label}-${f.angle}`} x={centreX} y={centreY} angle={f.angle} size={f.size} label={f.label} />
      ))}
    </svg>
  );
}

/** An A-level question's picture: the A-level kinds here and in MechanicsDiagram, any GCSE kind through QuestionDiagram. */
export default function ALevelDiagram({ diagram }: { diagram: AnyPicture | undefined }) {
  if (!diagram) return null;
  if (!isALevelPicture(diagram)) return <QuestionDiagram diagram={diagram} />;
  return (
    <figure className="my-3 w-full max-w-md rounded-xl border border-gray-200 bg-white p-3">
      {diagram.type === "graph" ? <Graph d={diagram} /> : isMechanicsPicture(diagram) ? <MechanicsDiagram d={diagram} /> : <Forces d={diagram} />}
      {diagram.type !== "graph" && <figcaption className="mt-1 text-right text-[11px] italic text-gray-400">Not drawn accurately</figcaption>}
    </figure>
  );
}

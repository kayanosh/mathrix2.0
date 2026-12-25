"use client";

import { motion } from "framer-motion";
import type { CoordinateGraphBlock } from "@/types/whiteboard";
import MathRenderer from "@/components/MathRenderer";
import { inlineMathToPlainText } from "@/lib/inline-math";
import { evaluatePlot } from "@/lib/question-diagram";
import { gridStep } from "@/lib/shape-geometry";
import { useQuestionMode } from "./question-mode";

interface Props {
  block: CoordinateGraphBlock;
  baseDelay: number;
}

const LINE_COLORS = ["#818cf8", "#22d3ee", "#fbbf24", "#f472b6", "#34d399"];

export default function CoordinateGraphRenderer({ block, baseDelay }: Props) {
  const {
    xRange,
    yRange,
    plots = [],
    points,
    grid = true,
    xLabel,
    yLabel,
    segments,
  } = block;
  const question = useQuestionMode();

  // Lessons generated before the coordinate schema was tightened may contain
  // flat points ({ x, y, label }) or omit optional graph arrays altogether.
  // Normalise that data here as a final rendering boundary so one malformed
  // visual can never take down the whole lesson page.
  const safePlots = Array.isArray(plots) ? plots : [];
  // A question's scatter graph: four or more points with no names, all in the
  // first quadrant. It is drawn as on an exam paper: the
  // points are not labelled with their coordinates (every point printed its
  // "(x,y)" and cluttered the graph) and there are finer lines between the
  // labelled ones, so a value such as 17 can be read off a line of best fit.
  const rawPoints = Array.isArray(points) ? points : [];
  // A journey (points joined in order) is drawn the same way: its corners
  // printed "(3,40)" and "(5,120)", the very readings the question asks for.
  const joinedUp = Array.isArray(segments) && segments.length > 0;
  const scatter =
    question &&
    rawPoints.length >= (joinedUp ? 3 : 4) &&
    rawPoints.every((p) => {
      const c = p as unknown as { point?: { x?: unknown; y?: unknown }; x?: unknown; y?: unknown; label?: unknown };
      return !c.label && Number(c.point?.x ?? c.x) >= 0 && Number(c.point?.y ?? c.y) >= 0;
    });
  const safePoints = (Array.isArray(points) ? points : []).flatMap((rawPoint) => {
    const candidate = rawPoint as unknown as {
      point?: { x?: unknown; y?: unknown };
      x?: unknown;
      y?: unknown;
      label?: unknown;
    };
    const x = Number(candidate.point?.x ?? candidate.x);
    const y = Number(candidate.point?.y ?? candidate.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return [];
    return [{
      point: { x, y },
      label: String(candidate.label || (scatter ? "" : `(${x},${y})`)),
    }];
  });
  const safeSegments = (Array.isArray(segments) ? segments : []).filter(
    (segment) =>
      Number.isFinite(Number(segment?.from?.x)) &&
      Number.isFinite(Number(segment?.from?.y)) &&
      Number.isFinite(Number(segment?.to?.x)) &&
      Number.isFinite(Number(segment?.to?.y)),
  );

  const [xMin, xMax] = validRange(xRange) ? xRange : [-5, 5];
  const [yMin, yMax] = validRange(yRange) ? yRange : [-5, 5];

  // Grid lines, spaced so the graph's corners sit on them where they can.
  const corners = [...safePoints.map((p) => p.point), ...safeSegments.flatMap((s) => [s.from, s.to]).map((p) => ({ x: Number(p.x), y: Number(p.y) }))];
  const xStep = gridStep(xMin, xMax, 8, corners.map((p) => p.x));
  const yStep = gridStep(yMin, yMax, 6, corners.map((p) => p.y));

  const xTicks: number[] = [];
  for (let v = Math.ceil(xMin / xStep) * xStep; v <= xMax; v += xStep) {
    xTicks.push(Math.round(v * 100) / 100);
  }
  const yTicks: number[] = [];
  for (let v = Math.ceil(yMin / yStep) * yStep; v <= yMax; v += yStep) {
    yTicks.push(Math.round(v * 100) / 100);
  }
  const width = 480;
  const height = 380;
  // Room for the longest number up the side as well as the axis label, which sat on top of "1000".
  const longest = Math.max(...yTicks.map((v) => String(v).length), 0);
  const padding = { top: 35, right: 35, bottom: 50, left: yLabel ? Math.max(55, 37 + 8 * longest) : 55 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  function xPos(v: number): number {
    return padding.left + ((v - xMin) / (xMax - xMin)) * innerW;
  }
  function yPos(v: number): number {
    return padding.top + ((yMax - v) / (yMax - yMin)) * innerH;
  }

  // Finer lines on a scatter graph: a fifth of the step (a quarter of a step of
  // 2, 20, …), or a half when that would crowd the graph.
  const finer = (min: number, max: number, step: number): number[] => {
    if (!scatter) return [];
    const quarter = /^2/.test(String(step).replace(/^0\.0*/, ""));
    let minor = step / (quarter ? 4 : 5);
    if ((max - min) / minor > 40) minor = step / 2;
    const out: number[] = [];
    for (let v = Math.ceil(min / minor - 1e-9) * minor; v <= max + 1e-9; v += minor) {
      const r = Math.round(v * 1e6) / 1e6;
      if (Math.abs(r / step - Math.round(r / step)) > 1e-6) out.push(r);
    }
    return out;
  };
  const xMinor = finer(xMin, xMax, xStep);
  const yMinor = finer(yMin, yMax, yStep);

  // Generate plot paths using sampled points. Where the curve leaves the
  // picture (at an asymptote) the line stops and starts again, rather than
  // joining the top of one branch to the bottom of the next.
  const plotPaths = safePlots.map((plot) => {
    const samples = 400;
    const runs: string[][] = [[]];
    for (let i = 0; i <= samples; i++) {
      const x = xMin + (i / samples) * (xMax - xMin);
      const y = evaluatePlot(plot.fn, x);
      // Inside the axes (a whisker over), so a branch heading to an asymptote stops at the edge of the plot.
      const over = (yMax - yMin) * 0.03;
      if (isFinite(y) && y >= yMin - over && y <= yMax + over) runs[runs.length - 1].push(`${xPos(x)},${yPos(y)}`);
      else if (runs[runs.length - 1].length) runs.push([]);
    }
    return runs
      .filter((pts) => pts.length > 1)
      .map((pts) => `M ${pts[0]} ${pts.slice(1).map((p) => `L ${p}`).join(" ")}`)
      .join(" ");
  });

  return (
    <div
      className="rounded-xl p-5"
      style={{
        background: "rgba(241,245,249,0.5)",
        border: "1px solid rgba(148,163,184,0.2)",
      }}
    >
      {/* Legend */}
      {safePlots.length > 1 && (
        <div className="flex flex-wrap gap-4 mb-3 px-2">
          {safePlots.map((plot, i) => (
            <div key={i} className="flex items-center gap-2">
              <div
                className="w-5 h-[3px] rounded"
                style={{ backgroundColor: plot.color || LINE_COLORS[i % LINE_COLORS.length] }}
              />
              <span className="text-sm text-gray-600 font-medium">
                <MathRenderer latex={plot.equation} />
              </span>
            </div>
          ))}
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full max-w-md mx-auto"
        overflow="visible"
      >
        {/* Grid */}
        {grid && (
          <g>
            {xMinor.map((v) => (
              <line key={`xm-${v}`} x1={xPos(v)} y1={padding.top} x2={xPos(v)} y2={height - padding.bottom} stroke="#e2e8f0" strokeWidth="1" />
            ))}
            {yMinor.map((v) => (
              <line key={`ym-${v}`} x1={padding.left} y1={yPos(v)} x2={width - padding.right} y2={yPos(v)} stroke="#e2e8f0" strokeWidth="1" />
            ))}
            {xTicks.map((v) => (
              <line
                key={`xg-${v}`}
                x1={xPos(v)}
                y1={padding.top}
                x2={xPos(v)}
                y2={height - padding.bottom}
                stroke={scatter ? "#cbd5e1" : "#e2e8f0"}
                strokeWidth="1"
              />
            ))}
            {yTicks.map((v) => (
              <line
                key={`yg-${v}`}
                x1={padding.left}
                y1={yPos(v)}
                x2={width - padding.right}
                y2={yPos(v)}
                stroke={scatter ? "#cbd5e1" : "#e2e8f0"}
                strokeWidth="1"
              />
            ))}
          </g>
        )}

        {/* X axis */}
        {yMin <= 0 && yMax >= 0 && (
          <motion.line
            x1={padding.left}
            y1={yPos(0)}
            x2={width - padding.right}
            y2={yPos(0)}
            stroke="#9ca3af"
            strokeWidth="2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: baseDelay, duration: 0.4 }}
          />
        )}

        {/* Y axis */}
        {xMin <= 0 && xMax >= 0 && (
          <motion.line
            x1={xPos(0)}
            y1={padding.top}
            x2={xPos(0)}
            y2={height - padding.bottom}
            stroke="#9ca3af"
            strokeWidth="2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: baseDelay, duration: 0.4 }}
          />
        )}

        {/* X tick labels */}
        {xTicks.map((v) => (
          <text
            key={`xt-${v}`}
            x={xPos(v)}
            y={height - padding.bottom + 20}
            textAnchor="middle"
            fill="#4b5563"
            fontSize="13"
            fontWeight="500"
            fontFamily="var(--font-hand), cursive"
          >
            {v}
          </text>
        ))}

        {/* Y tick labels */}
        {yTicks.map((v) => (
          <text
            key={`yt-${v}`}
            x={padding.left - 12}
            y={yPos(v)}
            textAnchor="end"
            dominantBaseline="middle"
            fill="#4b5563"
            fontSize="13"
            fontWeight="500"
            fontFamily="var(--font-hand), cursive"
          >
            {v}
          </text>
        ))}

        {/* Axis labels */}
        {xLabel && (
          <text
            x={width / 2}
            y={height - 5}
            textAnchor="middle"
            fill="#6b7280"
            fontSize="14"
            fontWeight="500"
            fontFamily="var(--font-hand), cursive"
          >
            {inlineMathToPlainText(xLabel)}
          </text>
        )}
        {yLabel && (
          <text
            x={14}
            y={height / 2}
            textAnchor="middle"
            fill="#6b7280"
            fontSize="14"
            fontWeight="500"
            fontFamily="var(--font-hand), cursive"
            transform={`rotate(-90, 14, ${height / 2})`}
          >
            {inlineMathToPlainText(yLabel)}
          </text>
        )}

        {/* Plot lines */}
        {plotPaths.map((d, i) =>
          d ? (
            <motion.path
              key={`plot-${i}`}
              data-teacher-target="primary"
              data-teacher-label={safePlots[i].equation}
              data-teacher-sequence={i}
              d={d}
              fill="none"
              stroke={safePlots[i].color || LINE_COLORS[i % LINE_COLORS.length]}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={
                safePlots[i].style === "dashed"
                  ? "8 4"
                  : safePlots[i].style === "dotted"
                    ? "2 3"
                    : undefined
              }
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{
                delay: baseDelay + 0.3 + i * 0.2,
                duration: 1,
                ease: "easeInOut",
              }}
            />
          ) : null
        )}

        {/* Segments */}
        {safeSegments.map((seg, i) => (
          <motion.line
            key={`seg-${i}`}
            data-teacher-target="primary"
            data-teacher-label={`${seg.from.x}, ${seg.from.y} to ${seg.to.x}, ${seg.to.y}`}
            data-teacher-sequence={safePlots.length + i}
            x1={xPos(seg.from.x)}
            y1={yPos(seg.from.y)}
            x2={xPos(seg.to.x)}
            y2={yPos(seg.to.y)}
            stroke={seg.color || "#fbbf24"}
            strokeWidth="1.5"
            strokeDasharray={seg.style === "dashed" ? "6 3" : undefined}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: baseDelay + 1 + i * 0.15, duration: 0.4 }}
          />
        ))}

        {/* Points */}
        {safePoints.map((p, i) => (
          <motion.g
            key={`pt-${i}`}
            data-teacher-target="primary"
            data-teacher-label={`${p.label} ${p.point.x}, ${p.point.y}`}
            data-teacher-sequence={safePlots.length + safeSegments.length + i}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              delay: baseDelay + 0.8 + i * 0.1,
              type: "spring",
              stiffness: 300,
            }}
            style={{
              transformOrigin: `${xPos(p.point.x)}px ${yPos(p.point.y)}px`,
            }}
          >
            <circle
              cx={xPos(p.point.x)}
              cy={yPos(p.point.y)}
              r="5.5"
              fill="#4f46e5"
              stroke="#ffffff"
              strokeWidth="2"
            />
            {p.label && <text
              x={xPos(p.point.x) + 10}
              y={yPos(p.point.y) - 10}
              fill="#312e81"
              fontSize="15"
              stroke="#ffffff"
              strokeWidth={3}
              paintOrder="stroke"
              fontWeight="600"
              fontFamily="var(--font-hand), cursive"
            >
              {inlineMathToPlainText(p.label)}
            </text>}
          </motion.g>
        ))}
      </svg>
    </div>
  );
}

/* ── Helpers ──────────────────────────────────────────── */

/** Compute a nice step size for axis ticks */

function validRange(range: unknown): range is [number, number] {
  return (
    Array.isArray(range) &&
    range.length >= 2 &&
    Number.isFinite(Number(range[0])) &&
    Number.isFinite(Number(range[1])) &&
    Number(range[1]) > Number(range[0])
  );
}

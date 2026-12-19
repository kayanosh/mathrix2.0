"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { ChartBlock } from "@/types/whiteboard";
import InlineMath from "@/components/InlineMath";
import { inlineMathToPlainText } from "@/lib/inline-math";
import { lineChartData } from "@/lib/line-chart";
import { barScale, niceAxis, stepsAlong, useQuestionMode } from "./question-mode";

interface Props {
  block: ChartBlock;
  baseDelay: number;
}

const BAR_COLORS = ["#818cf8", "#22d3ee", "#fbbf24", "#f472b6", "#a78bfa", "#34d399"];
const PIE_COLORS = ["#818cf8", "#22d3ee", "#fbbf24", "#f472b6", "#a78bfa", "#34d399"];

export default function ChartRenderer({ block, baseDelay }: Props) {
  const question = useQuestionMode();
  if (question && block.chartType === "bar") {
    const scale = barScale((block.bars || []).map((b) => b.value));
    if (scale) return <QuestionBarChart block={block} scale={scale} />;
  }
  if (question && block.chartType === "pie") return <QuestionPieChart block={block} />;
  if (question && block.chartType === "box_plot" && block.boxPlot) return <QuestionBoxPlot block={block} />;
  if (question && block.chartType === "cumulative_frequency" && (block.cumulativePoints?.length ?? 0) >= 2) return <QuestionCumulativeFrequency block={block} />;
  // A histogram given by its classes (the bar drawer only knew plain bars, so drew nothing).
  if (block.chartType === "histogram" && block.classIntervals?.length) return <HistogramChart block={block} />;
  switch (block.chartType) {
    case "bar":
    case "histogram":
      return <BarChartRenderer block={block} baseDelay={baseDelay} />;
    case "pie":
      return <PieChartRenderer block={block} baseDelay={baseDelay} />;
    case "box_plot":
      return <BoxPlotRenderer block={block} baseDelay={baseDelay} />;
    case "cumulative_frequency":
      return <CumulativeFreqRenderer block={block} baseDelay={baseDelay} />;
    case "line":
      return <LineChartRenderer block={block} baseDelay={baseDelay} />;
    default:
      // Nothing is better than a message a pupil cannot act on.
      return null;
  }
}

/* ── Line Graph ───────────────────────────────────────── */
function LineChartRenderer({ block, baseDelay }: { block: ChartBlock; baseDelay: number }) {
  const chart = lineChartData(block as unknown as Record<string, unknown>);

  // Drawn at the width it has, down to 280: on a phone the graph sits in a
  // narrow column, and a wide drawing shrunk to fit had numbers too small to
  // read. The observer reports the width as soon as it is attached.
  const [width, setWidth] = useState(440);
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = frame.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.round(Math.min(440, Math.max(280, entry.contentRect.width))));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (!chart) return null;

  const narrow = width < 380;
  const height = 300;
  const side = { right: narrow ? 14 : 22, left: narrow ? 48 : 58 };
  const innerW = width - side.left - side.right;
  // Labels that would run into each other along the axis are slanted, and
  // given the room below that a slanted label needs.
  const widest = Math.max(...chart.points.map((p) => p.label.length));
  const slant = widest * 7.5 > innerW / chart.points.length - 6;
  const padding = { top: 18, ...side, bottom: slant ? 46 + Math.min(44, widest * 4.6) : 58 };
  const innerH = height - padding.top - padding.bottom;
  const floor = height - padding.bottom;
  // Points sit on the grid lines of their label, with the first a little in from the axis.
  const xPos = (i: number) => padding.left + ((i + 0.5) / chart.points.length) * innerW;
  const yPos = (v: number) => padding.top + ((chart.yMax - v) / (chart.yMax - chart.yMin)) * innerH;
  const pathD = chart.points.map((p, i) => `${i === 0 ? "M" : "L"} ${xPos(i)},${yPos(p.value)}`).join(" ");

  return (
    <div ref={frame} className="rounded-xl px-1 py-3 sm:p-4" style={{ background: "rgba(99,102,241,0.04)", border: "1px solid rgba(99,102,241,0.18)" }}>
      {block.title && (
        <p className="mb-1 text-center text-base font-semibold text-slate-600">
          <InlineMath text={block.title} />
        </p>
      )}
      <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto w-full max-w-lg" role="img" aria-label={`Line graph${block.title ? `: ${inlineMathToPlainText(block.title)}` : ""}`}>
        {/* The scale: a line and a number for each step, which is what a pupil reads across to. */}
        {chart.ticks.map((tick) => (
          <g key={tick}>
            <line x1={padding.left} y1={yPos(tick)} x2={width - padding.right} y2={yPos(tick)} stroke="#cbd5e1" strokeWidth={tick === chart.yMin ? 0 : 1} />
            <line x1={padding.left - 5} y1={yPos(tick)} x2={padding.left} y2={yPos(tick)} stroke="#475569" strokeWidth="1.5" />
            <text x={padding.left - 9} y={yPos(tick) + 4.5} textAnchor="end" fill="#334155" fontSize="13" fontWeight="600">
              {tick}
            </text>
          </g>
        ))}
        {chart.points.map((p, i) => (
          <g key={i}>
            <line x1={xPos(i)} y1={padding.top} x2={xPos(i)} y2={floor} stroke="#e2e8f0" strokeWidth="1" />
            <line x1={xPos(i)} y1={floor} x2={xPos(i)} y2={floor + 5} stroke="#475569" strokeWidth="1.5" />
            <text
              x={xPos(i)}
              y={floor + 19}
              textAnchor={slant ? "end" : "middle"}
              transform={slant ? `rotate(-38, ${xPos(i) + 4}, ${floor + 12})` : undefined}
              fill="#334155"
              fontSize="12.5"
              fontWeight="600"
            >
              {p.label}
            </text>
          </g>
        ))}
        <line x1={padding.left} y1={padding.top} x2={padding.left} y2={floor} stroke="#475569" strokeWidth="2" />
        <line x1={padding.left} y1={floor} x2={width - padding.right} y2={floor} stroke="#475569" strokeWidth="2" />

        {/* How to read the highlighted point: up from its label, then across to the scale. */}
        {chart.highlighted.map((i) => (
          <motion.path
            key={`guide-${i}`}
            d={`M ${xPos(i)},${floor} L ${xPos(i)},${yPos(chart.points[i].value)} L ${padding.left},${yPos(chart.points[i].value)}`}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2.5"
            strokeDasharray="6 5"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ delay: baseDelay + 1.3, duration: 0.8 }}
          />
        ))}

        <motion.path
          d={pathD}
          fill="none"
          stroke="#4f46e5"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: baseDelay + 0.3, duration: 1 }}
        />
        {chart.points.map((p, i) => {
          const on = chart.highlighted.includes(i);
          return (
            <motion.circle
              key={i}
              data-teacher-target="primary"
              data-teacher-label={`${p.label} ${p.value}`}
              data-teacher-sequence={i}
              cx={xPos(i)}
              cy={yPos(p.value)}
              r={on ? 7 : 5}
              fill={on ? "#f59e0b" : "#4f46e5"}
              stroke="#ffffff"
              strokeWidth="2"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: baseDelay + 0.5 + i * 0.08, type: "spring" }}
            />
          );
        })}

        {chart.xLabel && (
          <text x={padding.left + innerW / 2} y={height - 6} textAnchor="middle" fill="#475569" fontSize="13" fontWeight="700">
            {chart.xLabel}
          </text>
        )}
        {chart.yLabel && (
          <text x={15} y={padding.top + innerH / 2} textAnchor="middle" fill="#475569" fontSize="13" fontWeight="700" transform={`rotate(-90, 15, ${padding.top + innerH / 2})`}>
            {chart.yLabel}
          </text>
        )}
      </svg>
      {block.caption && (
        <p className="mt-1 text-center text-sm text-slate-600">
          <InlineMath text={block.caption} />
        </p>
      )}
    </div>
  );
}

/* ── Bar Chart ────────────────────────────────────────── */
function BarChartRenderer({
  block,
  baseDelay,
}: {
  block: ChartBlock;
  baseDelay: number;
}) {
  const bars = block.bars || [];
  if (bars.length === 0) return null;

  const maxVal = Math.max(...bars.map((b) => b.value), 1);
  const width = 400;
  const height = 260;
  const padding = { top: 30, right: 20, bottom: 50, left: 50 };
  const barAreaW = width - padding.left - padding.right;
  const barAreaH = height - padding.top - padding.bottom;
  const barWidth = Math.min(40, (barAreaW / bars.length) * 0.7);
  const gap = (barAreaW - barWidth * bars.length) / (bars.length + 1);

  return (
    <div
      className="rounded-xl p-4"
      style={{
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      {block.title && (
        <p className="text-xs text-gray-400 mb-2 text-center font-[family-name:var(--font-hand)] text-base">
          <InlineMath text={block.title} />
        </p>
      )}
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-md mx-auto">
        {/* Y axis */}
        <line
          x1={padding.left}
          y1={padding.top}
          x2={padding.left}
          y2={height - padding.bottom}
          stroke="#6b7280"
          strokeWidth="1.5"
        />
        {/* X axis */}
        <line
          x1={padding.left}
          y1={height - padding.bottom}
          x2={width - padding.right}
          y2={height - padding.bottom}
          stroke="#6b7280"
          strokeWidth="1.5"
        />

        {/* Bars */}
        {bars.map((bar, i) => {
          const bx = padding.left + gap + i * (barWidth + gap);
          const bh = (bar.value / maxVal) * barAreaH;
          const by = height - padding.bottom - bh;
          const color = bar.color || BAR_COLORS[i % BAR_COLORS.length];

          return (
            <motion.g
              key={i}
              data-teacher-target="primary"
              data-teacher-label={`${inlineMathToPlainText(bar.label)} ${bar.value}`}
              data-teacher-sequence={i}
            >
              <motion.rect
                x={bx}
                y={height - padding.bottom}
                width={barWidth}
                height={0}
                rx={3}
                fill={color}
                opacity={0.8}
                animate={{ y: by, height: bh }}
                transition={{
                  delay: baseDelay + 0.2 + i * 0.1,
                  duration: 0.5,
                  ease: "easeOut",
                }}
              />
              {/* Value label */}
              <motion.text
                x={bx + barWidth / 2}
                y={by - 6}
                textAnchor="middle"
                fill={color}
                fontSize="10"
                fontFamily="var(--font-hand), cursive"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: baseDelay + 0.5 + i * 0.1 }}
              >
                {bar.value}
              </motion.text>
              {/* Category label */}
              <text
                x={bx + barWidth / 2}
                y={height - padding.bottom + 16}
                textAnchor="middle"
                fill="#9ca3af"
                fontSize="9"
                fontFamily="var(--font-hand), cursive"
              >
                {inlineMathToPlainText(bar.label)}
              </text>
            </motion.g>
          );
        })}

        {/* Y label */}
        {block.yLabel && (
          <text
            x={12}
            y={height / 2}
            textAnchor="middle"
            fill="#9ca3af"
            fontSize="10"
            fontFamily="var(--font-hand), cursive"
            transform={`rotate(-90, 12, ${height / 2})`}
          >
            {inlineMathToPlainText(block.yLabel)}
          </text>
        )}
      </svg>
    </div>
  );
}

/* ── Pie Chart ────────────────────────────────────────── */
function PieChartRenderer({
  block,
  baseDelay,
}: {
  block: ChartBlock;
  baseDelay: number;
}) {
  const slices = block.slices || [];
  if (slices.length === 0) return null;

  const total = slices.reduce((s, sl) => s + sl.value, 0) || 1;
  const cx = 160;
  const cy = 140;
  const r = 100;

  return (
    <div
      className="rounded-xl p-4"
      style={{
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      {block.title && (
        <p className="text-xs text-gray-400 mb-2 text-center font-[family-name:var(--font-hand)] text-base">
          <InlineMath text={block.title} />
        </p>
      )}
      <div className="flex flex-col sm:flex-row items-center gap-4">
        <svg viewBox="0 0 320 280" className="w-64 flex-shrink-0">
          {slices.map((slice, i) => {
            const angle = (slice.value / total) * 2 * Math.PI;
            const previousTotal = slices
              .slice(0, i)
              .reduce((sum, previous) => sum + previous.value, 0);
            const startAngle = -Math.PI / 2 + (previousTotal / total) * 2 * Math.PI;
            const endAngle = startAngle + angle;

            const x1 = cx + r * Math.cos(startAngle);
            const y1 = cy + r * Math.sin(startAngle);
            const x2 = cx + r * Math.cos(endAngle);
            const y2 = cy + r * Math.sin(endAngle);
            const largeArc = angle > Math.PI ? 1 : 0;

            const midAngle = startAngle + angle / 2;
            const labelX = cx + (r * 0.65) * Math.cos(midAngle);
            const labelY = cy + (r * 0.65) * Math.sin(midAngle);

            const color = slice.color || PIE_COLORS[i % PIE_COLORS.length];

            const d = `M ${cx},${cy} L ${x1},${y1} A ${r},${r} 0 ${largeArc} 1 ${x2},${y2} Z`;

            return (
              <motion.g
                key={i}
                data-teacher-target="primary"
                data-teacher-label={`${inlineMathToPlainText(slice.label)} ${slice.value} ${Math.round((slice.value / total) * 100)} percent`}
                data-teacher-sequence={i}
              >
                <motion.path
                  d={d}
                  fill={color}
                  opacity={0.75}
                  stroke="#07070e"
                  strokeWidth="2"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 0.75 }}
                  transition={{
                    delay: baseDelay + 0.2 + i * 0.12,
                    type: "spring",
                    stiffness: 200,
                  }}
                  style={{ transformOrigin: `${cx}px ${cy}px` }}
                />
                <motion.text
                  x={labelX}
                  y={labelY}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#fff"
                  fontSize="10"
                  fontWeight="bold"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: baseDelay + 0.6 + i * 0.1 }}
                >
                  {Math.round((slice.value / total) * 100)}%
                </motion.text>
              </motion.g>
            );
          })}
        </svg>

        {/* Legend */}
        <div className="flex flex-col gap-1.5">
          {slices.map((slice, i) => (
            <div key={i} className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-sm flex-shrink-0"
                style={{
                  backgroundColor: slice.color || PIE_COLORS[i % PIE_COLORS.length],
                }}
              />
              <span className="text-xs text-gray-300">
                <InlineMath text={slice.label} /> ({slice.value})
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Box Plot ────────────────────────────────────────── */
function BoxPlotRenderer({
  block,
  baseDelay,
}: {
  block: ChartBlock;
  baseDelay: number;
}) {
  const bp = block.boxPlot;
  if (!bp) return null;

  const width = 400;
  const height = 120;
  const padding = { left: 50, right: 30 };
  const innerW = width - padding.left - padding.right;

  const dataMin = bp.min - (bp.max - bp.min) * 0.1;
  const dataMax = bp.max + (bp.max - bp.min) * 0.1;

  function xPos(v: number): number {
    return padding.left + ((v - dataMin) / (dataMax - dataMin)) * innerW;
  }

  const boxY = 35;
  const boxH = 40;

  return (
    <div
      className="rounded-xl p-4"
      style={{
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      {block.title && (
        <p className="text-xs text-gray-400 mb-2 text-center font-[family-name:var(--font-hand)] text-base">
          <InlineMath text={block.title} />
        </p>
      )}
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-md mx-auto">
        {/* Axis */}
        <line
          x1={padding.left}
          y1={boxY + boxH + 15}
          x2={width - padding.right}
          y2={boxY + boxH + 15}
          stroke="#6b7280"
          strokeWidth="1"
        />

        {/* Whisker: min to Q1 */}
        <motion.line
          x1={xPos(bp.min)} y1={boxY + boxH / 2}
          x2={xPos(bp.q1)} y2={boxY + boxH / 2}
          stroke="#818cf8" strokeWidth="2"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: baseDelay + 0.2, duration: 0.3 }}
        />
        {/* Min cap */}
        <line x1={xPos(bp.min)} y1={boxY + 8} x2={xPos(bp.min)} y2={boxY + boxH - 8} stroke="#818cf8" strokeWidth="2" />

        {/* Box: Q1 to Q3 */}
        <motion.rect
          x={xPos(bp.q1)}
          y={boxY}
          width={xPos(bp.q3) - xPos(bp.q1)}
          height={boxH}
          rx={4}
          fill="rgba(129,140,248,0.15)"
          stroke="#818cf8"
          strokeWidth="2"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ delay: baseDelay + 0.3, duration: 0.4 }}
          style={{ transformOrigin: `${xPos(bp.q1)}px ${boxY}px` }}
        />

        {/* Median line */}
        <motion.line
          x1={xPos(bp.median)} y1={boxY}
          x2={xPos(bp.median)} y2={boxY + boxH}
          stroke="#fbbf24" strokeWidth="2.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: baseDelay + 0.5, duration: 0.2 }}
        />

        {/* Whisker: Q3 to max */}
        <motion.line
          x1={xPos(bp.q3)} y1={boxY + boxH / 2}
          x2={xPos(bp.max)} y2={boxY + boxH / 2}
          stroke="#818cf8" strokeWidth="2"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: baseDelay + 0.6, duration: 0.3 }}
        />
        {/* Max cap */}
        <line x1={xPos(bp.max)} y1={boxY + 8} x2={xPos(bp.max)} y2={boxY + boxH - 8} stroke="#818cf8" strokeWidth="2" />

        {/* Value labels */}
        {[
          { v: bp.min, label: `${bp.min}` },
          { v: bp.q1, label: `Q1=${bp.q1}` },
          { v: bp.median, label: `Med=${bp.median}` },
          { v: bp.q3, label: `Q3=${bp.q3}` },
          { v: bp.max, label: `${bp.max}` },
        ].map(({ v, label }, i) => (
          <motion.text
            key={i}
            data-teacher-target="primary"
            data-teacher-label={label}
            data-teacher-sequence={i}
            x={xPos(v)}
            y={boxY + boxH + 30}
            textAnchor="middle"
            fill="#9ca3af"
            fontSize="9"
            fontFamily="var(--font-hand), cursive"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: baseDelay + 0.7 + i * 0.05 }}
          >
            {label}
          </motion.text>
        ))}
      </svg>
    </div>
  );
}

/* ── Cumulative Frequency ────────────────────────────── */
function CumulativeFreqRenderer({
  block,
  baseDelay,
}: {
  block: ChartBlock;
  baseDelay: number;
}) {
  const points = block.cumulativePoints || [];
  if (points.length === 0) return null;

  const width = 400;
  const height = 280;
  const padding = { top: 20, right: 20, bottom: 40, left: 50 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const xMin = block.xRange?.[0] ?? 0;
  const xMax = block.xRange?.[1] ?? Math.max(...points.map((p) => p.upperBound));
  const yMax = block.yRange?.[1] ?? Math.max(...points.map((p) => p.cumulativeFrequency));

  function xPos(v: number): number {
    return padding.left + ((v - xMin) / (xMax - xMin)) * innerW;
  }
  function yPos(v: number): number {
    return padding.top + ((yMax - v) / yMax) * innerH;
  }

  const pathD = points
    .map((p, i) =>
      `${i === 0 ? "M" : "L"} ${xPos(p.upperBound)},${yPos(p.cumulativeFrequency)}`
    )
    .join(" ");

  return (
    <div
      className="rounded-xl p-4"
      style={{
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      {block.title && (
        <p className="text-xs text-gray-400 mb-2 text-center font-[family-name:var(--font-hand)] text-base">
          <InlineMath text={block.title} />
        </p>
      )}
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-md mx-auto">
        {/* Axes */}
        <line x1={padding.left} y1={padding.top} x2={padding.left} y2={height - padding.bottom} stroke="#6b7280" strokeWidth="1.5" />
        <line x1={padding.left} y1={height - padding.bottom} x2={width - padding.right} y2={height - padding.bottom} stroke="#6b7280" strokeWidth="1.5" />

        {/* Curve */}
        <motion.path
          d={pathD}
          fill="none"
          stroke="#818cf8"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: baseDelay + 0.3, duration: 1 }}
        />

        {/* Points */}
        {points.map((p, i) => (
          <motion.circle
            key={i}
            data-teacher-target="primary"
            data-teacher-label={`${p.upperBound} ${p.cumulativeFrequency}`}
            data-teacher-sequence={i}
            cx={xPos(p.upperBound)}
            cy={yPos(p.cumulativeFrequency)}
            r="3"
            fill="#818cf8"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: baseDelay + 0.5 + i * 0.08, type: "spring" }}
          />
        ))}

        {/* Labels */}
        {block.xLabel && (
          <text x={width / 2} y={height - 5} textAnchor="middle" fill="#9ca3af" fontSize="11" fontFamily="var(--font-hand), cursive">
            {inlineMathToPlainText(block.xLabel)}
          </text>
        )}
        {block.yLabel && (
          <text x={12} y={height / 2} textAnchor="middle" fill="#9ca3af" fontSize="11" fontFamily="var(--font-hand), cursive" transform={`rotate(-90, 12, ${height / 2})`}>
            {inlineMathToPlainText(block.yLabel)}
          </text>
        )}
      </svg>
    </div>
  );
}

/* ── A question's bar chart and pie chart ─────────────── */
// Drawn at once, in print colours, with what an exam paper shows: a bar chart
// has a scale to read each bar from and no number printed on a bar; a pie chart
// prints what the question needs (block.sliceValues): the numbers when it asks
// for an angle, the angles when it asks how many.

function QuestionBarChart({ block, scale }: { block: ChartBlock; scale: NonNullable<ReturnType<typeof barScale>> }) {
  const bars = block.bars || [];
  const width = 420;
  const widest = Math.max(...bars.map((b) => inlineMathToPlainText(b.label).length));
  const slant = widest * 7 > 340 / bars.length - 6;
  const height = slant ? 300 : 270;
  const padding = { top: 16, right: 16, bottom: slant ? 80 : 52, left: block.yLabel ? 62 : 46 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;
  const floor = height - padding.bottom;
  const yPos = (v: number) => floor - (v / scale.max) * innerH;
  const slot = innerW / bars.length;
  const barWidth = Math.min(48, slot * 0.6);
  const ticks: number[] = [];
  for (let v = 0; v <= scale.max + scale.step / 1000; v += scale.step) ticks.push(Math.round(v * 1000) / 1000);

  return (
    <div>
      {block.title && (
        <p className="mb-1 text-center text-sm font-semibold text-slate-700">
          <InlineMath text={block.title} />
        </p>
      )}
      <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto w-full max-w-md" role="img" aria-label={`Bar chart${block.title ? `: ${inlineMathToPlainText(block.title)}` : ""}`}>
        {ticks.map((tick, i) => (
          <g key={tick}>
            <line x1={padding.left} y1={yPos(tick)} x2={width - padding.right} y2={yPos(tick)} stroke={i % scale.labelEvery === 0 ? "#cbd5e1" : "#e2e8f0"} strokeWidth="1" />
            {i % scale.labelEvery === 0 && (
              <text x={padding.left - 8} y={yPos(tick) + 4} textAnchor="end" fill="#334155" fontSize="12" fontWeight="600">
                {tick}
              </text>
            )}
          </g>
        ))}
        {bars.map((bar, i) => {
          const x = padding.left + slot * i + (slot - barWidth) / 2;
          const label = inlineMathToPlainText(bar.label);
          return (
            <g key={i}>
              <rect x={x} y={yPos(bar.value)} width={barWidth} height={floor - yPos(bar.value)} fill={bar.color || BAR_COLORS[i % BAR_COLORS.length]} stroke="#334155" strokeWidth="1" />
              <text
                x={x + barWidth / 2}
                y={floor + 18}
                textAnchor={slant ? "end" : "middle"}
                transform={slant ? `rotate(-38, ${x + barWidth / 2 + 4}, ${floor + 12})` : undefined}
                fill="#334155"
                fontSize="12"
                fontWeight="600"
              >
                {label}
              </text>
            </g>
          );
        })}
        <line x1={padding.left} y1={padding.top} x2={padding.left} y2={floor} stroke="#334155" strokeWidth="1.5" />
        <line x1={padding.left} y1={floor} x2={width - padding.right} y2={floor} stroke="#334155" strokeWidth="1.5" />
        {block.xLabel && (
          <text x={padding.left + innerW / 2} y={height - 6} textAnchor="middle" fill="#475569" fontSize="12" fontWeight="700">
            {inlineMathToPlainText(block.xLabel)}
          </text>
        )}
        {block.yLabel && (
          <text x={14} y={padding.top + innerH / 2} textAnchor="middle" fill="#475569" fontSize="12" fontWeight="700" transform={`rotate(-90, 14, ${padding.top + innerH / 2})`}>
            {inlineMathToPlainText(block.yLabel)}
          </text>
        )}
      </svg>
    </div>
  );
}

function QuestionPieChart({ block }: { block: ChartBlock }) {
  const slices = (block.slices || []).filter((s) => s.value > 0);
  if (slices.length === 0) return null;
  const total = slices.reduce((s, sl) => s + sl.value, 0);
  const show = block.sliceValues ?? (Math.abs(total - 360) < 0.5 ? "angle" : "none");
  const shown = (value: number) => {
    if (show === "count") return String(Math.round(value * 100) / 100);
    if (show === "angle") return `${Math.round((value / total) * 3600) / 10}°`;
    return null;
  };
  const cx = 150;
  const cy = 150;
  const r = 120;
  const drawn = slices.map((slice, i) => {
    const before = slices.slice(0, i).reduce((sum, s) => sum + s.value, 0);
    const from = -Math.PI / 2 + (before / total) * 2 * Math.PI;
    const angle = (slice.value / total) * 2 * Math.PI;
    return { slice, i, from, to: from + angle, mid: from + angle / 2, angle };
  });

  return (
    <div>
      {block.title && (
        <p className="mb-1 text-center text-sm font-semibold text-slate-700">
          <InlineMath text={block.title} />
        </p>
      )}
      <svg viewBox="0 0 300 300" className="mx-auto w-full max-w-[17rem]" role="img" aria-label={`Pie chart${block.title ? `: ${inlineMathToPlainText(block.title)}` : ""}`}>
        {drawn.map(({ slice, i, from, to, angle }) => {
          const color = slice.color || PIE_COLORS[i % PIE_COLORS.length];
          if (drawn.length === 1) return <circle key={i} cx={cx} cy={cy} r={r} fill={color} stroke="#334155" strokeWidth="1.5" />;
          const d = `M ${cx},${cy} L ${cx + r * Math.cos(from)},${cy + r * Math.sin(from)} A ${r},${r} 0 ${angle > Math.PI ? 1 : 0} 1 ${cx + r * Math.cos(to)},${cy + r * Math.sin(to)} Z`;
          return <path key={i} d={d} fill={color} fillOpacity={0.55} stroke="#334155" strokeWidth="1.5" />;
        })}
        {drawn.map(({ slice, i, mid, angle }) => {
          const inside = angle > 0.45;
          const at = inside ? r * 0.58 : r + 16;
          const x = cx + at * Math.cos(mid);
          const y = cy + at * Math.sin(mid);
          return (
            <text key={i} x={x} y={y} textAnchor="middle" fill="#1e293b" fontSize="12" fontWeight="600">
              <tspan x={x} dy={shown(slice.value) ? "-0.2em" : "0.35em"}>{inlineMathToPlainText(slice.label)}</tspan>
              {shown(slice.value) && (
                <tspan x={x} dy="1.2em">
                  {shown(slice.value)}
                </tspan>
              )}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

/* ── Histogram ────────────────────────────────────────── */
// Each bar is as wide as its class and as tall as its frequency density, read
// from the scale up the side, as on an exam paper: the frequencies themselves
// are not printed, since working them out is usually the question.

/** A step for the density scale: one that lands on every bar when one can. */
function densityScale(values: number[]): { max: number; step: number; labelEvery: number } {
  const exact = barScale(values.map((v) => Math.round(v * 1000) / 1000));
  if (exact) return exact;
  const top = Math.max(...values, 0.1);
  const step = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100].find((s) => top / s <= 10) ?? 100;
  return { max: Math.ceil(top / step) * step, step, labelEvery: 1 };
}

function HistogramChart({ block }: { block: ChartBlock }) {
  const classes = (block.classIntervals || []).filter((c) => c.to > c.from && c.frequency >= 0).sort((a, b) => a.from - b.from);
  if (classes.length === 0) return null;
  const densities = classes.map((c) => c.frequency / (c.to - c.from));
  const scale = densityScale(densities);
  const lo = classes[0].from;
  const hi = classes[classes.length - 1].to;
  const width = 420;
  const height = 280;
  const padding = { top: 16, right: 18, bottom: 52, left: 62 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;
  const floor = height - padding.bottom;
  const xPos = (v: number) => padding.left + ((v - lo) / (hi - lo)) * innerW;
  const yPos = (v: number) => floor - (v / scale.max) * innerH;
  const ticks: number[] = [];
  for (let v = 0; v <= scale.max + scale.step / 1000; v += scale.step) ticks.push(Math.round(v * 1000) / 1000);
  const bounds = [...new Set(classes.flatMap((c) => [c.from, c.to]))];

  return (
    <div>
      {block.title && (
        <p className="mb-1 text-center text-sm font-semibold text-slate-700">
          <InlineMath text={block.title} />
        </p>
      )}
      <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto w-full max-w-md" role="img" aria-label={`Histogram${block.title ? `: ${inlineMathToPlainText(block.title)}` : ""}`}>
        {ticks.map((tick, i) => (
          <g key={tick}>
            <line x1={padding.left} y1={yPos(tick)} x2={width - padding.right} y2={yPos(tick)} stroke="#e2e8f0" strokeWidth="1" />
            {i % scale.labelEvery === 0 && (
              <text x={padding.left - 8} y={yPos(tick) + 4} textAnchor="end" fill="#334155" fontSize="12" fontWeight="600">
                {tick}
              </text>
            )}
          </g>
        ))}
        {classes.map((c, i) => (
          <rect
            key={i}
            x={xPos(c.from)}
            y={yPos(densities[i])}
            width={xPos(c.to) - xPos(c.from)}
            height={floor - yPos(densities[i])}
            fill={BAR_COLORS[0]}
            fillOpacity={0.45}
            stroke="#334155"
            strokeWidth="1.2"
          />
        ))}
        {bounds.map((b) => (
          <g key={b}>
            <line x1={xPos(b)} y1={floor} x2={xPos(b)} y2={floor + 5} stroke="#334155" strokeWidth="1.5" />
            <text x={xPos(b)} y={floor + 18} textAnchor="middle" fill="#334155" fontSize="12" fontWeight="600">
              {b}
            </text>
          </g>
        ))}
        <line x1={padding.left} y1={padding.top} x2={padding.left} y2={floor} stroke="#334155" strokeWidth="1.5" />
        <line x1={padding.left} y1={floor} x2={width - padding.right} y2={floor} stroke="#334155" strokeWidth="1.5" />
        {block.xLabel && (
          <text x={padding.left + innerW / 2} y={height - 8} textAnchor="middle" fill="#475569" fontSize="12" fontWeight="700">
            {inlineMathToPlainText(block.xLabel)}
          </text>
        )}
        <text x={16} y={padding.top + innerH / 2} textAnchor="middle" fill="#475569" fontSize="12" fontWeight="700" transform={`rotate(-90, 16, ${padding.top + innerH / 2})`}>
          {block.yLabel ? inlineMathToPlainText(block.yLabel) : "Frequency density"}
        </text>
      </svg>
    </div>
  );
}

/* ── A question's box plot and cumulative frequency graph ── */
// On graph paper with a scale, as on an exam paper, and no values printed:
// reading the median or the quartiles off the scale is usually the question.

const GRID_MINOR = "#eef2f7";
const GRID_MAJOR = "#cbd5e1";
const INK = "#334155";

function QuestionBoxPlot({ block }: { block: ChartBlock }) {
  const bp = block.boxPlot;
  if (!bp) return null;
  // A little room beyond the whiskers, so neither end sits on the edge.
  const room = (bp.max - bp.min) * 0.06;
  const axis = niceAxis(block.xRange?.[0] ?? bp.min - room, block.xRange?.[1] ?? bp.max + room, 8, [bp.min, bp.q1, bp.median, bp.q3, bp.max]);
  const width = 420;
  const height = 170;
  const padding = { top: 16, right: 20, bottom: 50, left: 20 };
  const floor = height - padding.bottom;
  const xPos = (v: number) => padding.left + ((v - axis.from) / (axis.to - axis.from)) * (width - padding.left - padding.right);
  const boxY = 34;
  const boxH = 56;
  const mid = boxY + boxH / 2;

  return (
    <div>
      {block.title && (
        <p className="mb-1 text-center text-sm font-semibold text-slate-700">
          <InlineMath text={block.title} />
        </p>
      )}
      <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto w-full max-w-md" role="img" aria-label={`Box plot${block.title ? `: ${inlineMathToPlainText(block.title)}` : ""}`}>
        {stepsAlong(axis.from, axis.to, axis.minor).map((v) => (
          <line key={`m${v}`} x1={xPos(v)} y1={padding.top} x2={xPos(v)} y2={floor} stroke={GRID_MINOR} strokeWidth="1" />
        ))}
        {stepsAlong(axis.from, axis.to, axis.step).map((v) => (
          <g key={v}>
            <line x1={xPos(v)} y1={padding.top} x2={xPos(v)} y2={floor + 5} stroke={GRID_MAJOR} strokeWidth="1" />
            <text x={xPos(v)} y={floor + 19} textAnchor="middle" fill={INK} fontSize="12" fontWeight="600">
              {v}
            </text>
          </g>
        ))}
        <line x1={padding.left} y1={floor} x2={width - padding.right} y2={floor} stroke={INK} strokeWidth="1.5" />
        <line x1={xPos(bp.min)} y1={mid} x2={xPos(bp.q1)} y2={mid} stroke={INK} strokeWidth="2" />
        <line x1={xPos(bp.q3)} y1={mid} x2={xPos(bp.max)} y2={mid} stroke={INK} strokeWidth="2" />
        <line x1={xPos(bp.min)} y1={boxY + 12} x2={xPos(bp.min)} y2={boxY + boxH - 12} stroke={INK} strokeWidth="2" />
        <line x1={xPos(bp.max)} y1={boxY + 12} x2={xPos(bp.max)} y2={boxY + boxH - 12} stroke={INK} strokeWidth="2" />
        <rect x={xPos(bp.q1)} y={boxY} width={xPos(bp.q3) - xPos(bp.q1)} height={boxH} fill={BAR_COLORS[0]} fillOpacity={0.25} stroke={INK} strokeWidth="2" />
        <line x1={xPos(bp.median)} y1={boxY} x2={xPos(bp.median)} y2={boxY + boxH} stroke={INK} strokeWidth="2.5" />
        {block.xLabel && (
          <text x={width / 2} y={height - 8} textAnchor="middle" fill="#475569" fontSize="12" fontWeight="700">
            {inlineMathToPlainText(block.xLabel)}
          </text>
        )}
      </svg>
    </div>
  );
}

function QuestionCumulativeFrequency({ block }: { block: ChartBlock }) {
  const given = (block.cumulativePoints || []).filter((p) => Number.isFinite(p.upperBound) && Number.isFinite(p.cumulativeFrequency));
  if (given.length < 2) return null;
  // The curve starts at nought at the bottom of the first class, as it is plotted on paper.
  const first = given[0];
  const start = first.cumulativeFrequency > 0 ? Math.max(block.xRange?.[0] ?? -Infinity, first.upperBound - (given[1].upperBound - first.upperBound)) : null;
  const points = start !== null && start < first.upperBound ? [{ upperBound: start, cumulativeFrequency: 0 }, ...given] : given;
  const x = niceAxis(block.xRange?.[0] ?? points[0].upperBound, block.xRange?.[1] ?? points[points.length - 1].upperBound, 10, points.map((p) => p.upperBound));
  const y = niceAxis(0, block.yRange?.[1] ?? Math.max(...points.map((p) => p.cumulativeFrequency)), 10, points.map((p) => p.cumulativeFrequency));
  const width = 420;
  const height = 320;
  const padding = { top: 14, right: 16, bottom: 52, left: block.yLabel ? 62 : 46 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;
  const floor = height - padding.bottom;
  const xPos = (v: number) => padding.left + ((v - x.from) / (x.to - x.from)) * innerW;
  const yPos = (v: number) => floor - ((v - y.from) / (y.to - y.from)) * innerH;

  return (
    <div>
      {block.title && (
        <p className="mb-1 text-center text-sm font-semibold text-slate-700">
          <InlineMath text={block.title} />
        </p>
      )}
      <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto w-full max-w-md" role="img" aria-label={`Cumulative frequency graph${block.title ? `: ${inlineMathToPlainText(block.title)}` : ""}`}>
        {stepsAlong(x.from, x.to, x.minor).map((v) => (
          <line key={`xm${v}`} x1={xPos(v)} y1={padding.top} x2={xPos(v)} y2={floor} stroke={GRID_MINOR} strokeWidth="1" />
        ))}
        {stepsAlong(y.from, y.to, y.minor).map((v) => (
          <line key={`ym${v}`} x1={padding.left} y1={yPos(v)} x2={width - padding.right} y2={yPos(v)} stroke={GRID_MINOR} strokeWidth="1" />
        ))}
        {stepsAlong(x.from, x.to, x.step).map((v) => (
          <g key={`x${v}`}>
            <line x1={xPos(v)} y1={padding.top} x2={xPos(v)} y2={floor + 5} stroke={GRID_MAJOR} strokeWidth="1" />
            <text x={xPos(v)} y={floor + 19} textAnchor="middle" fill={INK} fontSize="12" fontWeight="600">
              {v}
            </text>
          </g>
        ))}
        {stepsAlong(y.from, y.to, y.step).map((v) => (
          <g key={`y${v}`}>
            <line x1={padding.left - 5} y1={yPos(v)} x2={width - padding.right} y2={yPos(v)} stroke={GRID_MAJOR} strokeWidth="1" />
            <text x={padding.left - 8} y={yPos(v) + 4} textAnchor="end" fill={INK} fontSize="12" fontWeight="600">
              {v}
            </text>
          </g>
        ))}
        <line x1={padding.left} y1={padding.top} x2={padding.left} y2={floor} stroke={INK} strokeWidth="1.5" />
        <line x1={padding.left} y1={floor} x2={width - padding.right} y2={floor} stroke={INK} strokeWidth="1.5" />
        <path
          d={points.map((p, i) => `${i === 0 ? "M" : "L"} ${xPos(p.upperBound)},${yPos(p.cumulativeFrequency)}`).join(" ")}
          fill="none"
          stroke="#4f46e5"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {points.map((p, i) => (
          <g key={i} stroke="#4f46e5" strokeWidth="2">
            <line x1={xPos(p.upperBound) - 4} y1={yPos(p.cumulativeFrequency) - 4} x2={xPos(p.upperBound) + 4} y2={yPos(p.cumulativeFrequency) + 4} />
            <line x1={xPos(p.upperBound) - 4} y1={yPos(p.cumulativeFrequency) + 4} x2={xPos(p.upperBound) + 4} y2={yPos(p.cumulativeFrequency) - 4} />
          </g>
        ))}
        {block.xLabel && (
          <text x={padding.left + innerW / 2} y={height - 8} textAnchor="middle" fill="#475569" fontSize="12" fontWeight="700">
            {inlineMathToPlainText(block.xLabel)}
          </text>
        )}
        <text x={15} y={padding.top + innerH / 2} textAnchor="middle" fill="#475569" fontSize="12" fontWeight="700" transform={`rotate(-90, 15, ${padding.top + innerH / 2})`}>
          {block.yLabel ? inlineMathToPlainText(block.yLabel) : "Cumulative frequency"}
        </text>
      </svg>
    </div>
  );
}

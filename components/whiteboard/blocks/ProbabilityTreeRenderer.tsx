"use client";

import { motion } from "framer-motion";
import { pathProbability as exactPathProbability } from "@/lib/tree-probability";
import type { ProbabilityTreeBlock, TreeBranch } from "@/types/whiteboard";
import { inlineMathToPlainText } from "@/lib/inline-math";

interface Props {
  block: ProbabilityTreeBlock;
  baseDelay: number;
}

// The tree is drawn on a white card. These were chosen for a dark one: the
// outcome names were white on white, and the amber used to pick out a path
// could not be read either.
const LEVEL_COLORS = ["#4f46e5", "#0e7490", "#b45309", "#be185d"];
const HIGHLIGHT = "#c2410c";
const INK = "#1e293b";

/**
 * A probability as the fraction a pupil would write. 3/8 × 2/7 is 3/28 on any
 * mark scheme; the board showed it as 0.1071.
 */
function asFraction(value: number): string {
  if (!Number.isFinite(value) || value <= 0 || value >= 1) {
    return String(Number(value.toFixed(4)));
  }
  // The values arrive as rounded decimals (0.1071 for 3/28), so "equal" has to
  // allow for the rounding. The smallest denominator that fits is the fraction.
  for (let den = 2; den <= 400; den++) {
    const num = Math.round(value * den);
    if (num > 0 && Math.abs(value - num / den) < 2e-4) return `${num}/${den}`;
  }
  return String(Number(value.toFixed(4)));
}

/**
 * Parse a LaTeX fraction string like "\\frac{x}{4+x}" into { num, den }.
 * Returns null if the string isn't a simple fraction.
 */
function parseFraction(latex: string): { num: string; den: string } | null {
  // Match \frac{...}{...} allowing nested braces one level deep
  const m = latex.match(
    /^\\frac\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}$/
  );
  if (m) return { num: cleanLatex(m[1]), den: cleanLatex(m[2]) };

  // Also handle plain a/b
  const parts = latex.split("/");
  if (parts.length === 2 && parts[0].trim() && parts[1].trim()) {
    return { num: cleanLatex(parts[0].trim()), den: cleanLatex(parts[1].trim()) };
  }

  return null;
}

/** Strip common LaTeX commands for plain-text display */
function cleanLatex(s: string): string {
  return inlineMathToPlainText(s)
    .replace(/\\text\{([^}]*)\}/g, "$1")
    .replace(/\\(?:left|right)[()[\]|.]/g, "")
    .replace(/\\(?:cdot|times)/g, "·")
    .replace(/\\(?:div)/g, "÷")
    .replace(/[{}]/g, "")
    .trim();
}

/**
 * Renders a probability label as pure SVG.
 * If it's a \frac{}{}, draws numerator / line / denominator.
 * Otherwise renders as plain text.
 */
function SVGProbLabel({
  latex,
  cx,
  cy,
  color,
  fontSize,
  delay,
}: {
  latex: string;
  cx: number;
  cy: number;
  color: string;
  fontSize: number;
  delay: number;
}) {
  const frac = parseFraction(latex);

  if (frac) {
    const lineW = Math.max(frac.num.length, frac.den.length) * (fontSize * 0.52) + 10;
    return (
      <motion.g
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay, type: "spring", stiffness: 300 }}
      >
        {/* Numerator */}
        <text
          x={cx}
          y={cy - fontSize * 0.5}
          textAnchor="middle"
          dominantBaseline="middle"
          fill={color}
          fontSize={fontSize}
          fontFamily="var(--font-hand), cursive"
          fontWeight={500}
        >
          {frac.num}
        </text>
        {/* Fraction line */}
        <line
          x1={cx - lineW / 2}
          y1={cy}
          x2={cx + lineW / 2}
          y2={cy}
          stroke={color}
          strokeWidth={1.5}
          strokeLinecap="round"
          opacity={0.7}
        />
        {/* Denominator */}
        <text
          x={cx}
          y={cy + fontSize * 0.55}
          textAnchor="middle"
          dominantBaseline="middle"
          fill={color}
          fontSize={fontSize}
          fontFamily="var(--font-hand), cursive"
          fontWeight={500}
        >
          {frac.den}
        </text>
      </motion.g>
    );
  }

  // Non-fraction: just render as text
  return (
    <motion.text
      x={cx}
      y={cy}
      textAnchor="middle"
      dominantBaseline="middle"
      fill={color}
      fontSize={fontSize}
      fontFamily="var(--font-hand), cursive"
      fontWeight={500}
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, type: "spring", stiffness: 300 }}
    >
      {cleanLatex(latex)}
    </motion.text>
  );
}

export default function ProbabilityTreeRenderer({ block, baseDelay }: Props) {
  const { rootLabel, branches, highlightPaths, showOutcomeProbabilities, frequencies, rootCount } = block;
  const maxDepth = getMaxDepth(branches);
  const totalLeaves = countLeaves(branches);

  // Each level's branches start after the names at the end of the level
  // before, as a tree is drawn on paper: they used to start at the dot, and
  // the next branches ran through the names.
  const xStep = 170;
  // A frequency tree's names go along its branches and its counts in boxes at the nodes.
  const gap = frequencies ? BOX_W + 20 : Math.min(130, 26 + longestEvent(branches) * 9);
  const height = Math.max(260, totalLeaves * 72 + 60);
  const startX = 30;
  const startY = height / 2 + 10;
  const width = startX + maxDepth * (xStep + gap) + (showOutcomeProbabilities ? 110 : 0) + (frequencies ? BOX_W : 0);

  // Flatten all paths for highlighting
  const highlightSet = new Set(
    (highlightPaths || []).map((p) => p.join("-"))
  );

  return (
    <div
      className="rounded-xl p-5 overflow-x-auto"
      style={{
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        style={{ maxHeight: 600 }}
        overflow="visible"
      >
        {/* Root label */}
        <motion.text
          x={8}
          y={16}
          textAnchor="start"
          fill={INK}
          fontSize="18"
          fontFamily="var(--font-hand), cursive"
          dominantBaseline="middle"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: baseDelay }}
        >
          {inlineMathToPlainText(rootLabel)}
        </motion.text>

        {/* Root: the total in a box on a frequency tree, else a dot */}
        {frequencies ? (
          <CountBox x={startX} y={startY} count={rootCount ?? ""} color={LEVEL_COLORS[0]} />
        ) : <motion.circle
          cx={startX}
          cy={startY}
          r={6}
          fill={LEVEL_COLORS[0]}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: baseDelay, type: "spring" }}
        />}

        {/* Branches */}
        <BranchGroup
          branches={branches}
          x={frequencies ? startX + BOX_W : startX}
          y={startY}
          level={0}
          frequencies={frequencies}
          xStep={xStep}
          gap={gap}
          ySpan={height - 70}
          baseDelay={baseDelay + 0.2}
          path={[]}
          highlightSet={highlightSet}
          showOutcomeProbs={showOutcomeProbabilities}
          pathProbability={1}
          pathWritten={[]}
        />
      </svg>
    </div>
  );
}

/* ── Recursive branch renderer ─────────────────────────── */
function BranchGroup({
  branches,
  x,
  y,
  level,
  xStep,
  gap,
  ySpan,
  baseDelay,
  path,
  highlightSet,
  showOutcomeProbs,
  pathProbability,
  pathWritten,
  frequencies,
}: {
  frequencies?: boolean;
  branches: TreeBranch[];
  x: number;
  y: number;
  level: number;
  /** How far a branch runs to the right, and the room left after it for the outcome's name. */
  xStep: number;
  gap: number;
  ySpan: number;
  baseDelay: number;
  path: number[];
  highlightSet: Set<string>;
  showOutcomeProbs?: boolean;
  pathProbability: number;
  /** The probabilities on the branches leading here, as they are written. */
  pathWritten: string[];
}) {
  const color = LEVEL_COLORS[level % LEVEL_COLORS.length];
  const nextX = x + xStep;
  const branchHeight = ySpan / branches.length;

  return (
    <>
      {branches.map((branch, i) => {
        const branchY = y - ySpan / 2 + branchHeight * (i + 0.5);
        const currentPath = [...path, i];
        const pathKey = currentPath.join("-");
        const isHighlighted = highlightSet.has(pathKey);
        const delay = baseDelay + i * 0.15;
        const branchProb = pathProbability * branch.probabilityValue;

        // Position the probability label at ~40% along the branch,
        // offset perpendicular so it sits clearly beside the line
        const labelT = 0.38; // position along the line (0 = start, 1 = end)
        const labelCx = x + (nextX - x) * labelT;
        const labelCy = y + (branchY - y) * labelT;

        // Perpendicular offset: push label away from the line centre
        const dx = nextX - x;
        const dy = branchY - y;
        const len = Math.sqrt(dx * dx + dy * dy) || 1;
        // Away from the branches below or above it: over a branch that rises,
        // under one that falls, as a probability is written on paper.
        const out = dy > 0 ? 1 : -1;
        const perpX = ((-dy * out) / len) * 20;
        const perpY = ((dx * out) / len) * 20;

        const fracX = labelCx + perpX;
        const fracY = labelCy + perpY;

        return (
          <g key={i}>
            {/* Line from parent to child */}
            <motion.line
              x1={x}
              y1={y}
              x2={nextX}
              y2={branchY}
              stroke={isHighlighted ? HIGHLIGHT : color}
              strokeWidth={isHighlighted ? 3 : 2}
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ delay, duration: 0.4 }}
            />

            {frequencies ? (
              <>
                {/* A frequency tree: the name along the branch, the count in a box at its end */}
                <text x={fracX} y={fracY} textAnchor="middle" dominantBaseline="middle" fill={INK} fontSize="15" fontWeight="600">
                  {inlineMathToPlainText(branch.event)}
                </text>
                <CountBox x={nextX} y={branchY} count={String(branch.probability ?? "").trim()} color={color} />
              </>
            ) : (
            <>
            {/* Probability label — positioned along the branch */}
            <SVGProbLabel
              latex={branch.probability}
              cx={fracX}
              cy={fracY}
              color={isHighlighted ? HIGHLIGHT : color}
              fontSize={15}
              delay={delay + 0.2}
            />

            {/* Node dot */}
            <motion.circle
              cx={nextX}
              cy={branchY}
              r={5}
              fill={isHighlighted ? HIGHLIGHT : color}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: delay + 0.3, type: "spring" }}
            />

            {/* Event label */}
            <motion.text
              x={nextX + 12}
              y={branchY}
              data-teacher-target="primary"
              data-teacher-label={`${inlineMathToPlainText(branch.event)} ${cleanLatex(branch.probability)}`}
              fill={isHighlighted ? HIGHLIGHT : INK}
              fontSize="17"
              fontWeight={isHighlighted ? 700 : 500}
              fontFamily="var(--font-hand), cursive"
              dominantBaseline="middle"
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: delay + 0.35 }}
            >
              {inlineMathToPlainText(branch.event)}
            </motion.text>
            </>
            )}

            {/* Outcome probability at leaves */}
            {showOutcomeProbs &&
              (!branch.children || branch.children.length === 0) && (
                <motion.text
                  x={nextX + 16 + branch.event.length * 10 + 10}
                  y={branchY}
                  fill={isHighlighted ? HIGHLIGHT : "#475569"}
                  fontSize="15"
                  fontWeight={isHighlighted ? 600 : 500}
                  dominantBaseline="middle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: delay + 0.5 }}
                >
                  {/* Exact, from the fractions on the branches. The rounded
                      decimals are only used when a branch is not a number. */}
                  = {exactPathProbability([...pathWritten, branch.probability]) ?? asFraction(branchProb)}
                </motion.text>
              )}

            {/* Recurse into children */}
            {branch.children && branch.children.length > 0 && (
              <BranchGroup
                frequencies={frequencies}
                branches={branch.children}
                x={frequencies ? nextX + BOX_W : nextX + gap}
                y={branchY}
                level={level + 1}
                xStep={xStep}
                gap={gap}
                ySpan={branchHeight * 0.9}
                baseDelay={delay + 0.3}
                path={currentPath}
                highlightSet={highlightSet}
                showOutcomeProbs={showOutcomeProbs}
                pathProbability={branchProb}
                pathWritten={[...pathWritten, branch.probability]}
              />
            )}
          </g>
        );
      })}
    </>
  );
}

/* ── Helpers ──────────────────────────────────────────── */
const BOX_W = 46;

/** A frequency tree's count in a box whose left edge is at x; an empty box is for the pupil to fill. */
function CountBox({ x, y, count, color }: { x: number; y: number; count: string; color: string }) {
  return (
    <g>
      <rect x={x} y={y - 15} width={BOX_W} height={30} rx={5} fill="#ffffff" stroke={color} strokeWidth="2" />
      {count && (
        <text x={x + BOX_W / 2} y={y} textAnchor="middle" dominantBaseline="middle" fill={INK} fontSize="16" fontWeight="700">
          {count}
        </text>
      )}
    </g>
  );
}

function getMaxDepth(branches: TreeBranch[]): number {
  if (branches.length === 0) return 0;
  return (
    1 +
    Math.max(
      ...branches.map((b) =>
        b.children ? getMaxDepth(b.children) : 0
      )
    )
  );
}

function longestEvent(branches: TreeBranch[]): number {
  return Math.max(0, ...branches.map((b) => Math.max(inlineMathToPlainText(b.event).length, b.children ? longestEvent(b.children) : 0)));
}

function countLeaves(branches: TreeBranch[]): number {
  return branches.reduce((sum, b) => {
    if (!b.children || b.children.length === 0) return sum + 1;
    return sum + countLeaves(b.children);
  }, 0);
}

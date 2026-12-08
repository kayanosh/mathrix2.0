import { createContext, useContext } from "react";

/**
 * True when a block is drawn as a question's picture (components/QuestionDiagram.tsx)
 * rather than on the whiteboard: it is drawn at once, and a chart shows only what
 * an exam paper would, so the picture never prints the answer.
 */
export const QuestionModeContext = createContext(false);

export function useQuestionMode(): boolean {
  return useContext(QuestionModeContext);
}

/**
 * The scale a bar chart is read from: a step that lands on every bar's value
 * when one can (so each bar can be read exactly), with labels on every tick,
 * or every other tick when there would be too many to read.
 */
export function barScale(values: number[]): { max: number; step: number; labelEvery: number } | null {
  const top = Math.max(...values, 0);
  if (top <= 0 || values.some((v) => !Number.isFinite(v) || v < 0)) return null;
  const steps = [1000, 500, 250, 200, 100, 50, 25, 20, 10, 5, 2, 1, 0.5, 0.25, 0.2, 0.1];
  const lands = (v: number, step: number) => Math.abs(v / step - Math.round(v / step)) < 1e-6;
  const step = steps.find((s) => top / s <= 20 && top / s >= 2 && values.every((v) => lands(v, s)));
  if (!step) return null;
  const max = Math.ceil(top / step) * step;
  return { max, step, labelEvery: max / step > 10 ? 2 : 1 };
}

/**
 * A scale from lo to hi as on graph paper: labelled steps of 1, 2, 2.5 or 5
 * times a power of ten, with at most `most` of them, and finer lines between.
 */
export function niceAxis(lo: number, hi: number, most = 10): { from: number; to: number; step: number; minor: number } {
  const span = Math.max(hi - lo, 1e-9);
  const steps = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 50000];
  const step = steps.find((s) => span / s <= most) ?? 100000;
  const minor = step / (String(step).replace(/0|\./g, "") === "2" ? 4 : 5);
  const round = (v: number) => Math.round(v * 1e6) / 1e6;
  return { from: round(Math.floor(lo / step) * step), to: round(Math.ceil(hi / step) * step), step, minor: round(minor) };
}

/** The values from `from` to `to` in steps of `step`, without rounding drift. */
export function stepsAlong(from: number, to: number, step: number): number[] {
  const out: number[] = [];
  for (let i = 0; from + i * step <= to + step / 1000; i++) out.push(Math.round((from + i * step) * 1e6) / 1e6);
  return out;
}

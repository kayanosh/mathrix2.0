/**
 * Reading a line graph out of a chart block.
 *
 * Lessons on line graphs were being written with `"chartType": "line"`, a kind
 * the page had no drawing for, so pupils were asked "How many pages did Maya
 * read on Wednesday?" with no graph to read it from.
 *
 * The lessons already saved give their data as `labels` plus a `series` of
 * values, often written as maths ("$20$"), with the scale under `yAxisScale`
 * and the point being read under `highlightPoints` or `highlight`. All of
 * those are read here, along with the plainer shapes a chart may use.
 */

export interface LinePoint {
  label: string;
  value: number;
}

export interface LineChartData {
  points: LinePoint[];
  /** The bottom and top of the vertical scale, and the numbers written on it. */
  yMin: number;
  yMax: number;
  ticks: number[];
  /** Indexes of the points the lesson is reading. */
  highlighted: number[];
  xLabel: string;
  yLabel: string;
}

/** A number written any way a lesson writes one: 20, "20", "$20$", "1,250", "25 pages". */
export function numberIn(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const found = value.replace(/,(?=\d{3}\b)/g, "").match(/-?\d+(?:\.\d+)?/);
  return found ? Number(found[0]) : null;
}

const plainLabel = (value: unknown) => String(value ?? "").replace(/\$/g, "").trim();
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** A step that gives a readable scale: 1, 2, 5, 10, 20, 25, 50 … with at most about eight numbers. */
function niceStep(span: number): number {
  if (span <= 0) return 1;
  const rough = span / 6;
  const power = 10 ** Math.floor(Math.log10(rough));
  const unit = rough / power;
  const nice = unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 2.5 ? 2.5 : unit <= 5 ? 5 : 10;
  return nice * power;
}

type Loose = Record<string, unknown>;

/** The graph in a chart block, or null when it holds fewer than two points to join. */
export function lineChartData(block: Loose): LineChartData | null {
  let points: LinePoint[] = [];

  const series = Array.isArray(block.series) ? (block.series[0] as Loose | undefined) : undefined;
  const labels = Array.isArray(block.labels) ? block.labels : [];
  const data = series && Array.isArray(series.data) ? series.data : [];
  if (labels.length && data.length) {
    points = labels.map((label, i) => ({ label: plainLabel(label), value: numberIn(data[i]) })).filter((p): p is LinePoint => p.value !== null);
  }
  // A list of points, each with its own label and value.
  for (const key of ["points", "bars", "data"]) {
    if (points.length >= 2) break;
    const list = Array.isArray(block[key]) ? (block[key] as Loose[]) : [];
    points = list
      .map((p) => ({ label: plainLabel(p?.label ?? p?.x ?? p?.name), value: numberIn(p?.value ?? p?.y) }))
      .filter((p): p is LinePoint => p.value !== null && p.label !== "");
  }
  if (points.length < 2) return null;

  const values = points.map((p) => p.value);
  const scale = (block.yAxisScale ?? block.yScale ?? {}) as Loose;
  const range = Array.isArray(block.yRange) ? block.yRange : [];
  const askedMin = numberIn(scale.min) ?? numberIn(range[0]);
  const askedMax = numberIn(scale.max) ?? numberIn(range[1]);
  const askedStep = numberIn(scale.step) ?? numberIn(scale.interval);

  // A scale starts at zero unless the data or the lesson says otherwise.
  let yMin = Math.min(askedMin ?? 0, ...values);
  let yMax = Math.max(askedMax ?? 0, ...values);
  if (yMax === yMin) yMax = yMin + 1;
  let step = askedStep && askedStep > 0 ? askedStep : niceStep(yMax - yMin);
  // A step that would crowd the axis is widened; the lesson's own is kept when it fits.
  while ((yMax - yMin) / step > 12) step *= 2;
  yMin = Math.floor(yMin / step) * step;
  yMax = Math.ceil(yMax / step) * step;
  const ticks: number[] = [];
  for (let v = yMin; v <= yMax + step / 1000; v += step) ticks.push(Math.round(v * 1000) / 1000);

  const wanted: Loose[] = [
    ...(Array.isArray(block.highlightPoints) ? (block.highlightPoints as Loose[]) : []),
    ...(block.highlight && typeof block.highlight === "object" ? [block.highlight as Loose] : []),
  ];
  const highlighted = [
    ...new Set(
      wanted
        .map((h) => {
          const label = plainLabel(h?.label ?? h?.xLabel ?? h?.x);
          const byLabel = label ? points.findIndex((p) => same(p.label, label)) : -1;
          if (byLabel >= 0) return byLabel;
          const value = numberIn(h?.value ?? h?.y);
          return value === null ? -1 : points.findIndex((p) => p.value === value);
        })
        .filter((i) => i >= 0),
    ),
  ];

  return {
    points,
    yMin,
    yMax,
    ticks,
    highlighted,
    xLabel: plainLabel(block.xAxisLabel ?? block.xLabel),
    yLabel: plainLabel(block.yAxisLabel ?? block.yLabel),
  };
}

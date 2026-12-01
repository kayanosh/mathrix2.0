/**
 * @jest-environment node
 *
 * Lessons on line graphs showed no graph, and one showed a place-value chart
 * for the number 20 in its place. These pin both repairs.
 */
import { lineChartData, numberIn } from "@/lib/line-chart";
import { hasMisplacedPlaceValueChart, parsePlaceValueChart } from "@/lib/methods/place-value-chart";

// The chart block of a lesson as it is saved today, written by the model.
const saved = {
  type: "chart",
  chartType: "line",
  title: "Pages Maya Read",
  labels: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
  series: [{ name: "Pages read", data: ["$10$", "$15$", "$20$", "$15$", "$25$"] }],
  xAxisLabel: "Day",
  yAxisLabel: "Pages read",
  yAxisScale: { max: "$25$", min: "$0$", step: "$5$" },
  highlightPoints: [{ label: "Wednesday", value: "$20$" }],
};

describe("reading a line graph out of a saved lesson", () => {
  const chart = lineChartData(saved)!;

  it("gets every point, with values written as maths read as numbers", () => {
    expect(chart.points).toEqual([
      { label: "Monday", value: 10 },
      { label: "Tuesday", value: 15 },
      { label: "Wednesday", value: 20 },
      { label: "Thursday", value: 15 },
      { label: "Friday", value: 25 },
    ]);
  });

  it("uses the lesson's own scale, so the point lines up with a number a pupil can read", () => {
    expect(chart.yMin).toBe(0);
    expect(chart.yMax).toBe(25);
    expect(chart.ticks).toEqual([0, 5, 10, 15, 20, 25]);
    expect(chart.ticks).toContain(chart.points[2].value);
  });

  it("knows which point the lesson is reading", () => {
    expect(chart.highlighted).toEqual([2]);
  });

  it("carries the axis labels", () => {
    expect(chart.xLabel).toBe("Day");
    expect(chart.yLabel).toBe("Pages read");
  });

  it("reads the other shape saved lessons use for the point and the scale", () => {
    const other = lineChartData({
      ...saved,
      series: [{ data: ["$10$", "$20$", "$15$", "$30$", "$25$"] }],
      highlightPoints: undefined,
      highlight: { value: "$30$", xLabel: "Thursday" },
      yAxisScale: { max: "$40$", min: "$0$", interval: "$10$" },
    })!;
    expect(other.highlighted).toEqual([3]);
    expect(other.ticks).toEqual([0, 10, 20, 30, 40]);
  });

  it("makes a sensible scale when the lesson gives none", () => {
    const bare = lineChartData({ labels: ["Week 1", "Week 2", "Week 3", "Week 4"], series: [{ data: [2, 5, 5, 8] }] })!;
    expect(bare.yMin).toBe(0);
    expect(bare.yMax).toBeGreaterThanOrEqual(8);
    expect(bare.ticks.length).toBeLessThanOrEqual(13);
    expect(bare.ticks.every((t) => Number.isInteger(t))).toBe(true);
  });

  it("stretches a scale that stops short of the data, and thins one that would crowd the axis", () => {
    const short = lineChartData({ ...saved, yAxisScale: { min: 0, max: 20, step: 5 } })!;
    expect(short.yMax).toBe(25);
    const crowded = lineChartData({ labels: ["a", "b"], series: [{ data: [0, 100] }], yAxisScale: { min: 0, max: 100, step: 1 } })!;
    expect(crowded.ticks.length).toBeLessThanOrEqual(13);
  });

  it("reads points given one by one", () => {
    const listed = lineChartData({ points: [{ x: "9 am", y: 12 }, { x: "10 am", y: "14°C" }, { x: "11 am", y: 17 }] })!;
    expect(listed.points.map((p) => p.value)).toEqual([12, 14, 17]);
  });

  it("draws nothing rather than a line through one point or none", () => {
    expect(lineChartData({ labels: ["Monday"], series: [{ data: [10] }] })).toBeNull();
    expect(lineChartData({})).toBeNull();
    expect(lineChartData({ labels: ["a", "b"], series: [{ data: ["none", "?"] }] })).toBeNull();
  });

  it("reads a number however it is written", () => {
    expect(numberIn("$1,250$")).toBe(1250);
    expect(numberIn("25 pages")).toBe(25);
    expect(numberIn("-3.5")).toBe(-3.5);
    expect(numberIn("lots")).toBeNull();
  });
});

describe("the place-value chart is only for questions that ask for one", () => {
  it("is not triggered by 'shows', 'write' or 'represent' near a number", () => {
    expect(parsePlaceValueChart("A line graph shows the number of pages Maya read each day. She read 20 pages on Wednesday.")).toBeNull();
    expect(parsePlaceValueChart("Write 0.37 as a fraction.")).toBeNull();
    expect(parsePlaceValueChart("The pie chart shows 40 pupils. Write 25% of 40.")).toBeNull();
    expect(parsePlaceValueChart("Find the factor pairs of 36 and show them.")).toBeNull();
  });

  it("still answers a question that asks for the chart, or for the value of a digit", () => {
    expect(parsePlaceValueChart("Show 47,382 in a place value chart.")).toEqual({ value: 47382 });
    expect(parsePlaceValueChart("Use the place-value grid to write 5,204.")).toEqual({ value: 5204 });
    expect(parsePlaceValueChart("What is the value of the 7 in 57,892?")).toEqual({ digit: 7, value: 57892 });
    expect(parsePlaceValueChart("Place value of each digit in 362,514")).toEqual({ value: 362514 });
  });
});

describe("a saved lesson with a place-value chart it has no use for", () => {
  const chart = { type: "table", caption: "Place-value chart for 20" };
  const lineGraph = { question: "A line graph shows the number of pages Maya read each day. How many pages did she read on Wednesday?", whiteboard: { blocks: [chart, { type: "chart" }] } };

  it("is spotted, so it can be written again", () => {
    expect(hasMisplacedPlaceValueChart(lineGraph, "Statistics Read and interpret line graphs")).toBe(true);
    expect(hasMisplacedPlaceValueChart({ question: "Write $0.37$ as a fraction.", whiteboard: { blocks: [{ type: "table", caption: "Place-value chart for 37" }] } }, "Decimals Decimals as fractions")).toBe(true);
  });

  it("is left alone when the lesson is about place value", () => {
    const pv = { question: "What is the value of the 6 in 362,514?", whiteboard: { blocks: [{ type: "table", caption: "Place-value chart for 362514" }] } };
    expect(hasMisplacedPlaceValueChart(pv, "Place Value Place value of each digit")).toBe(false);
    expect(hasMisplacedPlaceValueChart({ question: "Write 40,206 in words.", whiteboard: { blocks: [{ type: "table", caption: "Place-value chart for 40206" }] } }, "Place Value Numbers to 100,000")).toBe(false);
  });

  it("is not claimed of a lesson with no such chart, or with a table of its own", () => {
    expect(hasMisplacedPlaceValueChart({ question: lineGraph.question, whiteboard: { blocks: [{ type: "table", caption: "Pages read each day" }] } }, "Statistics")).toBe(false);
    expect(hasMisplacedPlaceValueChart({ question: lineGraph.question }, "Statistics")).toBe(false);
    expect(hasMisplacedPlaceValueChart(null, "Statistics")).toBe(false);
  });
});

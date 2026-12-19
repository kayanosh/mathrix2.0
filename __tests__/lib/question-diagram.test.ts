/**
 * @jest-environment node
 */
import { barScale, niceAxis, stepsAlong } from "@/components/whiteboard/blocks/question-mode";
import { describeDiagram, diagramProblems, evaluatePlot, fitDiagramToQuestion, markPointsOnSides, plotMatchesEquation, readDiagram, repairDiagram, wantsDiagram } from "@/lib/question-diagram";

const triangle = (sides: Array<[string, string, string]>, angles: Array<{ vertex: string; label: string; right?: boolean }> = []) =>
  readDiagram({
    type: "labeled_shape",
    shape: "triangle",
    vertices: [{ label: "A" }, { label: "B" }, { label: "C" }],
    sides: sides.map(([from, to, label]) => ({ from, to, label })),
    angles: angles.map((a) => ({ vertex: a.vertex, degrees: Number(a.label.replace("°", "")) || 0, label: a.label, isRightAngle: a.right })),
  })!;

describe("reading a diagram", () => {
  it("keeps a picture the site can draw, and drops one it cannot", () => {
    expect(readDiagram({ type: "labeled_shape", shape: "triangle", vertices: [{ label: "A" }] })?.type).toBe("labeled_shape");
    expect(readDiagram({ type: "labeled_shape", shape: "dodecahedron" })).toBeNull();
    expect(readDiagram({ type: "coordinate_graph", xRange: [5, -5], yRange: [0, 10], plots: [{ fn: "x" }] })).toBeNull();
    expect(readDiagram({ type: "hologram" })).toBeNull();
    expect(readDiagram("a triangle")).toBeNull();
  });

  it("takes a graph's points written either way, as the graph draws them", () => {
    const g = readDiagram({ type: "coordinate_graph", xRange: [-5, 5], yRange: [-5, 5], plots: [], points: [{ x: 1, y: 2, label: "A" }, { point: { x: -1, y: 0 } }] });
    expect(g?.type === "coordinate_graph" && g.points).toEqual([
      { point: { x: 1, y: 2 }, label: "A" },
      { point: { x: -1, y: 0 }, label: "" },
    ]);
  });
});

describe("a shape must be able to exist", () => {
  it("passes a 3-4-5 right-angled triangle", () => {
    const d = triangle([["A", "B", "3 cm"], ["B", "C", "4 cm"], ["C", "A", "x"]], [{ vertex: "B", label: "90°", right: true }]);
    expect(diagramProblems("The diagram shows a right-angled triangle. Work out x.", "5 cm", d)).toEqual([]);
  });

  it("catches sides that do not fit Pythagoras, or a hypotenuse that is not the longest side", () => {
    const d = triangle([["A", "B", "3 cm"], ["B", "C", "4 cm"], ["C", "A", "6 cm"]], [{ vertex: "B", label: "90°", right: true }]);
    expect(diagramProblems("Work out the area.", "6 cm²", d).join()).toMatch(/Pythagoras/);
    const flipped = triangle([["A", "B", "13 cm"], ["B", "C", "5 cm"], ["C", "A", "12 cm"]], [{ vertex: "B", label: "90°", right: true }]);
    expect(diagramProblems("Work out the area.", "30 cm²", flipped).join()).toMatch(/longest side/);
  });

  it("catches sides that cannot make a triangle, and angles that do not make 180°", () => {
    expect(diagramProblems("Work out the perimeter.", "8 cm", triangle([["A", "B", "1 cm"], ["B", "C", "2 cm"], ["C", "A", "5 cm"]])).join()).toMatch(/cannot make a triangle/);
    const angles = triangle([], [{ vertex: "A", label: "60°" }, { vertex: "B", label: "60°" }, { vertex: "C", label: "70°" }]);
    expect(diagramProblems("Is this triangle possible?", "no", angles).join()).toMatch(/180/);
  });

  it("catches an L-shape whose cut-out does not fit", () => {
    const d = readDiagram({ type: "labeled_shape", shape: "rectilinear", rectilinear: { width: 6, height: 8, notchWidth: 7, notchHeight: 3 } })!;
    expect(diagramProblems("Work out the area.", "27", d).join()).toMatch(/cut-out/);
  });
});

describe("the picture agrees with the question", () => {
  it("catches a side the question gives one length and the diagram another", () => {
    const d = triangle([["A", "B", "5 cm"], ["B", "C", "x"]]);
    expect(diagramProblems("In triangle ABC, $AB = 7$ cm. Work out x.", "4", d).join()).toMatch(/AB is 7/);
    expect(diagramProblems("In triangle ABC, $AB = 5$ cm. Work out x.", "4", d)).toEqual([]);
  });

  it("catches a diagram that shows the answer", () => {
    const d = triangle([["A", "B", "3 cm"], ["B", "C", "4 cm"], ["C", "A", "5 cm"]], [{ vertex: "B", label: "90°", right: true }]);
    expect(diagramProblems("Work out the length of AC.", "5 cm", d)).toContain("the diagram shows the answer");
    // A length the question itself gives is not the answer being shown.
    expect(diagramProblems("AC is 5 cm. Work out the area.", "6 cm²", d)).toEqual([]);
  });
});

describe("a graph is the line it says it is", () => {
  it("draws its JavaScript the way the graph does", () => {
    expect(evaluatePlot("2*x + 1", 3)).toBe(7);
    expect(evaluatePlot("x^2 - 4", 3)).toBe(5);
    expect(Number.isNaN(evaluatePlot("alert(1)", 3))).toBe(true);
    // As Mr Mathrix writes them: Math. names, a guard near an asymptote, sec, cosec, cot, ln, e.
    expect(evaluatePlot("x <= 2*Math.PI && Math.abs(Math.cos(x)) >= 0.2 ? 1/Math.cos(x) : NaN", 1)).toBeCloseTo(1 / Math.cos(1));
    expect(evaluatePlot("Math.sin(x) + Math.PI", 0)).toBeCloseTo(Math.PI);
    expect(evaluatePlot("sec(x)", 1)).toBeCloseTo(1 / Math.cos(1));
    expect(evaluatePlot("cosec(x) + cot(x)", 1)).toBeCloseTo(1 / Math.sin(1) + Math.cos(1) / Math.sin(1));
    expect(evaluatePlot("ln(x)", Math.E)).toBeCloseTo(1);
    expect(evaluatePlot("2*e**x", 0)).toBeCloseTo(2);
    expect(Number.isNaN(evaluatePlot("x > 0 ? alert(1) : NaN", 3))).toBe(true);
  });

  it("matches the written equation to the line drawn", () => {
    expect(plotMatchesEquation({ equation: "y = 2x + 1", fn: "2*x + 1" }, [-5, 5])).toBe(true);
    expect(plotMatchesEquation({ equation: "y = 2x + 1", fn: "2*x - 1" }, [-5, 5])).toBe(false);
    expect(plotMatchesEquation({ equation: "y = \\frac{1}{2}x - 3", fn: "0.5*x - 3" }, [-5, 5])).toBe(true);
    expect(plotMatchesEquation({ equation: "y = x^2 - 4", fn: "x**2 - 4" }, [-5, 5])).toBe(true);
  });

  it("catches a graph that does not draw the question's line, or a point off the grid", () => {
    const g = readDiagram({ type: "coordinate_graph", xRange: [-5, 5], yRange: [-5, 10], plots: [{ equation: "y = 2x + 1", fn: "2*x + 1" }], points: [{ x: 9, y: 1, label: "P" }] })!;
    const problems = diagramProblems("The graph of $y = 3x - 2$ is drawn. Work out the gradient.", "3", g).join();
    expect(problems).toMatch(/3x - 2 is not drawn/);
    expect(problems).toMatch(/off the grid/);
  });
});

describe("other pictures", () => {
  it("catches a probability tree whose branches do not add to 1", () => {
    const tree = readDiagram({
      type: "probability_tree",
      rootLabel: "First",
      branches: [
        { event: "Red", probability: "0.6", probabilityValue: 0.6 },
        { event: "Blue", probability: "0.3", probabilityValue: 0.3 },
      ],
    })!;
    expect(diagramProblems("Work out P(red).", "0.6", tree).join()).toMatch(/add to 1/);
  });

  it("catches a box plot out of order", () => {
    const chart = readDiagram({ type: "chart", chartType: "box_plot", boxPlot: { min: 5, q1: 3, median: 8, q3: 12, max: 20 } })!;
    expect(diagramProblems("Work out the IQR.", "9", chart).join()).toMatch(/not in order/);
  });

  it("reads a line across a rectangle as its diagonal, not its height", () => {
    const rect = (diag: string) =>
      readDiagram({
        type: "labeled_shape",
        shape: "rectangle",
        vertices: [{ label: "A" }, { label: "B" }, { label: "C" }, { label: "D" }],
        sides: [
          { from: "A", to: "B", label: "12 cm" },
          { from: "B", to: "C", label: "5 cm" },
          { from: "A", to: "C", label: diag },
        ],
      })!;
    expect(describeDiagram(rect("x"))).toMatch(/diagonal AC is x/);
    expect(describeDiagram(rect("x"))).not.toMatch(/height/i);
    expect(diagramProblems("Find the diagonal.", "13 cm", rect("x"))).toEqual([]);
    expect(diagramProblems("Find the width.", "5 cm", rect("14 cm")).join()).toMatch(/does not fit/);
  });

  it("names how angles on parallel lines are related, and checks them", () => {
    const lines = (top: string, bottom: string, a = "68°", b = "x") =>
      readDiagram({
        type: "labeled_shape",
        shape: "parallel_lines",
        parallel: { angles: [{ at: "top", corner: top, label: a }, { at: "bottom", corner: bottom, label: b }] },
      })!;
    expect(describeDiagram(lines("below-right", "above-right"))).toMatch(/co-interior, so add to 180°/);
    expect(describeDiagram(lines("below-right", "above-left"))).toMatch(/alternate, so equal/);
    expect(describeDiagram(lines("above-left", "above-left"))).toMatch(/corresponding, so equal/);
    expect(diagramProblems("Work out x.", "112°", lines("below-right", "above-right"))).toEqual([]);
    expect(diagramProblems("Show the lines are parallel.", "yes", lines("below-right", "above-right", "68°", "68°")).join()).toMatch(/cannot both be right/);
    expect(diagramProblems("Show the lines are parallel.", "yes", lines("below-right", "above-left", "68°", "68°"))).toEqual([]);
  });

  it("places the second angle on parallel lines from the relation named", () => {
    const placed = (relation: string, corner = "below-right") =>
      (readDiagram({ type: "labeled_shape", shape: "parallel_lines", parallel: { relation, angles: [{ at: "top", corner, label: "70°" }, { label: "x" }] } }) as { parallel: { angles: { at: string; corner: string }[] } }).parallel.angles;
    expect(placed("co-interior")[1]).toEqual({ at: "bottom", corner: "above-right", label: "x" });
    expect(placed("alternate")[1]).toEqual({ at: "bottom", corner: "above-left", label: "x" });
    expect(placed("corresponding")[1]).toEqual({ at: "bottom", corner: "below-right", label: "x" });
    expect(placed("vertically opposite")[1]).toEqual({ at: "top", corner: "above-left", label: "x" });
    expect(placed("on a straight line")[1]).toEqual({ at: "top", corner: "below-left", label: "x" });
    // An alternate angle is between the lines, wherever the first was put.
    expect(placed("alternate", "above-right")).toEqual([
      { at: "top", corner: "below-right", label: "70°" },
      { at: "bottom", corner: "above-left", label: "x" },
    ]);
  });

  it("moves a right angle the writer put at the wrong corner", () => {
    const d = triangle([["A", "B", "13 cm"], ["B", "C", "5 cm"], ["A", "C", "x"]], [{ vertex: "B", label: "90°", right: true }]);
    const fixed = repairDiagram("The diagram shows a right-angled triangle. Work out AC.", "12 cm", d) as { angles?: { vertex: string }[] };
    expect(fixed.angles?.[0].vertex).toBe("C");
    // Already right, or said in words, or the answer fits nowhere: left alone.
    expect(repairDiagram("Work out AC.", "13.9 cm", d)).toBe(d);
    expect(repairDiagram("Angle ABC is 90°. Work out AC.", "12 cm", d)).toBe(d);
    expect(repairDiagram("Work out AC.", "7 cm", d)).toBe(d);
  });

  it("describes a histogram by what a pupil reads off it", () => {
    const h = readDiagram({ type: "chart", chartType: "histogram", classIntervals: [{ from: 0, to: 10, frequency: 20 }, { from: 10, to: 30, frequency: 60 }] })!;
    expect(describeDiagram(h)).toMatch(/0 to 10, frequency density 2; 10 to 30, frequency density 3/);
    expect(describeDiagram(h)).not.toMatch(/frequency": ?60|frequency 60/);
    const overlapping = readDiagram({ type: "chart", chartType: "histogram", classIntervals: [{ from: 0, to: 10, frequency: 5 }, { from: 5, to: 20, frequency: 6 }] })!;
    expect(diagramProblems("Work out the frequency.", "6", overlapping).join()).toMatch(/overlap/);
  });

  it("does not draw circle theorems it cannot draw", () => {
    const theorem = readDiagram({ type: "labeled_shape", shape: "circle", vertices: [{ label: "A" }, { label: "B" }, { label: "O" }], angles: [{ vertex: "O", label: "124°" }] })!;
    expect(diagramProblems("Find x.", "28°", theorem).join()).toMatch(/points and chords/);
  });

  it("gives an empty number line when the pupil must draw on it", () => {
    const line = (markers: unknown[]) => readDiagram({ type: "number_line", range: [0, 12], tickInterval: 1, markers, shading: [] })!;
    const ask = "Write an inequality for w. Show it on the number line.";
    expect(diagramProblems(ask, "4 < w ≤ 9", line([{ value: 4, style: "open" }])).join()).toMatch(/already shows/);
    expect(diagramProblems(ask, "4 < w ≤ 9", line([]))).toEqual([]);
    expect(describeDiagram(line([]))).toMatch(/nothing marked on it/);
  });

  it("tells the checker a chart's axes, with their units", () => {
    const h = readDiagram({ type: "chart", chartType: "histogram", xLabel: "Time (minutes)", classIntervals: [{ from: 0, to: 10, frequency: 20 }] })!;
    expect(describeDiagram(h)).toMatch(/across is labelled "Time \(minutes\)"/);
    const box = readDiagram({ type: "chart", chartType: "box_plot", boxPlot: { min: 2, q1: 5, median: 8, q3: 12, max: 20 } })!;
    expect(describeDiagram(box)).toMatch(/values not printed/);
  });

  it("draws a line written in t against x, and does not refuse long axes", () => {
    const g = readDiagram({ type: "coordinate_graph", xRange: [0, 6], yRange: [0, 5000], plots: [{ equation: "r = 12 - t^2/4", fn: "12 - t**2/4" }] }) as { plots: { fn: string }[] };
    expect(g.plots[0].fn).toBe("12 - x**2/4");
    expect(diagramProblems("Read the graph.", "3", g as never).join()).not.toMatch(/too long|cannot be drawn/);
  });

  it("does not draw a whole circle for a semicircle", () => {
    const circle = readDiagram({ type: "labeled_shape", shape: "circle", circle: { radius: "4 cm", showRadius: true } })!;
    expect(diagramProblems("A semicircle has radius 4 cm. Work out its area.", "8π", circle).join()).toMatch(/part of a circle/);
    expect(diagramProblems("A circle has radius 4 cm. Work out its area.", "16π", circle)).toEqual([]);
  });

  it("catches a pie chart that prints the angle the question asks for", () => {
    const pie = readDiagram({ type: "chart", chartType: "pie", slices: [{ label: "Apples", value: 120 }, { label: "Pears", value: 240 }] })!;
    expect(diagramProblems("Work out the angle for apples.", "120°", pie).join()).toMatch(/shows the answer/);
    expect(diagramProblems("60 pupils were asked. The angle for apples is 120°. How many chose apples?", "20", pie)).toEqual([]);
  });

  it("describes a picture in words for the checker", () => {
    const d = triangle([["A", "B", "3 cm"], ["B", "C", "4 cm"]], [{ vertex: "B", label: "90°", right: true }]);
    expect(describeDiagram(d)).toMatch(/AB labelled "3 cm"/);
    expect(describeDiagram(d)).toMatch(/right angle/);
  });
});

describe("which topics have pictures", () => {
  it("knows a shape or graph topic from one that is not", () => {
    expect(wantsDiagram("Area and perimeter")).toBe(true);
    expect(wantsDiagram("Pythagoras' theorem")).toBe(true);
    expect(wantsDiagram("Straight-line graphs")).toBe(true);
    expect(wantsDiagram("Venn diagrams")).toBe(true);
    expect(wantsDiagram("Expanding brackets")).toBe(false);
    expect(wantsDiagram("Prime factors")).toBe(false);
  });
});

describe("a question bar chart's scale", () => {
  it("lands on every bar so each can be read exactly", () => {
    expect(barScale([3, 5, 2, 4])).toEqual({ max: 5, step: 1, labelEvery: 1 });
    expect(barScale([12, 18, 10])).toEqual({ max: 18, step: 2, labelEvery: 1 });
    expect(barScale([14, 20, 17, 11])).toEqual({ max: 20, step: 1, labelEvery: 2 });
    expect(barScale([150, 300, 250])).toEqual({ max: 300, step: 50, labelEvery: 1 });
  });

  it("goes up in 1s to 30 when only 1s land on every bar", () => {
    expect(barScale([24, 18, 15])).toEqual({ max: 24, step: 1, labelEvery: 2 });
  });

  it("gives up on values no readable scale lands on", () => {
    expect(barScale([3.7, 12.1])).toBeNull();
    expect(barScale([0, 0])).toBeNull();
  });
});

describe("a scale on graph paper", () => {
  it("labels a readable step, with finer lines between", () => {
    expect(niceAxis(2, 20, 12)).toEqual({ from: 2, to: 20, step: 2, minor: 0.5 });
    expect(niceAxis(20, 80, 10)).toEqual({ from: 20, to: 80, step: 10, minor: 2 });
    expect(niceAxis(0, 80, 10)).toEqual({ from: 0, to: 80, step: 10, minor: 2 });
    expect(stepsAlong(0, 1, 0.2)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
  });

  it("puts the finer lines on every value a pupil reads off", () => {
    // A median of 25 fell between the lines at 24 and 26.
    expect(niceAxis(0, 70, 8, [10, 20, 25, 45, 60]).minor).toBe(5);
    expect(niceAxis(0, 60, 8, [12, 18, 25, 34, 50]).minor).toBe(1);
    expect(niceAxis(0, 80, 10, [10, 22, 40]).minor).toBe(2);
  });
});

describe("a question's pie chart prints what the question needs", () => {
  const pie = { type: "chart" as const, chartType: "pie" as const, slices: [{ label: "Apples", value: 5 }, { label: "Bananas", value: 7 }, { label: "Oranges", value: 8 }] };
  it("the counts, when it asks for an angle", () => {
    expect(fitDiagramToQuestion("A class has 20 pupils. Work out the angle for apples.", pie)).toMatchObject({ sliceValues: "count" });
  });
  it("nothing more, when the question already gives the counts", () => {
    expect(fitDiagramToQuestion("5 chose apples, 7 bananas and 8 oranges. Work out the angle for apples.", pie)).not.toHaveProperty("sliceValues");
  });
  it("the angles, when it asks how many", () => {
    expect(fitDiagramToQuestion("20 pupils were asked. How many chose apples?", pie)).toMatchObject({ sliceValues: "angle" });
  });
  it("a pie of angles is left as it was", () => {
    const angles = { ...pie, slices: [{ label: "A", value: 90 }, { label: "B", value: 270 }] };
    expect(fitDiagramToQuestion("Work out the angle for A.", angles)).not.toHaveProperty("sliceValues");
  });
});

describe("a cuboid's lengths written with units", () => {
  const cuboid = (dimensions: string[]) => ({ type: "labeled_shape" as const, shape: "cuboid" as const, dimensions: dimensions as unknown as [number, number, number] });
  it("are read as lengths, so the ones the question gives are drawn", () => {
    expect(fitDiagramToQuestion("A solid cuboid measuring $4$ cm by $5$ cm by $10$ cm has a mass of 1600 g.", cuboid(["4 cm", "5 cm", "10 cm"]))).not.toHaveProperty("dimensionsShown");
  });
  it("are all drawn when the question gives none and points at the picture", () => {
    expect(fitDiagramToQuestion("The diagram shows a cuboid. Its mass is 480 g. Work out its density.", cuboid(["4 cm", "3 cm", "5 cm"]))).not.toHaveProperty("dimensionsShown");
  });
  it("are all hidden when the question neither gives nor needs them", () => {
    expect(fitDiagramToQuestion("Two similar cuboids have a volume ratio of 8:125. Find the length scale factor.", cuboid(["2 cm", "3 cm", "4 cm"]))).toMatchObject({ dimensionsShown: [false, false, false] });
  });
});

describe("a Venn diagram's worked-out regions", () => {
  const venn = { type: "venn_diagram" as const, sets: [{ label: "Swimming" }, { label: "Cycling" }], universalTotal: 80,
    regions: [{ region: "A_only", value: "30" }, { region: "A_and_B", value: "18" }, { region: "B_only", value: "24" }, { region: "neither", value: "8" }] };
  it("are left empty when the words give the set sizes and the overlap", () => {
    const fitted = fitDiagramToQuestion("80 members: 48 swim, 42 cycle and 18 do both. Find P(cycle but not swim).", venn) as typeof venn;
    expect(fitted.regions.map((r) => r.value)).toEqual(["", "18", "", ""]);
  });
  it("are kept when the diagram is where the numbers are given", () => {
    expect(fitDiagramToQuestion("The Venn diagram shows the members of a club. Find P(cycle but not swim).", venn)).toEqual(venn);
  });
});

describe("an isosceles triangle and a cuboid's letter edge", () => {
  const iso = { type: "labeled_shape" as const, shape: "triangle" as const, vertices: [{ label: "A" }, { label: "B" }, { label: "C" }],
    sides: [{ from: "A", to: "B", label: "equal" }, { from: "A", to: "C", label: "equal" }], angles: [{ vertex: "A", label: "40°", degrees: 40 }] };
  it("marks equal sides with ticks and draws the true angles, printing only the one given", () => {
    const fitted = fitDiagramToQuestion("An isosceles triangle has AB = AC and angle A = 40°. Find angle B.", iso) as typeof iso;
    expect(fitted.sides.map((s) => [s.label, (s as { parallelMarks?: number }).parallelMarks])).toEqual([["", 1], ["", 1]]);
    expect(fitted.angles.map((a) => [a.vertex, a.label, a.degrees])).toEqual([["A", "40°", 40], ["B", "", 70], ["C", "", 70]]);
  });
  it("shows the edge to find, a letter, even where the lengths not in the words are hidden", () => {
    const cuboid = { type: "labeled_shape" as const, shape: "cuboid" as const, dimensions: [10, 6, "h"] as unknown as [number, number, number], dimensionsShown: [true, true, false] as [boolean, boolean, boolean] };
    expect(fitDiagramToQuestion("Its volume is 360 cm³, its length 10 cm and its width 6 cm. Work out its height, h.", cuboid)).not.toHaveProperty("dimensionsShown", [true, true, false]);
  });
});

describe("a triangle's height described to the checker", () => {
  it("is a dashed perpendicular from its corner, not the side it names", () => {
    const tri = readDiagram({ type: "labeled_shape", shape: "triangle", vertices: [{ label: "A" }, { label: "B" }, { label: "C" }],
      sides: [{ from: "A", to: "B", label: "13 cm" }, { from: "B", to: "C", label: "8 cm" }, { from: "A", to: "B", label: "h (height)" }] })!;
    expect(describeDiagram(tri)).toMatch(/dashed perpendicular height from A to the opposite side, labelled "h"/);
  });
});

describe("a frequency tree", () => {
  const tree = (cold: string) => ({
    type: "probability_tree" as const, frequencies: true, rootLabel: "20 people", rootCount: "20",
    branches: [{ event: "Hot", probability: "12", probabilityValue: 12 }, { event: "Cold", probability: cold, probabilityValue: 0 }],
  });
  it("may leave a box empty for the pupil", () => {
    expect(diagramProblems("How many choose cold?", "8", tree(""))).toEqual([]);
  });
  it("must have counts that add up", () => {
    expect(diagramProblems("How many choose cold?", "8", tree("9"))).toEqual(["the counts in the first split do not add up to 20"]);
  });
});

describe("a graph described to the checker", () => {
  it("names its axes, so the checker knows the units", () => {
    const graph = readDiagram({
      type: "coordinate_graph",
      xRange: [0, 5],
      yRange: [0, 10],
      plots: [{ equation: "v = 2t", fn: "2*x" }],
      xLabel: "Time (s)",
      yLabel: "Velocity (m/s)",
    })!;
    expect(describeDiagram(graph)).toMatch(/labelled "Time \(s\)" and the axis up the side is labelled "Velocity \(m\/s\)"/);
  });
});

describe("pictures the grade 1–7 sheets needed", () => {
  it("joins a journey's points with straight lines, and tells the checker so", () => {
    const journey = readDiagram({
      type: "coordinate_graph",
      xRange: [0, 5],
      yRange: [0, 30],
      points: [{ x: 0, y: 0 }, { x: 2, y: 20 }, { x: 3, y: 20 }, { x: 5, y: 0 }],
      joined: true,
      xLabel: "Time (hours)",
      yLabel: "Distance (km)",
    }) as { segments?: unknown[] };
    expect(journey.segments).toEqual([
      { from: { x: 0, y: 0 }, to: { x: 2, y: 20 } },
      { from: { x: 2, y: 20 }, to: { x: 3, y: 20 } },
      { from: { x: 3, y: 20 }, to: { x: 5, y: 0 } },
    ]);
    expect(describeDiagram(journey as never)).toMatch(/joined in order by straight lines/);
    // Loose points stay loose.
    const scatter = readDiagram({ type: "coordinate_graph", xRange: [0, 5], yRange: [0, 5], points: [{ x: 1, y: 2 }, { x: 3, y: 4 }] }) as { segments?: unknown[] };
    expect(scatter.segments).toBeUndefined();
  });

  it("says a cuboid's sizes, so the checker can work out its volume", () => {
    const cuboid = readDiagram({ type: "labeled_shape", shape: "cuboid", dimensions: ["5 cm", "3 cm", "2 cm"] })!;
    expect(describeDiagram(cuboid)).toMatch(/5 cm long, 3 cm wide and 2 cm high/);
  });

  it("labels a marked diameter as a diameter, even when the writer called it the radius", () => {
    const circle = readDiagram({ type: "labeled_shape", shape: "circle", circle: { radius: "10 cm", showDiameter: true } })!;
    expect(describeDiagram(circle)).toMatch(/diameter is 10 cm/);
    expect(describeDiagram(circle)).not.toMatch(/radius/);
    const radius = readDiagram({ type: "labeled_shape", shape: "circle", circle: { radius: "4 cm", showRadius: true } })!;
    expect(describeDiagram(radius)).toMatch(/radius is 4 cm/);
  });

  it("tells the checker how parallel-line angles relate without saying it is written on the picture", () => {
    const lines = readDiagram({
      type: "labeled_shape",
      shape: "parallel_lines",
      parallel: { angles: [{ at: "top", corner: "below-right", label: "68°" }, { at: "bottom", corner: "above-left", label: "x" }] },
    })!;
    expect(describeDiagram(lines)).toMatch(/Not written on the picture, but true of where the angles are drawn/);
  });
});


describe("points part-way along a side", () => {
  const triangle = { type: "labeled_shape" as const, shape: "triangle" as const, vertices: [{ label: "O" }, { label: "A" }, { label: "B" }] };

  it("puts P and Q where the vectors say, and draws PQ", () => {
    const question =
      "The diagram shows triangle $OAB$. The vectors $\\overrightarrow{OA}=\\mathbf{a}$ and $\\overrightarrow{OB}=\\mathbf{b}$, where $\\mathbf{a}$ and $\\mathbf{b}$ are not parallel. Point $P$ lies on $OA$ and point $Q$ lies on $OB$, with $\\overrightarrow{OP}=\\frac{1}{3}\\mathbf{a}$ and $\\overrightarrow{OQ}=\\frac{1}{3}\\mathbf{b}$. Find $\\overrightarrow{PQ}$ in terms of $\\mathbf{a}$ and $\\mathbf{b}$.";
    const d = markPointsOnSides(question, triangle);
    expect(d.type === "labeled_shape" && d.pointsOnSides).toEqual([
      { label: "P", from: "O", to: "A", t: 1 / 3 },
      { label: "Q", from: "O", to: "B", t: 1 / 3 },
    ]);
    expect(d.type === "labeled_shape" && d.joins).toEqual([{ from: "P", to: "Q" }]);
  });

  it("finds the side from the words when the vectors are not written as arrows", () => {
    const question =
      "A triangular garden has corners $O$, $A$ and $B$. The vectors from $O$ to $A$ and from $O$ to $B$ are $\\mathbf{a}$ and $\\mathbf{b}$. A path joins points $P$ and $Q$, where $P$ lies on $OA$ and $\\overrightarrow{OP}=\\frac{2}{5}\\mathbf{a}$, and $Q$ lies on $OB$ and $\\overrightarrow{OQ}=\\frac{2}{5}\\mathbf{b}$. Find $k$ such that $\\overrightarrow{PQ}=k\\overrightarrow{AB}$.";
    const d = markPointsOnSides(question, triangle);
    expect(d.type === "labeled_shape" && d.pointsOnSides?.map((p) => `${p.label}:${p.from}${p.to}:${p.t}`)).toEqual(["P:OA:0.4", "Q:OB:0.4"]);
  });

  it("finds the side from 'P on OA', and from a fraction of a side's arrow", () => {
    const fence = markPointsOnSides("A straight fence joins $P$ on $OA$ to $Q$ on $OB$, with $\\overrightarrow{OP}=\\frac{3}{7}\\mathbf{a}$ and $\\overrightarrow{OQ}=\\frac{3}{7}\\mathbf{b}$.", triangle);
    expect(fence.type === "labeled_shape" && fence.pointsOnSides?.map((p) => `${p.label}:${p.from}${p.to}`)).toEqual(["P:OA", "Q:OB"]);
    const arrow = markPointsOnSides("$\\overrightarrow{AM}=\\frac{1}{2}\\overrightarrow{AB}$. Find $\\overrightarrow{OM}$.", triangle);
    expect(arrow.type === "labeled_shape" && arrow.pointsOnSides).toEqual([{ label: "M", from: "A", to: "B", t: 0.5 }]);
  });

  const parallelogram = { type: "labeled_shape" as const, shape: "parallelogram" as const, vertices: [{ label: "O" }, { label: "A" }, { label: "C" }, { label: "B" }] };

  it("reads a midpoint and a ratio, and draws a diagonal with a point on it", () => {
    const d = markPointsOnSides(
      "Parallelogram $OACB$ has $\\overrightarrow{OA}=\\mathbf{a}$ and $\\overrightarrow{OB}=\\mathbf{b}$. $M$ is the midpoint of $AB$. Find $k$ such that $\\overrightarrow{OM}=k\\overrightarrow{OC}$.",
      parallelogram,
    );
    expect(d.type === "labeled_shape" && d.pointsOnSides).toEqual([{ label: "M", from: "A", to: "B", t: 0.5 }]);
    expect(d.type === "labeled_shape" && d.joins).toEqual([{ from: "A", to: "B" }, { from: "M", to: "O" }]);

    const ratio = markPointsOnSides("$P$ lies on $AB$ with $AP : PB = 1 : 3$. Find $\\overrightarrow{OP}$.", triangle);
    expect(ratio.type === "labeled_shape" && ratio.pointsOnSides).toEqual([{ label: "P", from: "A", to: "B", t: 0.25 }]);
    expect(ratio.type === "labeled_shape" && ratio.joins).toEqual([{ from: "P", to: "O" }]);
    const divides = markPointsOnSides("$X$ divides $OB$ in the ratio $2 : 3$.", triangle);
    expect(divides.type === "labeled_shape" && divides.pointsOnSides).toEqual([{ label: "X", from: "O", to: "B", t: 0.4 }]);
  });

  it("reads a point on a named diagonal, and adds to the points a saved picture already has", () => {
    const question =
      "$P$ lies on $OA$ with $\\overrightarrow{OP}=\\frac{1}{3}\\mathbf{a}$. $X$ lies on diagonal $AB$ with $AX:XB=2:3$. Find $k$ such that $\\overrightarrow{PX}=k\\overrightarrow{PC}$.";
    const saved = { ...parallelogram, pointsOnSides: [{ label: "P", from: "O", to: "A", t: 1 / 3 }], joins: [{ from: "P", to: "C" }] };
    const d = markPointsOnSides(question, saved);
    expect(d.type === "labeled_shape" && d.pointsOnSides?.map((p) => `${p.label}:${p.from}${p.to}:${p.t}`)).toEqual(["P:OA:" + 1 / 3, "X:AB:0.4"]);
    expect(d.type === "labeled_shape" && d.joins).toEqual([{ from: "P", to: "C" }, { from: "A", to: "B" }, { from: "P", to: "X" }]);
    expect(markPointsOnSides(question, d)).toBe(d);
    const midpoint = markPointsOnSides("$M$ is the midpoint of diagonal $AB$.", parallelogram);
    expect(midpoint.type === "labeled_shape" && midpoint.pointsOnSides).toEqual([{ label: "M", from: "A", to: "B", t: 0.5 }]);
  });

  it("leaves a picture alone when a point is past the end of its line", () => {
    expect(markPointsOnSides("$P$ lies on $OA$ extended, $\\overrightarrow{OP}=\\frac{3}{2}\\mathbf{a}$, $\\overrightarrow{OA}=\\mathbf{a}$", triangle)).toBe(triangle);
    expect(markPointsOnSides("Find $\\overrightarrow{AB}$.", triangle)).toBe(triangle);
    expect(markPointsOnSides("$P$ lies on $AB$ with $AP : PB = 0 : 3$.", triangle)).toBe(triangle);
  });

  it("is added when a new sheet's picture is repaired", () => {
    const d = repairDiagram("$\\overrightarrow{OA}=\\mathbf{a}$. $P$ lies on $OA$ with $\\overrightarrow{OP}=\\frac{3}{4}\\mathbf{a}$.", "$x$", triangle);
    expect(d.type === "labeled_shape" && d.pointsOnSides).toEqual([{ label: "P", from: "O", to: "A", t: 0.75 }]);
  });
});

describe("a picture put right by its question", () => {
  const parallel = (angles: { at: "top" | "bottom"; corner: "above-left" | "above-right" | "below-left" | "below-right"; label: string }[]) =>
    ({ type: "labeled_shape" as const, shape: "parallel_lines" as const, parallel: { angles } });
  const sizes = (d: ReturnType<typeof fitDiagramToQuestion>) => (d.type === "labeled_shape" ? d.parallel?.angles.map((a) => a.size) : null);

  it("draws angles written as algebra their true size, not their first number", () => {
    const crossing = fitDiagramToQuestion(
      "Two straight lines cross. One of the angles is $3x°$. The angle next to it is $(x + 40)°$. Find $x$.",
      parallel([{ at: "top", corner: "below-right", label: "$3x°$" }, { at: "top", corner: "below-left", label: "$(x + 40)°$" }]),
    );
    expect(sizes(crossing)).toEqual([105, 75]);
    const alternate = fitDiagramToQuestion(
      "The diagram shows two parallel lines. Find $x$.",
      parallel([{ at: "top", corner: "below-right", label: "$(5x - 8)°$" }, { at: "bottom", corner: "above-left", label: "$(3x + 26)°$" }]),
    );
    expect(sizes(alternate)).toEqual([77, 77]);
    const coInterior = fitDiagramToQuestion("Two parallel lines. Find $x$.", parallel([{ at: "top", corner: "below-right", label: "74°" }, { at: "bottom", corner: "above-right", label: "x" }]));
    expect(sizes(coInterior)).toEqual([74, 106]);
  });

  it("draws two lines that cross as one line crossed by another, but keeps parallel lines parallel", () => {
    const cross = fitDiagramToQuestion("Two straight lines cross. One angle is $112°$. Find $x$.", parallel([{ at: "top", corner: "below-right", label: "112°" }, { at: "top", corner: "above-left", label: "x" }]));
    expect(cross.type === "labeled_shape" && cross.parallel?.crossing).toBe(true);
    const kept = fitDiagramToQuestion("The diagram shows two parallel lines. Find $x$.", parallel([{ at: "top", corner: "below-right", label: "65°" }, { at: "top", corner: "below-left", label: "x" }]));
    expect(kept.type === "labeled_shape" && kept.parallel?.crossing).toBeFalsy();
  });

  it("sizes a triangle's angles written as algebra so they add to 180°", () => {
    const d = fitDiagramToQuestion("The angles in a triangle are $(x + 20)°$, $2x°$ and $40°$. Find $x$.", {
      type: "labeled_shape", shape: "triangle", vertices: [{ label: "A" }, { label: "B" }, { label: "C" }],
      angles: [{ vertex: "A", label: "$(x + 20)°$", degrees: 0 }, { vertex: "B", label: "$2x°$", degrees: 0 }, { vertex: "C", label: "40°", degrees: 40 }],
    });
    expect(d.type === "labeled_shape" && d.angles?.map((a) => a.degrees)).toEqual([60, 80, 40]);
  });

  it("labels only the cuboid edges the question gives a length for", () => {
    const cuboid = (dimensions: [number, number, number]) => ({ type: "labeled_shape" as const, shape: "cuboid" as const, dimensions });
    const shown = (q: string, dims: [number, number, number]) => {
      const d = fitDiagramToQuestion(q, cuboid(dims));
      return d.type === "labeled_shape" ? d.dimensionsShown ?? "all" : null;
    };
    expect(shown("The smaller cuboid has a volume of $343\\text{ cm}^3$. Work out the volume of the larger.", [3, 4, 5])).toEqual([false, false, false]);
    expect(shown("A model at a scale of $1:20$ has volume $0.015\\text{ m}^3$.", [1, 2, 3])).toEqual([false, false, false]);
    expect(shown("A cuboid has length $3$ cm and width $4$ cm.", [3, 4, 5])).toEqual([true, true, false]);
    expect(shown("A cuboid is $6$ cm by $8$ cm by $3$ cm.", [6, 8, 3])).toBe("all");
  });

  it("labels a circle with its diameter when the question gives the diameter", () => {
    const d = fitDiagramToQuestion("A cylinder has diameter $10\\text{ cm}$ and height $8\\text{ cm}$.", { type: "labeled_shape", shape: "circle", circle: { radius: "5 cm", showRadius: true } });
    expect(d.type === "labeled_shape" && d.circle).toEqual({ radius: undefined, showRadius: false, diameter: "10 cm", showDiameter: true });
    const radius = { type: "labeled_shape" as const, shape: "circle" as const, circle: { radius: "5 cm", showRadius: true } };
    expect(fitDiagramToQuestion("A circle has radius $5$ cm. Find its diameter.", radius)).toBe(radius);
  });
});

describe("labels that are algebra", () => {
  it("are not read as a size from their first number", () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { isAlgebraLabel, labelLength, parallelLinesLayout } = require("@/lib/shape-geometry");
    for (const label of ["3x°", "$(x + 40)°$", "(5x − 8)°", "2y cm"]) expect([isAlgebraLabel(label), labelLength(label)]).toEqual([true, null]);
    for (const [label, n] of [["65°", 65], ["12m", 12], ["5 cm", 5], ["AB = 5 cm", 5], ["2.4 litres", 2.4]] as const) expect(labelLength(label)).toBe(n);
    // "3x°" no longer leans the crossing line at 3°: with nothing to go on it keeps its usual lean.
    expect(parallelLinesLayout({ angles: [{ at: "top", corner: "below-right", label: "$3x°$" }] }).lean).toBe(60);
    expect(parallelLinesLayout({ angles: [{ at: "top", corner: "below-right", label: "$3x°$", size: 105 }] }).lean).toBe(75);
    expect(parallelLinesLayout({ crossing: true, angles: [] }).lines).toHaveLength(1);
  });
});

describe("a tangent's point of contact, placed from its coordinates", () => {
  const circle = (at: number) => ({ type: "circle_theorem" as const, centre: "O", points: [{ label: "A", at }], lines: [["O", "A"]] as [string, string][], tangents: [{ at: "A", ends: ["T", "S"] as [string, string] }], angles: [] });
  const at = (d: ReturnType<typeof fitDiagramToQuestion>) => (d.type === "circle_theorem" ? d.points[0].at : null);

  it("puts (5, 12) at the top right, not mirrored to the top left", () => {
    expect(at(fitDiagramToQuestion("A circle has equation $x^2+y^2=169$. Find the equation of the tangent at $(5,12)$.", circle(337)))).toBe(22.6);
    expect(at(fitDiagramToQuestion("A circle has equation $x^2+y^2=100$. Find the equation of the tangent at the point $(8,-6)$.", circle(143)))).toBe(126.9);
    expect(at(fitDiagramToQuestion("A circle is centred at the origin and passes through $(4,3)$.", circle(307)))).toBe(53.1);
    expect(at(fitDiagramToQuestion("A flower bed is centred at the origin and has radius $13$ metres. A border touches it at $(5,12)$.", circle(337)))).toBe(22.6);
  });

  it("reads the point from the tangent ax + by = r², and leaves alone a point it cannot place", () => {
    expect(at(fitDiagramToQuestion("A circle has equation $x^2+y^2=65$. The tangent at $P$ is $4x+7y=65$. Find $P$.", circle(310)))).toBe(29.7);
    const unknown = circle(143);
    expect(fitDiagramToQuestion("A circle has equation $x^2+y^2=25$. The point $P$ has coordinates $(3,k)$, where $k<0$.", unknown)).toBe(unknown);
    // A point not on the circle is not the point of contact.
    const off = circle(40);
    expect(fitDiagramToQuestion("A circle has equation $x^2+y^2=25$. The line passes through $(1,1)$.", off)).toBe(off);
  });
});

describe("gridlines that pass through a graph's corners", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { gridStep, niceStep } = require("@/lib/shape-geometry");
  it("grids a journey so its corners can be read", () => {
    expect(gridStep(0, 24, 6, [0, 6, 6, 18])).toBe(6);
    expect(gridStep(0, 20, 6, [0, 8, 8, 20])).toBe(4);
    expect(gridStep(0, 150, 6, [0, 60, 60, 150])).toBe(30);
  });
  it("keeps the usual round step when it already fits, or when there are no corners", () => {
    expect(gridStep(0, 40, 6, [0, 10, 25, 40])).toBe(5);
    expect(gridStep(-5, 5, 6, [])).toBe(niceStep(10, 6));
    expect(gridStep(0, 12, 6, [0, 7.3])).toBe(niceStep(12, 6));
  });
});

describe("Venn diagram regions named by the sets' own labels", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { vennRegionKey } = require("@/lib/shape-geometry");
  it("places regions of sets C and D where the drawing puts the first and second sets", () => {
    expect(vennRegionKey("C_only", ["C", "D"])).toBe("A_only");
    expect(vennRegionKey("C_and_D", ["C", "D"])).toBe("A_and_B");
    expect(vennRegionKey("D_only", ["C", "D"])).toBe("B_only");
    expect(vennRegionKey("neither", ["C", "D"])).toBe("neither");
  });
  it("reads 'only' pairs and leaves the usual names alone", () => {
    expect(vennRegionKey("A_and_B_only", ["A", "B", "C"])).toBe("A_and_B");
    expect(vennRegionKey("B_and_C_only", ["A", "B", "C"])).toBe("B_and_C");
    expect(vennRegionKey("A_and_B_and_C", ["A", "B", "C"])).toBe("A_and_B_and_C");
    expect(vennRegionKey("C_only", ["A", "B", "C"])).toBe("C_only");
    expect(vennRegionKey("F_and_S", ["F", "S"])).toBe("A_and_B");
  });
});

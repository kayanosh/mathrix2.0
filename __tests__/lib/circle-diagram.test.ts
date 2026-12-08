import { angleTargets, circleProblems, circleSpots, describeCircle, drawnAngle, fitCircle, readCircleDiagram, type CircleTheoremBlock } from "@/lib/circle-diagram";
import { describeDiagram, diagramProblems, readDiagram } from "@/lib/question-diagram";

const circle = (raw: Record<string, unknown>) => readCircleDiagram({ type: "circle_theorem", ...raw })!;

// A at 200°, B at 320° and C at 80°: angle AOB is 120°, so angle ACB is 60°.
const centreAndCircumference = (labelAtC = "x", labelAtO = "120°") =>
  circle({
    centre: "O",
    points: [
      { label: "A", at: 200 },
      { label: "B", at: 320 },
      { label: "C", at: 80 },
    ],
    angles: [
      { at: "O", from: "A", to: "B", label: labelAtO },
      { at: "C", from: "A", to: "B", label: labelAtC },
    ],
  });

const deg = (value: number) => ({ value, inDegrees: true });
const angle = (d: CircleTheoremBlock, i: number) => drawnAngle(circleSpots(d), d.angles[i])!;

describe("reading a circle theorem picture", () => {
  it("needs a point on the circle, and draws the arms of every marked angle", () => {
    expect(readCircleDiagram({ points: [] })).toBeNull();
    expect(readCircleDiagram({ points: [{ label: "A", at: 10 }] })?.points).toHaveLength(1);
    const d = centreAndCircumference();
    expect(d.lines).toEqual(expect.arrayContaining([["O", "A"], ["O", "B"], ["C", "A"], ["C", "B"]]));
  });

  it("puts a diameter's far end opposite", () => {
    const d = circle({ centre: "O", points: [{ label: "A", at: 30 }, { label: "B", at: 200 }, { label: "C", at: 120 }], diameters: [["A", "B"]] });
    expect(d.points.find((p) => p.label === "B")!.at).toBe(210);
    expect(describeCircle(d)).toMatch(/AB \(a diameter, through the centre\)/);
  });
});

describe("measuring what is drawn", () => {
  it("measures angles at the centre and at the circumference", () => {
    const d = centreAndCircumference();
    expect(angle(d, 0)).toBeCloseTo(120, 5);
    expect(angle(d, 1)).toBeCloseTo(60, 5);
  });

  it("puts two tangents' meeting point where they cross", () => {
    const d = circle({
      centre: "O",
      points: [{ label: "A", at: 0 }, { label: "B", at: 120 }],
      tangents: [{ at: "A", meet: "P" }, { at: "B", meet: "P" }],
      angles: [{ at: "P", from: "A", to: "B", label: "x" }],
    });
    const P = circleSpots(d).get("P")!;
    expect(Math.hypot(P.x, P.y)).toBeCloseTo(2, 5);
    expect(angle(d, 0)).toBeCloseTo(60, 5);
    expect(describeCircle(d)).toMatch(/tangents at A and B meet at P/);
  });

  it("says which side of the radius each end of a tangent is", () => {
    const d = circle({ centre: "O", points: [{ label: "A", at: 180 }, { label: "B", at: 90 }, { label: "C", at: 300 }], tangents: [{ at: "A", ends: ["T", "S"] }] });
    // At the bottom, clockwise is to the left: T is on C's side.
    expect(describeCircle(d)).toMatch(/T is on the same side as C; S is on the same side as B/);
  });
});

describe("checking the picture against the question", () => {
  it("accepts a picture that looks like its numbers", () => {
    expect(circleProblems("Find x.", deg(60), centreAndCircumference())).toEqual([]);
  });

  it("refuses an angle drawn far from its label", () => {
    expect(circleProblems("Find x.", deg(60), centreAndCircumference("x", "90°")).join()).toMatch(/labelled 90° but drawn as 120°/);
  });

  it("refuses a picture whose angle to find is far from the answer", () => {
    expect(circleProblems("Find x.", deg(90), centreAndCircumference()).join()).toMatch(/drawn as 60° but the answer is 90°/);
  });

  it("refuses a picture missing the question's tangent or a given angle", () => {
    const d = centreAndCircumference("?", "104°");
    expect(circleProblems("The tangent at A makes 38° with AB. Find angle ACB.", deg(52), d).join()).toMatch(/tangent is not drawn.*38° the question gives is not on the picture/);
    expect(circleProblems("Angle AOB is $104^\\circ$. Find angle ACB.", deg(52), fitCircle(d, deg(52)))).toEqual([]);
  });

  it("spreads points the angles leave free", () => {
    const crowded = circle({
      points: [{ label: "A", at: 300 }, { label: "B", at: 60 }, { label: "C", at: 175 }, { label: "D", at: 185 }],
      angles: [{ at: "C", from: "A", to: "B", label: "60°" }, { at: "D", from: "A", to: "B", label: "?" }],
    });
    const spread = fitCircle(crowded, deg(60));
    const [c, dd] = ["C", "D"].map((l) => spread.points.find((p) => p.label === l)!.at);
    expect(Math.abs(c - dd)).toBeGreaterThan(25);
    expect(angle(spread, 0)).toBeCloseTo(60, 0);
  });

  it("refuses names that are not on the picture, and points on top of each other", () => {
    const d = circle({ points: [{ label: "A", at: 10 }, { label: "B", at: 12 }], lines: [["A", "Q"]], angles: [] });
    const problems = circleProblems("Find x.", null, d).join();
    expect(problems).toMatch(/on top of each other/);
    expect(problems).toMatch(/Q is not on the picture/);
  });

  it("fits roughly placed points to the numbers", () => {
    // A cyclic quadrilateral drawn as a square, with angle A = 72°: x at C must be 108°.
    const square = circle({
      points: [{ label: "A", at: 0 }, { label: "B", at: 90 }, { label: "C", at: 180 }, { label: "D", at: 270 }],
      lines: [["A", "B"], ["B", "C"], ["C", "D"], ["D", "A"]],
      angles: [{ at: "A", from: "D", to: "B", label: "72°" }, { at: "C", from: "B", to: "D", label: "x" }],
    });
    expect(circleProblems("Find x.", deg(108), square).join()).toMatch(/labelled 72° but drawn as 90°/);
    const fitted = fitCircle(square, deg(108));
    expect(angle(fitted, 0)).toBeCloseTo(72, 0);
    expect(angle(fitted, 1)).toBeCloseTo(108, 0);
    expect(circleProblems("Find x.", deg(108), fitted)).toEqual([]);
    expect([...fitted.points].sort((a, b) => a.at - b.at).map((p) => p.label).join("")).toMatch(/ABCD|BCDA|CDAB|DABC/);
  });

  it("works out angles written with the letter the answer gives", () => {
    const d = circle({ points: [{ label: "A", at: 0 }, { label: "B", at: 90 }, { label: "C", at: 180 }, { label: "D", at: 270 }], angles: [{ at: "B", from: "A", to: "C", label: "3x°" }, { at: "D", from: "A", to: "C", label: "2x + 20°" }] });
    expect(angleTargets(d, { value: 32, inDegrees: false })).toEqual([96, 84]);
    // An answer in degrees is the angle to find, not x.
    expect(angleTargets(d, { value: 96, inDegrees: true })).toEqual([null, null]);
  });

  it("takes \"?\" as the angle to find", () => {
    const d = centreAndCircumference("?", "104°");
    expect(angleTargets(d, deg(52))).toEqual([104, 52]);
    expect(circleProblems("Find x.", deg(52), fitCircle(d, deg(52)))).toEqual([]);
  });

  it("draws a tangent and its radius from one point", () => {
    const d = circle({ centre: "O", points: [{ label: "A", at: 0 }], lines: [["O", "A"]], tangents: [{ at: "A", ends: ["T", "S"] }], angles: [{ at: "A", from: "O", to: "T", label: "x" }] });
    expect(angle(d, 0)).toBeCloseTo(90, 5);
    expect(circleProblems("Find x.", deg(90), d)).toEqual([]);
  });

  it("goes through the question checks, and says the answer is shown", () => {
    const d = readDiagram({ type: "circle_theorem", centre: "O", points: [{ label: "A", at: 200 }, { label: "B", at: 320 }, { label: "C", at: 80 }], angles: [{ at: "C", from: "A", to: "B", label: "60°" }] })!;
    expect(d.type).toBe("circle_theorem");
    expect(diagramProblems("Work out angle ACB.", "60°", d).join()).toMatch(/shows the answer/);
    expect(describeDiagram(d)).toMatch(/in order going clockwise: C, A, B/);
    // Angles in the same segment: the given 56° is not the answer shown, since x marks what to find.
    const segment = readDiagram({ type: "circle_theorem", points: [{ label: "A", at: 0 }, { label: "B", at: 112 }, { label: "C", at: 220 }, { label: "D", at: 260 }], angles: [{ at: "C", from: "A", to: "B", label: "56°" }, { at: "D", from: "A", to: "B", label: "x" }] })!;
    expect(diagramProblems("Work out x.", "56°", segment)).toEqual([]);
  });

  it("sends points and chords on a plain circle to the circle theorem picture", () => {
    const plain = readDiagram({ type: "labeled_shape", shape: "circle", vertices: [{ label: "A" }, { label: "B" }, { label: "O" }], angles: [{ vertex: "O", label: "124°" }] })!;
    expect(diagramProblems("Find x.", "28°", plain).join()).toMatch(/circle theorem picture/);
  });
});

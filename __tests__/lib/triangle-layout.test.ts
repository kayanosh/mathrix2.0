/**
 * Where a triangle's corners go. Given two sides and an angle, or less, the
 * triangle used to be drawn equilateral: a 120° angle looked like 60°, and
 * sides of 5 cm and 7 cm looked the same length.
 */
import { computeTriangleFromData, polygonFromData } from "@/lib/triangle-layout";
import { fitDiagramToQuestion } from "@/lib/question-diagram";

type Pt = { x: number; y: number };
const angleAt = (pts: Pt[], i: number) => {
  const [a, b, c] = [pts[i], pts[(i + 1) % 3], pts[(i + 2) % 3]];
  const d = Math.abs(Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(c.y - a.y, c.x - a.x)) * (180 / Math.PI);
  return d > 180 ? 360 - d : d;
};
const length = (p: Pt, q: Pt) => Math.hypot(p.x - q.x, p.y - q.y);
const labels = ["P", "Q", "R"];

describe("a triangle drawn from what its picture gives", () => {
  it("two sides and the angle between them: the angle its true size, the sides to scale", () => {
    const pts = computeTriangleFromData([{ vertex: "P", label: "120°", degrees: 120 }], [{ from: "P", to: "Q", label: "5 cm" }, { from: "P", to: "R", label: "7 cm" }], labels, 0, 0, 100)!;
    expect(angleAt(pts, 0)).toBeCloseTo(120, 1);
    expect(length(pts[0], pts[2]) / length(pts[0], pts[1])).toBeCloseTo(7 / 5, 2);
  });

  it("two sides and an angle opposite one of them: by the sine rule", () => {
    // Angle P = 50°, QR = 12 (opposite P), PR = 9: Q = 35.07°.
    const pts = computeTriangleFromData([{ vertex: "P", label: "50°", degrees: 50 }], [{ from: "Q", to: "R", label: "12 cm" }, { from: "P", to: "R", label: "9 cm" }], labels, 0, 0, 100)!;
    expect(angleAt(pts, 0)).toBeCloseTo(50, 1);
    expect(angleAt(pts, 1)).toBeCloseTo(35.07, 1);
  });

  it("one angle and nothing else: that angle its true size", () => {
    const pts = computeTriangleFromData([{ vertex: "Q", label: "30°", degrees: 30 }], [], labels, 0, 0, 100)!;
    expect(angleAt(pts, 1)).toBeCloseTo(30, 1);
  });

  it("two sides that meet and no angle: the sides to scale, not equal", () => {
    const pts = computeTriangleFromData([], [{ from: "P", to: "Q", label: "5 cm" }, { from: "P", to: "R", label: "7 cm" }], labels, 0, 0, 100)!;
    expect(length(pts[0], pts[2]) / length(pts[0], pts[1])).toBeCloseTo(7 / 5, 2);
  });

  it("nothing to go on: left to the caller (an equilateral triangle)", () => {
    expect(computeTriangleFromData([], [], labels, 0, 0, 100)).toBeNull();
  });
});

describe("a polygon drawn from what its picture gives", () => {
  // The interior angle at corner i of a closed polygon, whichever way round it is drawn.
  const interior = (pts: Pt[]) => {
    const n = pts.length;
    const raw = pts.map((a, i) => {
      const p = pts[(i - 1 + n) % n];
      const c = pts[(i + 1) % n];
      const d = ((Math.atan2(p.y - a.y, p.x - a.x) - Math.atan2(c.y - a.y, c.x - a.x)) * 180) / Math.PI;
      return ((d % 360) + 360) % 360;
    });
    const sum = raw.reduce((s, x) => s + x, 0);
    return Math.abs(sum - (n - 2) * 180) < 1 ? raw : raw.map((x) => 360 - x);
  };
  const corners = ["A", "B", "C", "D"];

  it("draws each given angle its true size, the one not given from the angle sum", () => {
    const pts = polygonFromData([{ vertex: "A", label: "85°", degrees: 85 }, { vertex: "B", label: "110°", degrees: 110 }, { vertex: "C", label: "95°", degrees: 95 }], [], corners, 0, 0, 100)!;
    interior(pts).forEach((a, i) => expect(a).toBeCloseTo([85, 110, 95, 70][i], 1));
  });

  it("keeps a labelled side to scale", () => {
    const pts = polygonFromData([{ vertex: "A", label: "90°", degrees: 90 }, { vertex: "B", label: "90°", degrees: 90 }, { vertex: "C", label: "120°", degrees: 120 }],
      [{ from: "A", to: "B", label: "10 cm" }, { from: "B", to: "C", label: "4 cm" }], corners, 0, 0, 100)!;
    expect(length(pts[0], pts[1]) / length(pts[1], pts[2])).toBeCloseTo(10 / 4, 2);
  });

  it("leaves a polygon with no angles given regular (null)", () => {
    expect(polygonFromData([], [], ["A", "B", "C", "D", "E"], 0, 0, 100)).toBeNull();
  });

  it("sizes the angles from their labels, solving a letter from the angle sum", () => {
    const quad = { type: "labeled_shape" as const, shape: "polygon" as const, vertices: corners.map((label) => ({ label })),
      angles: [{ vertex: "A", label: "85°" }, { vertex: "B", label: "110°" }, { vertex: "C", label: "95°" }, { vertex: "D", label: "x" }] };
    const fitted = fitDiagramToQuestion("The diagram shows an irregular quadrilateral. Work out x.", quad as never) as unknown as { angles: { degrees: number; label: string }[] };
    expect(fitted.angles.map((a) => [a.label, a.degrees])).toEqual([["85°", 85], ["110°", 110], ["95°", 95], ["x", 70]]);
  });
});

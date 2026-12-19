/**
 * Where a triangle's corners go. Given two sides and an angle, or less, the
 * triangle used to be drawn equilateral: a 120° angle looked like 60°, and
 * sides of 5 cm and 7 cm looked the same length.
 */
import { computeTriangleFromData } from "@/lib/triangle-layout";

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

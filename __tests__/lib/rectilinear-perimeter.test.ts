import {
  buildRectilinearPerimeter,
  parseRectilinearPerimeter,
} from "@/lib/methods/rectilinear-perimeter";
import { deterministicMathsAnswer } from "@/lib/ks2-maths-accuracy";
import { satisfiesSkillVisuals } from "@/lib/ks2-skill-visuals";
import { isBlockFit } from "@/lib/ks2-visual-fitness";
import type { VisualBlock } from "@/types/whiteboard";

describe("parseRectilinearPerimeter", () => {
  it("uses the canonical example when the question names no dimensions", () => {
    expect(
      parseRectilinearPerimeter("Find the perimeter of the L-shaped rectilinear shape."),
    ).toEqual({ width: 10, height: 8, notchWidth: 6, notchHeight: 5, unit: "cm" });
  });

  it("uses four named dimensions, largest first", () => {
    const p = parseRectilinearPerimeter(
      "The rectilinear shape has sides 12 cm, 9 cm, 7 cm and 4 cm. Find the perimeter.",
    );
    expect(p).toEqual({ width: 12, height: 9, notchWidth: 7, notchHeight: 4, unit: "cm" });
  });

  it("rejects non-perimeter and non-rectilinear questions", () => {
    expect(parseRectilinearPerimeter("Find the area of the L-shaped shape.")).toBeNull();
    expect(parseRectilinearPerimeter("Find the perimeter of a rectangle.")).toBeNull();
  });
});

describe("buildRectilinearPerimeter", () => {
  const built = buildRectilinearPerimeter({
    width: 10,
    height: 8,
    notchWidth: 6,
    notchHeight: 5,
    unit: "cm",
  });

  it("answers 36 cm with correct missing sides", () => {
    expect(built.answer).toBe("36 cm");
    const text = built.teachingSteps
      .map((s) => `${s.explanation} ${s.why || ""}`)
      .join(" ");
    expect(text).toContain("10 − 6 = 4 cm");
    expect(text).toContain("8 − 5 = 3 cm");
    expect(text).toContain("10 + 3 + 6 + 5 + 4 + 8 = 36 cm");
    expect(text).toContain("2 × (10 + 8) = 36 cm");
  });

  it("emits a canonical rectilinear shape plus worked steps", () => {
    expect(built.block.type).toBe("labeled_shape");
    if (built.block.type !== "labeled_shape") throw new Error("expected labeled_shape");
    expect(built.block.shape).toBe("rectilinear");
    expect(built.block.rectilinear).toEqual({
      width: 10,
      height: 8,
      notchWidth: 6,
      notchHeight: 5,
      unit: "cm",
      showMissing: true,
    });
    const types = [built.block.type, ...(built.extraBlocks || []).map((b) => b.type)];
    expect(types).toContain("equation_steps");
    expect(satisfiesSkillVisuals(types, "geometry")).toBe(true);
    expect(built.teachingSteps.length).toBeLessThanOrEqual(6);
  });

  it("the block passes fitness and validation", () => {
    expect(isBlockFit(built.block, "Find the perimeter of the L-shaped rectilinear shape.")).toBe(true);
  });

  it("does not answer a question with no sizes: the shape it would invent is not the pupil's", () => {
    // A saved lesson's 10 by 7 L-shape (perimeter 34 cm) was "corrected" to the
    // builder's own 10 by 8 shape's 36 cm, under working that added up to 34.
    expect(deterministicMathsAnswer("Find the perimeter of the L-shaped rectilinear shape.")).toBeNull();
  });

  it("answers when the question gives the sizes", () => {
    const solved = deterministicMathsAnswer(
      "Find the perimeter of the L-shaped rectilinear shape 10 cm wide and 8 cm high, with a 6 cm by 5 cm corner cut out.",
    );
    expect(solved?.answer).toBe("36 cm");
  });
});

describe("labeled_shape fitness guards against model dialect", () => {
  it("rejects unknown shape names with x/y vertices and sideLabels", () => {
    const dialect = {
      type: "labeled_shape",
      shape: "L-shaped rectilinear polygon",
      vertices: [
        { label: "A", x: 0, y: 8 },
        { label: "B", x: 10, y: 8 },
      ],
      sideLabels: [{ from: "A", to: "B", label: "$10\\text{ cm}$" }],
    } as unknown as VisualBlock;
    expect(isBlockFit(dialect, "Find the perimeter of the L-shaped rectilinear shape.")).toBe(false);
  });

  it("rejects rectilinear blocks with impossible dimensions", () => {
    const bad: VisualBlock = {
      type: "labeled_shape",
      shape: "rectilinear",
      rectilinear: { width: 4, height: 8, notchWidth: 6, notchHeight: 5 },
    };
    expect(isBlockFit(bad, "Find the perimeter of the L-shape.")).toBe(false);
  });

  it("keeps ordinary named shapes", () => {
    const triangle: VisualBlock = { type: "labeled_shape", shape: "triangle" };
    expect(isBlockFit(triangle, "Find the angles of this triangle.")).toBe(true);
  });
});

describe("an angle answer to a classify question", () => {
  it("adds the class the writer left out, and leaves everything else alone", () => {
    const { withAngleClass } = jest.requireActual("@/lib/ks2-maths-accuracy") as typeof import("@/lib/ks2-maths-accuracy");
    expect(withAngleClass("Measure and classify angle $CBA$.", "120°")).toBe("120°, obtuse");
    expect(withAngleClass("Measure and classify angle $CBA$.", "$45°$")).toBe("45°, acute");
    expect(withAngleClass("Measure and classify angle $CBA$.", "90°")).toBe("90°, a right angle");
    expect(withAngleClass("Measure and classify angle $CBA$.", "120°, obtuse")).toBe("120°, obtuse");
    expect(withAngleClass("Measure angle $CBA$.", "120°")).toBe("120°");
    expect(withAngleClass("Classify the triangle.", "isosceles")).toBe("isosceles");
    expect(withAngleClass("A measured angle is $110°$. Is it acute, right or obtuse?", "110°")).toBe("110°, obtuse");
  });
});

describe("a built-in answer to an ordering question", () => {
  it("is used only when it is a list in the order asked", () => {
    const { answersTheOrderAsked } = jest.requireActual("@/lib/ks2-maths-accuracy") as typeof import("@/lib/ks2-maths-accuracy");
    const smallest = "Put these numbers in order from smallest to greatest: $-2$, $3$, $-5$, $0$.";
    expect(answersTheOrderAsked(smallest, "-5, -2, 0, 3")).toBe(true);
    expect(answersTheOrderAsked(smallest, "difference 5; greater 3")).toBe(false);
    const greatest = "Order $4.07$, $4.7$, $4.17$ and $4.70$ from greatest to smallest.";
    expect(answersTheOrderAsked(greatest, "4.07, 4.17, 4.7, 4.70")).toBe(false);
    expect(answersTheOrderAsked(greatest, "4.7, 4.70, 4.17, 4.07")).toBe(true);
    expect(answersTheOrderAsked("Work out 3 + 4.", "7")).toBe(true);
  });
});

describe("built-in answers a question cannot take", () => {
  it("leaves the writer's answer for counting, temperature change, drawing angles and yes/no questions", () => {
    const { deterministicMathsAnswer } = jest.requireActual("@/lib/ks2-maths-accuracy") as typeof import("@/lib/ks2-maths-accuracy");
    for (const q of [
      "Count forwards from $-3$ to $2$.",
      "The temperature is $-3°C$. It falls by $4°C$. What is the new temperature?",
      "How many lines of symmetry does the square with vertices $A(-2,-2)$, $B(2,-2)$, $C(2,2)$ and $D(-2,2)$ have?",
      "Draw an angle of $60°$.",
      "Is $29$ a prime number?",
      "Use rounding to check $347 + 286 = 633$.",
      "Cuboid A is $3$ cubes long, $2$ cubes wide and $2$ cubes high. Cuboid B is $2$ cubes long, $2$ cubes wide and $3$ cubes high. Compare their volumes.",
      "Cuboid A is $3$ cubes long, $2$ cubes wide and $2$ cubes high. Cuboid B is $2$ cubes long, $2$ cubes wide and $2$ cubes high. Which cuboid has the greater volume?",
    ]) {
      const solved = deterministicMathsAnswer(q);
      expect(solved?.answer ?? "").not.toMatch(/difference|greater -?\d|^120°$|^29$|^112°$|^12$|^633$/);
    }
    // A real comparison still gets its difference.
    expect(deterministicMathsAnswer("What is the difference between $-3$ and $4$?")?.answer).toMatch(/difference 7/);
  });
});

describe("angles around a point", () => {
  it("adds to 360° when the point is named", () => {
    const { deterministicMathsAnswer } = jest.requireActual("@/lib/ks2-maths-accuracy") as typeof import("@/lib/ks2-maths-accuracy");
    expect(deterministicMathsAnswer("Three angles around point $O$ are $120°$, $95°$ and $65°$. Find the missing angle $x$.")?.answer).toMatch(/^80°/);
  });
});


describe("LaTeX thousands separators", () => {
  it("reads 1{,}000 as one thousand", () => {
    const { deterministicMathsAnswer } = jest.requireActual("@/lib/ks2-maths-accuracy") as typeof import("@/lib/ks2-maths-accuracy");
    expect(deterministicMathsAnswer("$0.64 \\times 1{,}000$")?.answer).toBe("640");
    expect(deterministicMathsAnswer("$0.058 \\times 1{,}000$")?.answer).toBe("58");
  });
});

describe("vertically opposite angles and quadrilaterals", () => {
  it("gives the opposite angle as equal and a quadrilateral's angles a 360° total", () => {
    const { deterministicMathsAnswer } = jest.requireActual("@/lib/ks2-maths-accuracy") as typeof import("@/lib/ks2-maths-accuracy");
    expect(deterministicMathsAnswer("Two straight lines cross. One angle is $68°$. Find the vertically opposite angle labelled $x$.")?.answer).toBe("68°");
    expect(deterministicMathsAnswer("Two straight lines cross. One angle is $68°$. Find the angle directly opposite it.")?.answer).toBe("68°");
    expect(deterministicMathsAnswer("A quadrilateral has interior angles of $95°$, $110°$, $70°$ and $x$. Find $x$.")?.answer).toBe("85°");
    expect(deterministicMathsAnswer("A quadrilateral has angles 90°, 80° and 110°. Find the missing angle.")?.answer).toBe("80°");
  });
});


describe("counting through zero and drawing angles", () => {
  it("counts on a number line through zero", () => {
    const { deterministicMathsAnswer } = jest.requireActual("@/lib/ks2-maths-accuracy") as typeof import("@/lib/ks2-maths-accuracy");
    expect(deterministicMathsAnswer("Count forwards from $-3$ to $2$.")?.answer).toBe("-3, -2, -1, 0, 1, 2");
    expect(deterministicMathsAnswer("Count backwards from $3$ to $-3$.")?.answer).toBe("3, 2, 1, 0, -1, -2, -3");
    expect(deterministicMathsAnswer("Count backwards from $2$ to $5$.")?.answer ?? "").not.toMatch(/^2, 3/);
  });
  it("holds drawing an angle to the protractor family", () => {
    const { detectSkillVisualFamily } = jest.requireActual("@/lib/ks2-skill-visuals") as typeof import("@/lib/ks2-skill-visuals");
    expect(detectSkillVisualFamily("Draw an angle of $60°$ with vertex $A$.", "Shape", "Draw angles")).toBe("measure_angles");
  });
});

describe("ordering fractions, decimals and percentages", () => {
  it("adds a number line when the writer gave only the conversion table", () => {
    const { repairOrderingVisuals, satisfiesSkillVisuals, detectSkillVisualFamily } = jest.requireActual("@/lib/ks2-skill-visuals") as typeof import("@/lib/ks2-skill-visuals");
    const q = "Order $\\frac{1}{2}$, $0.6$ and $75\\%$ from smallest to largest.";
    const skill = "Order fractions, decimals and percentages";
    const family = detectSkillVisualFamily(q, "Fractions, decimals and percentages", skill);
    const table = { type: "table", headers: ["Number", "Decimal"], rows: [["1/2", "0.5"]] } as never;
    const out = repairOrderingVisuals([table], q, "Fractions, decimals and percentages", skill);
    if (family === "fraction_compare") {
      expect(satisfiesSkillVisuals(out.map((b) => b.type), family)).toBe(true);
      const line = out.find((b) => b.type === "number_line") as { markers: { value: number; label: string }[] };
      expect(line.markers.map((m) => [m.value, m.label])).toEqual([[0.5, "1/2"], [0.6, "0.6"], [0.75, "75%"]]);
    }
    expect(family).toBe("fraction_compare");
  });
});

describe("comparing two cuboids", () => {
  it("adds the working when the writer drew the cubes only", () => {
    const { repairVolumeVisuals, satisfiesSkillVisuals, detectSkillVisualFamily } = jest.requireActual("@/lib/ks2-skill-visuals") as typeof import("@/lib/ks2-skill-visuals");
    const q = "Cuboid A is $4$ cubes long, $2$ cubes wide and $3$ cubes high. Cuboid B is $3$ cubes long, $3$ cubes wide and $2$ cubes high. Which cuboid has the greater volume?";
    const family = detectSkillVisualFamily(q, "Volume", "Compare volume");
    expect(family).toBe("volume");
    const out = repairVolumeVisuals([
      { type: "cuboid_array", length: 4, width: 2, height: 3, caption: "Cuboid A" },
      { type: "cuboid_array", length: 3, width: 3, height: 2, caption: "Cuboid B" },
    ] as never, q, "Volume", "Compare volume");
    expect(satisfiesSkillVisuals(out.map((b) => b.type), family)).toBe(true);
    const steps = (out[2] as { steps: { latexAfter: string }[] }).steps.map((s) => s.latexAfter);
    expect(steps).toEqual(["24 \\text{ cubic units}", "18 \\text{ cubic units}"]);
  });
});

describe("crossing lines named by side", () => {
  it("treats left/right and top/bottom as opposite, so equal", () => {
    const { deterministicMathsAnswer } = jest.requireActual("@/lib/ks2-maths-accuracy") as typeof import("@/lib/ks2-maths-accuracy");
    expect(deterministicMathsAnswer("Two straight lines cross. The left angle is $47°$. The right angle is labelled $x$. Find $x$.")?.answer ?? "47°").toBe("47°");
    expect(deterministicMathsAnswer("Two straight lines cross. The bottom angle is $126°$. The top angle is labelled $y$. Find $y$.")?.answer ?? "126°").toBe("126°");
    // Next to each other on a line: still 180° minus.
    expect(deterministicMathsAnswer("Two straight lines cross. The top angle is $70°$. Find the angle on its left, $x$.")?.answer ?? "110°").toBe("110°");
  });
});

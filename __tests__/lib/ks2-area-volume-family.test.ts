/**
 * A topic's name must not hijack its own skills' visual family.
 *
 * `detectSkillVisualFamily` matches against topic and skill merged together, and
 * the Year 6 topic is called "Area, Perimeter & Volume". So that topic dragged
 * its own 2D skills into the `volume` family, whose contract demands a
 * `cuboid_array` — a 3D array of unit cubes — for "Area of triangles".
 *
 * The lesson then failed `visual_mismatch` with a perfectly correct
 * labeled_shape + equation_steps, was discarded, and regenerated on every single
 * request. One affected row had 25 hits.
 *
 * Year 5's "Perimeter & Area" topic classified the same skills correctly, which
 * is what made the inconsistency visible.
 */
import { detectSkillVisualFamily, KS2_SKILL_VISUALS } from "@/lib/ks2-skill-visuals";

describe("2D area/perimeter skills are geometry, not volume", () => {
  it.each([
    ["Area and perimeter", "Area, Perimeter & Volume"],
    ["Area of triangles", "Area, Perimeter & Volume"],
    ["Area of parallelograms", "Area, Perimeter & Volume"],
  ])("%s (in topic %s)", (skill, topic) => {
    expect(detectSkillVisualFamily("", topic, skill)).toBe("geometry");
  });

  it("asks for a labelled shape, which is what these lessons actually contain", () => {
    const contract = KS2_SKILL_VISUALS.geometry;
    expect(contract.requiredAnyOf).toContain("labeled_shape");
    // Crucially NOT a 3D cube array.
    expect(contract.requiredAnyOf).not.toContain("cuboid_array");
  });

  it("still classifies the same skills correctly under the Year 5 topic name", () => {
    for (const skill of [
      "Perimeter of rectangles",
      "Area of rectangles",
      "Area of compound shapes",
      "Estimate area of irregular shapes",
    ]) {
      expect(detectSkillVisualFamily("", "Perimeter & Area", skill)).toBe("geometry");
    }
  });
});

describe("genuine volume skills are untouched", () => {
  it.each([
    ["Volume of cuboids", "Area, Perimeter & Volume"],
    ["Volume of shapes", "Area, Perimeter & Volume"],
    ["What is volume?", "Volume"],
    ["Compare volume", "Volume"],
  ])("%s stays volume", (skill, topic) => {
    expect(detectSkillVisualFamily("", topic, skill)).toBe("volume");
  });

  it.each([
    ["Estimate volume", "Volume"],
    ["Estimate capacity", "Volume"],
  ])("%s is an estimate, drawn as a labelled cuboid, not unit cubes", (skill, topic) => {
    expect(detectSkillVisualFamily("Estimate the volume of a cuboid 48 cm by 21 cm by 9 cm.", topic, skill)).toBe("volume_estimate");
  });

  it("keeps volume for a skill that names both area and volume", () => {
    // "Perimeter, area and volume" is genuinely mixed; leaving it as volume is
    // the conservative choice — it changes nothing about today's behaviour.
    expect(
      detectSkillVisualFamily("", "Geometry & Measures", "Perimeter, area and volume"),
    ).toBe("volume");
  });

  it("keeps volume when the question is about filling a cuboid", () => {
    expect(
      detectSkillVisualFamily(
        "How many centimetre cubes fill this cuboid?",
        "Volume",
        "Volume of cuboids",
      ),
    ).toBe("volume");
  });
});

describe("an estimating lesson is one skill", () => {
  it("does not call an estimate-volume lesson about a cuboid's volume a mixed skill", async () => {
    const { validateKS2TeachingLesson, normalizeToTeachingLesson } = await import("@/lib/ks2-lesson-validator");
    const lesson = normalizeToTeachingLesson(
      {
        skill: "Estimate volume",
        workedExample: { question: "Estimate the volume of a cuboid measuring 48 cm by 21 cm by 9 cm.", steps: ["a", "b", "c"], answer: "about 10,000 cm³" },
      },
      { topic: "Volume", skill: "Estimate volume" },
    );
    const codes = validateKS2TeachingLesson(lesson, { subject: "maths", requireVisual: false }).issues.map((i) => i.code);
    expect(codes).not.toContain("mixed_skill");
  });
});

describe("broad 11+ shape skills are one skill", () => {
  it.each([
    ["Angles and angle rules", "Measure angle $CBA$."],
    ["Properties of 2D and 3D shapes", "A cuboid is shown. How many faces, edges and vertices does it have?"],
    ["Coordinates and transformations", "Point $A$ is at $(2, 3)$. Translate point $A$ by $4$ squares right and $2$ squares up. What are the coordinates of $A'$?"],
  ])("%s", async (skill, question) => {
    const { validateKS2TeachingLesson, normalizeToTeachingLesson } = await import("@/lib/ks2-lesson-validator");
    const lesson = normalizeToTeachingLesson({ skill, workedExample: { question, steps: ["a", "b", "c"], answer: "x" } }, { topic: "Geometry", skill });
    const codes = validateKS2TeachingLesson(lesson, { subject: "maths", requireVisual: false }).issues.map((i) => i.code);
    expect(codes).not.toContain("mixed_skill");
  });

  it("draws a cuboid's faces question as a shape, not unit cubes", () => {
    expect(detectSkillVisualFamily("A cuboid is shown. How many faces, edges and vertices does it have?", "Geometry", "Properties of 2D and 3D shapes")).toBe("geometry");
  });
});

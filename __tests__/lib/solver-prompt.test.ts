import { buildSystemPrompt, solverBlockTypes, SCHEMA } from "@/lib/prompts/system";
import { classifyQuestion, detectRequiredVisuals } from "@/lib/prompts/classify";

const prompt = (q: string, tier = "GCSE", hasImage = false) => {
  const category = classifyQuestion(q);
  const visuals = detectRequiredVisuals(q, category);
  return buildSystemPrompt(category, null, visuals.length ? visuals : undefined, hasImage || undefined, tier, undefined, q);
};

const sharedStart = (a: string, b: string) => {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return i;
};

describe("the solver's instructions", () => {
  it("send only the board types a question can use", () => {
    const algebra = prompt("Solve 3x + 7 = 22");
    expect(algebra).toContain('type: "equation_steps"');
    expect(algebra).not.toContain('type: "column_method"');
    expect(algebra).not.toContain('type: "probability_tree"');
    expect(algebra).not.toContain('type: "labeled_shape"');

    const tree = prompt("A bag has 3 red and 5 blue balls. Two are taken without replacement. Find the probability both are red.");
    expect(tree).toContain('type: "probability_tree"');
    expect(tree).not.toContain('type: "column_method"');

    const shape = prompt("Find the area of a triangle with base 10 cm and height 6 cm");
    expect(shape).toContain('type: "labeled_shape"');
    expect(shape).toContain("GEOMETRY LATEX NOTATION");
  });

  it("send every board type with a photo, whose topic is not known", () => {
    expect(solverBlockTypes("algebra", [], "GCSE", true)).toHaveLength(9);
  });

  it("send the column methods to the primary levels whatever the topic", () => {
    expect(solverBlockTypes("algebra", [], "KS2")).toContain("column_method");
  });

  it("always include a diagram the question was found to need", () => {
    const types = solverBlockTypes("algebra", [{ matchedTopic: "x", requiredBlocks: ["venn_diagram"] }] as never);
    expect(types).toContain("venn_diagram");
  });

  it("start the same way for every GCSE question, so the start can be cached", () => {
    const a = prompt("Solve 3x + 7 = 22");
    const b = prompt("Find the median of 3, 9, 4, 7, 1, 8");
    const c = prompt("Share £120 in the ratio 3:5");
    const fixed = a.indexOf("━━━ END SCHEMA ━━━");
    expect(fixed).toBeGreaterThan(0);
    expect(sharedStart(a, b)).toBeGreaterThan(fixed);
    expect(sharedStart(a, c)).toBeGreaterThan(fixed);
  });

  it("are much shorter than the whole answer format plus everything else", () => {
    const p = prompt("Solve x^2 - 5x - 6 = 0");
    expect(p.length).toBeLessThan(30_000);
    expect(SCHEMA.length).toBeGreaterThan(16_000);
  });

  it("send one worked example for algebra, the one nearer the question", () => {
    const quadratic = prompt("Solve x^2 - 5x - 6 = 0");
    expect(quadratic).toContain("EXAMPLE — Algebra (Solve $x^{2} - 5x - 6 = 0$");
    expect(quadratic).not.toContain("EXAMPLE — Algebra (Solve 2x + 4 = 10)");
    const linear = prompt("Solve 3x + 7 = 22");
    expect(linear).toContain("EXAMPLE — Algebra (Solve 2x + 4 = 10)");
    expect(linear).not.toContain("EXAMPLE — Algebra (Solve $x^{2}");
  });

  it("say each rule once and do not contradict the plain-English rules", () => {
    const p = prompt("Solve 3x + 7 = 22");
    expect(p.match(/PLAIN ENGLISH — THIS OUTRANKS/g)).toHaveLength(1);
    expect(p).not.toContain("PERSONALITY & VOICE");
    expect(p).not.toContain("13-year-old");
    expect(p).not.toContain("I do → We do → You do");
    expect(p).not.toMatch(/🎉|Boom/);
  });

  it("send the topic's teaching template only when the topic has no plan of its own", () => {
    expect(prompt("Solve 3x + 7 = 22")).not.toContain("TEACHING TEMPLATE: ALGEBRA");
    expect(prompt("Solve 3x + 7 = 22")).toContain("HOW TO TEACH THIS TOPIC");
  });

  it("keep the KS2 level's own rules", () => {
    expect(prompt("Work out 456 + 278", "KS2")).toContain("STUDENT LEVEL: KS2");
  });
});

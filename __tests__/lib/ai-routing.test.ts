import { LUNA_MODEL, SOL_MODEL, canSkipReasoning, openAIRequest } from "@/lib/ai-models";
import { questionDifficulty } from "@/lib/question-difficulty";
import { isKnownModel } from "@/lib/ai-cost";

describe("which model answers", () => {
  const hard = (question: string, extra: Record<string, unknown> = {}) =>
    questionDifficulty({ question, level: "GCSE", ...extra });

  it.each([
    "Solve 3x + 7 = 22",
    "Share £120 in the ratio 3:5",
    "Calculate the mean of 4, 7, 9 and 12",
    "Find the area of a triangle with base 10 cm and height 6 cm",
    "Given that a pen costs £1.20, how much do 5 pens cost?",
    "Expand and simplify (x + 3)(x - 5)",
    "Work out 15% of 240",
  ])("Luna answers a routine question: %s", (q) => {
    expect(hard(q).hard).toBe(false);
  });

  it.each([
    ["Simplify √50", "surds"],
    ["Rationalise the denominator of 3/√2", "surds"],
    ["Write x^2 + 6x + 2 in the form (x + a)^2 + b by completing the square", "completing the square"],
    ["Use the quadratic formula to solve x^2 + 4x + 1 = 0", "quadratic formula"],
    ["Prove that the sum of two consecutive odd numbers is a multiple of 4", "a proof"],
    ["Show that (n + 1)^2 - n^2 is always odd", "a proof"],
    ["Use the sine rule to find side a", "sine or cosine rule"],
    ["Work out the frequency density for the class 10 < t ≤ 30", "histograms"],
    ["Find the probability that it is red, given that it is not blue", "conditional probability"],
    ["Differentiate y = x^2 sin x", "calculus"],
    ["Find the upper bound of the perimeter", "bounds"],
    ["(a) Factorise x^2 + 5x + 6 (b) Hence solve x^2 + 5x + 6 = 0", "several parts"],
  ])("Sol answers a hard question: %s", (q, reason) => {
    const d = hard(q);
    expect(d.hard).toBe(true);
    expect(d.reasons).toContain(reason);
  });

  it("sends A-Level and photos to Sol, and never a primary question", () => {
    expect(hard("Solve 2x = 6", { level: "A-Level" }).reasons).toContain("A-Level");
    expect(hard("Solve this", { hasImage: true }).reasons).toContain("a photo to read");
    expect(hard("Prove that 2 + 2 = 4", { level: "KS2" }).hard).toBe(false);
  });

  it("sends a long problem to Sol", () => {
    const long = "A shop sells pens. ".repeat(20) + "How many pens does it sell?";
    expect(hard(long).reasons).toContain("a long problem");
  });
});

describe("asking Luna and Sol", () => {
  const messages = [{ role: "user" as const, content: "Solve 3x + 7 = 22" }];

  it("uses the token setting these models take, and asks for JSON when told", () => {
    const body = openAIRequest({ model: LUNA_MODEL, messages, json: true, maxTokens: 16000 });
    expect(body.max_completion_tokens).toBe(16000);
    expect(body).not.toHaveProperty("max_tokens");
    expect(body.response_format).toEqual({ type: "json_object" });
    expect(body).not.toHaveProperty("temperature");
  });

  it("keeps a temperature only on Luna with its reasoning off", () => {
    expect(openAIRequest({ model: LUNA_MODEL, messages, maxTokens: 100, effort: "none", temperature: 0.9 }).temperature).toBe(0.9);
    expect(openAIRequest({ model: LUNA_MODEL, messages, maxTokens: 100, effort: "low", temperature: 0.9 })).not.toHaveProperty("temperature");
  });

  it("never asks Sol to stop reasoning, which it refuses", () => {
    expect(canSkipReasoning(SOL_MODEL)).toBe(false);
    const body = openAIRequest({ model: SOL_MODEL, messages, maxTokens: 100, effort: "none", temperature: 0.9 });
    expect(body.reasoning_effort).toBe("low");
    expect(body).not.toHaveProperty("temperature");
  });

  it("prices every model it uses, so costs are not logged as unknown", () => {
    expect(isKnownModel(LUNA_MODEL)).toBe(true);
    expect(isKnownModel(SOL_MODEL)).toBe(true);
    expect(isKnownModel("claude-opus-5-5")).toBe(true);
  });
});

describe("Claude's check without a key", () => {
  const saved = { a: process.env.ANTHROPIC_API_KEY, c: process.env.CLAUDE_API_KEY };
  afterEach(() => {
    if (saved.a === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = saved.a;
    if (saved.c === undefined) delete process.env.CLAUDE_API_KEY;
    else process.env.CLAUDE_API_KEY = saved.c;
  });

  it("says so at once, so the caller asks Sol", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.CLAUDE_API_KEY;
    const { claudeCheck, claudeCheckerAvailable } = await import("@/lib/claude-checker");
    expect(claudeCheckerAvailable()).toBe(false);
    await expect(claudeCheck({ system: "x", input: [{ type: "text", text: "y" }] })).rejects.toThrow("No Claude key");
  });

  it("accepts the key under the name it was given in Vercel", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    process.env.CLAUDE_API_KEY = "test-key";
    const { claudeCheckerAvailable } = await import("@/lib/claude-checker");
    expect(claudeCheckerAvailable()).toBe(true);
  });
});

describe("how hard each model thinks", () => {
  it("has Luna think a little and Sol at its own default", async () => {
    const { defaultEffort } = await import("@/lib/ai-models");
    expect(defaultEffort(LUNA_MODEL)).toBe("low");
    expect(defaultEffort(SOL_MODEL)).toBeUndefined();
  });
});

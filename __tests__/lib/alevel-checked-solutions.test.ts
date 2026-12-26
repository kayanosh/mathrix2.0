/** Working that ships with the code for questions whose wording changed (lib/alevel/checked-solutions.json). */
jest.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: {} }));
jest.mock("@/lib/ai-models", () => ({ askOpenAI: jest.fn(), SOL_MODEL: "" }));
import katex from "katex";
import CHECKED from "@/lib/alevel/checked-solutions.json";
import { alevelQuestionById } from "@/lib/alevel/questions";
import { newerSolution, readSolution, solutionAgrees, type ALevelSolution } from "@/lib/alevel/solutions";

const all = Object.entries(CHECKED as Record<string, { steps: string[]; finalAnswer: string }>);

describe("worked solutions kept in the code", () => {
  it("each belong to a question and reach its answer", () => {
    const wrong = all.filter(([id, s]) => {
      const q = alevelQuestionById(id);
      return !q || q.accept.kind === "self" || !readSolution({ ...s, questionId: id, status: "agrees" }) || !solutionAgrees(s.finalAnswer, q.accept);
    });
    expect(wrong.map(([id]) => id)).toEqual([]);
  });
  it("show their maths properly", () => {
    for (const [, s] of all)
      for (const step of s.steps) {
        const parts = step.split("$");
        expect([step, parts.length % 2]).toEqual([step, 1]);
        parts.forEach((p, i) => i % 2 && katex.renderToString(p, { throwOnError: true }));
      }
  });
  it("give way to a newer saved one, and replace an older one", () => {
    const at = (writtenAt: string) => ({ writtenAt }) as ALevelSolution;
    const [older, newer] = [at("2026-12-01T00:00:00Z"), at("2026-12-26T00:00:00Z")];
    expect(newerSolution(newer, older)).toBe(newer);
    expect(newerSolution(older, newer)).toBe(newer);
    expect(newerSolution(null, older)).toBe(older);
    expect(newerSolution(older, null)).toBe(older);
  });
});

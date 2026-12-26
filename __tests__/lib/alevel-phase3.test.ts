/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { ALEVEL_QUESTIONS, alevelQuestionById } from "@/lib/alevel/questions";
import { CHECKIN_PICK, CHECKIN_TOPICS, checkInQuestions, checkInResult } from "@/lib/alevel/checkin";
import { alevelTopicById } from "@/lib/alevel/syllabus";
import { cleanEvent } from "@/lib/learning-record";

describe("the A-level check-in", () => {
  it.each([12, 13] as const)("asks one typed warm-up question from each of 20 Year %i topics, in teaching order", (year) => {
    const items = checkInQuestions(ALEVEL_QUESTIONS, year);
    expect(items).toHaveLength(20);
    expect(items.map((i) => i.topic.id)).toEqual(CHECKIN_TOPICS[year]);
    for (const i of items) {
      const kept = ALEVEL_QUESTIONS.find((q) => q.id === i.question.id);
      expect([i.question.id, alevelTopicById(i.topic.id)?.year, kept?.set, i.question.accept.kind === "self" || i.question.accept.kind === "choice"]).toEqual([i.question.id, year, "warm-up", false]);
    }
  });
  it("asks the topic's own question where its first warm-up is Year 12 work", () => {
    const items = checkInQuestions(ALEVEL_QUESTIONS, 13);
    for (const [topic, id] of Object.entries(CHECKIN_PICK)) expect(items.find((i) => i.topic.id === topic)?.question.id).toBe(id);
  });
  it("says where to start: the topics got wrong, in order", () => {
    const items = checkInQuestions(ALEVEL_QUESTIONS);
    const right = new Set(items.slice(2).map((i) => i.question.id));
    const result = checkInResult(items, right);
    expect(result.score).toBe(18);
    expect(result.startWith.map((t) => t.id)).toEqual(items.slice(0, 2).map((i) => i.topic.id));
  });
});

describe("A-level in the learning record", () => {
  it("accepts A-level topic keys and sources", () => {
    expect(cleanEvent({ topicKey: "alevel:differentiation-y12", source: "alevel_practice", correct: true, questionRef: "differentiation-y12-w1" })).toMatchObject({
      topicKey: "alevel:differentiation-y12",
    });
    expect(cleanEvent({ topicKey: "alevel:differentiation-y12", source: "alevel_checkin", correct: false })).not.toBeNull();
  });
});

// ── Worked solutions ─────────────────────────────────────────────────────────

const saved = new Map<string, unknown>();
let reply = "";

jest.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: {
    from: () => ({
      upsert: async (row: { cache_key: string; lesson_json: unknown }) => {
        saved.set(row.cache_key, row.lesson_json);
        return { error: null };
      },
      select: () => {
        const filters: Record<string, unknown> = {};
        const chain = {
          eq: (col: string, val: unknown) => {
            filters[col] = val;
            return chain;
          },
          limit: () => chain,
          maybeSingle: async () => {
            const v = saved.get(String(filters.cache_key));
            return { data: v ? { lesson_json: v } : null, error: null };
          },
        };
        return chain;
      },
    }),
  },
}));
jest.mock("@/lib/ai-models", () => ({
  SOL_MODEL: "sol",
  askOpenAI: jest.fn(async () => ({ content: reply, model: "sol", usage: {}, truncated: false })),
}));
jest.mock("@/lib/centre", () => ({ getCallerProfile: async () => ({ role: "student" }) }));

import { writeSolution, canHaveSolution, solutionAgrees } from "@/lib/alevel/solutions";
import { GET } from "@/app/api/alevel/solution/route";
import { askOpenAI } from "@/lib/ai-models";

describe("A-level worked solutions", () => {
  beforeEach(() => {
    saved.clear();
    (askOpenAI as jest.Mock).mockClear();
  });

  it("saves a solution that agrees with the answer, and shows it", async () => {
    const q = alevelQuestionById("differentiation-y12-w1")!;
    reply = JSON.stringify({ steps: ["Differentiate each term: $12x^2 - 10x$"], finalAnswer: "12x^2 - 10x" });
    const s = await writeSolution(q);
    expect(s?.status).toBe("agrees");
    const res = await (await GET(new NextRequest(`http://x/api/alevel/solution?id=${q.id}`))).json();
    expect(res.steps).toEqual(["Differentiate each term: $12x^2 - 10x$"]);
    // The second ask is served from the store: no new AI call.
    expect(askOpenAI).toHaveBeenCalledTimes(1);
  });

  it("holds back a solution that disagrees, and never sends its working", async () => {
    const q = alevelQuestionById("differentiation-y12-w3")!;
    reply = JSON.stringify({ steps: ["Wrong working"], finalAnswer: "5" });
    const res = await (await GET(new NextRequest(`http://x/api/alevel/solution?id=${q.id}`))).json();
    expect(res).toEqual({ status: "disputed" });
    expect((saved.values().next().value as { status: string }).status).toBe("disputed");
  });

  it("doesn't write solutions for proofs, and keeps the disputed list for admins", async () => {
    expect(canHaveSolution(alevelQuestionById("differentiation-y12-e2")!)).toBe(false);
    const res = await GET(new NextRequest("http://x/api/alevel/solution?disputed=1"));
    expect(res.status).toBe(403);
  });
});

describe("checking a worked solution's final answer", () => {
  const q = (id: string) => alevelQuestionById(id)!.accept;
  it("finds the checked part among labelled parts, and drops units, reasons and conditions", () => {
    expect(solutionAgrees("(a) t = 2 s, 4 s; (b) 4 m; (c) -3 m s^-1", q("variable-acceleration-e2"))).toBe(true);
    expect(solutionAgrees("6.873, an underestimate because the chords lie below the curve.", q("integration-y13-p4"))).toBe(true);
    expect(solutionAgrees("(2x - 1)/(x - 3), x ≠ ±3", q("partial-fractions-w1"))).toBe(true);
    expect(solutionAgrees("y = 1 - x^2/2, −2 ≤ x ≤ 2", q("parametric-p1"))).toBe(true);
    expect(solutionAgrees("Reject H0. There is sufficient evidence that the coin is not fair.", q("hypothesis-binomial-p3"))).toBe(true);
    expect(solutionAgrees("25,156 units", q("sequences-series-e1"))).toBe(true);
  });
  it("still disputes a wrong answer", () => {
    expect(solutionAgrees("(a) t = 2 s, 4 s; (b) 4 m; (c) 3 m s^-1", q("variable-acceleration-e2"))).toBe(false);
    expect(solutionAgrees("Do not reject H0.", q("hypothesis-binomial-p3"))).toBe(false);
    expect(solutionAgrees("Cannot be determined without the table.", q("conditional-probability-w3"))).toBe(false);
  });
});

describe("a final answer written as a sentence", () => {
  it("reads the value at its end", () => {
    const q = (id: string) => alevelQuestionById(id)!.accept;
    expect(solutionAgrees("(a) 0.75 s (b) The ball clears the wall by 1.74 m. (c) Air resistance is ignored.", q("projectiles-e2"))).toBe(true);
    expect(solutionAgrees("(b) They collide at 2 pm at (10i + j) km.", q("vectors-2d-e3"))).toBe(true);
    expect(solutionAgrees("(a) 126.2 g (b) 11.1 g", q("data-measures-e1"))).toBe(true);
    expect(solutionAgrees("The ball clears the wall by 1.47 m.", q("projectiles-e2"))).toBe(false);
  });
});

describe("repairing LaTeX in a worked solution", () => {
  it("puts back a backslash JSON read as an escape", () => {
    const { repairLatex } = jest.requireActual("@/lib/alevel/solutions") as typeof import("@/lib/alevel/solutions");
    expect(repairLatex("$\frac{1}{2} \times 3$")).toBe("$\\frac{1}{2} \\times 3$");
    expect(repairLatex("$x \neq 2$ and $\beta$")).toBe("$x \\neq 2$ and $\\beta$");
    expect(repairLatex("Step one\nnext")).toBe("Step one\nnext");
  });
});

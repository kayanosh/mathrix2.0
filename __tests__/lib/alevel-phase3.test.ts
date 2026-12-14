/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { ALEVEL_QUESTIONS, alevelQuestionById } from "@/lib/alevel/questions";
import { CHECKIN_TOPICS, checkInQuestions, checkInResult } from "@/lib/alevel/checkin";
import { cleanEvent } from "@/lib/learning-record";

describe("the A-level check-in", () => {
  it("asks one typed warm-up question from each of 20 Year 12 topics, in teaching order", () => {
    const items = checkInQuestions(ALEVEL_QUESTIONS);
    expect(items).toHaveLength(20);
    expect(items.map((i) => i.topic.id)).toEqual(CHECKIN_TOPICS);
    for (const i of items) {
      expect([i.question.id, i.topic.year, i.question.set, i.question.accept.kind === "self"]).toEqual([i.question.id, 12, "warm-up", false]);
    }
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

import { writeSolution, canHaveSolution } from "@/lib/alevel/solutions";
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

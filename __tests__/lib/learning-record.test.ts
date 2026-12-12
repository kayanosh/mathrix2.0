/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { cleanEvent, questionsDone, reviewInterval, summariseRecord, summariseTopic, type LearningEvent } from "@/lib/learning-record";

const NOW = new Date("2026-12-12T12:00:00Z");
const day = (n: number) => new Date(NOW.getTime() - n * 86_400_000).toISOString();
const ev = (correct: boolean, at: string, topicKey = "gcse:simultaneous-equations", questionRef?: string): LearningEvent => ({
  topicKey,
  source: "grades",
  correct,
  at,
  questionRef,
});

describe("a topic's status", () => {
  it("is struggling when most recent answers are wrong, or the last three were", () => {
    expect(summariseTopic("gcse:x", [ev(false, day(0)), ev(false, day(0)), ev(true, day(0)), ev(false, day(0))], NOW).status).toBe("struggling");
    const recovering = [true, true, true, true, true, false, false, false].map((c, i) => ev(c, day(1 - i / 100)));
    expect(summariseTopic("gcse:x", recovering, NOW).status).toBe("struggling");
  });

  it("is learning while there are too few answers, or too many wrong", () => {
    expect(summariseTopic("gcse:x", [ev(true, day(0)), ev(true, day(0))], NOW).status).toBe("learning");
    const mixed = [true, false, true, true, false, true].map((c) => ev(c, day(0)));
    expect(summariseTopic("gcse:x", mixed, NOW).status).toBe("learning");
  });

  it("is secure after mostly right answers, and due a review once its interval passes", () => {
    const fresh = [true, true, true, true, true].map(() => ev(true, day(1)));
    const s = summariseTopic("gcse:x", fresh, NOW);
    expect(s.status).toBe("secure");
    expect(s.reviewDue).toBe(new Date(Date.parse(day(1)) + 3 * 86_400_000).toISOString());
    const old = [true, true, true, true, true].map(() => ev(true, day(5)));
    expect(summariseTopic("gcse:x", old, NOW).status).toBe("review");
  });

  it("waits longer before a review the more days a topic was practised", () => {
    expect([1, 2, 3, 4, 5, 9].map(reviewInterval)).toEqual([3, 6, 12, 24, 30, 30]);
    // Practised well on three separate days, last 10 days ago: 12-day interval, not due.
    const spread = [day(20), day(20), day(15), day(15), day(10), day(10)].map((at) => ev(true, at));
    expect(summariseTopic("gcse:x", spread, NOW).status).toBe("secure");
  });

  it("orders the record by what needs help first", () => {
    const events = [
      ...[1, 2, 3, 4, 5].map(() => ev(true, day(1), "gcse:secure-topic")),
      ...[1, 2, 3].map(() => ev(false, day(0), "gcse:hard-topic")),
      ev(true, day(0), "ks2:y5m-fractions"),
      ev(true, day(0), "not-a-topic"),
    ];
    expect(summariseRecord(events, NOW).map((s) => [s.topicKey, s.status])).toEqual([
      ["gcse:hard-topic", "struggling"],
      ["ks2:y5m-fractions", "learning"],
      ["gcse:secure-topic", "secure"],
    ]);
  });
});

describe("questions done on another device", () => {
  it("lists the refs tried and right for one topic", () => {
    const events = [ev(false, day(1), "gcse:a", "warm-up:1"), ev(true, day(0), "gcse:a", "warm-up:1"), ev(false, day(0), "gcse:a", "practice:3"), ev(true, day(0), "gcse:b", "warm-up:2")];
    expect(questionsDone(events, "gcse:a")).toEqual({ right: ["warm-up:1"], tried: ["warm-up:1", "practice:3"] });
  });
});

describe("checking an answer sent by a page", () => {
  it("keeps a good one and refuses a bad topic, source or mark", () => {
    expect(cleanEvent({ topicKey: "gcse:surds", source: "grades", correct: true, questionRef: "practice:2", grade: 6 })).toEqual({
      topicKey: "gcse:surds",
      source: "grades",
      correct: true,
      questionRef: "practice:2",
      grade: 6,
    });
    expect(cleanEvent({ topicKey: "gcse:Surds!", source: "grades", correct: true })).toBeNull();
    expect(cleanEvent({ topicKey: "gcse:surds", source: "homework", correct: true })).toBeNull();
    expect(cleanEvent({ topicKey: "gcse:surds", source: "grades", correct: "yes" })).toBeNull();
    expect(cleanEvent({ topicKey: "ks2:y5m-fractions", source: "ks2_quiz", correct: false, grade: 12 })?.grade).toBeNull();
  });
});

// ── The API ──────────────────────────────────────────────────────────────────

let userId: string | null = "user-1";
const inserted: Array<Record<string, unknown>[]> = [];
let stored: Array<Record<string, unknown>> = [];
let missing = false;

jest.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: userId ? { id: userId } : null } }) } }),
}));

jest.mock("@/lib/supabase/admin", () => {
  const tableError = () => (missing ? { code: "42P01", message: 'relation "learning_events" does not exist' } : null);
  return {
    supabaseAdmin: {
      from: () => ({
        insert: async (rows: Record<string, unknown>[]) => {
          if (missing) return { error: tableError() };
          inserted.push(rows);
          return { error: null };
        },
        select: () => {
          const filters: Record<string, unknown> = {};
          const chain = {
            eq: (col: string, val: unknown) => {
              filters[col] = val;
              return chain;
            },
            order: () => chain,
            limit: () => chain,
            then: (resolve: (v: unknown) => void) =>
              resolve(
                missing
                  ? { data: null, error: tableError() }
                  : { data: stored.filter((r) => Object.entries(filters).every(([k, v]) => r[k] === v)), error: null },
              ),
          };
          return chain;
        },
      }),
    },
  };
});

import { GET, POST } from "@/app/api/learning-record/route";

const post = (events: unknown[]) =>
  POST(new NextRequest("http://localhost/api/learning-record", { method: "POST", body: JSON.stringify({ events }) }));

describe("/api/learning-record", () => {
  beforeEach(() => {
    userId = "user-1";
    inserted.length = 0;
    stored = [];
    missing = false;
  });

  it("saves good answers for the signed-in student only, and drops bad ones", async () => {
    const res = await post([
      { topicKey: "gcse:simultaneous-equations", source: "grades", correct: true, questionRef: "warm-up:1", grade: 5, user_id: "someone-else" },
      { topicKey: "DROP TABLE", source: "grades", correct: true },
    ]);
    expect(await res.json()).toEqual({ saved: 1, persisted: true });
    expect(inserted[0]).toEqual([
      { user_id: "user-1", topic_key: "gcse:simultaneous-equations", source: "grades", correct: true, question_ref: "warm-up:1", grade: 5 },
    ]);
  });

  it("maps a Question Bank topic name to its grade topic", async () => {
    await post([{ topicName: "Simultaneous equations Algebra", source: "question_bank", correct: false }]);
    expect(inserted[0][0]).toMatchObject({ topic_key: expect.stringMatching(/^gcse:simultaneous-equations/), source: "question_bank", correct: false });
    inserted.length = 0;
    await post([{ topicName: "zzzz qqqq", source: "question_bank", correct: true }]);
    expect(inserted).toEqual([]);
  });

  it("keeps nothing for someone signed out, without an error", async () => {
    userId = null;
    const res = await post([{ topicKey: "gcse:surds", source: "grades", correct: true }]);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ saved: 0, persisted: false });
    expect(inserted).toEqual([]);
  });

  it("sums the record up with each topic's name and page", async () => {
    stored = [1, 2, 3].map(() => ({ user_id: "user-1", topic_key: "gcse:simultaneous-equations", source: "grades", correct: false, question_ref: null, grade: 5, created_at: new Date().toISOString() }));
    const body = await (await GET(new NextRequest("http://localhost/api/learning-record"))).json();
    expect(body.setupNeeded).toBe(false);
    expect(body.topics[0]).toMatchObject({ topicKey: "gcse:simultaneous-equations", status: "struggling", name: expect.stringMatching(/Simultaneous equations/), href: "/grades/simultaneous-equations" });
  });

  it("says the table is missing instead of failing", async () => {
    missing = true;
    const body = await (await GET(new NextRequest("http://localhost/api/learning-record"))).json();
    expect(body).toMatchObject({ setupNeeded: true, topics: [] });
    expect(await (await post([{ topicKey: "gcse:surds", source: "grades", correct: true }])).json()).toMatchObject({ persisted: false, setupNeeded: true });
  });

  it("refuses a bad topic in the one-topic read", async () => {
    expect((await GET(new NextRequest("http://localhost/api/learning-record?topic=nope"))).status).toBe(400);
  });
});

/**
 * The admin dashboard's figures, from rows like the database's. What matters:
 * sign-ups are counted in the right window, spend adds up by provider, model
 * and feature, and each student's cost uses the fuller per-call log when it
 * has their calls.
 */
import { daysBack, summariseSignups, summariseSpend, summariseStudents, type CallRow, type UsageRow } from "@/lib/admin-dashboard";
import { priceCall } from "@/lib/ai-call-log";
import { ttsCost } from "@/lib/ai-cost";

const now = new Date("2026-12-06T12:00:00Z");
const ago = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();

const accounts = [
  { id: "a", email: "a@example.com", created_at: ago(0), last_sign_in_at: ago(0) },
  { id: "b", email: "b@example.com", created_at: ago(3), last_sign_in_at: ago(10) },
  { id: "c", email: "c@example.com", created_at: ago(20), last_sign_in_at: ago(2) },
  { id: "d", email: "d@example.com", created_at: ago(200), last_sign_in_at: null },
];
const profiles = [
  { id: "a", role: "student", subscription_status: "unlimited" },
  { id: "b", role: "student", subscription_status: "pro" },
  { id: "c", role: "teacher", subscription_status: null },
];

describe("sign-ups", () => {
  it("counts today, this week, this month and who signed in this week", () => {
    const s = summariseSignups(accounts, profiles, 30, now);
    expect(s).toMatchObject({ total: 4, today: 1, last7: 2, last30: 3, active7: 2 });
    expect(s.byPlan).toEqual({ Unlimited: 1, Plus: 1, Free: 2 });
    expect(s.byRole).toEqual({ student: 3, teacher: 1 });
  });

  it("has a bar for every day of the window, oldest first", () => {
    const s = summariseSignups(accounts, profiles, 7, now);
    expect(s.perDay).toHaveLength(7);
    expect(s.perDay[6]).toEqual({ date: "2026-12-06", count: 1 });
    expect(s.perDay.reduce((n, d) => n + d.count, 0)).toBe(2);
    expect(daysBack(3, now)).toEqual(["2026-12-04", "2026-12-05", "2026-12-06"]);
  });
});

const call = (over: Partial<CallRow>): CallRow => ({
  provider: "openai",
  model: "gpt-6-luna",
  feature: "chat",
  user_id: null,
  input_tokens: 1000,
  output_tokens: 500,
  characters: 0,
  cost_usd: 0.001,
  cost_known: true,
  created_at: ago(0),
  ...over,
});

describe("spend", () => {
  const calls = [
    call({}),
    call({ model: "gpt-6.2-sol", cost_usd: "0.02" }),
    call({ provider: "elevenlabs", model: "eleven_multilingual_v2", feature: "tts", input_tokens: 0, output_tokens: 0, characters: 1500, cost_usd: 0.33 }),
    call({ provider: "google", model: "gemini-3.8-flash", feature: "paper-solutions", cost_usd: 0.05, created_at: ago(2) }),
    call({ model: "mystery", cost_usd: 0, cost_known: false }),
  ];

  it("adds up by provider, most expensive first", () => {
    const s = summariseSpend(calls, 7, now);
    expect(s.total.calls).toBe(5);
    expect(s.total.costUsd).toBeCloseTo(0.401);
    expect(s.byProvider.map((p) => p.name)).toEqual(["elevenlabs", "google", "openai"]);
    expect(s.byProvider.find((p) => p.name === "elevenlabs")!.characters).toBe(1500);
    expect(s.unpriced).toBe(1);
  });

  it("by feature and by day, split by provider", () => {
    const s = summariseSpend(calls, 7, now);
    expect(s.byFeature.map((f) => f.name)).toEqual(["tts", "paper-solutions", "chat"]);
    const today = s.perDay[6];
    expect(today.costUsd).toBeCloseTo(0.351);
    expect(today.byProvider.elevenlabs).toBeCloseTo(0.33);
    expect(s.perDay[4].byProvider.google).toBeCloseTo(0.05);
  });
});

describe("usage per student", () => {
  const usage: UsageRow[] = [
    { user_id: "a", mode: "solve", input_tokens: 2000, output_tokens: 800, est_cost_usd: 0.002, created_at: ago(0) },
    { user_id: "a", mode: "solve", input_tokens: 1000, output_tokens: 400, est_cost_usd: "0.001", created_at: ago(1) },
    { user_id: "b", mode: "hint", input_tokens: 500, output_tokens: 100, est_cost_usd: 0.0005, created_at: ago(1) },
    { user_id: null, mode: "solve", input_tokens: 900, output_tokens: 300, est_cost_usd: 0.001, created_at: ago(0) },
  ];

  it("counts each student's questions and tokens, and visitors apart", () => {
    const s = summariseStudents(usage, [], accounts, profiles);
    const a = s.students.find((x) => x.userId === "a")!;
    expect(a).toMatchObject({ email: "a@example.com", plan: "Unlimited", questions: 2, inputTokens: 3000, outputTokens: 1200 });
    expect(a.costUsd).toBeCloseTo(0.003);
    expect(s.anonymous.questions).toBe(1);
    expect(s.activeStudents).toBe(2);
  });

  it("uses the per-call log's cost when it is the fuller record (speech, lessons)", () => {
    const s = summariseStudents(usage, [call({ user_id: "b", provider: "elevenlabs", cost_usd: 0.5 })], accounts, profiles);
    expect(s.students[0]).toMatchObject({ userId: "b", costUsd: 0.5 });
    expect(s.costPerActiveStudent).toBeCloseTo((0.5 + 0.003) / 2);
  });
});

describe("pricing a call", () => {
  it("prices tokens from the model list and speech by characters", () => {
    expect(priceCall({ provider: "openai", model: "gpt-6.2-sol", inputTokens: 1_000_000, outputTokens: 0 })).toEqual({ costUsd: 1, known: true });
    expect(priceCall({ provider: "openai", model: "tts-1-hd", characters: 1_000_000 }).costUsd).toBeCloseTo(30);
    expect(priceCall({ provider: "openai", model: "no-such-model", inputTokens: 10 })).toEqual({ costUsd: 0, known: false });
  });

  it("prices ElevenLabs at the plan's rate", () => {
    const saved = process.env.ELEVENLABS_USD_PER_1K_CHARS;
    delete process.env.ELEVENLABS_USD_PER_1K_CHARS;
    expect(ttsCost("elevenlabs", "eleven_multilingual_v2", 1000)).toBeCloseTo(0.22);
    process.env.ELEVENLABS_USD_PER_1K_CHARS = "0.1";
    expect(ttsCost("elevenlabs", "eleven_multilingual_v2", 5000)).toBeCloseTo(0.5);
    if (saved === undefined) delete process.env.ELEVENLABS_USD_PER_1K_CHARS;
    else process.env.ELEVENLABS_USD_PER_1K_CHARS = saved;
  });
});

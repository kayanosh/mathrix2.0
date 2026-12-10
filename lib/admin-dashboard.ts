/**
 * The numbers on the admin dashboard (/admin/dashboard), worked out from the
 * raw rows: sign-ups from the accounts, usage per student from the chat's
 * request log (ai_usage_log), and spend per provider, model and feature from
 * the per-call log (ai_call_log).
 *
 * Pure: the API route (app/api/admin/dashboard) fetches the rows and passes
 * them in, so every figure here can be tested without a database.
 */
import { planOf } from "./plans";

export interface AccountRow {
  id: string;
  email?: string | null;
  created_at: string;
  last_sign_in_at?: string | null;
}

export interface ProfileRow {
  id: string;
  role?: string | null;
  subscription_status?: string | null;
}

export interface UsageRow {
  user_id: string | null;
  mode: string;
  input_tokens: number | null;
  output_tokens: number | null;
  est_cost_usd: number | string | null;
  cached?: boolean | null;
  created_at: string;
}

export interface CallRow {
  provider: string;
  model: string;
  feature: string;
  user_id: string | null;
  input_tokens: number | null;
  output_tokens: number | null;
  characters: number | null;
  cost_usd: number | string | null;
  cost_known?: boolean | null;
  created_at: string;
}

const DAY = 86_400_000;
const num = (v: unknown) => (typeof v === "number" ? v : Number(v) || 0);
const day = (iso: string) => iso.slice(0, 10);

/** Every day from `days` ago to today, as YYYY-MM-DD, oldest first. */
export function daysBack(days: number, now: Date): string[] {
  const out: string[] = [];
  for (let i = days - 1; i >= 0; i--) out.push(day(new Date(now.getTime() - i * DAY).toISOString()));
  return out;
}

export interface SignupSummary {
  total: number;
  today: number;
  last7: number;
  last30: number;
  /** Signed in during the last 7 days. */
  active7: number;
  perDay: Array<{ date: string; count: number }>;
  byPlan: Record<string, number>;
  byRole: Record<string, number>;
}

export function summariseSignups(accounts: AccountRow[], profiles: ProfileRow[], days: number, now: Date): SignupSummary {
  const since = (n: number) => accounts.filter((a) => now.getTime() - new Date(a.created_at).getTime() < n * DAY).length;
  const counts = new Map<string, number>();
  for (const a of accounts) counts.set(day(a.created_at), (counts.get(day(a.created_at)) ?? 0) + 1);
  const profileOf = new Map(profiles.map((p) => [p.id, p]));
  const byPlan: Record<string, number> = {};
  const byRole: Record<string, number> = {};
  for (const a of accounts) {
    const p = profileOf.get(a.id);
    const plan = planOf(p?.subscription_status).name;
    byPlan[plan] = (byPlan[plan] ?? 0) + 1;
    const role = p?.role || "student";
    byRole[role] = (byRole[role] ?? 0) + 1;
  }
  return {
    total: accounts.length,
    today: accounts.filter((a) => day(a.created_at) === day(now.toISOString())).length,
    last7: since(7),
    last30: since(30),
    active7: accounts.filter((a) => a.last_sign_in_at && now.getTime() - new Date(a.last_sign_in_at).getTime() < 7 * DAY).length,
    perDay: daysBack(Math.min(days, 90), now).map((date) => ({ date, count: counts.get(date) ?? 0 })),
    byPlan,
    byRole,
  };
}

export interface SpendLine {
  name: string;
  calls: number;
  inputTokens: number;
  outputTokens: number;
  characters: number;
  costUsd: number;
}

export interface SpendSummary {
  total: SpendLine;
  byProvider: SpendLine[];
  byModel: SpendLine[];
  byFeature: SpendLine[];
  perDay: Array<{ date: string; costUsd: number; byProvider: Record<string, number> }>;
  /** Calls whose price is not in lib/ai-cost.ts, so counted as $0. */
  unpriced: number;
}

function line(name: string): SpendLine {
  return { name, calls: 0, inputTokens: 0, outputTokens: 0, characters: 0, costUsd: 0 };
}

function add(target: SpendLine, row: CallRow) {
  target.calls += 1;
  target.inputTokens += num(row.input_tokens);
  target.outputTokens += num(row.output_tokens);
  target.characters += num(row.characters);
  target.costUsd += num(row.cost_usd);
}

function grouped(rows: CallRow[], key: (row: CallRow) => string): SpendLine[] {
  const groups = new Map<string, SpendLine>();
  for (const row of rows) {
    const k = key(row);
    const g = groups.get(k) ?? line(k);
    add(g, row);
    groups.set(k, g);
  }
  return [...groups.values()].sort((a, b) => b.costUsd - a.costUsd || b.calls - a.calls);
}

export const PROVIDER_NAMES: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic (Claude)",
  google: "Google (Gemini, WaveNet voice)",
  elevenlabs: "ElevenLabs",
};

export function summariseSpend(calls: CallRow[], days: number, now: Date): SpendSummary {
  const total = line("All");
  for (const row of calls) add(total, row);
  const perDayMap = new Map<string, { costUsd: number; byProvider: Record<string, number> }>();
  for (const row of calls) {
    const d = day(row.created_at);
    const entry = perDayMap.get(d) ?? { costUsd: 0, byProvider: {} };
    entry.costUsd += num(row.cost_usd);
    entry.byProvider[row.provider] = (entry.byProvider[row.provider] ?? 0) + num(row.cost_usd);
    perDayMap.set(d, entry);
  }
  return {
    total,
    byProvider: grouped(calls, (r) => r.provider),
    byModel: grouped(calls, (r) => r.model),
    byFeature: grouped(calls, (r) => r.feature || "unattributed"),
    perDay: daysBack(Math.min(days, 90), now).map((date) => ({ date, ...(perDayMap.get(date) ?? { costUsd: 0, byProvider: {} }) })),
    unpriced: calls.filter((r) => r.cost_known === false).length,
  };
}

export interface StudentUsage {
  userId: string;
  email: string | null;
  plan: string;
  joined: string | null;
  questions: number;
  inputTokens: number;
  outputTokens: number;
  /** From the per-call log when it has the pupil's calls, otherwise from the chat's own log. */
  costUsd: number;
}

export interface StudentSummary {
  students: StudentUsage[];
  /** Questions from visitors who were not signed in. */
  anonymous: { questions: number; costUsd: number };
  activeStudents: number;
  costPerActiveStudent: number;
}

/**
 * Usage per signed-in student over the window. Questions and tokens come from
 * the chat's request log (one row per question); cost from the per-call log
 * where it covers the pupil (it also counts their speech and lessons), and
 * from the request log's estimate otherwise.
 */
export function summariseStudents(
  usage: UsageRow[],
  calls: CallRow[],
  accounts: AccountRow[],
  profiles: ProfileRow[],
  limit = 50,
): StudentSummary {
  const account = new Map(accounts.map((a) => [a.id, a]));
  const profile = new Map(profiles.map((p) => [p.id, p]));
  const byUser = new Map<string, StudentUsage>();
  const anonymous = { questions: 0, costUsd: 0 };
  const callCost = new Map<string, number>();
  for (const c of calls) if (c.user_id) callCost.set(c.user_id, (callCost.get(c.user_id) ?? 0) + num(c.cost_usd));

  const entry = (id: string): StudentUsage => {
    const existing = byUser.get(id);
    if (existing) return existing;
    const fresh: StudentUsage = {
      userId: id,
      email: account.get(id)?.email ?? null,
      plan: planOf(profile.get(id)?.subscription_status).name,
      joined: account.get(id)?.created_at ?? null,
      questions: 0,
      inputTokens: 0,
      outputTokens: 0,
      costUsd: 0,
    };
    byUser.set(id, fresh);
    return fresh;
  };

  for (const row of usage) {
    if (!row.user_id) {
      anonymous.questions += 1;
      anonymous.costUsd += num(row.est_cost_usd);
      continue;
    }
    const s = entry(row.user_id);
    s.questions += 1;
    s.inputTokens += num(row.input_tokens);
    s.outputTokens += num(row.output_tokens);
    s.costUsd += num(row.est_cost_usd);
  }
  for (const [id, cost] of callCost) {
    const s = entry(id);
    // The per-call log is the fuller record of what a pupil cost.
    s.costUsd = Math.max(s.costUsd, cost);
  }

  const students = [...byUser.values()].sort((a, b) => b.costUsd - a.costUsd || b.questions - a.questions);
  const spent = students.reduce((sum, s) => sum + s.costUsd, 0);
  return {
    students: students.slice(0, limit),
    anonymous,
    activeStudents: students.length,
    costPerActiveStudent: students.length ? spent / students.length : 0,
  };
}

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getCaller, unauthorised } from "@/lib/homework/store";
import {
  summariseSignups,
  summariseSpend,
  summariseStudents,
  type AccountRow,
  type CallRow,
  type ProfileRow,
  type UsageRow,
} from "@/lib/admin-dashboard";

export const maxDuration = 60;

const noStore = { headers: { "Cache-Control": "private, no-store" } };
/** Rows read per table: plenty for now, and the page says when it is hit. */
const MAX_ROWS = 50_000;
const PAGE = 1000;

async function allAccounts(): Promise<AccountRow[]> {
  const out: AccountRow[] = [];
  for (let page = 1; page <= 100; page++) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: PAGE });
    if (error) throw new Error(`accounts: ${error.message}`);
    out.push(...data.users.map((u) => ({ id: u.id, email: u.email ?? null, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at ?? null })));
    if (data.users.length < PAGE) break;
  }
  return out;
}

/** Every row since a date, a page at a time (Supabase sends at most 1,000 at once). */
async function rowsSince<T>(table: string, columns: string, since: string | null): Promise<{ rows: T[]; missing: boolean; capped: boolean }> {
  const rows: T[] = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    let query = supabaseAdmin.from(table).select(columns).order("created_at", { ascending: false }).range(from, from + PAGE - 1);
    if (since) query = query.gte("created_at", since);
    const { data, error } = await query;
    if (error) {
      if (/does not exist|schema cache|relation/i.test(error.message)) return { rows: [], missing: true, capped: false };
      throw new Error(`${table}: ${error.message}`);
    }
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGE) return { rows, missing: false, capped: false };
  }
  return { rows, missing: false, capped: true };
}

/**
 * GET /api/admin/dashboard?days=30   (days: 7, 30, 90 or 0 for all time)
 *
 * Sign-ups, usage per student and spend per API, for the site's admins only.
 */
export async function GET(req: NextRequest) {
  const caller = await getCaller();
  if (!caller) return unauthorised();
  if (caller.role !== "admin") return NextResponse.json({ error: "Admins only." }, { status: 403 });

  const asked = Number(req.nextUrl.searchParams.get("days") ?? 30);
  const days = [0, 7, 30, 90].includes(asked) ? asked : 30;
  const now = new Date();
  const since = days ? new Date(now.getTime() - days * 86_400_000).toISOString() : null;

  try {
    const [accounts, profiles, usage, calls] = await Promise.all([
      allAccounts(),
      supabaseAdmin.from("profiles").select("id, role, subscription_status").limit(MAX_ROWS),
      rowsSince<UsageRow>("ai_usage_log", "user_id, mode, input_tokens, output_tokens, est_cost_usd, cached, created_at", since),
      rowsSince<CallRow>(
        "ai_call_log",
        "provider, model, feature, user_id, input_tokens, output_tokens, characters, cost_usd, cost_known, created_at",
        since,
      ),
    ]);
    const profileRows = (profiles.data ?? []) as ProfileRow[];
    const chartDays = days || 90;
    return NextResponse.json(
      {
        days,
        generatedAt: now.toISOString(),
        signups: summariseSignups(accounts, profileRows, chartDays, now),
        spend: summariseSpend(calls.rows, chartDays, now),
        students: summariseStudents(usage.rows, calls.rows, accounts, profileRows),
        chatQuestions: usage.rows.length,
        callLogReady: !calls.missing,
        capped: usage.capped || calls.capped,
      },
      noStore,
    );
  } catch (err) {
    console.error("[AdminDashboard]", err);
    return NextResponse.json({ error: "Could not load the dashboard." }, { status: 500 });
  }
}

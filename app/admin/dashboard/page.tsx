"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Coins, Loader2, MessageSquare, RefreshCw, UserPlus, Users } from "lucide-react";
import { PROVIDER_NAMES, type SignupSummary, type SpendLine, type SpendSummary, type StudentSummary } from "@/lib/admin-dashboard";
import SchoolsOverview from "@/components/admin/SchoolsOverview";

interface Dashboard {
  days: number;
  generatedAt: string;
  signups: SignupSummary;
  spend: SpendSummary;
  students: StudentSummary;
  chatQuestions: number;
  callLogReady: boolean;
  capped: boolean;
}

const PERIODS = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 0, label: "All time" },
];

const PROVIDER_COLOURS: Record<string, string> = {
  openai: "bg-emerald-500",
  anthropic: "bg-orange-400",
  google: "bg-sky-500",
  elevenlabs: "bg-violet-500",
};

const usd = (n: number) => (n >= 100 ? `$${n.toFixed(0)}` : n >= 1 ? `$${n.toFixed(2)}` : `$${n.toFixed(3)}`);
const count = (n: number) => n.toLocaleString("en-GB");
const tokens = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));
const shortDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function Card({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail?: string }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        {icon} {label}
      </div>
      <p className="mt-2 text-3xl font-extrabold text-gray-900 tabular-nums">{value}</p>
      {detail && <p className="mt-1 text-xs text-gray-500">{detail}</p>}
    </div>
  );
}

/** Bars for a series of days; each bar may be split by provider. */
function DayBars({
  points,
  format,
}: {
  points: Array<{ date: string; value: number; parts?: Record<string, number> }>;
  format: (n: number) => string;
}) {
  const max = Math.max(...points.map((p) => p.value), 0);
  if (max === 0) return <p className="text-sm text-gray-400 py-8 text-center">Nothing in this period yet.</p>;
  return (
    <div>
      <div className="flex items-end gap-[2px] h-36" role="img" aria-label="Chart by day">
        {points.map((p) => (
          <div key={p.date} className="flex-1 h-full flex flex-col justify-end group relative" title={`${shortDate(p.date)}: ${format(p.value)}`}>
            {p.parts ? (
              Object.entries(p.parts)
                .filter(([, v]) => v > 0)
                .map(([provider, v]) => (
                  <div key={provider} className={PROVIDER_COLOURS[provider] ?? "bg-gray-400"} style={{ height: `${(v / max) * 100}%` }} />
                ))
            ) : (
              <div className="bg-indigo-500 rounded-t-sm" style={{ height: `${(p.value / max) * 100}%` }} />
            )}
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-gray-400 mt-1.5">
        <span>{shortDate(points[0].date)}</span>
        <span>{shortDate(points[points.length - 1].date)}</span>
      </div>
    </div>
  );
}

function SpendTable({ title, rows, names = {} }: { title: string; rows: SpendLine[]; names?: Record<string, string> }) {
  const total = rows.reduce((s, r) => s + r.costUsd, 0);
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 overflow-x-auto">
      <h2 className="font-bold text-gray-900 mb-3">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-400">No calls logged in this period.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
              <th className="py-1.5 pr-3 font-medium">Name</th>
              <th className="py-1.5 pr-3 font-medium text-right">Calls</th>
              <th className="py-1.5 pr-3 font-medium text-right">Tokens in / out</th>
              <th className="py-1.5 pr-3 font-medium text-right">Characters</th>
              <th className="py-1.5 font-medium text-right">Cost</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="border-b border-gray-50 last:border-0">
                <td className="py-1.5 pr-3 text-gray-900">{names[r.name] ?? r.name}</td>
                <td className="py-1.5 pr-3 text-right tabular-nums text-gray-700">{count(r.calls)}</td>
                <td className="py-1.5 pr-3 text-right tabular-nums text-gray-700">
                  {tokens(r.inputTokens)} / {tokens(r.outputTokens)}
                </td>
                <td className="py-1.5 pr-3 text-right tabular-nums text-gray-700">{r.characters ? tokens(r.characters) : "–"}</td>
                <td className="py-1.5 text-right tabular-nums font-semibold text-gray-900">
                  {usd(r.costUsd)}
                  <span className="ml-1.5 text-xs font-normal text-gray-400">{total ? Math.round((r.costUsd / total) * 100) : 0}%</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default function AdminDashboardPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show loading before a new fetch
    setLoading(true);
    fetch(`/api/admin/dashboard?days=${days}`)
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.status === 401) setError("Please sign in with your admin account.");
        else if (res.status === 403) setError("This page is for the site's admins.");
        else if (!res.ok) setError(body.error || "Could not load the dashboard.");
        else {
          setError(null);
          setData(body as Dashboard);
        }
      })
      .catch(() => !cancelled && setError("Could not reach Mathrix."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [days, reload]);

  const s = data?.signups;
  const spend = data?.spend;
  const students = data?.students;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="bg-white border-b border-gray-200 px-5 sm:px-8 py-4 flex flex-wrap items-center gap-3">
        <Link href="/" className="text-sm text-gray-500 hover:text-gray-900 inline-flex items-center gap-1">
          <ArrowLeft size={14} /> Mathrix
        </Link>
        <h1 className="text-lg font-bold">Admin dashboard</h1>
        <Link href="/admin/schools" className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">
          Schools
        </Link>
        <Link href="/admin/alevel-solutions" className="mr-auto text-sm font-semibold text-indigo-600 hover:text-indigo-800">
          A-level solutions
        </Link>
        <div className="flex gap-1 rounded-xl bg-gray-100 p-1" role="group" aria-label="Period">
          {PERIODS.map((p) => (
            <button
              key={p.days}
              onClick={() => setDays(p.days)}
              aria-pressed={days === p.days}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${days === p.days ? "bg-white shadow-sm text-gray-900" : "text-gray-600 hover:text-gray-900"}`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <button onClick={() => setReload((n) => n + 1)} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100" aria-label="Refresh">
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        </button>
      </header>

      <main className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        {error ? (
          <p className="text-center text-gray-700 py-20">{error}</p>
        ) : !data || !s || !spend || !students ? (
          <div className="py-24 text-center text-gray-500" role="status">
            <Loader2 className="mx-auto animate-spin text-indigo-500 mb-3" /> Loading…
          </div>
        ) : (
          <>
            {!data.callLogReady && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex gap-3">
                <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                <p>
                  Spend per API is not being recorded yet. Run <code className="font-mono">scripts/sql/ai-call-log.sql</code> once in
                  the Supabase SQL editor; every OpenAI, Claude, Gemini, Google voice and ElevenLabs call is logged from then on. Until then, the
                  costs below come from the chat&apos;s own log only.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card icon={<Users size={16} />} label="Students signed up" value={count(s.total)} detail={`${count(s.active7)} signed in this week`} />
              <Card
                icon={<UserPlus size={16} />}
                label="New sign-ups"
                value={count(s.last7)}
                detail={`this week · ${count(s.last30)} in 30 days · ${count(s.today)} today`}
              />
              <Card
                icon={<MessageSquare size={16} />}
                label="Questions asked"
                value={count(data.chatQuestions)}
                detail={`${count(students.activeStudents)} students · ${count(students.anonymous.questions)} from visitors`}
              />
              <Card
                icon={<Coins size={16} />}
                label="AI spend"
                value={usd(data.callLogReady ? spend.total.costUsd : students.students.reduce((t, x) => t + x.costUsd, 0) + students.anonymous.costUsd)}
                detail={`${usd(students.costPerActiveStudent)} per active student`}
              />
            </div>

            <SchoolsOverview days={days} />

            <div className="grid lg:grid-cols-2 gap-4">
              <section className="rounded-2xl border border-gray-200 bg-white p-5">
                <h2 className="font-bold text-gray-900">Sign-ups per day</h2>
                <p className="text-xs text-gray-500 mb-3">
                  {Object.entries(s.byPlan)
                    .map(([plan, n]) => `${plan}: ${count(n)}`)
                    .join(" · ")}
                </p>
                <DayBars points={s.perDay.map((d) => ({ date: d.date, value: d.count }))} format={(n) => `${n} sign-ups`} />
              </section>
              <section className="rounded-2xl border border-gray-200 bg-white p-5">
                <h2 className="font-bold text-gray-900">AI spend per day</h2>
                <p className="text-xs text-gray-500 mb-3 flex flex-wrap gap-x-3">
                  {Object.entries(PROVIDER_NAMES).map(([id, name]) => (
                    <span key={id} className="inline-flex items-center gap-1">
                      <span className={`w-2.5 h-2.5 rounded-sm ${PROVIDER_COLOURS[id]}`} /> {name}
                    </span>
                  ))}
                </p>
                <DayBars points={spend.perDay.map((d) => ({ date: d.date, value: d.costUsd, parts: d.byProvider }))} format={usd} />
              </section>
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              <SpendTable title="Cost by API" rows={spend.byProvider} names={PROVIDER_NAMES} />
              <SpendTable title="Cost by model" rows={spend.byModel} />
            </div>
            <SpendTable title="Cost by feature" rows={spend.byFeature} />

            <section className="rounded-2xl border border-gray-200 bg-white p-5 overflow-x-auto">
              <h2 className="font-bold text-gray-900">Usage per student</h2>
              <p className="text-xs text-gray-500 mb-3">
                The {students.students.length} students who cost the most in this period. Questions and tokens are from the chat; cost
                includes speech and lessons once the per-call log is running.
              </p>
              {students.students.length === 0 ? (
                <p className="text-sm text-gray-400">No signed-in student has asked a question in this period.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
                      <th className="py-1.5 pr-3 font-medium">Student</th>
                      <th className="py-1.5 pr-3 font-medium">Plan</th>
                      <th className="py-1.5 pr-3 font-medium text-right">Questions</th>
                      <th className="py-1.5 pr-3 font-medium text-right">Tokens in / out</th>
                      <th className="py-1.5 font-medium text-right">Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.students.map((st) => (
                      <tr key={st.userId} className="border-b border-gray-50 last:border-0">
                        <td className="py-1.5 pr-3 text-gray-900">
                          {st.email ?? <span className="text-gray-400">{st.userId.slice(0, 8)}…</span>}
                          {st.joined && <span className="block text-[11px] text-gray-400">joined {shortDate(st.joined.slice(0, 10))}</span>}
                        </td>
                        <td className="py-1.5 pr-3 text-gray-700">{st.plan}</td>
                        <td className="py-1.5 pr-3 text-right tabular-nums text-gray-700">{count(st.questions)}</td>
                        <td className="py-1.5 pr-3 text-right tabular-nums text-gray-700">
                          {tokens(st.inputTokens)} / {tokens(st.outputTokens)}
                        </td>
                        <td className="py-1.5 text-right tabular-nums font-semibold text-gray-900">{usd(st.costUsd)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <p className="text-xs text-gray-500 mt-3">
                Visitors not signed in: {count(students.anonymous.questions)} questions, {usd(students.anonymous.costUsd)}.
              </p>
            </section>

            <p className="text-xs text-gray-400">
              Costs are estimates in US dollars from each provider&apos;s list prices (lib/ai-cost.ts); ElevenLabs uses
              ELEVENLABS_USD_PER_1K_CHARS. Check them against the providers&apos; bills.
              {spend.unpriced > 0 && ` ${spend.unpriced} calls used a model with no price set and count as $0.`}
              {data.capped && " Only the most recent 50,000 rows of each log were read."} Updated{" "}
              {new Date(data.generatedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}.
            </p>
          </>
        )}
      </main>
    </div>
  );
}

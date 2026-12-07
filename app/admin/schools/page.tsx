"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import TeacherShell, { stateFor, type PageState } from "@/components/homework/TeacherShell";

interface SchoolRow {
  id: string;
  name: string;
  urn: string | null;
  postcode: string | null;
  status: "pending" | "trial" | "active" | "suspended" | "declined";
  stage: "ks2" | "gcse";
  trialEndsAt: string | null;
  licenceEndsAt: string | null;
  contactName: string | null;
  contactRole: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  pupilEstimate: number | null;
  createdAt: string;
  access: boolean;
  label: string;
  admins: number;
  teachers: number;
  pupils: number;
  classes: number;
}

const FILTERS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Waiting" },
  { id: "live", label: "With access" },
  { id: "closed", label: "No access" },
] as const;

const tone: Record<SchoolRow["status"], string> = {
  pending: "bg-amber-100 text-amber-800",
  trial: "bg-sky-100 text-sky-800",
  active: "bg-emerald-100 text-emerald-800",
  suspended: "bg-slate-200 text-slate-700",
  declined: "bg-red-100 text-red-700",
};

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Schools that have signed up: approve them, start or extend a trial, or give a paid licence. Site admins only. */
export default function AdminSchoolsPage() {
  const [state, setState] = useState<PageState>("loading");
  const [schools, setSchools] = useState<SchoolRow[]>([]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ good: boolean; text: string } | null>(null);
  const [until, setUntil] = useState<Record<string, string>>({});

  async function load() {
    const res = await fetch("/api/admin/schools", { cache: "no-store" });
    const body = await res.json().catch(() => null);
    const next = stateFor(res.status, body);
    if (next === "ready") setSchools(body?.schools ?? []);
    setState(next);
  }

  useEffect(() => {
    queueMicrotask(() => void load());
  }, []);

  async function act(school: SchoolRow, action: string, extra: Record<string, unknown> = {}) {
    setBusy(`${school.id}:${action}`);
    setMessage(null);
    const res = await fetch("/api/admin/schools", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: school.id, action, ...extra }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(null);
    if (!res?.ok) return setMessage({ good: false, text: body.error || "Could not change the school." });
    setSchools((list) => list.map((s) => (s.id === school.id ? { ...s, ...body.school } : s)));
    setMessage({ good: true, text: `${school.name}: ${body.school?.label ?? "saved"}.` });
  }

  const shown = schools.filter((s) =>
    filter === "all" ? true : filter === "pending" ? s.status === "pending" : filter === "live" ? s.access : !s.access && s.status !== "pending",
  );
  const button = "rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-50";

  return (
    <TeacherShell
      title="Schools"
      back={{ href: "/admin/dashboard", label: "Dashboard" }}
      state={state}
      wide
      forbiddenText="This page is for the site's admins."
      setupText="Schools need one script run first: scripts/sql/schools.sql, in the Supabase SQL editor."
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Schools</h1>
          <p className="mt-1 text-sm text-slate-600">
            Approving a school starts its 30-day free trial. Its teachers and pupils have full access while the trial or licence lasts.
          </p>
        </div>
        <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${filter === f.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}
            >
              {f.label}
              {f.id === "pending" && schools.some((s) => s.status === "pending") ? ` (${schools.filter((s) => s.status === "pending").length})` : ""}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <p className={`mt-4 rounded-xl px-3 py-2 text-sm ${message.good ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{message.text}</p>
      )}

      {shown.length === 0 && (
        <p className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          {schools.length === 0 ? "No school has signed up yet. Send them to mathrix.co.uk/schools." : "No schools here."}
        </p>
      )}

      <div className="mt-5 space-y-3">
        {shown.map((s) => (
          <div key={s.id} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 text-lg font-bold">
                  {s.name}
                  <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${s.stage === "ks2" ? "bg-violet-100 text-violet-800" : "bg-indigo-100 text-indigo-800"}`}>
                    {s.stage === "ks2" ? "KS2" : "GCSE"}
                  </span>
                </p>
                <p className="text-sm text-slate-600">
                  {[s.postcode, s.urn ? `URN ${s.urn}` : null, s.pupilEstimate ? `about ${s.pupilEstimate} pupils` : null].filter(Boolean).join(" · ")}
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  {s.contactName}
                  {s.contactRole ? `, ${s.contactRole}` : ""} ·{" "}
                  <a href={`mailto:${s.contactEmail}`} className="text-indigo-600 hover:underline">
                    {s.contactEmail}
                  </a>
                  {s.contactPhone ? ` · ${s.contactPhone}` : ""}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Signed up {day(s.createdAt)} · {s.teachers + s.admins} staff · {s.pupils} pupils · {s.classes} classes
                </p>
              </div>
              <span className="flex flex-col items-end gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${tone[s.status]}`}>{s.label}</span>
                <Link href={`/school?id=${s.id}`} className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">
                  Open dashboard →
                </Link>
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {s.status === "pending" && (
                <button type="button" disabled={!!busy} onClick={() => act(s, "approve")} className={`${button} border-indigo-600 bg-indigo-600 text-white`}>
                  {busy === `${s.id}:approve` ? <Loader2 className="inline h-3 w-3 animate-spin" /> : "Approve: start 30-day trial"}
                </button>
              )}
              {s.status !== "pending" && s.status !== "active" && (
                <button type="button" disabled={!!busy} onClick={() => act(s, "extend", { days: 30 })} className={`${button} border-slate-300`}>
                  {s.status === "trial" ? "Add 30 days to trial" : "Restart with 30-day trial"}
                </button>
              )}
              <span className="inline-flex items-center gap-1">
                <input
                  type="date"
                  value={until[s.id] ?? ""}
                  onChange={(e) => setUntil((u) => ({ ...u, [s.id]: e.target.value }))}
                  className="rounded-lg border border-slate-300 px-2 py-1 text-xs"
                  aria-label={`Paid licence end date for ${s.name}`}
                />
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={() => act(s, "activate", { until: until[s.id] || null })}
                  className={`${button} border-emerald-600 text-emerald-700`}
                >
                  {s.status === "active" ? "Change licence end" : "Paid licence"}
                </button>
              </span>
              {s.status !== "suspended" && s.status !== "pending" && s.status !== "declined" && (
                <button type="button" disabled={!!busy} onClick={() => act(s, "suspend")} className={`${button} border-slate-300 text-slate-700`}>
                  Suspend
                </button>
              )}
              <button
                type="button"
                disabled={!!busy}
                onClick={() => act(s, "setStage", { stage: s.stage === "ks2" ? "gcse" : "ks2" })}
                className={`${button} border-slate-300 text-slate-700`}
              >
                Change to {s.stage === "ks2" ? "GCSE" : "KS2"}
              </button>
              {s.status === "pending" && (
                <button type="button" disabled={!!busy} onClick={() => act(s, "decline")} className={`${button} border-red-300 text-red-700`}>
                  Decline
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </TeacherShell>
  );
}

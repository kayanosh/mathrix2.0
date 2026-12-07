"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ClipboardList, GraduationCap, Loader2, School, Users } from "lucide-react";
import { scoreTone } from "@/components/homework/ResultsGrid";
import type { SchoolsOverview as Overview } from "@/lib/school-overview";

const pct = (value: number | null) => (value === null ? "—" : `${value}%`);
const count = (n: number) => n.toLocaleString("en-GB");
const ago = (iso: string | null) => {
  if (!iso) return "never";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
};

const statusTone: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  trial: "bg-sky-100 text-sky-800",
  active: "bg-emerald-100 text-emerald-800",
  suspended: "bg-gray-200 text-gray-700",
  declined: "bg-red-100 text-red-700",
};

function Tile({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail?: string }) {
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

/**
 * The admin dashboard's schools section: every school's people, classes and
 * homework, the network's totals, and the classes with the most overdue work.
 * Each school opens its own dashboard, where the site's admin can change anything.
 */
export default function SchoolsOverview({ days }: { days: number }) {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    fetch(`/api/admin/schools/overview?days=${days}`, { cache: "no-store" })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!live) return;
        if (!res.ok) setError(body?.error || "Could not load the schools.");
        else {
          setError("");
          setData(body);
        }
      })
      .catch(() => live && setError("Could not load the schools."));
    return () => {
      live = false;
    };
  }, [days]);

  const period = days ? `in ${days} days` : "all time";

  if (error) return <p className="rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-600">{error}</p>;
  if (!data) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white py-10 text-center text-sm text-gray-500" role="status">
        <Loader2 className="mx-auto mb-2 animate-spin text-indigo-500" /> Loading schools…
      </div>
    );
  }
  const n = data.network;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-lg font-bold text-gray-900">Schools</h2>
        <Link href="/admin/schools" className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">
          Approve schools and licences →
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Tile
          icon={<School size={16} />}
          label="Schools"
          value={count(n.schools)}
          detail={`${n.byStatus.active ?? 0} paid · ${n.byStatus.trial ?? 0} on trial · ${n.byStatus.pending ?? 0} waiting · ${n.ks2} KS2, ${n.gcse} GCSE`}
        />
        <Tile
          icon={<Users size={16} />}
          label="Teachers and pupils"
          value={`${count(n.teachers)} / ${count(n.pupils)}`}
          detail={`${count(n.classes)} classes · ${count(n.pendingInvites)} invitations not yet accepted`}
        />
        <Tile
          icon={<ClipboardList size={16} />}
          label={`Homework set ${period}`}
          value={count(n.setInPeriod)}
          detail={`${count(n.handInsInPeriod)} handed in ${period} · ${count(n.totals.homeworkSet)} in all`}
        />
        <Tile
          icon={<GraduationCap size={16} />}
          label="Handed in · average mark"
          value={`${pct(n.totals.completion)} · ${pct(n.totals.average)}`}
          detail={`${count(n.totals.overdue)} pieces overdue across all schools`}
        />
      </div>

      <section className="rounded-2xl border border-gray-200 bg-white p-5 overflow-x-auto">
        <h3 className="font-bold text-gray-900">Every school</h3>
        <p className="text-xs text-gray-500 mb-3">Open a school to see each teacher&apos;s classes and pupils, and to change anything there.</p>
        {data.schools.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">No school has signed up yet.</p>
        ) : (
          <table className="w-full min-w-[1040px] text-sm [&_td]:px-2 [&_th]:px-2 [&_th]:whitespace-nowrap">
            <thead className="text-left text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="py-2 font-semibold">School</th>
                <th className="py-2 font-semibold">Licence</th>
                <th className="py-2 font-semibold">Super admin</th>
                <th className="py-2 text-right font-semibold">Teachers</th>
                <th className="py-2 text-right font-semibold">Pupils</th>
                <th className="py-2 text-right font-semibold">Classes</th>
                <th className="py-2 text-right font-semibold">Set {days ? `(${days}d)` : ""}</th>
                <th className="py-2 text-right font-semibold">Handed in</th>
                <th className="py-2 text-right font-semibold">Average</th>
                <th className="py-2 text-right font-semibold">Overdue</th>
                <th className="py-2 text-right font-semibold">Last active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.schools.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50">
                  <td className="py-2.5">
                    <Link href={`/school?id=${s.id}`} className="font-semibold text-indigo-700 hover:underline">
                      {s.name}
                    </Link>
                    <span className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${s.stage === "ks2" ? "bg-violet-100 text-violet-800" : "bg-indigo-100 text-indigo-800"}`}>
                      {s.stage === "ks2" ? "KS2" : "GCSE"}
                    </span>
                    {s.postcode && <span className="block text-xs text-gray-500">{s.postcode}</span>}
                  </td>
                  <td className="py-2.5">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${statusTone[s.status] ?? ""}`}>{s.label}</span>
                  </td>
                  <td className="py-2.5 text-gray-700">
                    {s.superAdmins.map((a) => a.name || a.email).join(", ") || <span className="text-gray-400">—</span>}
                    {s.superAdmins[0]?.email && <span className="block text-xs text-gray-500">{s.superAdmins[0].email}</span>}
                  </td>
                  <td className="py-2.5 text-right tabular-nums">{s.teachers}</td>
                  <td className="py-2.5 text-right tabular-nums">{s.pupils}</td>
                  <td className="py-2.5 text-right tabular-nums">{s.classes}</td>
                  <td className="py-2.5 text-right tabular-nums">{s.setInPeriod}</td>
                  <td className="py-2.5 text-right tabular-nums">{pct(s.totals.completion)}</td>
                  <td className="py-2.5 text-right">
                    <span className={`rounded-md px-1.5 py-0.5 text-xs font-bold tabular-nums ${scoreTone(s.totals.average)}`}>{pct(s.totals.average)}</span>
                  </td>
                  <td className={`py-2.5 text-right tabular-nums ${s.totals.overdue ? "font-semibold text-rose-700" : "text-gray-400"}`}>{s.totals.overdue}</td>
                  <td className="py-2.5 text-right text-gray-600">{ago(s.lastActivity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {data.needsALook.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 overflow-x-auto">
          <h3 className="flex items-center gap-2 font-bold text-amber-900">
            <AlertTriangle size={16} /> Classes that need a look
          </h3>
          <p className="text-xs text-amber-800 mb-3">The classes with the most homework past its due date and not done.</p>
          <table className="w-full min-w-[640px] text-sm [&_td]:px-2 [&_th]:px-2 [&_th]:whitespace-nowrap">
            <thead className="text-left text-xs uppercase tracking-wider text-amber-800">
              <tr>
                <th className="py-1.5 font-semibold">Class</th>
                <th className="py-1.5 font-semibold">School</th>
                <th className="py-1.5 font-semibold">Teacher</th>
                <th className="py-1.5 text-right font-semibold">Pupils</th>
                <th className="py-1.5 text-right font-semibold">Overdue</th>
                <th className="py-1.5 text-right font-semibold">Handed in</th>
                <th className="py-1.5 text-right font-semibold">Average</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100">
              {data.needsALook.map((c) => (
                <tr key={c.classId}>
                  <td className="py-2">
                    <Link href={`/teacher/classes/${c.classId}`} className="font-semibold text-indigo-700 hover:underline">
                      {c.className}
                    </Link>
                  </td>
                  <td className="py-2">
                    <Link href={`/school?id=${c.schoolId}`} className="text-gray-700 hover:underline">
                      {c.schoolName}
                    </Link>
                  </td>
                  <td className="py-2 text-gray-700">{c.teacher}</td>
                  <td className="py-2 text-right tabular-nums">{c.pupils}</td>
                  <td className="py-2 text-right font-semibold tabular-nums text-rose-700">{c.overdue}</td>
                  <td className="py-2 text-right tabular-nums">{pct(c.completion)}</td>
                  <td className="py-2 text-right tabular-nums">{pct(c.average)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import type { OverviewRow } from "@/lib/homework/summary";
import { scoreTone } from "./ResultsGrid";

interface HomeworkColumn {
  id: string;
  title: string;
  dueDate: string | null;
  /** "learn" homework is tracked by stars and has no score. */
  kind?: "questions" | "learn";
}

interface Props {
  homework: HomeworkColumn[];
  rows: OverviewRow[];
  pupilHref: (pupilId: string) => string;
  homeworkHref: (homeworkId: string) => string;
  /** How many stars each pupil has earned in all. Left out, the column is not shown. */
  starCounts?: Record<string, number>;
}

const shortDate = (date: string | null) =>
  date ? new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "";

/** The class at a glance: a row for each pupil, a column for each piece of homework. */
export default function ClassOverview({ homework, rows, pupilHref, homeworkHref, starCounts }: Props) {
  if (rows.length === 0) {
    return <p className="rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">No pupils in this class yet.</p>;
  }
  // Oldest on the left, so the table reads forward through the term.
  const columns = [...homework].reverse();
  const indexOf = new Map(homework.map((hw, i) => [hw.id, i]));

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-xs font-semibold text-slate-500">
            <th className="sticky left-0 z-10 bg-white px-4 py-3 uppercase tracking-wider">Pupil</th>
            {columns.map((hw) => (
              <th key={hw.id} className="max-w-[7.5rem] px-2 py-3 text-center align-bottom font-semibold">
                <Link href={homeworkHref(hw.id)} className="block truncate text-slate-700 hover:text-indigo-700 hover:underline" title={hw.title}>
                  {hw.title}
                </Link>
                <span className="block text-[10px] font-normal text-slate-400">{shortDate(hw.dueDate) || "No date"}</span>
              </th>
            ))}
            <th className="px-3 py-3 text-center uppercase tracking-wider">Average</th>
            <th className="px-3 py-3 text-center uppercase tracking-wider">Missing</th>
            {starCounts && <th className="px-3 py-3 text-center uppercase tracking-wider">Stars</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.pupil.id} className="border-b border-slate-100 last:border-0">
              <td className="sticky left-0 z-10 whitespace-nowrap bg-white px-4 py-2.5 font-medium">
                <Link href={pupilHref(row.pupil.id)} className="text-slate-900 hover:text-indigo-700 hover:underline">
                  {row.pupil.name}
                </Link>
              </td>
              {columns.map((hw) => {
                const cell = row.cells[indexOf.get(hw.id) ?? 0];
                return (
                  <td key={hw.id} className="px-2 py-2 text-center">
                    {cell.status === null ? (
                      <span className="text-xs text-slate-300" title="Not set for this pupil">·</span>
                    ) : cell.stars !== undefined ? (
                      // A skill to learn: stars earned of stars set.
                      <span
                        className={`inline-block min-w-[3rem] rounded-lg px-2 py-1 text-xs font-bold tabular-nums ${
                          cell.status === "not_started" ? "border border-dashed border-rose-300 text-rose-500" : "bg-amber-100 text-amber-800"
                        }`}
                        title={cell.status === "not_started" ? "Star not earned yet" : cell.status === "done_late" ? "Star earned, late" : "Star earned"}
                      >
                        ★ {cell.stars}
                        {cell.status === "done_late" ? " *" : ""}
                      </span>
                    ) : cell.status === "not_started" ? (
                      <span className="inline-block min-w-[3rem] rounded-lg border border-dashed border-rose-300 px-2 py-1 text-xs font-semibold text-rose-500" title="Not handed in">
                        —
                      </span>
                    ) : (
                      <span
                        className={`inline-block min-w-[3rem] rounded-lg px-2 py-1 text-xs font-bold tabular-nums ${scoreTone(cell.percent)}`}
                        title={cell.status === "done_late" ? "Handed in late" : "Handed in"}
                      >
                        {cell.percent}%{cell.status === "done_late" ? " *" : ""}
                      </span>
                    )}
                  </td>
                );
              })}
              <td className="px-3 py-2 text-center">
                <span className={`inline-block min-w-[3rem] rounded-lg px-2 py-1 text-xs font-bold tabular-nums ${scoreTone(row.average)}`}>
                  {row.average === null ? "—" : `${row.average}%`}
                </span>
              </td>
              <td className={`px-3 py-2 text-center text-sm font-semibold tabular-nums ${row.missing > 0 ? "text-rose-600" : "text-slate-300"}`}>
                {row.missing}
              </td>
              {starCounts && (
                <td className="px-3 py-2 text-center text-sm font-semibold tabular-nums text-amber-600">
                  {starCounts[row.pupil.id] ? `★ ${starCounts[row.pupil.id]}` : <span className="text-slate-300">0</span>}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {homework.length === 0 && (
        <p className="border-t border-slate-100 px-4 py-4 text-center text-sm text-slate-500">No homework set yet.</p>
      )}
      <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400">
        Scores are each pupil&apos;s first go. ★ is a skill set to learn: stars earned of stars set. A dashed box is not done. * done late.
      </p>
    </div>
  );
}

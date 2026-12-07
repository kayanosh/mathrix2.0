"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ClipboardList, Download, Star } from "lucide-react";
import ClassOverview from "@/components/homework/ClassOverview";
import { scoreTone } from "@/components/homework/ResultsGrid";
import TeacherShell, { stateFor, type PageState } from "@/components/homework/TeacherShell";
import { downloadText, fileName } from "@/lib/homework/download";
import { toCsv, type ClassGap } from "@/lib/homework/learn";
import type { OverviewRow } from "@/lib/homework/summary";

interface HomeworkRow {
  id: string;
  kind: "questions" | "learn";
  title: string;
  topicName: string;
  dueDate: string | null;
  questionCount: number;
  setFor: number;
  handedIn: number;
  average: number | null;
}

interface Data {
  /** canEdit is false for a school's super admin looking at another teacher's class. */
  class: { id: string; name: string; joinCode: string; canEdit?: boolean };
  homework: HomeworkRow[];
  overview: OverviewRow[];
  starCounts: Record<string, number>;
  gaps: ClassGap[];
}

const shortDate = (date: string | null) => (date ? new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");

/** One class at a glance: every pupil against every piece of homework. */
export default function ClassResultsPage({ params }: { params: Promise<{ classId: string }> }) {
  const { classId } = use(params);
  const [state, setState] = useState<PageState>("loading");
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    let live = true;
    fetch(`/api/classes?classId=${encodeURIComponent(classId)}`)
      .then(async (res) => ({ res, body: await res.json().catch(() => null) }))
      .then(({ res, body }) => {
        if (!live) return;
        const next = stateFor(res.status, body);
        if (next === "ready") setData(body);
        setState(next);
      })
      .catch(() => live && setState("missing"));
    return () => {
      live = false;
    };
  }, [classId]);

  /** The grid as a file a spreadsheet opens: one row a pupil, one column a homework. */
  function downloadMarks() {
    if (!data) return;
    // Oldest first, to read forward through the term like the grid.
    const columns = [...data.homework].reverse();
    const indexOf = new Map(data.homework.map((hw, i) => [hw.id, i]));
    const cellText = (row: OverviewRow, hw: HomeworkRow) => {
      const cell = row.cells[indexOf.get(hw.id) ?? 0];
      if (!cell || cell.status === null) return "not set";
      if (cell.stars !== undefined) return cell.status === "not_started" ? `not yet (${cell.stars} stars)` : `star earned${cell.status === "done_late" ? " (late)" : ""}`;
      if (cell.status === "not_started") return "not handed in";
      return `${cell.percent}%${cell.status === "done_late" ? " (late)" : ""}`;
    };
    const rows = [
      ["Pupil", ...columns.map((hw) => `${hw.title}${hw.dueDate ? ` (due ${shortDate(hw.dueDate)})` : ""}`), "Average %", "Not done", "Stars"],
      ...data.overview.map((row) => [row.pupil.name, ...columns.map((hw) => cellText(row, hw)), row.average ?? "", row.missing, data.starCounts[row.pupil.id] ?? 0]),
    ];
    downloadText(`${fileName(data.class.name, "marks")}.csv`, toCsv(rows));
  }

  return (
    <TeacherShell
      title={data?.class.name ?? "Class"}
      back={data?.class.canEdit === false ? { href: "/school", label: "School" } : { href: "/teacher/classes", label: "My classes" }}
      state={state}
      wide
      actions={
        data?.class.canEdit === false ? null : (
        <Link
          href={`/teacher/assign?classId=${classId}`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <ClipboardList size={14} /> Set homework
        </Link>
        )
      }
    >
      {data && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{data.class.name}</h1>
              <p className="mt-1 text-sm text-slate-600">Press a pupil for their report, or a homework title for its results.</p>
            </div>
            {data.overview.length > 0 && data.homework.length > 0 && (
              <button
                type="button"
                onClick={downloadMarks}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Download size={15} /> Download marks
              </button>
            )}
          </div>

          <ClassOverview
            homework={data.homework}
            rows={data.overview}
            starCounts={data.starCounts}
            pupilHref={(id) => `/teacher/classes/${classId}/pupil/${id}`}
            homeworkHref={(id) => `/teacher/homework/${id}`}
          />

          {data.gaps.length > 0 && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50">
              <p className="flex items-center gap-2 border-b border-amber-200 px-4 py-3 text-xs font-bold uppercase tracking-wider text-amber-800">
                <AlertTriangle size={14} /> What the class finds hard
              </p>
              <ul className="divide-y divide-amber-100">
                {data.gaps.map((gap) => (
                  <li key={gap.skill} className="flex items-center gap-3 px-4 py-3 text-sm">
                    <span className="min-w-0 flex-1 font-medium text-slate-900">{gap.skill}</span>
                    <span className="flex-shrink-0 text-slate-600">
                      {gap.pupils} {gap.pupils === 1 ? "pupil" : "pupils"}
                    </span>
                    <span className="flex-shrink-0 rounded-lg bg-rose-100 px-2 py-1 text-xs font-bold tabular-nums text-rose-800">
                      {gap.wrong} of {gap.asked} wrong
                    </span>
                  </li>
                ))}
              </ul>
              <p className="border-t border-amber-200 px-4 py-2 text-[11px] text-amber-900/70">From first goes at marked homework. These are the skills to teach again.</p>
            </section>
          )}

          <section>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Homework set</h2>
            {data.homework.length === 0 ? (
              <p className="mt-2 rounded-2xl border border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
                Nothing set yet.{" "}
                <Link href={`/teacher/assign?classId=${classId}`} className="font-semibold text-indigo-600 hover:underline">
                  Set the first homework
                </Link>
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
                {data.homework.map((hw) => (
                  <li key={hw.id}>
                    <Link href={`/teacher/homework/${hw.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-slate-900">{hw.title}</p>
                        <p className="text-xs text-slate-500">
                          {hw.topicName} · {hw.kind === "learn" ? "a skill to learn" : `${hw.questionCount} questions`}
                          {hw.dueDate ? ` · due ${shortDate(hw.dueDate)}` : ""}
                        </p>
                      </div>
                      <span className="flex-shrink-0 text-sm tabular-nums text-slate-600">
                        {hw.handedIn} of {hw.setFor} {hw.kind === "learn" ? "done" : "in"}
                      </span>
                      {hw.kind === "learn" ? (
                        <span className="flex flex-shrink-0 items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 text-xs font-bold text-amber-800">
                          <Star size={12} className="fill-amber-500 text-amber-500" /> Star
                        </span>
                      ) : (
                        <span className={`flex-shrink-0 rounded-lg px-2 py-1 text-xs font-bold tabular-nums ${scoreTone(hw.average)}`}>
                          {hw.average === null ? "—" : `${hw.average}%`}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </TeacherShell>
  );
}

"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import ClassOverview from "@/components/homework/ClassOverview";
import { scoreTone } from "@/components/homework/ResultsGrid";
import TeacherShell, { stateFor, type PageState } from "@/components/homework/TeacherShell";
import type { OverviewRow } from "@/lib/homework/summary";

interface HomeworkRow {
  id: string;
  title: string;
  topicName: string;
  dueDate: string | null;
  questionCount: number;
  setFor: number;
  handedIn: number;
  average: number | null;
}

interface Data {
  class: { id: string; name: string; joinCode: string };
  homework: HomeworkRow[];
  overview: OverviewRow[];
}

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

  return (
    <TeacherShell
      title={data?.class.name ?? "Class"}
      back={{ href: "/teacher/classes", label: "My classes" }}
      state={state}
      wide
      actions={
        <Link
          href={`/teacher/assign?classId=${classId}`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <ClipboardList size={14} /> Set homework
        </Link>
      }
    >
      {data && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{data.class.name}</h1>
            <p className="mt-1 text-sm text-slate-600">
              Press a pupil for their report, or a homework title for its results question by question.
            </p>
          </div>

          <ClassOverview
            homework={data.homework}
            rows={data.overview}
            pupilHref={(id) => `/teacher/classes/${classId}/pupil/${id}`}
            homeworkHref={(id) => `/teacher/homework/${id}`}
          />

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
                          {hw.topicName} · {hw.questionCount} questions
                          {hw.dueDate ? ` · due ${new Date(`${hw.dueDate}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""}
                        </p>
                      </div>
                      <span className="flex-shrink-0 text-sm tabular-nums text-slate-600">
                        {hw.handedIn} of {hw.setFor} in
                      </span>
                      <span className={`flex-shrink-0 rounded-lg px-2 py-1 text-xs font-bold tabular-nums ${scoreTone(hw.average)}`}>
                        {hw.average === null ? "—" : `${hw.average}%`}
                      </span>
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

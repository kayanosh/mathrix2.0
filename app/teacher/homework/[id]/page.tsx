"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import ResultsGrid from "@/components/homework/ResultsGrid";
import TeacherShell, { stateFor, type PageState } from "@/components/homework/TeacherShell";
import type { HomeworkResults, ResultRow } from "@/lib/homework/summary";

interface Data {
  homework: { id: string; title: string; topicName: string; dueDate: string | null; wholeClass: boolean };
  class: { id: string; name: string };
  results: HomeworkResults;
}

/** The results of one piece of homework. */
export default function HomeworkResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [state, setState] = useState<PageState>("loading");
  const [data, setData] = useState<Data | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/homework/${encodeURIComponent(id)}`);
    const body = await res.json().catch(() => null);
    const next = stateFor(res.status, body);
    if (next === "ready") setData(body);
    setState(next);
  }, [id]);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  async function override(row: ResultRow, questionId: string, correct: boolean) {
    if (!row.firstAttemptId) return;
    await fetch(`/api/homework/${encodeURIComponent(id)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "override", attemptId: row.firstAttemptId, questionId, correct }),
    });
    void load();
  }

  async function remove() {
    if (!data) return;
    const sure = window.confirm(`Delete "${data.homework.title}"?\n\nEvery pupil's answers to it will be deleted too. This cannot be undone.`);
    if (!sure) return;
    await fetch("/api/homework", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", id }),
    });
    router.push(`/teacher/classes/${data.class.id}`);
  }

  return (
    <TeacherShell
      title={data?.homework.title ?? "Homework"}
      back={{ href: data ? `/teacher/classes/${data.class.id}` : "/teacher/classes", label: data?.class.name ?? "My classes" }}
      state={state}
      wide
      actions={
        data && (
          <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-600">
            <Trash2 size={14} /> Delete
          </button>
        )
      }
    >
      {data && (
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{data.homework.title}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {data.class.name} · {data.homework.topicName}
              {data.homework.dueDate
                ? ` · due ${new Date(`${data.homework.dueDate}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}`
                : ""}
              {data.homework.wholeClass ? "" : " · set for chosen pupils"}
            </p>
          </div>
          <ResultsGrid
            results={data.results}
            pupilHref={(pupilId) => `/teacher/classes/${data.class.id}/pupil/${pupilId}`}
            onOverride={override}
          />
        </div>
      )}
    </TeacherShell>
  );
}

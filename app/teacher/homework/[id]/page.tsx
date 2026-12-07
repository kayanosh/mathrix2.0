"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, Download, Loader2, Printer, Star, Trash2 } from "lucide-react";
import ActionDialog from "@/components/homework/ActionDialog";
import ResultsGrid from "@/components/homework/ResultsGrid";
import type { DialogSpec } from "@/lib/homework/dialog";
import TeacherShell, { stateFor, type PageState } from "@/components/homework/TeacherShell";
import { downloadText, fileName } from "@/lib/homework/download";
import { toCsv, type LearnResults } from "@/lib/homework/learn";
import type { HomeworkResults, ResultRow } from "@/lib/homework/summary";

interface Data {
  homework: {
    id: string;
    kind: "questions" | "learn";
    title: string;
    topicId: string;
    topicName: string;
    skills: string[];
    dueDate: string | null;
    wholeClass: boolean;
  };
  /** canEdit is false for a school's super admin looking at another teacher's class. */
  class: { id: string; name: string; canEdit?: boolean };
  results?: HomeworkResults;
  learn?: LearnResults;
}

const longDate = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
const dayOf = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");

/** The results of one piece of homework. */
export default function HomeworkResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [state, setState] = useState<PageState>("loading");
  const [data, setData] = useState<Data | null>(null);
  const [editingDate, setEditingDate] = useState(false);
  const [newDate, setNewDate] = useState("");
  const [savingDate, setSavingDate] = useState(false);
  const [dateError, setDateError] = useState("");
  const [dialog, setDialog] = useState<DialogSpec | null>(null);
  // Straight after setting it: how many pupils were told.
  const [sent, setSent] = useState<{ saved: number; emailed: number } | null>(null);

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

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    if (!query.has("sent")) return;
    queueMicrotask(() => setSent({ saved: Number(query.get("sent")) || 0, emailed: Number(query.get("emailed")) || 0 }));
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const post = (body: Record<string, unknown>) =>
    fetch(`/api/homework/${encodeURIComponent(id)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

  /**
   * Changes one mark. Resolves once the results show it, so the button can
   * say it is saving until then. Throws when the change was refused.
   */
  async function override(row: ResultRow, questionId: string, correct: boolean) {
    if (!row.firstAttemptId) return;
    const res = await post({ action: "override", attemptId: row.firstAttemptId, questionId, correct });
    if (!res.ok) throw new Error("not saved");
    await load();
  }

  async function saveDate(date: string) {
    setSavingDate(true);
    setDateError("");
    const res = await post({ action: "dueDate", dueDate: date }).catch(() => null);
    if (!res?.ok) {
      setDateError("Could not change the date. Try again.");
      setSavingDate(false);
      return;
    }
    await load();
    setSavingDate(false);
    setEditingDate(false);
  }

  function remove() {
    if (!data) return;
    const { homework: hw, class: cls } = data;
    setDialog({
      title: `Delete "${hw.title}"?`,
      body: (
        <>
          <p>{hw.kind === "learn" ? "It is taken off every pupil's list. Pupils keep any stars they have earned." : "It is taken off every pupil's list, and every pupil's answers to it are deleted."}</p>
          <p className="font-semibold text-rose-700">It cannot be undone.</p>
        </>
      ),
      confirmLabel: "Delete homework",
      busyLabel: "Deleting…",
      danger: true,
      onConfirm: async () => {
        const res = await fetch("/api/homework", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "delete", id }) });
        if (!res.ok) return "Could not delete it. Try again.";
        router.push(`/teacher/classes/${cls.id}`);
        return null;
      },
    });
  }

  /** Every pupil against every question, for a mark book. */
  function downloadMarks() {
    if (!data?.results) return;
    const { rows, questions } = data.results;
    const table = [
      ["Pupil", ...questions.map((_, i) => `Q${i + 1}`), "First go", "Out of", "Best", "Goes", "Status"],
      ...rows.map((row) => [
        row.pupil.name,
        ...row.marks.map((mark) => (mark === null ? "" : mark ? 1 : 0)),
        row.first?.score ?? "",
        row.first?.total ?? questions.length,
        row.best?.score ?? "",
        row.attempts,
        row.status === "not_started" ? "not handed in" : row.status === "done_late" ? "late" : "handed in",
      ]),
      [],
      ["Question", "Answer", "Right", "Answered"],
      ...questions.map((q, i) => [`Q${i + 1}. ${q.question}`, q.answer, q.right, q.answered]),
    ];
    downloadText(`${fileName(data.class.name, data.homework.title)}.csv`, toCsv(table));
  }

  const hw = data?.homework;

  return (
    <TeacherShell
      title={hw?.title ?? "Homework"}
      back={{ href: data ? `/teacher/classes/${data.class.id}` : "/teacher/classes", label: data?.class.name ?? "My classes" }}
      state={state}
      wide
      actions={
        data?.class.canEdit !== false && data && (
          <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-600">
            <Trash2 size={14} /> Delete
          </button>
        )
      }
    >
      {data && hw && (
        <div className="space-y-5">
          {sent && (
            <p className="rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800 print:hidden">
              Homework set.{" "}
              {sent.saved > 0
                ? `${sent.saved} pupil${sent.saved === 1 ? "" : "s"} will see it when they sign in${sent.emailed > 0 ? `, and ${sent.emailed} ${sent.emailed === 1 ? "was" : "were"} emailed` : ""}.`
                : "Pupils will see it in their homework list."}
            </p>
          )}
          {/* On paper only the worksheet is wanted: these are taken out, not just hidden, so they leave no blank pages. */}
          <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{hw.title}</h1>
              <p className="mt-1 text-sm text-slate-600">
                {data.class.name} · {hw.topicName}
                {hw.dueDate ? ` · due ${longDate(hw.dueDate)}` : " · no due date"}
                {hw.wholeClass ? "" : " · set for chosen pupils"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {data.class.canEdit === false ? null : editingDate ? (
                <form
                  className="flex items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void saveDate(newDate);
                  }}
                >
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    disabled={savingDate}
                    aria-label="New due date"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                  />
                  <button
                    type="submit"
                    disabled={savingDate}
                    aria-busy={savingDate}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-70"
                  >
                    {savingDate && <Loader2 size={14} className="animate-spin" />}
                    {savingDate ? "Saving…" : newDate ? "Save" : "Save with no date"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDate(false);
                      setDateError("");
                    }}
                    disabled={savingDate}
                    className="rounded-xl px-2.5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  {dateError && (
                    <span role="alert" className="text-sm font-medium text-rose-700">
                      {dateError}
                    </span>
                  )}
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setNewDate(hw.dueDate ?? "");
                    setEditingDate(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <CalendarDays size={15} /> Change due date
                </button>
              )}
              {data.results && (
                <>
                  <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50">
                    <Printer size={15} /> Print as a worksheet
                  </button>
                  <button type="button" onClick={downloadMarks} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50">
                    <Download size={15} /> Download marks
                  </button>
                </>
              )}
            </div>
          </div>

          {data.results && (
            <div className="print:hidden">
              <ResultsGrid results={data.results} pupilHref={(pupilId) => `/teacher/classes/${data.class.id}/pupil/${pupilId}`} onOverride={override} />
            </div>
          )}

          {/* A skill to learn: who has the star. */}
          {data.learn && (
            <>
              <div className="grid grid-cols-3 gap-3">
                <Figure label="Done" value={`${data.learn.done} of ${data.learn.setFor}`} />
                <Figure label="Started" value={String(data.learn.started)} />
                <Figure label="Not started" value={String(data.learn.setFor - data.learn.done - data.learn.started)} />
              </div>
              <p className="text-sm text-slate-600">
                A pupil finishes this by earning the star for {hw.skills.length === 1 ? "this skill" : "each of these skills"}: they pass its Mastery Quiz, three right of four.{" "}
                <Link href={`/teacher/teach/${hw.topicId}`} className="font-semibold text-indigo-600 hover:underline">
                  Teach it to the class
                </Link>
              </p>
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="w-full min-w-[480px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Pupil</th>
                      {hw.skills.map((skill) => (
                        <th key={skill} className="px-3 py-3 text-center normal-case tracking-normal">
                          {skill}
                        </th>
                      ))}
                      <th className="px-3 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.learn.rows.map((row) => (
                      <tr key={row.pupil.id} className="border-b border-slate-100 last:border-0">
                        <td className="px-4 py-2.5 font-medium">
                          <Link href={`/teacher/classes/${data.class.id}/pupil/${row.pupil.id}`} className="text-slate-900 hover:text-indigo-700 hover:underline">
                            {row.pupil.name}
                          </Link>
                        </td>
                        {row.skills.map((s) => (
                          <td key={s.skill} className="px-3 py-2 text-center">
                            {s.starredAt ? (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 text-xs font-bold text-amber-800" title={`Star earned ${dayOf(s.starredAt)}`}>
                                <Star size={12} className="fill-amber-500 text-amber-500" /> {dayOf(s.starredAt)}
                              </span>
                            ) : (
                              <span className="inline-block rounded-lg border border-dashed border-rose-300 px-2 py-1 text-xs font-semibold text-rose-500">not yet</span>
                            )}
                          </td>
                        ))}
                        <td className="px-3 py-2">
                          {row.status === "not_started" ? (
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">{row.starred > 0 ? "Started" : "Not started"}</span>
                          ) : (
                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${row.status === "done_late" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>
                              <Check size={12} strokeWidth={3} /> {row.status === "done_late" ? "Done, late" : "Done"}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <ActionDialog spec={dialog} onClose={() => setDialog(null)} />

          {/* On paper: the questions for pupils, then the answers on a page of their own. */}
          {data.results && (
            <div className="tutor-print-root hidden print:block">
              <h1 style={{ fontSize: "20px", fontWeight: 700 }}>{hw.title}</h1>
              <p style={{ fontSize: "12px", margin: "2px 0 14px" }}>
                {data.class.name}
                {hw.dueDate ? ` · due ${longDate(hw.dueDate)}` : ""}
                {"  ·  Name: ______________________"}
              </p>
              <ol style={{ paddingLeft: "22px", fontSize: "15px", lineHeight: 1.5 }}>
                {data.results.questions.map((q) => (
                  <li key={q.id} style={{ marginBottom: "30px", breakInside: "avoid" }}>
                    {q.question}
                    <div style={{ marginTop: "22px", borderBottom: "1px solid #999", width: "60%" }} />
                  </li>
                ))}
              </ol>
              <div style={{ breakBefore: "page" }}>
                <h2 style={{ fontSize: "16px", fontWeight: 700, marginBottom: "8px" }}>Answers: {hw.title}</h2>
                <ol style={{ paddingLeft: "22px", fontSize: "14px", lineHeight: 1.6 }}>
                  {data.results.questions.map((q) => (
                    <li key={q.id}>
                      {q.question} <strong>{q.answer}</strong>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      )}
    </TeacherShell>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{value}</p>
    </div>
  );
}

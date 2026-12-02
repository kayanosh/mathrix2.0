"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Loader2, Minus, X } from "lucide-react";
import type { HomeworkResults, ResultRow } from "@/lib/homework/summary";

interface Props {
  results: HomeworkResults;
  /** Where a pupil's name links to. Left out, names are plain text. */
  pupilHref?: (pupilId: string) => string;
  /** Change one mark by hand. Left out, marks cannot be changed. */
  onOverride?: (row: ResultRow, questionId: string, correct: boolean) => void | Promise<void>;
}

const STATUS: Record<ResultRow["status"], { label: string; cls: string }> = {
  done: { label: "Handed in", cls: "bg-emerald-50 text-emerald-700" },
  done_late: { label: "Late", cls: "bg-amber-50 text-amber-700" },
  not_started: { label: "Not handed in", cls: "bg-slate-100 text-slate-500" },
};

/** A score as a colour a teacher can read down a column: green, amber, red. */
export function scoreTone(percent: number | null): string {
  if (percent === null) return "bg-slate-100 text-slate-400";
  if (percent >= 75) return "bg-emerald-100 text-emerald-800";
  if (percent >= 50) return "bg-amber-100 text-amber-800";
  return "bg-rose-100 text-rose-800";
}

/**
 * One piece of homework: every pupil against every question.
 *
 * The marks are of each pupil's first go. Press a mark to see what they typed
 * and, if the marker got it wrong, to change it.
 */
export default function ResultsGrid({ results, pupilHref, onOverride }: Props) {
  const [open, setOpen] = useState<{ pupilId: string; index: number } | null>(null);
  // A mark being changed: the button says so, and cannot be pressed twice.
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const openRow = open ? results.rows.find((r) => r.pupil.id === open.pupilId) : null;
  const openQuestion = open ? results.questions[open.index] : null;
  const notIn = results.rows.filter((r) => r.status === "not_started");

  return (
    <div className="space-y-5">
      {/* The headline figures */}
      <div className="grid grid-cols-3 gap-3">
        <Figure label="Handed in" value={`${results.handedIn} of ${results.setFor}`} />
        <Figure label="Average, first go" value={results.average === null ? "—" : `${results.average}%`} />
        <Figure label="Not handed in" value={String(notIn.length)} tone={notIn.length > 0 ? "text-rose-600" : undefined} />
      </div>

      {results.hardest.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Most found these hard</p>
          <ul className="mt-1.5 space-y-1 text-sm text-slate-800">
            {results.hardest.slice(0, 3).map((q) => (
              <li key={q.id}>
                <span className="font-semibold">{q.right} of {q.answered} right:</span> {q.question}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Pupils against questions */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="sticky left-0 z-10 bg-white px-4 py-3">Pupil</th>
              {results.questions.map((q, i) => (
                <th key={q.id} className="px-1.5 py-3 text-center" title={q.question}>
                  Q{i + 1}
                </th>
              ))}
              <th className="px-3 py-3 text-center">First go</th>
              <th className="px-3 py-3 text-center">Best</th>
              <th className="px-3 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {results.rows.map((row) => (
              <tr key={row.pupil.id} className="border-b border-slate-100 last:border-0">
                <td className="sticky left-0 z-10 bg-white px-4 py-2.5 font-medium text-slate-900">
                  {pupilHref ? (
                    <Link href={pupilHref(row.pupil.id)} className="hover:text-indigo-700 hover:underline">
                      {row.pupil.name}
                    </Link>
                  ) : (
                    row.pupil.name
                  )}
                </td>
                {row.marks.map((mark, i) => (
                  <td key={i} className="px-1.5 py-2 text-center">
                    <button
                      type="button"
                      disabled={mark === null}
                      onClick={() => {
                        if (saving) return;
                        setOpen({ pupilId: row.pupil.id, index: i });
                        setSaveError("");
                      }}
                      aria-label={`${row.pupil.name}, question ${i + 1}: ${mark === null ? "not answered" : mark ? "right" : "wrong"}`}
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-transform enabled:hover:scale-110 ${
                        mark === null
                          ? "bg-slate-50 text-slate-300"
                          : mark
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                      } ${open?.pupilId === row.pupil.id && open.index === i ? "ring-2 ring-indigo-400" : ""}`}
                    >
                      {mark === null ? <Minus size={13} /> : mark ? <Check size={15} strokeWidth={3} /> : <X size={15} strokeWidth={3} />}
                    </button>
                  </td>
                ))}
                <td className="px-3 py-2 text-center">
                  <span className={`inline-block min-w-[3.5rem] rounded-lg px-2 py-1 text-xs font-bold tabular-nums ${scoreTone(row.first?.percent ?? null)}`}>
                    {row.first ? `${row.first.score}/${row.first.total}` : "—"}
                  </span>
                </td>
                <td className="px-3 py-2 text-center text-xs tabular-nums text-slate-500">
                  {row.best ? `${row.best.score}/${row.best.total}` : "—"}
                  {row.attempts > 1 && <span className="block text-[10px] text-slate-400">{row.attempts} goes</span>}
                </td>
                <td className="px-3 py-2">
                  <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[row.status].cls}`}>
                    {STATUS[row.status].label}
                  </span>
                </td>
              </tr>
            ))}
            {results.rows.length === 0 && (
              <tr>
                <td colSpan={results.questions.length + 4} className="px-4 py-8 text-center text-slate-500">
                  No pupils were set this homework.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* One answer, opened from the grid */}
      {openRow && openQuestion && open && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 px-4 py-4">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
            {openRow.pupil.name} · Question {open.index + 1}
          </p>
          <p className="mt-1.5 text-[15px] font-medium text-slate-900">{openQuestion.question}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl bg-white px-3 py-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">They typed</p>
              <p className="mt-0.5 text-[15px] text-slate-900">{openRow.responses[open.index] || <span className="text-slate-400">Left blank</span>}</p>
            </div>
            <div className="rounded-xl bg-white px-3 py-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Answer</p>
              <p className="mt-0.5 text-[15px] text-slate-900">{openQuestion.answer}</p>
            </div>
          </div>
          {onOverride && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-slate-600">Marked {openRow.marks[open.index] ? "right" : "wrong"}. Not what you would give it?</span>
              <button
                type="button"
                disabled={saving}
                aria-busy={saving}
                onClick={async () => {
                  setSaving(true);
                  setSaveError("");
                  try {
                    await onOverride(openRow, openQuestion.id, !openRow.marks[open.index]);
                  } catch {
                    setSaveError("Could not change the mark. Try again.");
                  }
                  setSaving(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-70"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                {saving ? "Saving…" : `Mark it ${openRow.marks[open.index] ? "wrong" : "right"}`}
              </button>
              {saveError && (
                <span role="alert" className="font-medium text-rose-700">
                  {saveError}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* The questions and their answers */}
      <div className="rounded-2xl border border-slate-200 bg-white">
        <p className="border-b border-slate-100 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Questions and answers</p>
        <ol className="divide-y divide-slate-100">
          {results.questions.map((q, i) => (
            <li key={q.id} className="flex items-start gap-3 px-4 py-3 text-sm">
              <span className="mt-0.5 w-7 flex-shrink-0 font-bold text-slate-400">Q{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="text-slate-900">{q.question}</p>
                <p className="mt-0.5 text-slate-500">
                  Answer: <span className="font-semibold text-slate-800">{q.answer}</span>
                  {q.skill && <span className="ml-2 text-xs text-slate-400">{q.skill}</span>}
                </p>
              </div>
              <span className={`flex-shrink-0 rounded-lg px-2 py-1 text-xs font-bold tabular-nums ${q.answered ? scoreTone(Math.round((q.right / q.answered) * 100)) : "bg-slate-100 text-slate-400"}`}>
                {q.answered ? `${q.right}/${q.answered}` : "—"}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Figure({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-0.5 text-2xl font-bold tabular-nums ${tone ?? "text-slate-900"}`}>{value}</p>
    </div>
  );
}

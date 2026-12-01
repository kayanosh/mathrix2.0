"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, RotateCcw, X } from "lucide-react";

export interface RunnerQuestion {
  id: string;
  question: string;
}

export interface RunnerResult {
  score: number;
  total: number;
  results: Array<{ id: string; response: string; correct: boolean; answer: string }>;
  canTryAgain: boolean;
}

interface Props {
  title: string;
  questions: RunnerQuestion[];
  /** Hands the answers in and comes back with the marks. Throws with a message a pupil can read. */
  onSubmit: (answers: Array<{ id: string; response: string }>) => Promise<RunnerResult>;
  /** Where "Back to my homework" goes. */
  onDone: () => void;
}

/**
 * A pupil doing their homework: one question on the screen at a time, then one
 * button to hand it all in.
 *
 * Nothing is marked until it is handed in, and the answers are not in the page
 * before then: they come back from the server with the marks.
 */
export default function HomeworkRunner({ title, questions, onSubmit, onDone }: Props) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<RunnerResult | null>(null);

  const current = questions[index];
  const last = index === questions.length - 1;
  const answered = questions.filter((q) => (answers[q.id] ?? "").trim() !== "").length;

  async function handIn() {
    setSending(true);
    setError("");
    try {
      setResult(await onSubmit(questions.map((q) => ({ id: q.id, response: answers[q.id] ?? "" }))));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not hand in your homework. Try again.");
    }
    setSending(false);
  }

  function again() {
    setResult(null);
    setAnswers({});
    setIndex(0);
  }

  if (result) {
    const all = result.score === result.total;
    const byId = new Map(questions.map((q) => [q.id, q.question]));
    return (
      <div className="mx-auto max-w-xl">
        <div className="rounded-3xl bg-gradient-to-br from-indigo-500 to-violet-600 px-6 py-7 text-center text-white shadow-lg">
          <p className="text-sm font-semibold uppercase tracking-wider text-white/80">Handed in</p>
          <p className="mt-1 text-5xl font-extrabold tabular-nums">
            {result.score} <span className="text-2xl font-bold text-white/70">out of {result.total}</span>
          </p>
          <p className="mt-2 text-base font-medium">
            {all ? "Every one right. Brilliant!" : result.score >= result.total / 2 ? "Good work. Look at the ones to fix below." : "Have a look at the answers, then try again."}
          </p>
        </div>

        <ol className="mt-5 space-y-2.5">
          {result.results.map((r, i) => (
            <li key={r.id} className={`rounded-2xl border-2 px-4 py-3 ${r.correct ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50"}`}>
              <div className="flex items-start gap-3">
                <span className={`mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-white ${r.correct ? "bg-emerald-500" : "bg-rose-500"}`}>
                  {r.correct ? <Check size={16} strokeWidth={3} /> : <X size={16} strokeWidth={3} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold text-slate-900">
                    {i + 1}. {byId.get(r.id)}
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    You wrote: <span className="font-semibold">{r.response || "nothing"}</span>
                  </p>
                  {!r.correct && (
                    <p className="text-sm text-slate-700">
                      The answer: <span className="font-semibold text-emerald-700">{r.answer}</span>
                    </p>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {result.canTryAgain && !all && (
            <button type="button" onClick={again} className="inline-flex items-center gap-2 rounded-2xl border-2 border-indigo-200 bg-white px-5 py-3 text-base font-bold text-indigo-700 hover:bg-indigo-50">
              <RotateCcw size={17} /> Try again
            </button>
          )}
          <button type="button" onClick={onDone} className="rounded-2xl bg-indigo-600 px-5 py-3 text-base font-bold text-white hover:bg-indigo-700">
            Back to my homework
          </button>
        </div>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="mx-auto max-w-xl">
      <p className="text-center text-sm font-semibold text-slate-500">{title}</p>

      {/* Where you are */}
      <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden>
        {questions.map((q, i) => (
          <button
            key={q.id}
            type="button"
            tabIndex={-1}
            onClick={() => setIndex(i)}
            className={`h-2.5 rounded-full transition-all ${i === index ? "w-7 bg-indigo-600" : (answers[q.id] ?? "").trim() ? "w-2.5 bg-indigo-300" : "w-2.5 bg-slate-200"}`}
          />
        ))}
      </div>

      <div className="mt-4 rounded-3xl border-2 border-indigo-100 bg-white px-5 py-6 shadow-sm sm:px-7">
        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
          Question {index + 1} of {questions.length}
        </p>
        <p className="mt-2 text-xl font-semibold leading-snug text-slate-900">{current.question}</p>

        <label htmlFor="homework-answer" className="mt-5 block text-sm font-semibold text-slate-600">
          Your answer
        </label>
        <input
          id="homework-answer"
          key={current.id}
          autoFocus
          autoComplete="off"
          value={answers[current.id] ?? ""}
          onChange={(e) => setAnswers((a) => ({ ...a, [current.id]: e.target.value }))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !last) setIndex((i) => i + 1);
          }}
          className="mt-1.5 w-full rounded-2xl border-2 border-slate-200 px-4 py-3 text-xl text-slate-900 focus:border-indigo-400 focus:outline-none"
          placeholder="Type it here"
        />
      </div>

      {error && <p className="mt-3 rounded-xl bg-rose-50 px-4 py-2.5 text-center text-sm font-medium text-rose-700">{error}</p>}

      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          className="inline-flex items-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-base font-bold text-slate-700 disabled:opacity-40"
        >
          <ArrowLeft size={18} /> Back
        </button>
        {last ? (
          <button
            type="button"
            onClick={handIn}
            disabled={sending}
            className="rounded-2xl bg-emerald-600 px-6 py-3 text-base font-bold text-white shadow-md hover:bg-emerald-700 disabled:opacity-60"
          >
            {sending ? "Handing in…" : `Hand in (${answered} of ${questions.length} answered)`}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIndex((i) => i + 1)}
            className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-base font-bold text-white shadow-md hover:bg-indigo-700"
          >
            Next <ArrowRight size={18} />
          </button>
        )}
      </div>
    </div>
  );
}

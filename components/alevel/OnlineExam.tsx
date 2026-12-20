"use client";

/**
 * An A-level paper sat on screen, timed, then marked (lib/alevel/exam-marking.ts):
 *
 *   intro    – the paper, its time and marks, and how it is marked
 *   sitting  – one question at a time, with a timer, a palette and flags
 *   review   – what is answered, blank or flagged, before finishing
 *   marking  – typed answers are marked at once; for the rest the student
 *              reads the answer and the worked solution, and gives themselves
 *              the method marks they earned
 *   results  – the score, a grade estimate on this year's boundaries, the
 *              topics to work on; the result is kept, and the answers go into
 *              the learning record
 *
 * Answers are kept in this browser as they are typed, so a refresh doesn't
 * lose them.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Calculator, Check, ClipboardCheck, Clock, Flag, ListOrdered, Printer, RotateCcw, X } from "lucide-react";
import InlineMath from "@/components/InlineMath";
import ALevelDiagram from "@/components/alevel/ALevelDiagram";
import ProgressRing from "@/components/alevel/ProgressRing";
import { HINTS } from "@/components/alevel/QuestionCard";
import { GRADE_COLOUR, type ALevelGrade } from "@/lib/alevel/grades";
import type { ALevelPaper } from "@/lib/alevel/exams";
import type { Level } from "@/lib/alevel/boundaries";
import type { ALevelBoard } from "@/lib/alevel/syllabus";
import { autoRight, markPaper, maxSelfMarks, paperQuestions, shorten, type ExamAnswer } from "@/lib/alevel/exam-marking";
import { saveAttempt } from "@/lib/alevel/exam-attempts";
import { recordAnswers } from "@/lib/learning-client";
import { loadALevelProgress, recordALevelAnswer } from "@/lib/alevel/progress";

type Phase = "intro" | "sitting" | "review" | "marking" | "results";

interface Saved {
  phase: Phase;
  answers: Record<string, ExamAnswer>;
  startedAt: number | null;
  finishedAt: number | null;
  current: number;
  recorded: boolean;
}

const fresh = (): Saved => ({ phase: "intro", answers: {}, startedAt: null, finishedAt: null, current: 0, recorded: false });

function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(h ? 2 : 1, "0")}:${String(sec).padStart(2, "0")}`;
}

/** A question's worked solution, loaded when it's needed for marking. */
function Working({ id }: { id: string }) {
  const [steps, setSteps] = useState<string[] | null | "none">(null);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/alevel/solution?id=${encodeURIComponent(id)}`);
        const data = await res.json().catch(() => ({}));
        if (!cancelled) setSteps(res.ok && Array.isArray(data.steps) ? (data.steps as string[]) : "none");
      } catch {
        if (!cancelled) setSteps("none");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);
  if (steps === null) return <p className="text-sm text-gray-500">Loading the working…</p>;
  if (steps === "none") return null;
  return (
    <ol className="mt-1 list-decimal list-inside space-y-1 text-sm text-gray-800 marker:text-gray-400">
      {steps.map((s, i) => (
        <li key={i}>
          <InlineMath text={s} />
        </li>
      ))}
    </ol>
  );
}

export default function OnlineExam({
  paper,
  path,
  kind,
  back,
  printHref,
  level = "A-level",
  board = null,
  topicNames,
}: {
  paper: ALevelPaper;
  /** This paper's own address (with ?v= for a mock's version): its results are kept under it. */
  path: string;
  kind: "topic" | "mock";
  back: { href: string; label: string };
  printHref: string;
  level?: Level;
  board?: ALevelBoard | null;
  topicNames: Record<string, string>;
}) {
  const questions = useMemo(() => paperQuestions(paper), [paper]);
  const sectionOf = useMemo(() => {
    const out = new Map<string, string | undefined>();
    for (const s of paper.sections) for (const q of s.questions) out.set(q.id, s.heading);
    return out;
  }, [paper]);
  const storeKey = `mathrix_alevel_exam:${path}`;
  const [state, setState] = useState<Saved>(fresh);
  const [now, setNow] = useState(() => Date.now());
  const loaded = useRef(false);

  // Pick up a paper part-way through (or finished) in this browser.
  useEffect(() => {
    const first = setTimeout(() => {
      try {
        const raw = localStorage.getItem(storeKey);
        if (raw) setState({ ...fresh(), ...(JSON.parse(raw) as Saved) });
      } catch {
        /* nothing saved */
      }
      loaded.current = true;
    }, 0);
    return () => clearTimeout(first);
  }, [storeKey]);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(storeKey, JSON.stringify(state));
    } catch {
      /* storage blocked: answers last this visit */
    }
  }, [state, storeKey]);
  useEffect(() => {
    if (state.phase !== "sitting") return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [state.phase]);

  const set = (patch: Partial<Saved>) => setState((s) => ({ ...s, ...patch }));
  const answer = (id: string, patch: Partial<ExamAnswer>) =>
    setState((s) => ({ ...s, answers: { ...s.answers, [id]: { ...(s.answers[id] ?? { typed: "" }), ...patch } } }));

  const limit = paper.minutes * 60;
  const elapsed = state.startedAt ? Math.max(0, ((state.finishedAt ?? now) - state.startedAt) / 1000) : 0;
  const left = limit - elapsed;
  const result = useMemo(() => markPaper(paper, state.answers, { level, board }), [paper, state.answers, level, board]);
  const answered = (id: string) => !!state.answers[id]?.typed?.trim();
  const toMark = result.results.filter((r) => !autoRight(r.question, state.answers[r.question.id]?.typed ?? ""));

  // Keep the result and send the answers to the learning record, once, as the result is shown.
  const finish = () => {
    if (state.recorded) return set({ phase: "results" });
    saveAttempt({
      kind,
      paper: path,
      title: paper.title,
      score: result.score,
      total: result.total,
      grade: result.grade.grade,
      minutesUsed: state.startedAt && state.finishedAt ? Math.round((state.finishedAt - state.startedAt) / 60000) : null,
      byTopic: result.byTopic,
      at: new Date().toISOString(),
    });
    // Into this browser's practice too, for the grade and the mistakes list when signed out.
    let progress = loadALevelProgress();
    for (const r of result.results) progress = recordALevelAnswer(progress, r.question.id, r.marks === r.question.marks);
    recordAnswers(
      result.results.map((r) => ({
        topicKey: `alevel:${r.question.topic}`,
        source: "alevel_practice" as const,
        correct: r.marks === r.question.marks,
        questionRef: r.question.id,
      })),
    );
    set({ phase: "results", recorded: true });
  };

  // ── Intro ──────────────────────────────────────────────────────────────
  if (state.phase === "intro") {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <Link href={back.href} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900">
          <ArrowLeft size={14} /> {back.label}
        </Link>
        <section className="mt-4 rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-600 p-6 text-white sm:p-8">
          <p className="text-sm font-semibold text-indigo-100">{paper.kicker}</p>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{paper.title}</h1>
          <dl className="mt-5 grid grid-cols-3 gap-3">
            {[
              { k: "Questions", v: String(questions.length) },
              { k: "Marks", v: String(paper.totalMarks) },
              { k: "Time", v: paper.minutes >= 60 ? `${Math.floor(paper.minutes / 60)} h${paper.minutes % 60 ? ` ${paper.minutes % 60} min` : ""}` : `${paper.minutes} min` },
            ].map((x) => (
              <div key={x.k} className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
                <dt className="text-xs text-indigo-100">{x.k}</dt>
                <dd className="text-xl font-extrabold">{x.v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="font-bold text-gray-900">How it works</h2>
          <ul className="mt-2 space-y-2 text-sm leading-relaxed text-gray-700">
            <li>• Work on paper as you would in the exam, and type each final answer. {paper.calculator ? "You may use a calculator." : "No calculator."} Take g = 9.8 m s⁻² where it&apos;s needed.</li>
            <li>• Go back and forth between questions, and flag any to come back to. The timer runs, but you can finish after it ends.</li>
            <li>• When you finish, right answers are marked at once. For the rest you see the answer and the worked solution, and give yourself the method marks your working earned, as an examiner would.</li>
            <li>• You get your score and a grade estimate on this year&apos;s grade boundaries, and the topics to work on next.</li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const start = Date.now();
                setNow(start);
                set({ phase: "sitting", startedAt: start, current: 0 });
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              <Clock size={16} /> Start the paper
            </button>
            <Link href={printHref} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
              <Printer size={16} /> Print it instead
            </Link>
          </div>
        </section>
      </main>
    );
  }

  // ── Results ────────────────────────────────────────────────────────────
  if (state.phase === "results") {
    const g = result.grade;
    const gradeClass = g.grade in GRADE_COLOUR ? GRADE_COLOUR[g.grade as ALevelGrade] : "bg-gray-100 text-gray-700";
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
        <Link href={back.href} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900">
          <ArrowLeft size={14} /> {back.label}
        </Link>
        <h1 className="mt-3 text-2xl font-extrabold text-gray-900 sm:text-3xl">{paper.title}: your result</h1>
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,20rem)_1fr] [&>*]:min-w-0">
          <section className="flex items-center gap-5 rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-600 p-6 text-white">
            <span className="relative">
              <ProgressRing value={result.total ? result.score / result.total : 0} size={84} />
              <span className="absolute inset-0 flex items-center justify-center text-lg font-extrabold">{result.percent}%</span>
            </span>
            <div>
              <p className="text-3xl font-extrabold">
                {result.score}
                <span className="text-lg font-semibold text-indigo-100"> / {result.total}</span>
              </p>
              <p className="mt-1 flex items-center gap-2 text-sm text-indigo-50">
                About grade <span className={`rounded-md px-2 py-0.5 text-base font-extrabold ${gradeClass}`}>{g.grade}</span>
              </p>
              {g.toNext && <p className="mt-1 text-xs text-indigo-100">{g.toNext.marks} more marks for grade {g.toNext.grade}</p>}
            </div>
          </section>
          <section className="rounded-3xl border border-gray-200 bg-white p-5">
            <h2 className="font-bold text-gray-900">By topic</h2>
            <ul className="mt-3 space-y-2.5">
              {result.byTopic.map((t) => (
                <li key={t.topic} className="flex items-center gap-3 text-sm">
                  <Link href={`/a-level/topics/${t.topic}`} className="w-44 shrink-0 truncate font-medium text-gray-800 hover:text-indigo-700 sm:w-56">
                    {topicNames[t.topic] ?? t.topic}
                  </Link>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                    <span className={`block h-full rounded-full ${t.score === t.total ? "bg-green-600" : t.score / t.total >= 0.5 ? "bg-indigo-500" : "bg-amber-500"}`} style={{ width: `${(t.score / t.total) * 100}%` }} />
                  </span>
                  <span className="w-14 text-right text-xs text-gray-500">
                    {t.score}/{t.total}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-gray-500">Grade estimate on {g.from} grade boundaries, as a share of the marks: a guide, not a prediction.</p>
          </section>
        </div>
        <section className="mt-6 rounded-3xl border border-gray-200 bg-white p-5">
          <h2 className="font-bold text-gray-900">Question by question</h2>
          <ol className="mt-3 divide-y divide-gray-100">
            {result.results.map((r, i) => (
              <li key={r.question.id} className="flex items-start gap-3 py-2.5 text-sm">
                <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${r.marks === r.question.marks ? "bg-green-600 text-white" : r.marks > 0 ? "bg-amber-100 text-amber-900" : "bg-gray-100 text-gray-600"}`}>
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 text-gray-800">
                  <InlineMath text={shorten(r.question.question, 160)} />
                </span>
                <span className="shrink-0 text-xs font-semibold text-gray-600">
                  {r.marks}/{r.question.marks}
                </span>
              </li>
            ))}
          </ol>
        </section>
        <div className="mt-6 flex flex-wrap gap-2">
          {result.byTopic[0] && result.byTopic[0].score < result.byTopic[0].total && (
            <Link href={`/a-level/topics/${result.byTopic[0].topic}`} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
              Practise {topicNames[result.byTopic[0].topic] ?? "your weakest topic"} <ArrowRight size={15} />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setState(fresh())}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            <RotateCcw size={15} /> Sit it again
          </button>
          <Link href={back.href} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            {back.label}
          </Link>
        </div>
      </main>
    );
  }

  // ── Marking ────────────────────────────────────────────────────────────
  if (state.phase === "marking") {
    const done = toMark.every((r) => typeof state.answers[r.question.id]?.selfMarks === "number");
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
        <h1 className="text-2xl font-extrabold text-gray-900">Mark your working</h1>
        <p className="mt-2 text-gray-600">
          {result.results.length - toMark.length} of {result.results.length} answers were marked right at once.
          {toMark.length > 0 && " For each of these, compare your working with the answer and the worked solution, and give yourself the method marks you earned, as an examiner would: a mark for each correct step."}
        </p>
        <ol className="mt-5 space-y-4">
          {toMark.map((r) => {
            const q = r.question;
            const a = state.answers[q.id];
            const max = maxSelfMarks(q);
            const n = questions.indexOf(q) + 1;
            return (
              <li key={q.id} className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
                <p className="text-xs font-semibold text-gray-500">
                  Question {n} · {q.marks} {q.marks === 1 ? "mark" : "marks"}
                </p>
                <div className="mt-1 text-gray-900">
                  <InlineMath text={q.question} />
                </div>
                <ALevelDiagram diagram={q.diagram} />
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-xl bg-gray-50 p-3 text-sm">
                    <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Your answer</span>
                    <p className="mt-1 whitespace-pre-wrap text-gray-800">{a?.typed?.trim() || <span className="text-gray-400">No answer</span>}</p>
                  </div>
                  <div className="rounded-xl bg-green-50 p-3 text-sm">
                    <span className="text-xs font-semibold uppercase tracking-wide text-green-800">{q.accept.kind === "self" ? "Model answer" : "Answer"}</span>
                    <div className="mt-1 text-gray-900">
                      <InlineMath text={q.answer} />
                    </div>
                  </div>
                </div>
                {q.accept.kind !== "self" && (
                  <details className="mt-2 text-sm">
                    <summary className="cursor-pointer font-semibold text-indigo-700">
                      <ListOrdered size={14} className="mr-1 inline" />
                      Worked solution
                    </summary>
                    <Working id={q.id} />
                  </details>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-gray-700">Marks you earned:</span>
                  {Array.from({ length: max + 1 }, (_, m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => answer(q.id, { selfMarks: m })}
                      className={`h-9 w-9 rounded-lg text-sm font-bold ring-1 ${a?.selfMarks === m ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-gray-700 ring-gray-200 hover:ring-indigo-300"}`}
                    >
                      {m}
                    </button>
                  ))}
                  {q.accept.kind !== "self" && <span className="text-xs text-gray-500">(up to {max}: the final answer mark needs the right answer)</span>}
                </div>
              </li>
            );
          })}
        </ol>
        <div className="sticky bottom-0 mt-6 flex flex-wrap items-center gap-3 border-t border-gray-100 bg-white/95 py-3 backdrop-blur">
          <button
            type="button"
            disabled={!done}
            onClick={finish}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            <ClipboardCheck size={16} /> See my result
          </button>
          {!done && (
            <button
              type="button"
              onClick={() => setState((s) => ({ ...s, answers: Object.fromEntries(questions.map((q) => [q.id, { ...(s.answers[q.id] ?? { typed: "" }), selfMarks: s.answers[q.id]?.selfMarks ?? 0 }])) }))}
              className="text-sm font-semibold text-gray-600 underline-offset-2 hover:underline"
            >
              Give 0 to the rest
            </button>
          )}
        </div>
      </main>
    );
  }

  // ── Sitting and review ─────────────────────────────────────────────────
  const timer = (
    <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-sm font-bold ${left <= 0 ? "bg-rose-600 text-white" : left < 300 ? "bg-amber-100 text-amber-900" : "bg-gray-100 text-gray-800"}`}>
      <Clock size={14} /> {left > 0 ? clock(left) : "Time's up"}
    </span>
  );
  const palette = (
    <div className="flex flex-wrap gap-1.5">
      {questions.map((q, i) => {
        const a = state.answers[q.id];
        const here = state.phase === "sitting" && state.current === i;
        return (
          <button
            key={q.id}
            type="button"
            onClick={() => set({ phase: "sitting", current: i })}
            aria-label={`Question ${i + 1}${answered(q.id) ? ", answered" : ""}${a?.flagged ? ", flagged" : ""}`}
            className={`relative h-9 w-9 rounded-lg text-xs font-bold ring-1 ${here ? "ring-2 ring-indigo-600" : "ring-gray-200"} ${answered(q.id) ? "bg-indigo-600 text-white" : "bg-white text-gray-700 hover:ring-indigo-300"}`}
          >
            {i + 1}
            {a?.flagged && <Flag size={10} className="absolute -right-1 -top-1 fill-amber-400 text-amber-500" />}
          </button>
        );
      })}
    </div>
  );
  const finishedCount = questions.filter((q) => answered(q.id)).length;

  if (state.phase === "review") {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold text-gray-900">Check before you finish</h1>
          {timer}
        </div>
        <p className="mt-2 text-gray-600">
          {finishedCount} of {questions.length} answered{questions.some((q) => state.answers[q.id]?.flagged) ? ", flags on the ones you marked to come back to" : ""}. Tap a number to go back to it.
        </p>
        <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-4">{palette}</div>
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => set({ phase: "marking", finishedAt: Date.now() })}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
          >
            <Check size={16} /> Finish and mark
          </button>
          <button type="button" onClick={() => set({ phase: "sitting" })} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            Keep going
          </button>
        </div>
      </main>
    );
  }

  const q = questions[Math.min(state.current, questions.length - 1)];
  const a = state.answers[q.id];
  const heading = sectionOf.get(q.id);
  return (
    <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      <div className="sticky top-0 z-20 -mx-4 flex flex-wrap items-center gap-3 border-b border-gray-100 bg-white/95 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6">
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-700">{paper.title}</span>
        <span className="text-xs text-gray-500">
          {finishedCount}/{questions.length} answered
        </span>
        {timer}
        <button type="button" onClick={() => set({ phase: "review" })} className="rounded-lg bg-gray-900 px-3 py-1.5 text-sm font-semibold text-white hover:bg-gray-800">
          Finish
        </button>
      </div>
      <div className="mt-5 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_17rem] [&>*]:min-w-0">
        <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
          {heading && <p className="text-xs font-bold uppercase tracking-wide text-indigo-600">{heading}</p>}
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-gray-500">
            <span>
              Question {state.current + 1} of {questions.length}
            </span>
            <span>·</span>
            <span>
              {q.marks} {q.marks === 1 ? "mark" : "marks"}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Calculator size={12} /> {q.calculator ? "Calculator" : "No calculator"}
            </span>
            <button
              type="button"
              onClick={() => answer(q.id, { flagged: !a?.flagged })}
              className={`ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 ${a?.flagged ? "bg-amber-100 text-amber-900" : "text-gray-500 hover:bg-gray-50"}`}
            >
              <Flag size={13} /> {a?.flagged ? "Flagged" : "Flag"}
            </button>
          </div>
          <div className="mt-3 text-lg leading-relaxed text-gray-900">
            <InlineMath text={q.question} />
          </div>
          <ALevelDiagram diagram={q.diagram} />
          {q.accept.kind === "self" ? (
            <textarea
              value={a?.typed ?? ""}
              onChange={(e) => answer(q.id, { typed: e.target.value })}
              rows={6}
              placeholder="Write your answer here, or on paper and type 'on paper'. You'll mark it against the model answer."
              aria-label={`Your answer to question ${state.current + 1}`}
              className="mt-4 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
            />
          ) : (
            <>
              <input
                value={a?.typed ?? ""}
                onChange={(e) => answer(q.id, { typed: e.target.value })}
                onKeyDown={(e) => e.key === "Enter" && state.current < questions.length - 1 && set({ current: state.current + 1 })}
                placeholder={HINTS[q.accept.kind] ?? "Your final answer"}
                aria-label={`Your answer to question ${state.current + 1}`}
                className="mt-4 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
              />
              <p className="mt-1 text-xs text-gray-400">Type the final answer: 3x^2 sin x, sqrt(3), pi/2, e^(2x), ln x. Keep your working on paper for marking.</p>
            </>
          )}
          <div className="mt-5 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={state.current === 0}
              onClick={() => set({ current: state.current - 1 })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
            >
              <ArrowLeft size={15} /> Previous
            </button>
            {state.current < questions.length - 1 ? (
              <button type="button" onClick={() => set({ current: state.current + 1 })} className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
                Next <ArrowRight size={15} />
              </button>
            ) : (
              <button type="button" onClick={() => set({ phase: "review" })} className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800">
                Review and finish <ArrowRight size={15} />
              </button>
            )}
          </div>
        </section>
        <aside className="rounded-2xl border border-gray-200 bg-white p-4 lg:sticky lg:top-20">
          <h2 className="text-sm font-bold text-gray-900">Questions</h2>
          <div className="mt-3">{palette}</div>
          <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-indigo-600" /> answered
            </span>
            <span className="inline-flex items-center gap-1">
              <Flag size={11} className="fill-amber-400 text-amber-500" /> flagged
            </span>
          </p>
          <button type="button" onClick={() => setState(fresh())} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-rose-700">
            <X size={12} /> Abandon and start again
          </button>
        </aside>
      </div>
    </main>
  );
}

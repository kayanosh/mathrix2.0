"use client";

/**
 * An A-level paper sat on screen, timed, then marked (lib/alevel/exam-marking.ts):
 *
 *   intro    – the paper, its time and marks, and how it is marked
 *   sitting  – one question at a time, with a timer, a palette and flags;
 *              working is typed or photographed beside each answer
 *   review   – what is answered, blank or flagged, before finishing, and where
 *              whole pages of working are added (or a paper done on paper)
 *   marking  – right answers are marked at once and Mr Mathrix marks the rest,
 *              method marks included (app/api/alevel/mark-exam). The student
 *              never marks their own paper: if marking fails, it is tried again
 *   results  – the score, a grade estimate on this year's boundaries, how each
 *              question was marked, the topics to work on; the result is kept,
 *              and the answers go into the learning record
 *
 * Answers and photos are kept in this browser as they are added, so a refresh
 * doesn't lose them.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Calculator, Camera, Check, ClipboardCheck, Clock, Flag, Printer, RotateCcw, X } from "lucide-react";
import InlineMath from "@/components/InlineMath";
import ALevelDiagram from "@/components/alevel/ALevelDiagram";
import ExamMarkedQuestion from "@/components/alevel/ExamMarkedQuestion";
import ExamPhotoPicker from "@/components/alevel/ExamPhotoPicker";
import ProgressRing from "@/components/alevel/ProgressRing";
import { HINTS } from "@/components/alevel/QuestionCard";
import { GRADE_COLOUR, type ALevelGrade } from "@/lib/alevel/grades";
import type { ALevelPaper } from "@/lib/alevel/exams";
import type { ALevelQuestion } from "@/lib/alevel/question";
import type { Level } from "@/lib/alevel/boundaries";
import type { ALevelBoard } from "@/lib/alevel/syllabus";
import {
  MAX_PAGES,
  MAX_PHOTOS,
  PAGES,
  markingBatches,
  markPaper,
  markQuestion,
  needsWorking,
  onlyFinalAnswer,
  paperQuestions,
  type ExamAnswer,
  type ExaminerMark,
  type ExamPhotos,
} from "@/lib/alevel/exam-marking";
import { clearPhotos, loadPhotos, savePhotos } from "@/lib/alevel/exam-photos";
import { ExamSaveNote } from "@/components/alevel/ExamSaver";
import { saveFinishedExam } from "@/lib/alevel/exam-saver";
import { loadALevelProgress, recordALevelAnswer } from "@/lib/alevel/progress";

type Phase = "intro" | "sitting" | "review" | "marking" | "results";

interface Saved {
  phase: Phase;
  answers: Record<string, ExamAnswer>;
  startedAt: number | null;
  finishedAt: number | null;
  current: number;
  recorded: boolean;
  /** The questions it was sat with, by id: a topic's exam can change as its question bank grows. */
  ids?: string[];
}

const fresh = (): Saved => ({ phase: "intro", answers: {}, startedAt: null, finishedAt: null, current: 0, recorded: false });

function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(h ? 2 : 1, "0")}:${String(sec).padStart(2, "0")}`;
}

/** The biggest a photo may be when sent, in characters: a request holds a question's photos and every whole page. */
const PHOTO_CHARS = 330_000;
const PAGE_CHARS = 250_000;
/** Marking requests at once. */
const AT_ONCE = 3;

/** A paper finished before Mr Mathrix marked them holds the student's own marks: shown as they were. */
function readSaved(raw: string, questions: ALevelQuestion[]): Saved {
  const ids = questions.map((x) => x.id);
  const saved = { ...fresh(), ...(JSON.parse(raw) as Saved) };
  // Finished with other questions: this paper would score it wrongly. The result itself is kept with the student's others.
  const same = saved.ids ? saved.ids.join() === ids.join() : Object.keys(saved.answers).every((id) => ids.includes(id));
  if (saved.phase === "results" && !same) return fresh();
  if (!saved.recorded) return saved;
  const answers = Object.fromEntries(
    Object.entries(saved.answers as Record<string, ExamAnswer & { selfMarks?: number }>).map(([id, a]) => [
      id,
      // Nothing is left to be marked in a finished paper: no mark here means its final answer earned them all.
      a.marked || typeof a.selfMarks !== "number" ? (a.marked ? a : { ...a, settled: true }) : { ...a, marked: { lines: Array.from({ length: a.selfMarks }, () => ({ got: true, for: "" })), feedback: "" } },
    ]),
  );
  return { ...saved, answers };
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
  const [photos, setPhotos] = useState<ExamPhotos>({});
  // The latest photos, so one still being made ready can't overwrite another added since.
  const latestPhotos = useRef<ExamPhotos>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const loaded = useRef(false);
  const mounted = useRef(false);

  // Pick up a paper part-way through (or finished) in this browser.
  useEffect(() => {
    const first = setTimeout(() => {
      try {
        const raw = localStorage.getItem(storeKey);
        if (raw) setState(readSaved(raw, questions));
      } catch {
        /* nothing saved */
      }
      loaded.current = true;
      void loadPhotos(storeKey).then((saved) => {
        if (!mounted.current) return;
        latestPhotos.current = { ...saved, ...latestPhotos.current };
        setPhotos(latestPhotos.current);
      });
    }, 0);
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(first);
    };
  }, [storeKey, questions]);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(storeKey, JSON.stringify(state));
    } catch {
      /* storage blocked: answers last this visit */
    }
  }, [state, storeKey]);
  useEffect(() => {
    // The time runs on while they check their answers before finishing.
    if (state.phase !== "sitting" && state.phase !== "review") return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [state.phase]);

  const set = (patch: Partial<Saved>) => setState((s) => ({ ...s, ...patch }));
  const answer = (id: string, patch: Partial<ExamAnswer>) =>
    setState((s) => ({ ...s, answers: { ...s.answers, [id]: { ...(s.answers[id] ?? { typed: "" }), ...patch } } }));

  const limit = paper.minutes * 60;
  const elapsed = state.startedAt ? Math.max(0, ((state.finishedAt ?? now) - state.startedAt) / 1000) : 0;
  const left = limit - elapsed;
  const result = useMemo(() => markPaper(paper, state.answers, { level, board, photos }), [paper, state.answers, level, board, photos]);
  const answered = (id: string) => !!(state.answers[id]?.typed?.trim() || state.answers[id]?.working?.trim() || photos[id]?.length);
  const setPhotosFor = (key: string, list: string[]) => {
    latestPhotos.current = { ...latestPhotos.current, [key]: list };
    setPhotos(latestPhotos.current);
    void savePhotos(storeKey, latestPhotos.current);
  };
  const startAgain = () => {
    setState(fresh());
    latestPhotos.current = {};
    setPhotos({});
    setProblem(null);
    void clearPhotos(storeKey);
  };

  // Keep the result and send the answers to the learning record, once, as the result is shown.
  const finish = (answers: Record<string, ExamAnswer>, finishedAt: number | null) => {
    if (state.recorded) return set({ phase: "results" });
    const final = markPaper(paper, answers, { level, board, photos });
    const attempt = {
      kind,
      paper: path,
      title: paper.title,
      score: final.score,
      total: final.total,
      grade: final.grade.grade,
      minutesUsed: state.startedAt && finishedAt ? Math.round((finishedAt - state.startedAt) / 60000) : null,
      byTopic: final.byTopic,
      at: new Date().toISOString(),
    };
    // Into this browser's practice too, for the grade and the mistakes list when signed out.
    let progress = loadALevelProgress();
    for (const r of final.results) progress = recordALevelAnswer(progress, r.question.id, r.marks === r.question.marks);
    // Sent until the server has it: the result, and its answers for the learning record.
    void saveFinishedExam(
      attempt,
      final.results.map((r) => ({
        topicKey: `alevel:${r.question.topic}`,
        source: "alevel_practice" as const,
        correct: r.marks === r.question.marks,
        questionRef: r.question.id,
      })),
    );
    set({ phase: "results", recorded: true, ids: questions.map((x) => x.id) });
  };

  /** Have everything still waiting marked, then show the result, unless a photo couldn't be read or marking failed. */
  const mark = async (from: Record<string, ExamAnswer>, finishedAt: number | null) => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    let answers = from;
    const waiting = () => questions.filter((q) => markQuestion(q, answers[q.id], photos).outcome === "waiting");
    const pages = photos[PAGES] ?? [];
    const batches = markingBatches(
      waiting().map((q) => ({
        id: q.id,
        number: questions.indexOf(q) + 1,
        typed: answers[q.id]?.typed ?? "",
        working: answers[q.id]?.working ?? "",
        photos: photos[q.id] ?? [],
      })),
      pages,
    );
    let message = "";
    const next = async () => {
      for (let batch = batches.shift(); batch; batch = batches.shift()) {
        try {
          const res = await fetch("/api/alevel/mark-exam", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ questions: batch, pages }),
          });
          const data = (await res.json().catch(() => ({}))) as { marks?: Record<string, ExaminerMark>; error?: string };
          if (!res.ok || !data.marks) {
            if (res.status === 429 && data.error) message = data.error;
            continue;
          }
          for (const [id, marked] of Object.entries(data.marks)) {
            answers = { ...answers, [id]: { ...(answers[id] ?? { typed: "" }), marked } };
            answer(id, { marked });
          }
        } catch {
          /* no connection: still waiting, so it can be tried again */
        }
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, next));
    // Left the page: what is marked is lost, and marking starts again from the saved answers.
    if (!mounted.current) return;
    setBusy(false);
    if (waiting().length) return setProblem(message || "Some questions couldn't be marked just now.");
    if (!Object.values(answers).some((a) => a.marked?.unreadable)) finish(answers, finishedAt);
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
            <li>• Work on paper as you would in the exam. Type each final answer, and add a photo of your working (or type it). {paper.calculator ? "You may use a calculator." : "No calculator."} Take g = 9.8 m s⁻² where it&apos;s needed.</li>
            <li>• Go back and forth between questions, and flag any to come back to. The timer runs, but you can finish after it ends.</li>
            <li>• When you finish, Mr Mathrix marks your paper as an examiner would, method marks included, so show your working: a wrong answer with good working still earns marks, and where a question says show, explain or sketch, the final answer alone won&apos;t earn them all.</li>
            <li>• You get your score and a grade estimate on this year&apos;s grade boundaries, how each mark was given, and the topics to work on next.</li>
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
            <button
              type="button"
              onClick={() => set({ phase: "review" })}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
            >
              <Camera size={16} /> Done it on paper? Have it marked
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
    // From before Mr Mathrix marked papers (readSaved): marks with nothing to say what they were for.
    const selfMarked = Object.values(state.answers).some((x) => x.marked && !x.marked.feedback && x.marked.lines.every((l) => !l.for));
    const gradeClass = g.grade in GRADE_COLOUR ? GRADE_COLOUR[g.grade as ALevelGrade] : "bg-gray-100 text-gray-700";
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
        <Link href={back.href} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900">
          <ArrowLeft size={14} /> {back.label}
        </Link>
        <h1 className="mt-3 text-2xl font-extrabold text-gray-900 sm:text-3xl">{paper.title}: your result</h1>
        <ExamSaveNote paper={path} />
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
                {result.byTopic.length === 1 && " on this topic"}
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
            <p className="mt-3 text-xs text-gray-500">Grade estimate on {g.from} grade boundaries, as a share of the marks: a guide, not a prediction.{result.byTopic.length === 1 && " It's for this topic only: a real grade comes from papers on the whole course."}</p>
          </section>
        </div>
        <section className="mt-6 rounded-3xl border border-gray-200 bg-white p-5">
          <h2 className="font-bold text-gray-900">Question by question</h2>
          <p className="mt-1 text-sm text-gray-600">
            {selfMarked ? "You marked this paper yourself. Sit it again to have Mr Mathrix mark it." : "Marked by Mr Mathrix. Open a question to see what each mark was for."}
          </p>
          <ol className="mt-3 divide-y divide-gray-100">
            {result.results.map((r, i) => (
              <ExamMarkedQuestion key={r.question.id} result={r} number={i + 1} answer={state.answers[r.question.id]} photos={photos[r.question.id] ?? []} />
            ))}
          </ol>
          {!selfMarked && <p className="mt-3 text-xs text-gray-500">Mr Mathrix is an AI and can misjudge a mark. If one looks wrong, check it with your teacher.</p>}
        </section>
        <div className="mt-6 flex flex-wrap gap-2">
          {result.byTopic[0] && result.byTopic[0].score < result.byTopic[0].total && (
            <Link href={`/a-level/topics/${result.byTopic[0].topic}`} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
              Practise {topicNames[result.byTopic[0].topic] ?? "your weakest topic"} <ArrowRight size={15} />
            </Link>
          )}
          <button
            type="button"
            onClick={startAgain}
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
    const waiting = result.results.filter((r) => r.outcome === "waiting").length;
    const marked = result.results.length - waiting;
    const unreadable = result.results.filter((r) => state.answers[r.question.id]?.marked?.unreadable);
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <section className="rounded-3xl border border-gray-200 bg-white p-6 sm:p-8">
          {busy ? (
            <div role="status">
              <h1 className="text-2xl font-extrabold text-gray-900">Mr Mathrix is marking your paper</h1>
              <p className="mt-2 text-gray-600">
                {marked} of {result.results.length} questions marked. It usually takes a minute or two: keep this page open.
              </p>
              <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-gray-100">
                <div className="h-full animate-pulse rounded-full bg-indigo-600" style={{ width: `${Math.max(6, (marked / result.results.length) * 100)}%` }} />
              </div>
            </div>
          ) : waiting > 0 ? (
            <>
              <h1 className="text-2xl font-extrabold text-gray-900">{problem ? "Marking isn't finished" : "Carry on marking"}</h1>
              <p className="mt-2 text-gray-600">
                {problem ?? "Marking stopped part-way."} {waiting} question{waiting === 1 ? " is" : "s are"} still to mark. Your answers are kept on this device, so you can try again now or come back later.
              </p>
              <button
                type="button"
                onClick={() => void mark(state.answers, state.finishedAt)}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
              >
                <RotateCcw size={16} /> {problem ? "Try again" : "Carry on marking"}
              </button>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-extrabold text-gray-900">{unreadable.length ? "Some working couldn't be read" : "Your paper is marked"}</h1>
              {unreadable.length > 0 && (
                <>
                  <p className="mt-2 text-gray-600">Add a clearer photo, flat and in good light, and Mr Mathrix will mark {unreadable.length === 1 ? "it" : "them"} again.</p>
                  <ul className="mt-4 space-y-4">
                    {unreadable.map((r) => (
                      <li key={r.question.id} className="rounded-2xl border border-gray-200 p-4">
                        <p className="mb-2 text-sm font-semibold text-gray-900">Question {questions.indexOf(r.question) + 1}</p>
                        <ExamPhotoPicker
                          photos={photos[r.question.id] ?? []}
                          onChange={(list) => setPhotosFor(r.question.id, list)}
                          max={MAX_PHOTOS}
                          maxChars={PHOTO_CHARS}
                          label="Add a clearer photo"
                        />
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <div className="mt-5 flex flex-wrap gap-2">
                {unreadable.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const again = { ...state.answers };
                      for (const r of unreadable) again[r.question.id] = { ...again[r.question.id], marked: undefined };
                      set({ answers: again });
                      void mark(again, state.finishedAt);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
                  >
                    <RotateCcw size={16} /> Mark {unreadable.length === 1 ? "it" : "them"} again
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => finish(state.answers, state.finishedAt)}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  <ClipboardCheck size={16} /> See my result
                </button>
              </div>
            </>
          )}
        </section>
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
    const bare = questions.flatMap((x, i) => (onlyFinalAnswer(x, state.answers[x.id], photos) ? [i + 1] : []));
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold text-gray-900">Check before you finish</h1>
          {state.startedAt && timer}
        </div>
        <p className="mt-2 text-gray-600">
          {finishedCount} of {questions.length} answered{questions.some((q) => state.answers[q.id]?.flagged) ? ", flags on the ones you marked to come back to" : ""}. Tap a number to go back to it.
        </p>
        <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-4">{palette}</div>
        <section className="mt-4 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5" aria-labelledby="pages">
          <h2 id="pages" className="font-bold text-gray-900">
            Your pages of working
          </h2>
          <p className="mb-3 mt-1 text-sm text-gray-600">
            Worked on paper? Photograph every page here, or add a scanned PDF, up to {MAX_PAGES} pages. Write the question number beside each answer so Mr Mathrix can find it. You don&apos;t need to add photos you&apos;ve already put with a question.
          </p>
          <ExamPhotoPicker photos={photos[PAGES] ?? []} onChange={(list) => setPhotosFor(PAGES, list)} max={MAX_PAGES} maxChars={PAGE_CHARS} label="Add my pages" />
          <p className="mt-2 text-xs text-gray-500">Photos stay on this device and are sent only to be marked.</p>
        </section>
        {bare.length > 0 && (
          <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {bare.length === 1 ? `Question ${bare[0]} has` : `Questions ${bare.slice(0, -1).join(", ")} and ${bare[bare.length - 1]} have`} only a final answer, but {bare.length === 1 ? "it asks" : "they ask"} for something to be shown, explained or drawn too. Add your working to earn those marks.
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={finishedCount === 0 && !photos[PAGES]?.length}
            onClick={() => {
              const finishedAt = Date.now();
              set({ phase: "marking", finishedAt });
              void mark(state.answers, finishedAt);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            <Check size={16} /> Finish and mark
          </button>
          <button type="button" onClick={() => set({ phase: state.startedAt ? "sitting" : "intro" })} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            {state.startedAt ? "Keep going" : "Back"}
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
              placeholder="Write your answer here in full, or write it on paper and add a photo."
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
              <p className="mt-1 text-xs text-gray-500">Type the final answer: 3x^2 sin x, sqrt(3), pi/2, e^(2x), ln x.</p>
              <label className="mt-4 block text-sm font-semibold text-gray-800" htmlFor="working">
                Your working <span className="font-normal text-gray-500">for method marks: type it, or add a photo</span>
              </label>
              {needsWorking(q) && <p className="mt-1 text-sm text-gray-600">This question asks for more than a final answer, such as a step to show, a reason or a sketch. Put that here too, or you&apos;ll lose those marks.</p>}
              <textarea
                id="working"
                value={a?.working ?? ""}
                onChange={(e) => answer(q.id, { working: e.target.value })}
                rows={3}
                className="mt-1.5 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
              />
            </>
          )}
          <div className="mt-3">
            <ExamPhotoPicker
              key={q.id}
              photos={photos[q.id] ?? []}
              onChange={(list) => setPhotosFor(q.id, list)}
              max={MAX_PHOTOS}
              maxChars={PHOTO_CHARS}
              label={q.accept.kind === "self" ? "Add a photo of my answer" : "Add a photo of my working"}
            />
          </div>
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
          <button type="button" onClick={startAgain} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-rose-700">
            <X size={12} /> Abandon and start again
          </button>
        </aside>
      </div>
    </main>
  );
}

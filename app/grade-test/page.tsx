"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Gauge,
  GraduationCap,
  Loader2,
  RotateCcw,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from "lucide-react";
import InlineMath from "@/components/InlineMath";
import { gradeLabel } from "@/lib/grade-topics";
import {
  GRADE_TEST_BOARDS,
  GRADE_TEST_QUESTIONS,
  buildStudyPlan,
  estimateGrade,
  gradeText,
  markTest,
  targetGrades,
  type GradeTest,
  type GradeTestBoard,
  type GradeTestTier,
  type MarkedQuestion,
  type PlanStatus,
} from "@/lib/grade-test";
import QuestionDiagram from "@/components/QuestionDiagram";
import { recordAnswers } from "@/lib/learning-client";

type Step = "choose" | "loading" | "test" | "result";

/** The last result, so a pupil coming back sees their plan. Only in this browser. */
const SAVED = "mathrix_grade_test";
interface SavedResult {
  board: GradeTestBoard;
  tier: GradeTestTier;
  marked: MarkedQuestion[];
  target: number | null;
  takenAt: string;
}

function readSaved(): SavedResult | null {
  try {
    const raw = localStorage.getItem(SAVED);
    const parsed = raw ? (JSON.parse(raw) as SavedResult) : null;
    return parsed && Array.isArray(parsed.marked) && parsed.marked.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

/** Every attempt, oldest first, so a pupil sees how far they have come. Only in this browser. */
const HISTORY = "mathrix_grade_history";
interface Attempt {
  board: GradeTestBoard;
  tier: GradeTestTier;
  grade: number;
  score: number;
  total: number;
  takenAt: string;
}

function readHistory(): Attempt[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY) || "[]");
    return Array.isArray(parsed) ? (parsed as Attempt[]).filter((a) => a && typeof a.grade === "number") : [];
  } catch {
    return [];
  }
}

function writeHistory(history: Attempt[]) {
  try {
    localStorage.setItem(HISTORY, JSON.stringify(history.slice(-20)));
  } catch {
    /* storage blocked */
  }
}

/** The roadmap topics a pupil has ticked off. Only in this browser. */
const DONE = "mathrix_roadmap_done";
function readDone(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(DONE) || "[]");
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function writeSaved(result: SavedResult | null) {
  try {
    if (result) localStorage.setItem(SAVED, JSON.stringify(result));
    else localStorage.removeItem(SAVED);
  } catch {
    /* storage blocked: the plan still shows now */
  }
}

const chip = (active: boolean) =>
  `px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
    active ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-gray-700 border-gray-200 hover:border-indigo-300"
  }`;

const STATUS: Record<PlanStatus, { text: string; className: string }> = {
  missed: { text: "Dropped marks in the test", className: "bg-rose-50 text-rose-700" },
  new: { text: "New to you", className: "bg-indigo-50 text-indigo-700" },
  secure: { text: "Got it right: quick check", className: "bg-emerald-50 text-emerald-700" },
};

export default function GradeTestPage() {
  const [step, setStep] = useState<Step>("choose");
  const [board, setBoard] = useState<GradeTestBoard>("AQA");
  const [tier, setTier] = useState<GradeTestTier>("higher");
  const [test, setTest] = useState<GradeTest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [marked, setMarked] = useState<MarkedQuestion[] | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const [showReview, setShowReview] = useState(false);
  const [history, setHistory] = useState<Attempt[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);

  // A pupil who has taken the test sees their result and plan again; the
  // board and tier start on the ones they chose in the tutor.
  useEffect(() => {
    const saved = readSaved();
    // One-off read of saved choices after hydration, so the first render matches the server's.
    setHistory(readHistory());
    setDone(readDone());
    if (saved) {
      setBoard(saved.board);
      setTier(saved.tier);
      setMarked(saved.marked);
      setTarget(saved.target);
      setStep("result");
      return;
    }
    try {
      const savedBoard = localStorage.getItem("mathrix_exam_board");
      const savedTier = localStorage.getItem("mathrix_gcse_tier");
      if (savedBoard && (GRADE_TEST_BOARDS as readonly string[]).includes(savedBoard)) setBoard(savedBoard as GradeTestBoard);
      if (savedTier === "foundation" || savedTier === "higher") setTier(savedTier);
    } catch {
      /* storage blocked: keep the defaults */
    }
  }, []);

  useEffect(() => {
    if (step === "test") input.current?.focus();
  }, [step, index]);

  const start = async () => {
    setStep("loading");
    setError(null);
    try {
      const res = await fetch("/api/grade-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // A pupil taking it again gets a different version: different questions.
        body: JSON.stringify({ board, tier, attempt: history.filter((a) => a.board === board && a.tier === tier).length }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.test) throw new Error(data.error || "Could not get the test ready. Please try again.");
      setTest(data.test as GradeTest);
      setAnswers({});
      setIndex(0);
      setStep("test");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not get the test ready.");
      setStep("choose");
    }
  };

  const finish = (final: Record<number, string>) => {
    if (!test) return;
    const result = markTest(
      test,
      test.questions.map((q) => ({ questionId: q.id, given: final[q.id] ?? "" })),
    );
    setMarked(result);
    setTarget(null);
    setStep("result");
    // Every answer, by its topic, into the learning record (a skipped one counts as not known).
    recordAnswers(result.map((q) => ({ topicKey: `gcse:${q.topicId}`, source: "grade_test", correct: q.correct, grade: q.grade })));
    const takenAt = new Date().toISOString();
    writeSaved({ board, tier, marked: result, target: null, takenAt });
    const grade = estimateGrade(tier, result);
    const updated = [...history, { board, tier, grade: grade.grade, score: grade.score, total: grade.total, takenAt }];
    setHistory(updated);
    writeHistory(updated);
    window.scrollTo({ top: 0 });
  };

  const next = (skip = false) => {
    if (!test) return;
    const q = test.questions[index];
    const updated = { ...answers, [q.id]: skip ? "" : (answers[q.id] ?? "") };
    setAnswers(updated);
    if (index + 1 < test.questions.length) setIndex(index + 1);
    else finish(updated);
  };

  const chooseTarget = (grade: number) => {
    setTarget(grade);
    if (marked) writeSaved({ board, tier, marked, target: grade, takenAt: new Date().toISOString() });
    setTimeout(() => document.getElementById("study-plan")?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  const retake = () => {
    writeSaved(null);
    setMarked(null);
    setTarget(null);
    setTest(null);
    setShowReview(false);
    setStep("choose");
  };

  const estimate = useMemo(() => (marked ? estimateGrade(tier, marked) : null), [marked, tier]);
  // The roadmap shows straight away, to the next grade up, until the pupil picks their own target.
  const aim = target ?? (estimate ? Math.min(9, Math.max(1, estimate.grade + 1)) : null);
  const plan = useMemo(
    () => (marked && estimate && aim ? buildStudyPlan(tier, marked, estimate.grade, aim) : null),
    [marked, estimate, aim, tier],
  );
  // This board and tier's attempts, newest last: the one before this result shows the progress made.
  const attempts = history.filter((a) => a.board === board && a.tier === tier);
  const previous = attempts.length >= 2 ? attempts[attempts.length - 2] : null;

  // The roadmap, as one path: each topic in the order to learn it, with the stage it belongs to.
  const route = useMemo(
    () => (plan ? plan.stages.flatMap((stage, s) => stage.topics.map((topic) => ({ topic, stage: s }))) : []),
    [plan],
  );
  const doneHere = route.filter((r) => done.includes(r.topic.id)).length;
  const nextId = route.find((r) => !done.includes(r.topic.id))?.topic.id ?? null;
  const toggleDone = (id: string) => {
    const next = done.includes(id) ? done.filter((d) => d !== id) : [...done, id];
    setDone(next);
    try {
      localStorage.setItem(DONE, JSON.stringify(next));
    } catch {
      /* storage blocked */
    }
  };

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <nav className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center">
            <Sparkles size={14} className="text-white" />
          </div>
          <span className="font-bold text-gray-900">Mathrix</span>
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <Link href="/grades" className="text-gray-500 hover:text-gray-900">
            By grade
          </Link>
          <Link href="/topics" className="text-gray-500 hover:text-gray-900">
            Topics
          </Link>
          <Link href="/exam-papers" className="hidden sm:inline text-gray-500 hover:text-gray-900">
            Past papers
          </Link>
        </div>
      </nav>

      <main className="max-w-2xl mx-auto px-5 sm:px-6 py-10">
        {step === "choose" && (
          <section>
            <div className="flex items-center gap-2 text-indigo-500 text-sm font-medium mb-3">
              <Gauge size={16} /> Grade test
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold mb-3">What grade are you working at?</h1>
            <p className="text-gray-600 mb-8">
              Answer {GRADE_TEST_QUESTIONS} questions, from easy to hard, and find out the GCSE grade you are working at.
              Then tell us the grade you want and get a study plan that shows you exactly where to start. It takes
              about 30 minutes. You can use a calculator.
            </p>

            <h2 className="text-sm font-semibold text-gray-900 mb-2">Which exam board are you with?</h2>
            <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Exam board">
              {GRADE_TEST_BOARDS.map((b) => (
                <button key={b} onClick={() => setBoard(b)} className={chip(board === b)} aria-pressed={board === b}>
                  {b}
                </button>
              ))}
            </div>

            <h2 className="text-sm font-semibold text-gray-900 mb-2">Which tier are you sitting?</h2>
            <div className="grid sm:grid-cols-2 gap-3 mb-8" role="group" aria-label="Tier">
              {(
                [
                  ["foundation", "Foundation", "Grades 1 to 5"],
                  ["higher", "Higher", "Grades 4 to 9"],
                ] as const
              ).map(([id, name, grades]) => (
                <button
                  key={id}
                  onClick={() => setTier(id)}
                  aria-pressed={tier === id}
                  className={`text-left p-4 rounded-xl border transition-colors ${
                    tier === id ? "border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600" : "border-gray-200 hover:border-indigo-300"
                  }`}
                >
                  <span className="block font-semibold text-gray-900">{name}</span>
                  <span className="block text-sm text-gray-500">{grades}</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500 -mt-5 mb-8">Not sure? Most students sit Higher if they are aiming for a 6 or above.</p>

            {error && <p className="mb-4 text-sm text-rose-700">{error}</p>}
            <button
              onClick={start}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold inline-flex items-center justify-center gap-2"
            >
              Start the test <ArrowRight size={16} />
            </button>
          </section>
        )}

        {step === "loading" && (
          <div className="text-center py-24 text-gray-500" role="status">
            <Loader2 size={28} className="mx-auto mb-4 animate-spin text-indigo-500" />
            <p className="font-medium text-gray-700">Getting your test ready…</p>
            <p className="text-sm mt-1 max-w-sm mx-auto">
              The first time anyone takes this test it is written and every answer is checked, which takes a minute or
              two. Keep this page open.
            </p>
          </div>
        )}

        {step === "test" && test && (
          <section>
            <div className="flex items-center justify-between text-sm text-gray-500 mb-2">
              <span>
                Question {index + 1} of {test.questions.length}
              </span>
              <span>
                {board} · {tier === "higher" ? "Higher" : "Foundation"}
              </span>
            </div>
            <div className="h-2 rounded-full bg-gray-100 mb-8 overflow-hidden" aria-hidden>
              <div className="h-full bg-indigo-600 transition-all" style={{ width: `${(index / test.questions.length) * 100}%` }} />
            </div>

            <p className="text-lg text-gray-900 leading-relaxed mb-6 min-h-[4rem]">
              <InlineMath text={test.questions[index].question} />
            </p>
            <QuestionDiagram diagram={test.questions[index].diagram} question={test.questions[index].question} className="-mt-3 mb-6" />

            <form
              onSubmit={(e) => {
                e.preventDefault();
                next();
              }}
            >
              <label htmlFor="answer" className="block text-sm font-medium text-gray-700 mb-1">
                Your answer
              </label>
              <input
                id="answer"
                ref={input}
                autoComplete="off"
                inputMode="text"
                value={answers[test.questions[index].id] ?? ""}
                onChange={(e) => setAnswers({ ...answers, [test.questions[index].id]: e.target.value })}
                placeholder="e.g. 24, 3/4, -2.5, x = 4, (2, -1), 2sqrt3"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <p className="text-xs text-gray-500 mt-1">Type the answer only: fractions as 3/4, square roots as sqrt. Units are not needed.</p>

              <div className="flex flex-wrap items-center gap-3 mt-6">
                {index > 0 && (
                  <button
                    type="button"
                    onClick={() => setIndex(index - 1)}
                    className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1.5 text-sm font-medium"
                  >
                    <ArrowLeft size={15} /> Back
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!(answers[test.questions[index].id] ?? "").trim()}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-semibold inline-flex items-center gap-1.5 text-sm"
                >
                  {index + 1 < test.questions.length ? "Next" : "Finish"} <ArrowRight size={15} />
                </button>
                <button type="button" onClick={() => next(true)} className="text-sm text-gray-500 hover:text-gray-800 ml-auto">
                  I don&apos;t know this one
                </button>
              </div>
            </form>
            <p className="text-xs text-gray-400 mt-10">
              It is fine to skip: a guess makes your grade less accurate, and the plan works best when it knows what you
              cannot do yet.
            </p>
          </section>
        )}

        {step === "result" && marked && estimate && (
          <section>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <p className="text-sm font-medium text-indigo-500">
                Your result · {board} {tier === "higher" ? "Higher" : "Foundation"}
              </p>
              <button
                onClick={retake}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <RotateCcw size={14} /> Retake the test
              </button>
            </div>
            <div className="rounded-2xl border border-gray-200 p-6 mb-6">
              <p className="text-sm text-gray-500">You are working at</p>
              <p className="text-5xl font-extrabold text-gray-900 mt-1">{gradeText(estimate.grade)}</p>
              <p className="text-sm text-gray-600 mt-2">
                {estimate.score} out of {estimate.total} right.
              </p>
              {previous && (
                <p
                  className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${
                    estimate.grade > previous.grade
                      ? "bg-emerald-50 text-emerald-700"
                      : estimate.grade < previous.grade
                        ? "bg-amber-50 text-amber-800"
                        : "bg-gray-100 text-gray-700"
                  }`}
                >
                  <TrendingUp size={14} />
                  {estimate.grade > previous.grade
                    ? `Up from ${gradeText(previous.grade).toLowerCase()} on ${shortDate(previous.takenAt)}`
                    : estimate.grade < previous.grade
                      ? `Down from ${gradeText(previous.grade).toLowerCase()} on ${shortDate(previous.takenAt)}: keep going with the roadmap`
                      : `The same as on ${shortDate(previous.takenAt)} (${previous.score}/${previous.total} then, ${estimate.score}/${estimate.total} now)`}
                </p>
              )}
              {attempts.length >= 2 && (
                <p className="mt-2 text-xs text-gray-400">
                  Your grades: {attempts.slice(-6).map((a) => (a.grade === 0 ? "below 1" : a.grade)).join(" → ")}
                </p>
              )}
              <div className="mt-5 space-y-2">
                {estimate.bands.map((band) => (
                  <div key={band.grade} className="flex items-center gap-3 text-sm">
                    <span className="w-24 shrink-0 text-gray-600">{gradeLabel(band.grade)}</span>
                    <div className="flex-1 h-2.5 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className={`h-full ${band.correct / Math.max(1, band.total) >= 0.5 ? "bg-emerald-500" : "bg-amber-400"}`}
                        style={{ width: `${(band.correct / Math.max(1, band.total)) * 100}%` }}
                      />
                    </div>
                    <span className="w-10 text-right text-gray-700 tabular-nums">
                      {band.correct}/{band.total}
                    </span>
                  </div>
                ))}
              </div>
              {estimate.tierAdvice && <p className="mt-4 text-sm text-gray-700 bg-amber-50 rounded-lg p-3">{estimate.tierAdvice}</p>}
              <p className="mt-4 text-xs text-gray-400">
                An estimate from {estimate.total} questions, not an exam result. Take it again in a few weeks to see
                your progress.
              </p>
            </div>

            <button
              onClick={() => setShowReview((v) => !v)}
              className="text-sm font-medium text-gray-700 hover:text-gray-900 inline-flex items-center gap-1 mb-4"
              aria-expanded={showReview}
            >
              <ChevronDown size={16} className={`transition-transform ${showReview ? "rotate-180" : ""}`} />
              {showReview ? "Hide" : "Check"} your answers
            </button>
            {showReview && (
              <ol className="space-y-3 mb-8">
                {marked.map((q) => (
                  <li key={q.id} className="rounded-xl border border-gray-200 p-4">
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${
                          q.correct ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {q.correct ? <Check size={14} /> : <X size={14} />}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                          {gradeLabel(q.grade)} · {q.topicName}
                        </p>
                        <p className="text-sm text-gray-900 mt-0.5">
                          <InlineMath text={q.question} />
                        </p>
                        <QuestionDiagram diagram={q.diagram} question={q.question} />
                        <p className="text-sm mt-2">
                          <span className="text-gray-500">You said:</span> {q.given || <em className="text-gray-400">skipped</em>}
                          {!q.correct && (
                            <>
                              {" · "}
                              <span className="text-gray-500">Answer:</span> <InlineMath text={q.answer} />
                            </>
                          )}
                        </p>
                        {!q.correct && q.method.length > 0 && (
                          <ol className="mt-2 text-sm text-gray-700 list-decimal list-inside space-y-0.5">
                            {q.method.map((s, i) => (
                              <li key={i}>
                                <InlineMath text={s} />
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}

            <div className="rounded-2xl bg-indigo-50 p-6 mb-8">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Target size={18} className="text-indigo-600" /> What grade do you want to get?
              </h2>
              <p className="text-sm text-gray-600 mt-1 mb-4">
                Your roadmap below aims for the next grade up. Pick a higher target and it plans the way there.
              </p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Target grade">
                {targetGrades(estimate.grade).map((g) => (
                  <button
                    key={g}
                    onClick={() => chooseTarget(g)}
                    aria-pressed={aim === g}
                    className={`w-12 h-12 rounded-xl text-lg font-bold border transition-colors ${
                      aim === g ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-gray-800 border-gray-200 hover:border-indigo-400"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {plan && (
              <div id="study-plan">
                <h2 className="text-2xl font-extrabold text-gray-900">
                  Your roadmap: {gradeText(plan.current)} to grade {plan.target}
                </h2>
                <p className="text-sm text-gray-600 mt-1 flex items-start gap-1.5">
                  <CalendarDays size={14} className="mt-0.5 shrink-0" />
                  <span>
                    {plan.toLearn} {plan.toLearn === 1 ? "topic" : "topics"} to work on: about {plan.weeks} {plan.weeks === 1 ? "week" : "weeks"} at
                    three topics a week. Work through them in order, and tick each one off when you can do it.
                  </span>
                </p>
                {plan.tierNote && <p className="mt-3 text-sm text-gray-700 bg-amber-50 rounded-lg p-3">{plan.tierNote}</p>}

                {route.length > 0 && (
                  <div className="mt-5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-gray-900">Your roadmap</span>
                      <span className="text-gray-500 tabular-nums">
                        {doneHere} of {route.length} done
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div className="h-full bg-emerald-500 transition-all" style={{ width: `${(doneHere / route.length) * 100}%` }} />
                    </div>
                  </div>
                )}

                <ol className="mt-6">
                  {plan.stages.map((stage, s) => (
                    <li key={stage.title} className="mb-6">
                      <h3 className="font-bold text-gray-900">{stage.title}</h3>
                      <p className="text-sm text-gray-600 mt-0.5">{stage.detail}</p>
                      {stage.topics.length > 0 && (
                        <ol className="mt-3">
                          {stage.topics.map((topic) => {
                            const step = route.findIndex((r) => r.topic.id === topic.id && r.stage === s) + 1;
                            const isDone = done.includes(topic.id);
                            const isNext = topic.id === nextId;
                            return (
                              <li key={topic.id} className="relative flex gap-3 pb-3 last:pb-0">
                                {/* The path down the page, from one topic to the next. */}
                                <span className="absolute left-[15px] top-8 bottom-0 w-0.5 bg-gray-200" aria-hidden />
                                <button
                                  type="button"
                                  onClick={() => toggleDone(topic.id)}
                                  aria-pressed={isDone}
                                  aria-label={isDone ? `Mark ${topic.name} as not done` : `Mark ${topic.name} as done`}
                                  className={`relative z-10 mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold tabular-nums transition-colors ${
                                    isDone
                                      ? "border-emerald-500 bg-emerald-500 text-white"
                                      : isNext
                                        ? "border-indigo-600 bg-indigo-600 text-white"
                                        : "border-gray-300 bg-white text-gray-600 hover:border-indigo-400"
                                  }`}
                                >
                                  {isDone ? <Check size={15} /> : step}
                                </button>
                                <div
                                  className={`flex flex-1 flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border px-4 py-3 ${
                                    isNext ? "border-indigo-300 bg-indigo-50/60 ring-2 ring-indigo-100" : "border-gray-200"
                                  } ${isDone ? "opacity-60" : ""}`}
                                >
                                  <div className="flex-1 min-w-[10rem]">
                                    {isNext && <span className="mb-0.5 block text-[11px] font-bold uppercase tracking-wide text-indigo-600">Next up</span>}
                                    <span className={`text-sm font-medium text-gray-900 ${isDone ? "line-through" : ""}`}>{topic.name}</span>
                                    <span className="block text-xs text-gray-400">
                                      {gradeLabel(topic.grade)} · {topic.strand}
                                    </span>
                                  </div>
                                  <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${STATUS[topic.status].className}`}>
                                    {STATUS[topic.status].text}
                                  </span>
                                  <Link
                                    href={`/grades/${topic.id}`}
                                    className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg inline-flex items-center gap-1"
                                  >
                                    Practise <ArrowRight size={12} />
                                  </Link>
                                </div>
                              </li>
                            );
                          })}
                        </ol>
                      )}
                      {stage.topics.length === 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Link href="/topics" className="text-xs bg-gray-900 hover:bg-gray-700 text-white px-3 py-2 rounded-lg inline-flex items-center gap-1.5">
                            <GraduationCap size={13} /> End of topic exams
                          </Link>
                          <Link href="/exam-papers" className="text-xs bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-3 py-2 rounded-lg">
                            Past papers
                          </Link>
                        </div>
                      )}
                    </li>
                  ))}
                </ol>

                <p className="mt-8 text-sm text-gray-600">
                  When you finish a topic area, test yourself with its{" "}
                  <Link href="/topics" className="text-indigo-600 hover:text-indigo-500 font-medium">
                    end of topic exam
                  </Link>
                  , then take this grade test again to see how far you have come.
                </p>
              </div>
            )}

            <div className="mt-10 rounded-2xl border border-gray-200 p-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray-600">
                Worked through some of your roadmap? Take the test again: you get different questions each time.
              </p>
              <button
                onClick={retake}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                <RotateCcw size={14} /> Retake the test
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

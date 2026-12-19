"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Loader2, MonitorPlay, Printer, ShieldCheck, X } from "lucide-react";
import { AnimatePresence } from "framer-motion";
import PracticeWhiteboardModal from "@/components/PracticeWhiteboardModal";
import InlineMath from "@/components/InlineMath";
import {
  PRACTICE_SETS,
  gradeLabel,
  gradeTopicById,
  topicsInGrade,
  type PracticeSet,
} from "@/lib/grade-topics";
import type { GradeSheet } from "@/lib/grade-sheets";
import type { SheetQuestion } from "@/lib/topic-sheets";
import { answerMatches } from "@/lib/grade-answer";
import { loadProgress, recordAnswer, saveProgress, type GradeProgress } from "@/lib/grade-progress";
import { recordAnswerForRecord } from "@/lib/learning-client";
import QuestionDiagram from "@/components/QuestionDiagram";

type Result = "right" | "wrong" | null;

function QuestionCard({
  q,
  number,
  alreadyRight,
  onResult,
  onAsk,
}: {
  q: SheetQuestion;
  number: number;
  alreadyRight: boolean;
  onResult: (right: boolean) => void;
  /** Opens Mr Mathrix on the whiteboard, over this page, to work the question out. */
  onAsk: () => void;
}) {
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<Result>(null);
  const [showWorking, setShowWorking] = useState(false);
  const [marked, setMarked] = useState(false);

  const check = () => {
    if (!answer.trim()) return;
    const right = answerMatches(answer, q.answer, q.question);
    setResult(right ? "right" : "wrong");
    onResult(right);
  };

  return (
    <li className="rounded-2xl border border-gray-200 p-4 sm:p-5" data-question={q.id}>
      <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
        <span>Question {number}</span>
        <span>·</span>
        <span>
          {q.marks} {q.marks === 1 ? "mark" : "marks"}
        </span>
        {(alreadyRight || result === "right") && (
          <span className="ml-auto inline-flex items-center gap-1 text-green-700">
            <Check size={14} /> Got it
          </span>
        )}
      </div>
      <div className="mt-2 text-gray-900 leading-relaxed">
        <InlineMath text={q.question} />
      </div>
      <QuestionDiagram diagram={q.diagram} question={q.question} />

      <div className="mt-4 flex flex-col sm:flex-row gap-2">
        <input
          value={answer}
          onChange={(e) => {
            setAnswer(e.target.value);
            setResult(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && check()}
          placeholder="Your answer"
          aria-label={`Your answer to question ${number}`}
          className="flex-1 rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-400 outline-none"
        />
        <button
          onClick={check}
          disabled={!answer.trim()}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-40"
        >
          Check
        </button>
      </div>

      {result === "right" && (
        <p role="status" className="mt-2 text-sm font-semibold text-green-700">
          That&apos;s right.
        </p>
      )}
      {result === "wrong" && (
        <p role="status" className="mt-2 text-sm text-amber-700">
          Not quite. Check your working, open the working below, or ask Mr Mathrix to go through it.
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <button onClick={() => setShowWorking((s) => !s)} className="font-semibold text-indigo-600 hover:text-indigo-700">
          {showWorking ? "Hide the working" : "Show the working"}
        </button>
        <button
          type="button"
          onClick={onAsk}
          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 font-semibold text-indigo-700 hover:bg-indigo-100 hover:border-indigo-300 transition-colors"
        >
          <MonitorPlay size={15} /> Stuck? Ask Mr Mathrix
        </button>
      </div>

      {showWorking && (
        <div className="mt-3 rounded-xl bg-gray-50 p-4 text-sm text-gray-800">
          <ol className="space-y-1.5 list-decimal pl-5">
            {q.method.map((step, i) => (
              <li key={i}>
                <InlineMath text={step} />
              </li>
            ))}
          </ol>
          <p className="mt-3 font-semibold">
            Answer: <InlineMath text={q.answer} />
          </p>
          <ul className="mt-2 space-y-0.5 text-xs text-gray-600">
            {q.markScheme.map((m, i) => (
              <li key={i}>
                <span className="font-semibold">{m.mark}</span> <InlineMath text={m.award} />
              </li>
            ))}
          </ul>
          {result !== "right" && !alreadyRight && !marked && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-600">Mark yourself:</span>
              <button
                onClick={() => {
                  setMarked(true);
                  onResult(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-green-300 bg-white px-2.5 py-1 text-xs font-semibold text-green-700"
              >
                <Check size={12} /> I got it right
              </button>
              <button
                onClick={() => {
                  setMarked(true);
                  onResult(false);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700"
              >
                <X size={12} /> I got it wrong
              </button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function TopicPractice() {
  const params = useParams<{ topic: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const topic = gradeTopicById(String(params.topic ?? ""));
  const requested = search.get("set") as PracticeSet | null;
  const set: PracticeSet = PRACTICE_SETS.some((s) => s.id === requested) ? (requested as PracticeSet) : "warm-up";

  const [sheet, setSheet] = useState<GradeSheet | null>(null);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<GradeProgress>({});
  const [attempt, setAttempt] = useState(0);
  // Mr Mathrix on the whiteboard, over this page: teaching the topic, or one question.
  const [whiteboard, setWhiteboard] = useState<{ question: string; mode: "teach" | "solve" } | null>(null);

  useEffect(() => {
    const first = setTimeout(() => setProgress(loadProgress()), 0);
    return () => clearTimeout(first);
  }, []);

  const load = useCallback(async () => {
    if (!topic) return;
    try {
      const res = await fetch("/api/grade-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: topic.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.sheet) throw new Error(data.error || "Could not load these questions.");
      setSheet(data.sheet as GradeSheet);
      setError("");
    } catch (err) {
      setError((err as Error).message);
    }
  }, [topic]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    return () => clearTimeout(first);
  }, [load, attempt]);

  // Questions done on another device, from the student's learning record,
  // added to what this browser knows. Signed out, or before the record's
  // table exists, nothing comes back and the page works as before.
  useEffect(() => {
    if (!topic || !sheet) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/learning-record?topic=${encodeURIComponent(`gcse:${topic.id}`)}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { done?: { right: string[]; tried: string[] } };
        if (cancelled || !data.done) return;
        const right = new Set(data.done.right);
        let merged = loadProgress();
        for (const ref of data.done.tried) {
          const [setId, idText] = ref.split(":");
          const info = PRACTICE_SETS.find((s) => s.id === setId);
          const questionId = Number(idText);
          if (!info || !Number.isInteger(questionId)) continue;
          const total = sheet.questions.filter((q) => info.difficulties.includes(q.difficulty)).length;
          if (!sheet.questions.some((q) => q.id === questionId)) continue;
          merged = recordAnswer(merged, topic.id, info.id, questionId, right.has(ref), total);
        }
        saveProgress(merged);
        setProgress(merged);
      } catch {
        /* offline: this browser's progress stands */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [topic, sheet]);

  if (!topic) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-12">
        <p className="text-gray-700">There is no such topic.</p>
        <Link href="/grades" className="mt-3 inline-block font-semibold text-indigo-600">
          See every topic by grade
        </Link>
      </main>
    );
  }

  const setInfo = PRACTICE_SETS.find((s) => s.id === set)!;
  const questions = sheet?.questions.filter((q) => setInfo.difficulties.includes(q.difficulty)) ?? [];
  const mine = progress[topic.id]?.[set];
  const gradeTopics = topicsInGrade(topic.grade);
  const next = gradeTopics[gradeTopics.findIndex((t) => t.id === topic.id) + 1];
  const nextSet = PRACTICE_SETS[PRACTICE_SETS.findIndex((s) => s.id === set) + 1];

  const record = (questionId: number, right: boolean) => {
    const updated = recordAnswer(loadProgress(), topic.id, set, questionId, right, questions.length);
    saveProgress(updated);
    setProgress(updated);
    recordAnswerForRecord({ topicKey: `gcse:${topic.id}`, source: "grades", correct: right, questionRef: `${set}:${questionId}`, grade: topic.grade });
  };

  return (
    <main className="max-w-3xl mx-auto px-4 py-8 sm:py-10">
      <p className="text-sm font-semibold text-indigo-600">
        {gradeLabel(topic.grade)} · {topic.strand}
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{topic.name}</h1>
        <button
          type="button"
          onClick={() => setWhiteboard({ question: topic.name, mode: "teach" })}
          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
        >
          <MonitorPlay size={15} /> Teach me this topic
        </button>
        <Link
          href={`/grades/${topic.id}/print`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
        >
          <Printer size={15} /> Print worksheet
        </Link>
      </div>

      <div role="tablist" aria-label="Question sets" className="mt-5 flex gap-1 rounded-xl bg-gray-100 p-1 w-fit">
        {PRACTICE_SETS.map((s) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={s.id === set}
            onClick={() => router.replace(`/grades/${topic.id}?set=${s.id}`, { scroll: false })}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
              s.id === set ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {s.name}
          </button>
        ))}
      </div>

      {!sheet && !error && (
        <div className="mt-10 flex flex-col items-center text-center text-gray-600">
          <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
          <p className="mt-3 text-sm">
            Getting the questions ready. The first time anyone opens a topic, they are written and every answer is checked,
            which takes about a minute.
          </p>
        </div>
      )}

      {error && (
        <div role="alert" className="mt-8 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}{" "}
          <button
            className="underline font-semibold"
            onClick={() => {
              setError("");
              setAttempt((a) => a + 1);
            }}
          >
            Try again
          </button>
        </div>
      )}

      {sheet && (
        <>
          <p className="mt-4 text-sm text-gray-600">
            {questions.length} {questions.length === 1 ? "question" : "questions"}
            {mine ? ` · ${mine.right.length} right so far` : ""}
          </p>
          <ol className="mt-4 space-y-4">
            {questions.map((q, i) => (
              <QuestionCard
                key={`${set}-${q.id}`}
                q={q}
                number={i + 1}
                alreadyRight={!!mine?.right.includes(q.id)}
                onResult={(right) => record(q.id, right)}
                onAsk={() => setWhiteboard({ question: q.question.replace(/\$/g, ""), mode: "solve" })}
              />
            ))}
          </ol>
          {questions.length === 0 && <p className="mt-6 text-gray-600">This set has no questions yet. Try another set.</p>}

          <p className="mt-6 inline-flex items-center gap-1.5 text-xs text-gray-500">
            <ShieldCheck size={14} />
            {sheet.checked ? "Every answer was checked by a second AI." : "These answers have not been checked yet."}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            {nextSet ? (
              <Link
                href={`/grades/${topic.id}?set=${nextSet.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Next: {nextSet.name} <ArrowRight size={16} />
              </Link>
            ) : next ? (
              <Link
                href={`/grades/${next.id}?set=warm-up`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Next topic: {next.name} <ArrowRight size={16} />
              </Link>
            ) : null}
            <Link
              href={`/grades#grade-${topic.grade}`}
              className="inline-flex items-center rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              All {gradeLabel(topic.grade).toLowerCase()} topics
            </Link>
          </div>
        </>
      )}
      <AnimatePresence>
        {whiteboard && (
          <PracticeWhiteboardModal
            mode={whiteboard.mode}
            question={whiteboard.question}
            topic={whiteboard.mode === "solve" ? topic.name : undefined}
            onClose={() => setWhiteboard(null)}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

export default function GradeTopicPage() {
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-100 px-4 sm:px-8 py-4 flex items-center justify-between">
        <Link href="/grades" className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium">
          <ArrowLeft size={16} /> Topics by grade
        </Link>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Mathrix" className="h-6 sm:h-8" />
      </header>
      <Suspense fallback={null}>
        <TopicPractice />
      </Suspense>
    </div>
  );
}

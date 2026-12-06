"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ClipboardCheck, Clock, FileText, Loader2, MonitorPlay, Printer, ShieldCheck, Sparkles } from "lucide-react";
import { AnimatePresence } from "framer-motion";
import PracticeWhiteboardModal from "@/components/PracticeWhiteboardModal";
import { PaperMarkScheme, PaperQuestions, asWhiteboardQuestion } from "@/components/topics/PaperQuestions";
import { EXAM_QUESTION_COUNT, examHref, examTime, resolveExamRequest, type TopicExam } from "@/lib/topic-exams";
import type { SheetQuestion } from "@/lib/topic-sheets";
import { qualificationFor, tierLabel } from "@/lib/syllabus";

type View = "questions" | "mark-scheme";

const tierName = (board: string, tier: string) => tierLabel(board, tier === "higher" ? "higher" : "foundation");

function Exam() {
  const params = useSearchParams();
  const board = params.get("board") || "";
  const tier = params.get("tier") || "";
  const topic = params.get("topic") || "";
  const view: View = params.get("view") === "mark-scheme" ? "mark-scheme" : "questions";

  // Checked here as well as on the server, so a mistyped address says so at once.
  const request = resolveExamRequest({ board, tier, topic });

  const [exam, setExam] = useState<TopicExam | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  // Mr Mathrix on the whiteboard, over this page: teaching the topic, or solving one question.
  const [whiteboard, setWhiteboard] = useState<{ question: string; mode: "teach" | "solve"; topic?: string } | null>(null);

  const valid = request !== null;
  useEffect(() => {
    if (!valid) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset before a new fetch
    setExam(null);
    setError(null);
    fetch("/api/topic-exam", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ board, tier, topic }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok || !data.exam) setError(data.error || "Could not load that exam. Please try again.");
        else setExam(data.exam as TopicExam);
      })
      .catch(() => {
        if (!cancelled) setError("Could not reach Mathrix. Check your connection and try again.");
      });
    return () => {
      cancelled = true;
    };
  }, [valid, board, tier, topic, attempt]);

  // The browser uses the page title as the PDF's file name.
  useEffect(() => {
    if (!exam) return;
    const previous = document.title;
    document.title = `${exam.board} ${tierName(exam.board, exam.tier)} - ${exam.topicName} end of topic exam${
      view === "mark-scheme" ? " - Mark scheme" : ""
    }`;
    return () => {
      document.title = previous;
    };
  }, [exam, view]);

  const print = useCallback(() => window.print(), []);
  const watch = (q: SheetQuestion) =>
    setWhiteboard({ question: asWhiteboardQuestion(q), mode: "solve", topic: q.subtopic });

  if (!request) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <p className="text-gray-700 font-medium mb-2">That topic is not on the syllabus.</p>
        <Link href="/topics" className="text-sm text-indigo-600 hover:text-indigo-500">
          Back to all topics
        </Link>
      </div>
    );
  }

  const name = request.topic.name;
  const tab = (target: View) =>
    `text-sm px-4 py-2 rounded-lg font-medium transition-colors inline-flex items-center gap-1.5 ${
      view === target ? "bg-indigo-600 text-white" : "bg-white text-gray-600 hover:text-gray-900 border border-gray-200"
    }`;

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <div className="print-hide flex flex-wrap items-center gap-3 mb-6">
        <Link href="/topics" className="text-sm text-gray-500 hover:text-gray-900 inline-flex items-center gap-1">
          <ArrowLeft size={14} /> All topics
        </Link>
        <div className="flex flex-wrap gap-2 ml-auto">
          <button
            type="button"
            onClick={() => setWhiteboard({ question: name, mode: "teach" })}
            className="text-sm px-4 py-2 rounded-lg font-medium inline-flex items-center gap-1.5 bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
          >
            <MonitorPlay size={14} /> Teach me this topic
          </button>
          <Link href={examHref(request.board, request.tier, request.topic.id, "questions")} className={tab("questions")}>
            <FileText size={14} /> Exam
          </Link>
          <Link href={examHref(request.board, request.tier, request.topic.id, "mark-scheme")} className={tab("mark-scheme")}>
            <ClipboardCheck size={14} /> Mark scheme
          </Link>
          <button
            onClick={print}
            disabled={!exam}
            className="text-sm px-4 py-2 rounded-lg font-medium bg-gray-900 text-white hover:bg-gray-700 disabled:opacity-40 inline-flex items-center gap-1.5"
          >
            <Printer size={14} /> Download / Print
          </button>
        </div>
      </div>

      {error ? (
        <div className="text-center py-16">
          <p className="text-gray-700 mb-4">{error}</p>
          <button
            onClick={() => setAttempt((n) => n + 1)}
            className="text-sm px-4 py-2 rounded-lg font-medium bg-indigo-600 text-white hover:bg-indigo-500"
          >
            Try again
          </button>
        </div>
      ) : !exam ? (
        <div className="text-center py-20 text-gray-500" role="status">
          <Loader2 size={28} className="mx-auto mb-4 animate-spin text-indigo-500" />
          <p className="font-medium text-gray-700">Getting the {name} exam ready…</p>
          <p className="text-sm mt-1 max-w-md mx-auto">
            The first time anyone opens this exam, all {EXAM_QUESTION_COUNT} questions are written and
            every answer is checked. That takes two or three minutes, so keep this page open. After
            that it opens straight away.
          </p>
        </div>
      ) : (
        <article className="tutor-print-root bg-white">
          <header className="border-b-2 border-gray-900 pb-3 mb-6">
            <p className="text-xs uppercase tracking-wide text-gray-500">
              {exam.board} {/IGCSE/.test(exam.board) ? "" : `${qualificationFor(exam.board)} `}Maths · {tierName(exam.board, exam.tier)} · End of topic exam
            </p>
            <h1 className="text-2xl font-extrabold text-gray-900 mt-1">
              {exam.topicName}
              {view === "mark-scheme" ? " — Mark scheme" : ""}
            </h1>
            <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-sm text-gray-600">
              <span className="inline-flex items-center gap-1.5">
                {exam.questions.length} questions · {exam.totalMarks} marks ·
                <Clock size={13} className="print-hide" /> {examTime(exam.minutes)}
              </span>
              {view === "questions" && (
                <span className="print-only">Name: ______________________&nbsp;&nbsp; Date: ____________</span>
              )}
            </div>
            {view === "questions" && (
              <ul className="mt-3 text-sm text-gray-700 list-disc list-inside space-y-0.5">
                <li>Answer all the questions in the time given, as you would in the real exam.</li>
                <li>Show all your working: most of the marks are for the method.</li>
                <li>The questions get harder as you go. The last ones are exam-style.</li>
                <li>When you finish, mark your answers with the mark scheme and add up your score.</li>
              </ul>
            )}
          </header>

          {view === "questions" ? (
            <PaperQuestions questions={exam.questions} onWatch={watch} />
          ) : (
            <PaperMarkScheme questions={exam.questions} onWatch={watch} />
          )}

          {view === "questions" && (
            <p className="mt-8 text-center text-sm font-semibold text-gray-700">
              End of exam · Total {exam.totalMarks} marks
            </p>
          )}

          <footer className="mt-8 pt-3 border-t border-gray-200 text-xs text-gray-500 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <Sparkles size={12} className="print-hide" /> Mathrix practice questions, written by AI in
              the style of {exam.board} papers. Not real exam questions.
            </span>
            {exam.checked ? (
              <span className="inline-flex items-center gap-1">
                <ShieldCheck size={12} className="print-hide" /> Every answer checked by a second AI.
              </span>
            ) : (
              <span className="font-medium text-amber-700">
                These answers have not been checked yet. Treat the mark scheme with care.
              </span>
            )}
          </footer>
        </article>
      )}
      <AnimatePresence>
        {whiteboard && (
          <PracticeWhiteboardModal
            mode={whiteboard.mode}
            question={whiteboard.question}
            tier={request.tier}
            topic={whiteboard.mode === "solve" ? whiteboard.topic || name : undefined}
            onClose={() => setWhiteboard(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default function TopicExamPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <Suspense fallback={<div className="py-20 text-center text-gray-400">Loading…</div>}>
        <Exam />
      </Suspense>
    </div>
  );
}

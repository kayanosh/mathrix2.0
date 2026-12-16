"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { ArrowLeft, Calculator, Check, ClipboardCheck, ListOrdered, MonitorPlay, NotebookPen, Printer, Eye, X } from "lucide-react";
import InlineMath from "@/components/InlineMath";
import PracticeWhiteboardModal from "@/components/PracticeWhiteboardModal";
import ALevelDiagram from "@/components/alevel/ALevelDiagram";
import { describeALevelPicture } from "@/lib/alevel/diagram";
import { markALevelAnswer } from "@/lib/alevel/answer";
import { ALEVEL_SETS, type ALevelQuestion, type ALevelSet } from "@/lib/alevel/question";
import { loadALevelProgress, recordALevelAnswer, type ALevelProgress } from "@/lib/alevel/progress";
import { recordAnswerForRecord } from "@/lib/learning-client";
import type { ALevelTopic } from "@/lib/alevel/syllabus";

type Result = "right" | "wrong" | null;
type Working = { kind: "idle" } | { kind: "loading" } | { kind: "shown"; steps: string[] } | { kind: "failed"; message: string };

/** What to type, for each kind of answer, so a right answer isn't marked wrong for its format. */
const HINTS: Partial<Record<ALevelQuestion["accept"]["kind"], string>> = {
  integral: "Include + c",
  set: "List every answer, separated by commas",
  coordinates: "As (x, y)",
  vector: "e.g. 3i − 2j or (3, −2)",
  interval: "e.g. x < −2 or x > 3",
  equation: "As an equation, e.g. y = 3x − 2",
};

function QuestionCard({
  q,
  number,
  alreadyRight,
  onResult,
  onAsk,
}: {
  q: ALevelQuestion;
  number: number;
  alreadyRight: boolean;
  onResult: (right: boolean) => void;
  onAsk: () => void;
}) {
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<Result>(null);
  const [shown, setShown] = useState(false);
  const [working, setWorking] = useState<Working>({ kind: "idle" });
  const selfMarked = q.accept.kind === "self";

  // The saved worked solution, written once by Mr Mathrix and checked against the answer.
  // A disputed or missing one opens the whiteboard instead, so nothing unchecked is shown.
  const showWorking = async () => {
    if (working.kind === "shown") return setWorking({ kind: "idle" });
    setWorking({ kind: "loading" });
    try {
      const res = await fetch(`/api/alevel/solution?id=${encodeURIComponent(q.id)}`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.steps)) return setWorking({ kind: "shown", steps: data.steps as string[] });
      if (res.ok && data.status === "disputed") {
        setWorking({ kind: "failed", message: "Mr Mathrix will go through this one with you on the whiteboard." });
        return onAsk();
      }
      setWorking({ kind: "failed", message: data.error || "Couldn't load the working. Ask Mr Mathrix instead." });
    } catch {
      setWorking({ kind: "failed", message: "Couldn't load the working. Check your connection, or ask Mr Mathrix." });
    }
  };

  const check = () => {
    if (!typed.trim()) return;
    const right = markALevelAnswer(typed, q.accept);
    setResult(right ? "right" : "wrong");
    onResult(right);
  };

  return (
    <li className="rounded-2xl border border-gray-200 p-4 sm:p-5" data-question={q.id}>
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-gray-500">
        <span>Question {number}</span>
        <span>·</span>
        <span>
          {q.marks} {q.marks === 1 ? "mark" : "marks"}
        </span>
        <span>·</span>
        <span className="inline-flex items-center gap-1">
          <Calculator size={12} /> {q.calculator ? "Calculator" : "No calculator"}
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
      <ALevelDiagram diagram={q.diagram} />

      {selfMarked ? (
        <div className="mt-4">
          <p className="text-sm text-gray-600">Write your answer out in full, then compare it with the model answer and mark it yourself.</p>
          {shown ? (
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                onClick={() => {
                  setResult("right");
                  onResult(true);
                }}
                className="rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
              >
                I got it right
              </button>
              <button
                onClick={() => {
                  setResult("wrong");
                  onResult(false);
                }}
                className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Not yet
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <>
          <div className="mt-4 flex flex-col sm:flex-row gap-2">
            <input
              value={typed}
              onChange={(e) => {
                setTyped(e.target.value);
                setResult(null);
              }}
              onKeyDown={(e) => e.key === "Enter" && check()}
              placeholder={HINTS[q.accept.kind] ?? "Your answer"}
              aria-label={`Your answer to question ${number}`}
              className="flex-1 rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-400 outline-none"
            />
            <button
              onClick={check}
              disabled={!typed.trim()}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-40"
            >
              Check
            </button>
          </div>
          <p className="mt-1 text-xs text-gray-400">Type maths as you would write it: 3x^2 sin x, sqrt(3), pi/2, e^(2x), ln x.</p>
        </>
      )}

      {result === "right" && (
        <p role="status" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-green-700">
          <Check size={15} /> That&apos;s right.
        </p>
      )}
      {result === "wrong" && (
        <p role="status" className="mt-2 inline-flex items-center gap-1 text-sm text-amber-700">
          <X size={15} /> Not quite. Check your working, or ask Mr Mathrix to go through it.
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <button onClick={() => setShown((s) => !s)} className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:text-indigo-700">
          <Eye size={15} /> {shown ? "Hide the answer" : selfMarked ? "Show the model answer" : "Show the answer"}
        </button>
        {!selfMarked && (
          <button
            type="button"
            onClick={showWorking}
            disabled={working.kind === "loading"}
            className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
          >
            <ListOrdered size={15} /> {working.kind === "shown" ? "Hide the working" : working.kind === "loading" ? "Working it out…" : "Show the working"}
          </button>
        )}
        <button
          type="button"
          onClick={onAsk}
          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 font-semibold text-indigo-700 hover:bg-indigo-100 hover:border-indigo-300 transition-colors"
        >
          <MonitorPlay size={15} /> Ask Mr Mathrix
        </button>
      </div>
      {working.kind === "shown" && (
        <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 text-gray-900">
          <span className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Worked solution</span>
          <ol className="mt-2 space-y-1.5 list-decimal list-inside marker:text-gray-400">
            {working.steps.map((step, i) => (
              <li key={i}>
                <InlineMath text={step} />
              </li>
            ))}
          </ol>
          <p className="mt-2 text-xs text-gray-500">Checked against the answer before it was shown. Want it explained? Ask Mr Mathrix.</p>
        </div>
      )}
      {working.kind === "failed" && (
        <p role="status" className="mt-2 text-sm text-gray-600">
          {working.message}
        </p>
      )}
      {shown && (
        <div className="mt-3 rounded-xl bg-gray-50 p-3 text-gray-900">
          <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Answer</span>
          <div className="mt-1">
            <InlineMath text={q.answer} />
          </div>
        </div>
      )}
    </li>
  );
}

/** A topic's practice: Warm-up, Practice and Exam-style, each question marked as it's answered. */
export default function TopicPractice({ topic, questions, initialSet }: { topic: ALevelTopic; questions: ALevelQuestion[]; initialSet: ALevelSet }) {
  const [set, setSet] = useState<ALevelSet>(initialSet);
  const [progress, setProgress] = useState<ALevelProgress>({ right: [], tried: [] });
  // The subtopics are fixed when the whiteboard opens: a new list on each render would make it
  // start its request again (PracticeWhiteboardModal fetches when its props change).
  const [whiteboard, setWhiteboard] = useState<{ question: string; mode: "teach" | "solve"; subtopics: string[]; answerRef?: string } | null>(null);

  useEffect(() => {
    const first = setTimeout(() => setProgress(loadALevelProgress()), 0);
    // Questions done on another device, from the learning record, added to this browser's.
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/learning-record?topic=${encodeURIComponent(`alevel:${topic.id}`)}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { done?: { right: string[]; tried: string[] } };
        if (cancelled || !data.done) return;
        const right = new Set(data.done.right);
        let merged = loadALevelProgress();
        for (const id of data.done.tried) if (!merged.tried.includes(id) || (right.has(id) && !merged.right.includes(id))) merged = recordALevelAnswer(merged, id, right.has(id));
        setProgress(merged);
      } catch {
        /* offline: this browser's progress stands */
      }
    })();
    return () => {
      cancelled = true;
      clearTimeout(first);
    };
  }, [topic.id]);

  const inSet = questions.filter((q) => q.set === set);
  const rightHere = inSet.filter((q) => progress.right.includes(q.id)).length;

  return (
    <main className="max-w-3xl mx-auto px-4 py-8 sm:py-10">
      <Link href="/a-level/topics" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900">
        <ArrowLeft size={14} /> All A-level topics
      </Link>
      <p className="mt-4 text-sm font-semibold text-indigo-600">
        A-level Maths · Year {topic.year} · {topic.strand}
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{topic.name}</h1>
        <button
          type="button"
          onClick={() => setWhiteboard({ question: topic.name, mode: "teach", subtopics: topic.subtopics })}
          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
        >
          <MonitorPlay size={15} /> Teach me this topic
        </button>
        <Link
          href={`/a-level/revision/${topic.id}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
        >
          <NotebookPen size={15} /> Revision and worked examples
        </Link>
        <Link
          href={`/a-level/topics/${topic.id}/print`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
        >
          <Printer size={15} /> Print worksheet
        </Link>
        <Link
          href={`/a-level/exam/${topic.id}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
        >
          <ClipboardCheck size={15} /> End-of-topic exam
        </Link>
      </div>
      <p className="mt-2 text-gray-600">{topic.summary}</p>

      <div role="tablist" aria-label="Question sets" className="mt-6 flex gap-2">
        {ALEVEL_SETS.map((s) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={set === s.id}
            onClick={() => {
              setSet(s.id);
              window.history.replaceState(null, "", `?set=${s.id}`);
            }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${set === s.id ? "bg-indigo-600 text-white" : "border border-gray-200 text-gray-700 hover:bg-gray-50"}`}
          >
            {s.name}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-gray-500">
        {inSet.length} questions · {rightHere} right so far
      </p>

      <ol className="mt-4 space-y-4">
        {inSet.map((q, i) => (
          <QuestionCard
            key={q.id}
            q={q}
            number={i + 1}
            alreadyRight={progress.right.includes(q.id)}
            onResult={(right) => {
              setProgress((p) => recordALevelAnswer(p, q.id, right));
              recordAnswerForRecord({ topicKey: `alevel:${topic.id}`, source: "alevel_practice", correct: right, questionRef: q.id });
            }}
            onAsk={() =>
              setWhiteboard({
                // Mr Mathrix can't see the picture: it goes with the question in words.
                question: `${q.question.replace(/\$/g, "")}${q.diagram ? `\n\nThe question shows this picture: ${describeALevelPicture(q.diagram)}` : ""}`,
                mode: "solve",
                subtopics: [q.subtopic],
                answerRef: `alevel:${q.id}`,
              })
            }
          />
        ))}
      </ol>
      {inSet.length === 0 && <p className="mt-6 text-gray-600">This set&apos;s questions are on their way.</p>}

      <AnimatePresence>
        {whiteboard && (
          <PracticeWhiteboardModal
            mode={whiteboard.mode}
            question={whiteboard.question}
            level="A-Level"
            subject="Maths"
            topic={topic.name}
            subtopics={whiteboard.subtopics}
            answerRef={whiteboard.answerRef}
            onClose={() => setWhiteboard(null)}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

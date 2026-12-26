"use client";

/**
 * One A-level question, answered and marked on the spot: typed answers are
 * marked by the question's own rule (lib/alevel/answer.ts), proofs and
 * explanations by Mr Mathrix (WrittenAnswer), never by the student. The
 * checked worked solution and Mr Mathrix are a tap away.
 *
 * Used by topic practice (TopicPractice) and anywhere else a bank question is
 * answered.
 */
import { useState, type ReactNode } from "react";
import { Calculator, Check, Eye, Lightbulb, ListOrdered, MonitorPlay, X } from "lucide-react";
import { bandName, bandOf } from "@/lib/alevel/bands";
import { alevelTopicById } from "@/lib/alevel/syllabus";
import InlineMath from "@/components/InlineMath";
import ALevelDiagram from "@/components/alevel/ALevelDiagram";
import WrittenAnswer from "@/components/alevel/WrittenAnswer";
import { describeALevelPicture } from "@/lib/alevel/diagram";
import { markALevelAnswer } from "@/lib/alevel/answer";
import type { ALevelQuestion } from "@/lib/alevel/question";

/** How Mr Mathrix is asked: for the full working, only a hint, or what went wrong with the answer typed. */
export interface AskHow {
  hint?: boolean;
  /** The answer typed, when it was marked wrong. */
  attempt?: string;
}

/** What "Ask Mr Mathrix" sends for a question: its text, its picture in words (he can't see it), and its id to check his answer against. */
export function whiteboardRequest(q: ALevelQuestion, how: AskHow = {}) {
  return {
    question: `${q.question.replace(/\$/g, "")}${q.diagram ? `\n\nThe question shows this picture: ${describeALevelPicture(q.diagram)}` : ""}`,
    mode: how.hint ? ("hint" as const) : ("solve" as const),
    subtopics: [q.subtopic],
    answerRef: `alevel:${q.id}`,
    ...(how.attempt ? { studentAnswer: how.attempt } : {}),
  };
}

type Result = "right" | "wrong" | null;
type Working = { kind: "idle" } | { kind: "loading" } | { kind: "shown"; steps: string[] } | { kind: "failed"; message: string };

/** What to type, for each kind of answer, so a right answer isn't marked wrong for its format. */
export const HINTS: Partial<Record<ALevelQuestion["accept"]["kind"], string>> = {
  integral: "Include + c",
  set: "List every answer, separated by commas",
  coordinates: "As (x, y)",
  vector: "e.g. 3i − 2j or (3, −2)",
  interval: "e.g. x < −2 or x > 3",
  equation: "As an equation, e.g. y = 3x − 2",
};

export default function QuestionCard({
  q,
  number,
  alreadyRight,
  onResult,
  onAsk,
  note,
}: {
  q: ALevelQuestion;
  number: number;
  alreadyRight: boolean;
  onResult: (right: boolean) => void;
  onAsk: (how?: AskHow) => void;
  /** A line above the question, e.g. how often it was got wrong. */
  note?: ReactNode;
}) {
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<Result>(null);
  const [shown, setShown] = useState(false);
  const [working, setWorking] = useState<Working>({ kind: "idle" });
  const written = q.accept.kind === "self";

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

  const year = alevelTopicById(q.topic)?.year ?? 12;
  const band = q.level ? bandOf(year, q.level) : null;

  return (
    <li id={`q-${q.id}`} className="scroll-mt-28 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5" data-question={q.id}>
      {note && <div className="mb-2">{note}</div>}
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
        {band && (
          <span className={`rounded-md px-1.5 py-0.5 font-bold ${band.colour}`} title={`${band.about}: ${band.blurb} A guide by Mathrix, not an exam board grade.`}>
            {bandName(band, year)}
          </span>
        )}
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

      {written ? (
        <WrittenAnswer
          q={q}
          number={number}
          onResult={(right) => {
            setResult(right ? "right" : null);
            onResult(right);
          }}
        />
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

      {result === "right" && !written && (
        <p role="status" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-green-700">
          <Check size={15} /> That&apos;s right.
        </p>
      )}
      {result === "wrong" && (
        <p role="status" className="mt-2 inline-flex items-center gap-1 text-sm text-amber-700">
          <X size={15} /> Not quite. Check your working and try again.
        </p>
      )}
      {result === "wrong" && !written && (
        <button type="button" onClick={() => onAsk({ attempt: typed.trim() })} className="mt-1 block text-sm font-semibold text-indigo-600 hover:text-indigo-700">
          What went wrong? Ask Mr Mathrix about your answer
        </button>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <button onClick={() => setShown((s) => !s)} className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:text-indigo-700">
          <Eye size={15} /> {shown ? "Hide the answer" : written ? "Show the model answer" : "Show the answer"}
        </button>
        {!written && (
          <button
            type="button"
            onClick={showWorking}
            disabled={working.kind === "loading"}
            className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
          >
            <ListOrdered size={15} /> {working.kind === "shown" ? "Hide the working" : working.kind === "loading" ? "Working it out…" : "Show the working"}
          </button>
        )}
        {result !== "right" && (
          <button type="button" onClick={() => onAsk({ hint: true })} className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:text-indigo-700">
            <Lightbulb size={15} /> Give me a hint
          </button>
        )}
        <button
          type="button"
          onClick={() => onAsk()}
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

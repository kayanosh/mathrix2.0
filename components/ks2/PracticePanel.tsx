"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Check, Loader2, RotateCcw, Eye, EyeOff, Sparkles, Printer } from "lucide-react";
import InlineMath from "@/components/InlineMath";
import PracticeWhiteboardModal from "@/components/PracticeWhiteboardModal";
import KS2ExplainModal from "@/components/ks2/KS2ExplainModal";
import { targetMeta, tierMeta, type KS2Target, type KS2Tier } from "@/lib/ks2-pathway";
import { fetchKS2Questions } from "@/lib/ks2-quiz-client";
import { canBeMarked, quizAnswerCorrect } from "@/lib/ks2-quiz-marking";
import { useIsStaff } from "@/lib/hooks/useIsStaff";

interface QuizQuestion {
  question: string;
  answer: string;
}

interface Props {
  subjectId: string;
  subjectName: string;
  topicName: string;
  subtopics: string[];
  target: KS2Target;
  tier: KS2Tier;
}

export default function PracticePanel({ subjectId, subjectName, topicName, subtopics, target, tier }: Props) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [askQuestion, setAskQuestion] = useState<string | null>(null);
  const [includeAnswers, setIncludeAnswers] = useState(false);
  // What the pupil has typed for each question, and how it was marked.
  const [typed_, setTyped] = useState<Record<number, string>>({});
  const [marks, setMarks] = useState<Record<number, "right" | "wrong" | undefined>>({});
  const isStaff = useIsStaff();

  const isMaths = /math/i.test(subjectName) || subjectId === "maths";

  async function load(force = false) {
    setLoading(true);
    setError(false);
    setRevealed({});
    setTyped({});
    setMarks({});
    try {
      const nextQuestions = await fetchKS2Questions(
        { subject: subjectName, topic: topicName, subtopics, target, tier, count: 6 },
        force,
      );
      setQuestions(nextQuestions);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicName, subtopics, target, tier]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
        <p className="text-base text-gray-600">Making your practice questions…</p>
      </div>
    );
  }

  if (error || questions.length === 0) {
    return (
      <div className="text-center py-10">
        <p className="text-gray-600 mb-3">Sorry, the questions couldn&rsquo;t load.</p>
        <button onClick={() => load(true)} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-base font-bold text-indigo-600 hover:bg-indigo-50">
          <RotateCcw size={15} /> Try again
        </button>
      </div>
    );
  }

  const right = Object.values(marks).filter((m) => m === "right").length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base text-gray-600">
          Have a go at these on your own. Stuck? Press <span className="font-bold text-indigo-600">Show me how</span>.
        </p>
        {/* A teacher's controls: a pupil is not shown the answer key or the print button. */}
        {isStaff && (
          <div className="flex items-center gap-3">
            <label className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium text-gray-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeAnswers}
                onChange={(e) => setIncludeAnswers(e.target.checked)}
                className="h-5 w-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              Answer key
            </label>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2.5 min-h-[44px] text-[15px] font-semibold text-white hover:bg-gray-800"
            >
              <Printer size={14} /> Print
            </button>
          </div>
        )}
      </div>

      {questions.map((q, i) => {
        const markable = canBeMarked(q);
        const mark = marks[i];
        return (
          <div
            key={i}
            className={`rounded-2xl border-2 bg-white p-4 ${mark === "right" ? "border-emerald-300" : mark === "wrong" ? "border-amber-300" : "border-gray-200"}`}
          >
            <div className="flex items-start gap-2">
              <span className="text-lg font-bold text-indigo-500 shrink-0">{i + 1}.</span>
              <p className="flex-1 text-lg leading-snug text-gray-900">{<InlineMath text={q.question} />}</p>
            </div>

            {/* Somewhere to answer. There was none: a pupil could only press
                "Show answer". An answer that can be judged is marked here. */}
            {markable && (
              <form
                className="mt-3 flex flex-wrap items-stretch gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const typed = (typed_[i] ?? "").trim();
                  if (!typed) return;
                  setMarks((m) => ({ ...m, [i]: quizAnswerCorrect(typed, q) ? "right" : "wrong" }));
                }}
              >
                <label className="sr-only" htmlFor={`practice-${i}`}>
                  Your answer to question {i + 1}
                </label>
                <input
                  id={`practice-${i}`}
                  value={typed_[i] ?? ""}
                  onChange={(e) => {
                    setTyped((t) => ({ ...t, [i]: e.target.value }));
                    setMarks((m) => (m[i] === "wrong" ? { ...m, [i]: undefined } : m));
                  }}
                  disabled={mark === "right"}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Your answer"
                  className="min-h-[48px] min-w-0 flex-1 rounded-xl border-2 border-gray-300 px-3 text-xl text-gray-900 placeholder:text-gray-300 focus:border-indigo-500 focus:outline-none disabled:bg-emerald-50 disabled:border-emerald-200"
                />
                {mark !== "right" && (
                  <button
                    type="submit"
                    disabled={!(typed_[i] ?? "").trim()}
                    className="min-h-[48px] rounded-xl bg-indigo-600 px-5 text-base font-bold text-white hover:bg-indigo-700 disabled:opacity-40"
                  >
                    Check
                  </button>
                )}
              </form>
            )}
            {mark === "right" && (
              <p role="status" className="mt-2 flex items-center gap-2 text-lg font-bold text-emerald-700">
                <Check size={20} strokeWidth={3} /> Yes! Well done.
              </p>
            )}
            {mark === "wrong" && (
              <p role="status" className="mt-2 text-lg font-bold text-amber-700">
                Not quite. Have another go, or press Show me how.
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                onClick={() => setAskQuestion(q.question)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-4 py-2.5 min-h-[44px] text-[15px] font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <Sparkles size={16} /> Show me how
              </button>
              <button
                onClick={() => setRevealed((r) => ({ ...r, [i]: !r[i] }))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gray-100 px-4 py-2.5 min-h-[44px] text-[15px] font-semibold text-gray-700 hover:bg-gray-200"
              >
                {revealed[i] ? <EyeOff size={16} /> : <Eye size={16} />}
                {revealed[i] ? "Hide answer" : "Show answer"}
              </button>
            </div>

            {revealed[i] && (
              <div className="mt-3 rounded-xl border-l-4 border-emerald-300 bg-emerald-50 pl-3 py-2.5 text-lg text-emerald-800">
                {<InlineMath text={q.answer || "Check with your teacher."} />}
              </div>
            )}
          </div>
        );
      })}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base font-semibold text-gray-600" role="status">
          {right > 0 ? `${right} right so far` : ""}
        </p>
        <button onClick={() => load(true)} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-[15px] font-semibold text-gray-600 hover:bg-gray-100">
          <RotateCcw size={16} /> New questions
        </button>
      </div>

      <AnimatePresence>
        {askQuestion &&
          (isMaths ? (
            <PracticeWhiteboardModal
              question={askQuestion}
              onClose={() => setAskQuestion(null)}
              level="KS2"
              tier={tier}
              subject={subjectName}
              topic={topicName}
              subtopics={subtopics}
            />
          ) : (
            <KS2ExplainModal
              subjectName={subjectName}
              topicName={topicName}
              subtopics={subtopics}
              question={askQuestion}
              onClose={() => setAskQuestion(null)}
            />
          ))}
      </AnimatePresence>

      {/* Print-only worksheet (hidden on screen) */}
      <div className="ks2-print-root">
        <div style={{ borderBottom: "2px solid #000", paddingBottom: "8px", marginBottom: "16px" }}>
          <div style={{ fontSize: "20px", fontWeight: 700 }}>
            {subjectName}: {topicName}
          </div>
          <div style={{ fontSize: "12px", marginTop: "2px" }}>
            {targetMeta(target).label} · {tierMeta(tier).label} ({tierMeta(tier).standard})
          </div>
          <div style={{ display: "flex", gap: "32px", marginTop: "12px", fontSize: "13px" }}>
            <span>Name: ______________________________</span>
            <span>Date: ____________________</span>
          </div>
        </div>

        <ol style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {questions.map((q, i) => (
            <li
              key={i}
              className="ks2-print-question"
              style={{ marginBottom: "22px", fontSize: "14px", lineHeight: 1.5 }}
            >
              <div style={{ display: "flex", gap: "8px" }}>
                <span style={{ fontWeight: 700 }}>{i + 1}.</span>
                <span>
                  <InlineMath text={q.question} />
                </span>
              </div>
              {includeAnswers ? (
                <div style={{ marginTop: "6px", fontSize: "13px", fontStyle: "italic" }}>
                  Answer: <InlineMath text={q.answer || ""} />
                </div>
              ) : (
                <div style={{ borderBottom: "1px solid #bbb", height: "26px", marginTop: "10px" }} />
              )}
            </li>
          ))}
        </ol>

        <div style={{ marginTop: "24px", fontSize: "11px", textAlign: "center", color: "#555" }}>
          Mathrix · KS2 practice worksheet
        </div>
      </div>
    </div>
  );
}

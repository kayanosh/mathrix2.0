"use client";

import type { ReactNode } from "react";
import { MonitorPlay } from "lucide-react";
import InlineMath from "@/components/InlineMath";
import type { SheetQuestion } from "@/lib/topic-sheets";
import QuestionDiagram from "@/components/QuestionDiagram";

/** A question as Mr Mathrix is asked it on the whiteboard: plain text, no $…$. */
export const asWhiteboardQuestion = (q: SheetQuestion) => q.question.replace(/\$/g, "");

/** The questions, laid out like an exam paper with room to work. */
export function PaperQuestions({
  questions,
  onWatch,
  renderDiagram,
}: {
  questions: SheetQuestion[];
  onWatch: (q: SheetQuestion) => void;
  /** Draws a question's picture; by default the GCSE pictures. A-level passes its own. */
  renderDiagram?: (q: SheetQuestion) => ReactNode;
}) {
  return (
    <ol className="space-y-7">
      {questions.map((q) => (
        <li key={q.id} className="print-avoid">
          <div className="flex gap-3">
            <span className="font-bold text-gray-900 w-7 shrink-0">{q.id}.</span>
            <div className="flex-1">
              <p className="text-gray-900 leading-relaxed">
                <InlineMath text={q.question} />
              </p>
              {renderDiagram ? renderDiagram(q) : <QuestionDiagram diagram={q.diagram} question={q.question} />}
              <button
                type="button"
                onClick={() => onWatch(q)}
                className="print-hide mt-2 inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 hover:border-indigo-300 transition-colors"
              >
                <MonitorPlay size={14} /> Stuck? Ask Mr Mathrix
              </button>
              {/* Room to work, sized to the marks, as on an exam paper. */}
              <div aria-hidden style={{ height: `${Math.min(9, 2 + q.marks * 1.4)}rem` }} />
              <div className="flex items-end justify-between gap-4">
                <span className="flex-1 border-b border-dotted border-gray-400 max-w-xs ml-auto" />
                <span className="text-sm font-medium text-gray-700 whitespace-nowrap">
                  ({q.marks} {q.marks === 1 ? "mark" : "marks"})
                </span>
              </div>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** The mark scheme: working, answer and each mark, question by question. */
export function PaperMarkScheme({
  questions,
  onWatch,
  renderDiagram,
}: {
  questions: SheetQuestion[];
  onWatch: (q: SheetQuestion) => void;
  renderDiagram?: (q: SheetQuestion) => ReactNode;
}) {
  return (
    <ol className="space-y-6">
      {questions.map((q) => (
        <li key={q.id} className="print-avoid rounded-lg border border-gray-200 p-4">
          <div className="flex gap-3">
            <span className="font-bold text-gray-900 w-7 shrink-0">{q.id}.</span>
            <div className="flex-1 min-w-0">
              {q.subtopic && (
                <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600 mb-1">{q.subtopic}</p>
              )}
              <p className="text-sm text-gray-500">
                <InlineMath text={q.question} />
              </p>
              {renderDiagram ? renderDiagram(q) : <QuestionDiagram diagram={q.diagram} question={q.question} />}
              <button
                type="button"
                onClick={() => onWatch(q)}
                className="print-hide mt-1 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                <MonitorPlay size={12} /> Watch Mr Mathrix teach this one
              </button>
              {q.method.length > 0 && (
                <ol className="mt-3 space-y-1 text-gray-800 list-decimal list-inside marker:text-gray-400">
                  {q.method.map((step, i) => (
                    <li key={i}>
                      <InlineMath text={step} />
                    </li>
                  ))}
                </ol>
              )}
              <p className="mt-3 font-semibold text-gray-900">
                Answer: <InlineMath text={q.answer} />
              </p>
              <table className="mt-3 w-full text-sm">
                <tbody>
                  {q.markScheme.map((point, i) => (
                    <tr key={i} className="border-t border-gray-100">
                      <td className="py-1 pr-3 font-semibold text-gray-900 w-10 align-top">{point.mark}</td>
                      <td className="py-1 text-gray-700">
                        <InlineMath text={point.award} />
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t border-gray-200">
                    <td colSpan={2} className="pt-1 text-right text-gray-500">
                      Total: {q.marks} {q.marks === 1 ? "mark" : "marks"}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

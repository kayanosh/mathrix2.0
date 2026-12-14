"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { ArrowLeft, ClipboardCheck, Clock, FileText, Loader2, MonitorPlay, Printer, ShieldCheck, Sparkles } from "lucide-react";
import PracticeWhiteboardModal from "@/components/PracticeWhiteboardModal";
import { PaperMarkScheme, PaperQuestions, asWhiteboardQuestion } from "@/components/topics/PaperQuestions";
import { examTime } from "@/lib/topic-exams";
import type { SheetQuestion } from "@/lib/topic-sheets";

export type PaperView = "questions" | "mark-scheme";

export interface PaperSection {
  /** Shown above the section's questions; leave out for one unbroken paper. */
  heading?: string;
  questions: SheetQuestion[];
}

export interface PaperContent {
  /** Above the title, e.g. "GCSE Maths · Grade 5 · Foundation & Higher · End of grade exam". */
  kicker: string;
  title: string;
  sections: PaperSection[];
  totalMarks: number;
  /** For an exam; a worksheet has no time. */
  minutes?: number;
  instructions: string[];
  checked: boolean;
  /** Under the paper, before the footer. */
  note?: ReactNode;
  /** Who wrote the questions, for the footer. Default: GCSE practice questions written by AI. */
  credit?: string;
}

/**
 * A printable paper from Topics by grade (a topic's sheet, or a grade's exam):
 * questions with room to work, or the mark scheme, a Download / Print button,
 * and Mr Mathrix on the whiteboard for any question. Printing keeps only the
 * paper (.tutor-print-root in globals.css).
 */
export default function GradePaper({
  back,
  view,
  hrefFor,
  content,
  error,
  onRetry,
  loadingText,
  teachTopic,
  tier,
  documentTitle,
  level,
  renderDiagram,
}: {
  back: { href: string; label: string };
  view: PaperView;
  hrefFor: (view: PaperView) => string;
  content: PaperContent | null;
  error: string | null;
  onRetry: () => void;
  loadingText: string;
  /** "Teach me" on the whiteboard; leave out where there is no one topic. */
  teachTopic?: string;
  tier?: string;
  /** The browser uses the page title as the PDF's file name. */
  documentTitle: string;
  /** For Mr Mathrix on the whiteboard; GCSE when left out. */
  level?: string;
  /** Draws a question's picture; GCSE pictures when left out. */
  renderDiagram?: (q: SheetQuestion) => ReactNode;
}) {
  const [whiteboard, setWhiteboard] = useState<{ question: string; mode: "teach" | "solve"; topic?: string } | null>(null);

  useEffect(() => {
    if (!content) return;
    const previous = document.title;
    document.title = `${documentTitle}${view === "mark-scheme" ? " - Mark scheme" : ""}`;
    return () => {
      document.title = previous;
    };
  }, [content, documentTitle, view]);

  const watch = (q: SheetQuestion) => setWhiteboard({ question: asWhiteboardQuestion(q), mode: "solve", topic: q.subtopic });
  const tab = (target: PaperView) =>
    `text-sm px-4 py-2 rounded-lg font-medium transition-colors inline-flex items-center gap-1.5 ${
      view === target ? "bg-indigo-600 text-white" : "bg-white text-gray-600 hover:text-gray-900 border border-gray-200"
    }`;
  const count = content?.sections.reduce((n, s) => n + s.questions.length, 0) ?? 0;

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <div className="print-hide flex flex-wrap items-center gap-3 mb-6">
        <Link href={back.href} className="text-sm text-gray-500 hover:text-gray-900 inline-flex items-center gap-1">
          <ArrowLeft size={14} /> {back.label}
        </Link>
        <div className="flex flex-wrap gap-2 ml-auto">
          {teachTopic && (
            <button
              type="button"
              onClick={() => setWhiteboard({ question: teachTopic, mode: "teach" })}
              className="text-sm px-4 py-2 rounded-lg font-medium inline-flex items-center gap-1.5 bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
            >
              <MonitorPlay size={14} /> Teach me this topic
            </button>
          )}
          <Link href={hrefFor("questions")} className={tab("questions")}>
            <FileText size={14} /> Questions
          </Link>
          <Link href={hrefFor("mark-scheme")} className={tab("mark-scheme")}>
            <ClipboardCheck size={14} /> Mark scheme
          </Link>
          <button
            onClick={() => window.print()}
            disabled={!content}
            className="text-sm px-4 py-2 rounded-lg font-medium bg-gray-900 text-white hover:bg-gray-700 disabled:opacity-40 inline-flex items-center gap-1.5"
          >
            <Printer size={14} /> Download / Print
          </button>
        </div>
      </div>

      {error ? (
        <div className="text-center py-16">
          <p className="text-gray-700 mb-4">{error}</p>
          <button onClick={onRetry} className="text-sm px-4 py-2 rounded-lg font-medium bg-indigo-600 text-white hover:bg-indigo-500">
            Try again
          </button>
        </div>
      ) : !content ? (
        <div className="text-center py-20 text-gray-500" role="status">
          <Loader2 size={28} className="mx-auto mb-4 animate-spin text-indigo-500" />
          <p className="font-medium text-gray-700">{loadingText}</p>
        </div>
      ) : (
        <article className="tutor-print-root bg-white">
          <header className="border-b-2 border-gray-900 pb-3 mb-6">
            <p className="text-xs uppercase tracking-wide text-gray-500">{content.kicker}</p>
            <h1 className="text-2xl font-extrabold text-gray-900 mt-1">
              {content.title}
              {view === "mark-scheme" ? " — Mark scheme" : ""}
            </h1>
            <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-sm text-gray-600">
              <span className="inline-flex items-center gap-1.5">
                {count} questions · {content.totalMarks} marks
                {content.minutes ? (
                  <>
                    {" "}
                    · <Clock size={13} className="print-hide" /> {examTime(content.minutes)}
                  </>
                ) : null}
              </span>
              {view === "questions" && <span className="print-only">Name: ______________________&nbsp;&nbsp; Date: ____________</span>}
            </div>
            {view === "questions" && content.instructions.length > 0 && (
              <ul className="mt-3 text-sm text-gray-700 list-disc list-inside space-y-0.5">
                {content.instructions.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
          </header>

          <div className="space-y-8">
            {content.sections.map((section, i) => (
              <section key={section.heading ?? i} className={i > 0 && section.heading ? "pt-2" : ""}>
                {section.heading && <h2 className="mb-4 text-lg font-bold text-gray-900 border-b border-gray-200 pb-1">{section.heading}</h2>}
                {view === "questions" ? (
                  <PaperQuestions questions={section.questions} onWatch={watch} renderDiagram={renderDiagram} />
                ) : (
                  <PaperMarkScheme questions={section.questions} onWatch={watch} renderDiagram={renderDiagram} />
                )}
              </section>
            ))}
          </div>

          {view === "questions" && (
            <p className="mt-8 text-center text-sm font-semibold text-gray-700">End · Total {content.totalMarks} marks</p>
          )}
          {content.note}

          <footer className="mt-8 pt-3 border-t border-gray-200 text-xs text-gray-500 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <Sparkles size={12} className="print-hide" />{" "}
              {content.credit ?? "Mathrix practice questions, written by AI in the style of GCSE papers. Not real exam questions."}
            </span>
            {content.checked ? (
              <span className="inline-flex items-center gap-1">
                <ShieldCheck size={12} className="print-hide" /> Every answer checked by a second AI.
              </span>
            ) : (
              <span className="font-medium text-amber-700">Some answers have not been checked yet. Treat the mark scheme with care.</span>
            )}
          </footer>
        </article>
      )}
      <AnimatePresence>
        {whiteboard && (
          <PracticeWhiteboardModal
            mode={whiteboard.mode}
            question={whiteboard.question}
            tier={tier}
            level={level}
            topic={whiteboard.mode === "solve" ? whiteboard.topic || teachTopic : undefined}
            onClose={() => setWhiteboard(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

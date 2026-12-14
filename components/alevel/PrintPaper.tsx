"use client";

import { useSearchParams } from "next/navigation";
import GradePaper, { type PaperContent, type PaperView } from "@/components/grades/GradePaper";
import ALevelDiagram from "@/components/alevel/ALevelDiagram";
import { asPaperQuestion } from "@/lib/alevel/paper";
import type { ALevelPaper } from "@/lib/alevel/exams";

const CREDIT = "Mathrix A-level practice questions, written in the style of AQA, Edexcel and OCR papers. Not real exam questions.";

/** An A-level paper (an exam or a mock) on screen and in print, with its answers. */
export default function PrintPaper({
  paper,
  back,
  path,
  documentTitle,
  teachTopic,
  instructions,
}: {
  paper: ALevelPaper;
  back: { href: string; label: string };
  /** This page's address, without ?view. */
  path: string;
  documentTitle: string;
  teachTopic?: string;
  instructions: string[];
}) {
  const params = useSearchParams();
  const view: PaperView = params.get("view") === "mark-scheme" ? "mark-scheme" : "questions";
  // Keep ?v= (a mock's version) when switching between the questions and the answers.
  const keep = [...params.entries()].filter(([k]) => k !== "view");
  const href = (v: PaperView) => {
    const q = new URLSearchParams(keep);
    if (v === "mark-scheme") q.set("view", "mark-scheme");
    const s = q.toString();
    return s ? `${path}?${s}` : path;
  };
  let n = 0;
  const content: PaperContent = {
    kicker: paper.kicker,
    title: paper.title,
    sections: paper.sections.map((s) => ({ heading: s.heading, questions: s.questions.map((q) => asPaperQuestion(q, ++n)) })),
    totalMarks: paper.totalMarks,
    minutes: paper.minutes,
    instructions,
    checked: true,
    credit: CREDIT,
  };
  return (
    <GradePaper
      back={back}
      view={view}
      hrefFor={href}
      content={content}
      error={null}
      onRetry={() => window.location.reload()}
      loadingText=""
      teachTopic={teachTopic}
      level="A-Level"
      documentTitle={documentTitle}
      renderDiagram={(q) => <ALevelDiagram diagram={q.diagram as never} />}
    />
  );
}

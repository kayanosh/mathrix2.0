"use client";

import { useSearchParams } from "next/navigation";
import GradePaper, { type PaperContent, type PaperView } from "@/components/grades/GradePaper";
import ALevelDiagram from "@/components/alevel/ALevelDiagram";
import { worksheetSections } from "@/lib/alevel/paper";
import type { ALevelQuestion } from "@/lib/alevel/question";
import type { ALevelTopic } from "@/lib/alevel/syllabus";

/** A topic's questions as a printable worksheet, and its answers. */
export default function PrintWorksheet({ topic, questions }: { topic: ALevelTopic; questions: ALevelQuestion[] }) {
  const view: PaperView = useSearchParams().get("view") === "mark-scheme" ? "mark-scheme" : "questions";
  const sections = worksheetSections(questions);
  const content: PaperContent = {
    kicker: `A-level Maths · Year ${topic.year} · ${topic.strand} · Topic worksheet`,
    title: topic.name,
    sections,
    totalMarks: questions.reduce((n, q) => n + q.marks, 0),
    instructions: [
      "Start with the warm-up, then the practice, then the exam-style questions.",
      "Show all your working: most of the marks are for the method.",
      "When you finish, check your answers with the answer sheet. Mr Mathrix can go through any of them online.",
    ],
    checked: true,
    credit: "Mathrix A-level practice questions, written in the style of AQA, Edexcel and OCR papers. Not real exam questions.",
  };
  return (
    <GradePaper
      back={{ href: `/a-level/topics/${topic.id}`, label: topic.name }}
      view={view}
      hrefFor={(v) => `/a-level/topics/${topic.id}/print${v === "mark-scheme" ? "?view=mark-scheme" : ""}`}
      content={sections.length ? content : null}
      error={sections.length ? null : "This topic's questions are on their way."}
      onRetry={() => window.location.reload()}
      loadingText=""
      teachTopic={topic.name}
      level="A-Level"
      documentTitle={`A-level Maths - ${topic.name} worksheet`}
      renderDiagram={(q) => <ALevelDiagram diagram={q.diagram as never} />}
    />
  );
}

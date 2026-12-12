"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import GradePaper, { type PaperContent, type PaperView } from "@/components/grades/GradePaper";
import { gradeLabel, gradeTopicById } from "@/lib/grade-topics";
import { sheetSections } from "@/lib/grade-exam";
import type { GradeSheet } from "@/lib/grade-sheets";

function Sheet() {
  const params = useParams<{ topic: string }>();
  const search = useSearchParams();
  const topic = gradeTopicById(String(params.topic ?? ""));
  const view: PaperView = search.get("view") === "mark-scheme" ? "mark-scheme" : "questions";

  const [sheet, setSheet] = useState<GradeSheet | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!topic) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/grade-questions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic: topic.id }),
        });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok || !data.sheet) setError(data.error || "Could not load these questions.");
        else {
          setError(null);
          setSheet(data.sheet as GradeSheet);
        }
      } catch {
        if (!cancelled) setError("Could not reach Mathrix. Check your connection and try again.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [topic, attempt]);

  if (!topic) return <p className="max-w-3xl mx-auto px-6 py-20 text-center text-gray-700">There is no such topic.</p>;

  const content: PaperContent | null = sheet && {
    kicker: `GCSE Maths · ${gradeLabel(topic.grade)} · ${topic.strand} · Topic worksheet`,
    title: topic.name,
    sections: sheetSections(sheet),
    totalMarks: sheet.totalMarks,
    instructions: [
      "Start with the warm-up, then the practice, then the exam-style questions.",
      "Show all your working: most of the marks are for the method.",
      "When you finish, mark your answers with the mark scheme.",
    ],
    checked: sheet.checked,
  };

  return (
    <GradePaper
      back={{ href: `/grades/${topic.id}`, label: topic.name }}
      view={view}
      hrefFor={(v) => `/grades/${topic.id}/print${v === "mark-scheme" ? "?view=mark-scheme" : ""}`}
      content={content}
      error={error}
      onRetry={() => {
        setError(null);
        setAttempt((n) => n + 1);
      }}
      loadingText={`Getting the ${topic.name} worksheet ready…`}
      teachTopic={topic.name}
      tier={topic.grade <= 3 ? "foundation" : "higher"}
      documentTitle={`GCSE Maths - ${gradeLabel(topic.grade)} - ${topic.name} worksheet`}
    />
  );
}

export default function TopicPrintPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <Suspense fallback={<div className="py-20 text-center text-gray-400">Loading…</div>}>
        <Sheet />
      </Suspense>
    </div>
  );
}

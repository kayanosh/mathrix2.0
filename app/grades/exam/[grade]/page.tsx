"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import GradePaper, { type PaperContent, type PaperView } from "@/components/grades/GradePaper";
import { useStudyBoard } from "@/components/BoardPicker";
import { GRADES, gradeLabel, gradeTier, type Grade } from "@/lib/grade-topics";
import type { GradeExam } from "@/lib/grade-exam";

const TIER_LABEL = { foundation: "Foundation", both: "Foundation & Higher", higher: "Higher" } as const;

function Exam() {
  const params = useParams<{ grade: string }>();
  const search = useSearchParams();
  const grade = Number(params.grade) as Grade;
  const valid = GRADES.includes(grade);
  const view: PaperView = search.get("view") === "mark-scheme" ? "mark-scheme" : "questions";
  const [board] = useStudyBoard();

  const [exam, setExam] = useState<GradeExam | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!valid) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/grade-exam?grade=${grade}&board=${encodeURIComponent(board)}`);
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok || !data.exam) setError(data.error || "Could not load that exam. Please try again.");
        else {
          setError(null);
          setExam(data.exam as GradeExam);
        }
      } catch {
        if (!cancelled) setError("Could not reach Mathrix. Check your connection and try again.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [valid, grade, board, attempt]);

  if (!valid) {
    return <p className="max-w-3xl mx-auto px-6 py-20 text-center text-gray-700">There is no such grade.</p>;
  }

  const label = gradeLabel(grade);
  const content: PaperContent | null = exam && {
    kicker: `GCSE Maths · ${label} · ${TIER_LABEL[gradeTier(grade)]} · End of grade exam`,
    title: `${label} exam`,
    sections: [{ questions: exam.questions }],
    totalMarks: exam.totalMarks,
    minutes: exam.minutes,
    instructions: [
      "Answer all the questions in the time given, as you would in the real exam.",
      "Show all your working: most of the marks are for the method.",
      `It covers every ${label} topic, in the order they are taught.`,
      "When you finish, mark your answers with the mark scheme and add up your score.",
    ],
    checked: exam.checked,
    note: (
      <p className="mt-6 text-sm text-gray-600">
        <span className="font-semibold text-gray-800">Topics:</span> {exam.topics.join(", ")}.
        {exam.missing.length > 0 && <span className="print-hide"> Not in this exam yet: {exam.missing.join(", ")}.</span>}
      </p>
    ),
  };

  return (
    <GradePaper
      back={{ href: `/grades#grade-${grade}`, label: "Topics by grade" }}
      view={view}
      hrefFor={(v) => `/grades/exam/${grade}${v === "mark-scheme" ? "?view=mark-scheme" : ""}`}
      content={content}
      error={error}
      onRetry={() => {
        setError(null);
        setAttempt((n) => n + 1);
      }}
      loadingText={`Getting the ${label} exam ready…`}
      tier={grade <= 3 ? "foundation" : "higher"}
      documentTitle={`GCSE Maths - ${label} - End of grade exam`}
    />
  );
}

export default function GradeExamPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <Suspense fallback={<div className="py-20 text-center text-gray-400">Loading…</div>}>
        <Exam />
      </Suspense>
    </div>
  );
}

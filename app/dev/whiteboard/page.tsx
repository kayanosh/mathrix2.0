"use client";

import { useMemo, useState } from "react";
import { notFound } from "next/navigation";
import WhiteboardTutor from "@/components/WhiteboardTutor";
import WhiteboardRenderer from "@/components/whiteboard/WhiteboardRenderer";
import TeacherPointer from "@/components/whiteboard/tutor/TeacherPointer";
import { applyMethodBuilderToWhiteboard } from "@/lib/methods/apply-builder";
import type { WhiteboardResponse } from "@/types/whiteboard";

/**
 * Development-only stage for the whiteboard tutor: a fixed lesson, no login,
 * no model call and no network — so the pen, pointer and timing can be worked
 * on and watched without spending anything.
 *
 *   /dev/whiteboard            3x + 7 = 25
 *   /dev/whiteboard?q=...      any question a step builder can read
 *   /dev/whiteboard?view=paper the chat's answer on paper, written out with the pen
 *
 * Not available in production builds.
 */
const SAMPLES: Record<string, string> = {
  linear: "Solve 3x + 7 = 25",
  quadratic: "Solve x^2 - 5x - 6 = 0",
  column: "456 + 278",
  multiply: "23 × 47",
};

export default function WhiteboardDevPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const [paper] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("view") === "paper");
  const [open, setOpen] = useState(!paper);
  // Changing it remounts the paper, so it is written out again.
  const [writes, setWrites] = useState(0);
  const [question, setQuestion] = useState(() => {
    if (typeof window === "undefined") return SAMPLES.linear;
    const params = new URLSearchParams(window.location.search);
    return params.get("q") || SAMPLES[params.get("sample") || "linear"] || SAMPLES.linear;
  });

  const data = useMemo<WhiteboardResponse>(
    () =>
      applyMethodBuilderToWhiteboard(
        {
          intro: "Let's work through this one together.",
          blocks: [],
          conclusion: "",
          ...(paper ? { conclusion: "So $x = 6$ or $x = -1$.", keyTakeaway: "If two things multiply to make zero, one of them must be zero." } : {}),
          subject: "Maths",
          topic: "Whiteboard test",
        },
        question,
      ),
    [question, paper],
  );

  return (
    // The paper view is as wide as the chat's answers.
    <main className={`mx-auto space-y-4 p-6 ${paper ? "max-w-4xl" : "max-w-xl"}`}>
      <h1 className="text-lg font-semibold">Whiteboard test stage</h1>
      <p className="text-sm text-slate-600">{question}</p>
      <div className="flex flex-wrap gap-2">
        {Object.entries(SAMPLES).map(([name, sample]) => (
          <button
            key={name}
            type="button"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            onClick={() => {
              setQuestion(sample);
              setOpen(true);
            }}
          >
            {name}
          </button>
        ))}
        <button
          type="button"
          className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm text-white"
          onClick={() => setOpen(true)}
        >
          Open whiteboard
        </button>
        {paper && (
          <button type="button" className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm" onClick={() => setWrites((n) => n + 1)}>
            Write it again
          </button>
        )}
      </div>
      {paper && (
        <>
          <WhiteboardRenderer key={`${question}-${writes}`} data={data} answerFirst paper write />
          <TeacherPointer x={0} y={0} visible={false} mode="write" writeOnly />
        </>
      )}
      {open && <WhiteboardTutor key={question} data={data} onClose={() => setOpen(false)} />}
    </main>
  );
}

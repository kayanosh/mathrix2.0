"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, X } from "lucide-react";
import InlineMath from "@/components/InlineMath";
import ALevelDiagram from "@/components/alevel/ALevelDiagram";
import { markALevelAnswer } from "@/lib/alevel/answer";
import { checkInResult, type CheckInItem, type CheckInYear } from "@/lib/alevel/checkin";
import { recordAnswers } from "@/lib/learning-client";
import { loadALevelProgress, recordALevelAnswer } from "@/lib/alevel/progress";

/** A whole year, one strand of it, or the GCSE work before it. */
export type CheckInKind = "year" | "strand" | "gcse";

/** What to say when every question was right. One question a topic is a start, not proof the topic is secure. */
function allRight(kind: CheckInKind, year: CheckInYear): string {
  if (kind === "gcse") return "You have the GCSE work A-level starts from. Go straight on to Year 12.";
  if (kind === "strand") return "You got every one right. Try the exam-style questions on these topics next, then a mock paper.";
  return year === 12
    ? "You have the Year 12 basics. Try the exam-style questions next, then a Year 12 mock paper."
    : "You have the Year 13 basics. Try the exam-style questions next, then a full mock paper.";
}

/** The check-in: one question at a time, then where to start. */
export default function CheckIn({ items, year = 12, kind = "year" }: { items: CheckInItem[]; year?: CheckInYear; kind?: CheckInKind }) {
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [right, setRight] = useState<Set<string>>(new Set());
  const [done, setDone] = useState(false);

  const item = items[index];
  const next = (skip = false) => {
    const correct = !skip && markALevelAnswer(typed, item.question.accept);
    const updated = new Set(right);
    if (correct) updated.add(item.question.id);
    setRight(updated);
    setTyped("");
    if (index + 1 < items.length) setIndex(index + 1);
    else {
      setDone(true);
      // Into this browser's practice, for the A-level page's grade and "Study next" when signed out.
      let progress = loadALevelProgress();
      if (kind !== "gcse") for (const i of items) progress = recordALevelAnswer(progress, i.question.id, updated.has(i.question.id));
      // Into the learning record, so the progress page and study plan know where to start.
      recordAnswers(items.map((i) => ({ topicKey: i.topic.topicKey, source: "alevel_checkin", correct: updated.has(i.question.id), questionRef: i.question.id })));
    }
  };

  if (done) {
    const result = checkInResult(items, right);
    return (
      <section aria-live="polite">
        <p className="text-3xl font-bold text-gray-900">
          {result.score} / {result.total}
        </p>
        <p className="mt-1 text-gray-600">
          {result.startWith.length === 0
            ? allRight(kind, year)
            : kind === "gcse"
              ? `Go back over ${result.startWith.length === 1 ? "this GCSE topic" : `these ${result.startWith.length} GCSE topics`} before the A-level topics that use them.`
              : `Start with ${result.startWith.length === 1 ? "this topic" : `these ${result.startWith.length} topics`}, in this order. Each has a warm-up, practice and exam-style questions, and Mr Mathrix can teach it from the start.`}
        </p>
        {result.startWith.length > 0 && (
          <ol className="mt-4 space-y-2">
            {result.startWith.map((t, i) => (
              <li key={t.id}>
                <Link href={t.href} className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 hover:border-indigo-300 hover:bg-indigo-50/40">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">{i + 1}</span>
                  <span className="flex-1">
                    <span className="block font-medium text-gray-900">{t.name}</span>
                    <span className="block text-xs text-gray-500">{t.strand}</span>
                  </span>
                  <ArrowRight size={16} className="text-gray-400" />
                </Link>
              </li>
            ))}
          </ol>
        )}
        {result.secure.length > 0 && (
          <p className="mt-6 text-sm text-gray-600">
            <span className="font-semibold text-green-700">Right here: </span>
            {result.secure.map((t) => t.name).join(", ")}.
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/a-level/topics" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
            All topics
          </Link>
          {kind === "year" && year === 12 && result.startWith.length <= 4 && (
            <Link href="/a-level/check-in?year=13" className="rounded-xl border border-indigo-200 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">
              Try the Year 13 check-in
            </Link>
          )}
          {kind !== "gcse" && result.startWith.length > 0 && (
            <Link href="/a-level/mistakes" className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
              Redo the ones I got wrong
            </Link>
          )}
          <button
            onClick={() => {
              setIndex(0);
              setRight(new Set());
              setDone(false);
            }}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Take it again
          </button>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="flex items-center justify-between text-sm text-gray-500">
        <span>
          Question {index + 1} of {items.length} · {item.topic.name}
        </span>
        <span className="inline-flex items-center gap-1 text-green-700">
          <Check size={14} /> {right.size} right
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100">
        <div className="h-full bg-indigo-600 transition-all" style={{ width: `${(index / items.length) * 100}%` }} />
      </div>
      <div className="mt-5 rounded-2xl border border-gray-200 p-5">
        <div className="text-gray-900 leading-relaxed">
          <InlineMath text={item.question.question} />
        </div>
        <ALevelDiagram diagram={item.question.diagram} />
        <div className="mt-4 flex flex-col sm:flex-row gap-2">
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && typed.trim() && next()}
            placeholder="Your answer"
            aria-label={`Your answer to question ${index + 1}`}
            autoFocus
            className="flex-1 rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-400 outline-none"
          />
          <button onClick={() => next()} disabled={!typed.trim()} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40">
            Next
          </button>
          <button onClick={() => next(true)} className="inline-flex items-center justify-center gap-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50">
            <X size={14} /> I don&apos;t know
          </button>
        </div>
        <p className="mt-1 text-xs text-gray-400">Type maths as you would write it: 3x^2, sqrt(3), pi/2, e^(2x), ln x. Answers aren&apos;t shown until the end.</p>
      </div>
    </section>
  );
}

"use client";

/**
 * The end of a topic's lesson: three short marked questions (lib/alevel/lesson-check.ts).
 * All right finishes the lesson; the answers count like any other practice.
 * Also a lesson's status, for the revision page's list and the top of a lesson.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { ArrowRight, Check, CircleDashed } from "lucide-react";
import PracticeWhiteboardModal from "@/components/PracticeWhiteboardModal";
import QuestionCard, { whiteboardRequest } from "@/components/alevel/QuestionCard";
import { lessonStatus, type LessonStatus } from "@/lib/alevel/lesson-check";
import { myBoardName } from "@/lib/alevel/my-board";
import { loadALevelProgress, noteLastTopic, recordALevelAnswer, type ALevelProgress } from "@/lib/alevel/progress";
import type { ALevelQuestion } from "@/lib/alevel/question";
import { recordAnswerForRecord } from "@/lib/learning-client";

const NONE: ALevelProgress = { right: [], tried: [] };

/** This browser's practice; with a topic, its answers on other devices too, from the learning record. */
function useProgress(topicId?: string): [ALevelProgress, (next: (p: ALevelProgress) => ALevelProgress) => void] {
  const [progress, setProgress] = useState<ALevelProgress>(NONE);
  useEffect(() => {
    let cancelled = false;
    const first = setTimeout(() => setProgress(loadALevelProgress()), 0);
    if (topicId) {
      void (async () => {
        try {
          const res = await fetch(`/api/learning-record?topic=${encodeURIComponent(`alevel:${topicId}`)}`, { cache: "no-store" });
          if (!res.ok) return;
          const { done } = (await res.json()) as { done?: ALevelProgress };
          if (cancelled || !done) return;
          setProgress((p) => ({ right: [...new Set([...p.right, ...done.right])], tried: [...new Set([...p.tried, ...done.tried])] }));
        } catch {
          /* offline: this browser's */
        }
      })();
    }
    return () => {
      cancelled = true;
      clearTimeout(first);
    };
  }, [topicId]);
  return [progress, setProgress];
}

const STATUS: Record<LessonStatus, { label: string; style: string }> = {
  new: { label: "Not started", style: "bg-gray-100 text-gray-500" },
  started: { label: "In progress", style: "bg-indigo-50 text-indigo-700" },
  finished: { label: "Finished", style: "bg-green-50 text-green-700" },
};

function Badge({ status }: { status: LessonStatus }) {
  return <span className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS[status].style}`}>{STATUS[status].label}</span>;
}

/** One lesson's status, beside its name in the list. Nothing for one not started, to keep the list quiet. */
export function LessonStatusBadge({ topicId, checkIds }: { topicId: string; checkIds: string[] }) {
  const [progress] = useProgress();
  const status = lessonStatus(topicId, checkIds, progress);
  return status === "new" ? null : <Badge status={status} />;
}

/** "4 of 26 lessons finished · 3 in progress", for one year. */
export function LessonsSummary({ lessons }: { lessons: Array<{ topicId: string; checkIds: string[] }> }) {
  const [progress] = useProgress();
  const states = lessons.map((l) => lessonStatus(l.topicId, l.checkIds, progress));
  const finished = states.filter((s) => s === "finished").length;
  const started = states.filter((s) => s === "started").length;
  return (
    <div className="mt-3 max-w-md">
      <p className="text-sm text-gray-600">
        <span className="font-semibold text-gray-900">
          {finished} of {lessons.length}
        </span>{" "}
        lessons finished{started ? ` · ${started} in progress` : ""}
      </p>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-100">
        <div className="h-full rounded-full bg-green-600" style={{ width: `${(finished / Math.max(1, lessons.length)) * 100}%` }} />
      </div>
    </div>
  );
}

export default function LessonCheck({ topicId, topicName, questions }: { topicId: string; topicName: string; questions: ALevelQuestion[] }) {
  const [progress, setProgress] = useProgress(topicId);
  const [board, setBoard] = useState<ReturnType<typeof whiteboardRequest> | null>(null);
  const right = questions.filter((q) => progress.right.includes(q.id)).length;
  const finished = right === questions.length;
  return (
    <section id="quick-check" aria-labelledby="quick-check-h" className="scroll-mt-24 border-t border-gray-200 pt-8">
      <div className="flex flex-wrap items-center gap-3">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white ${finished ? "bg-green-600" : "bg-indigo-600"}`}>
          {finished ? <Check size={17} /> : <CircleDashed size={17} />}
        </span>
        <h2 id="quick-check-h" className="min-w-0 flex-1 text-xl font-bold text-gray-900">
          Quick check
        </h2>
        <span className="text-sm font-semibold text-gray-500">
          {right} of {questions.length} right
        </span>
      </div>
      <p className="mt-2 text-gray-600">
        {finished ? "All right: you've finished this lesson. Practise the topic next to make it secure." : "Has it gone in? Get these right to finish the lesson. You can try each one again."}
      </p>
      <ol className="mt-4 space-y-4">
        {questions.map((q, i) => (
          <QuestionCard
            key={q.id}
            q={q}
            number={i + 1}
            alreadyRight={progress.right.includes(q.id)}
            onResult={(ok) => {
              setProgress((p) => {
                recordALevelAnswer(loadALevelProgress(), q.id, ok);
                return { tried: [...new Set([...p.tried, q.id])], right: ok ? [...new Set([...p.right, q.id])] : p.right };
              });
              noteLastTopic(topicId);
              recordAnswerForRecord({ topicKey: `alevel:${topicId}`, source: "alevel_practice", correct: ok, questionRef: q.id });
            }}
            onAsk={(how) => setBoard(whiteboardRequest(q, how))}
          />
        ))}
      </ol>
      <Link
        href={`/a-level/topics/${topicId}`}
        className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
      >
        Practise {topicName} <ArrowRight size={15} />
      </Link>
      <AnimatePresence>
        {board && (
          <PracticeWhiteboardModal
            mode={board.mode}
            question={board.question}
            level="A-Level"
            subject="Maths"
            topic={topicName}
            subtopics={board.subtopics}
            answerRef={board.answerRef}
            studentAnswer={board.studentAnswer}
            board={myBoardName()}
            onClose={() => setBoard(null)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}

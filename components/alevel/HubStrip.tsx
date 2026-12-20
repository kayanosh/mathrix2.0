"use client";

/**
 * Three cards on the A-level hub, under the grade: carry on with the topic
 * last practised, the countdown to the exams with the student's board, and how
 * their online exams and mocks have gone.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, ClipboardCheck, NotebookPen, PencilLine, PlayCircle, TrendingUp } from "lucide-react";
import ProgressRing from "@/components/alevel/ProgressRing";
import { alevelTopicById } from "@/lib/alevel/syllabus";
import { BOARD_SLUGS, type BoardSlug } from "@/lib/alevel/exams";
import { ALEVEL_EXAM_DATES, EXAM_SERIES, examDay, nextExam } from "@/lib/alevel/exam-dates";
import { BOARD_EVENT, isBoardSlug, loadMyBoard, saveMyBoard } from "@/lib/alevel/my-board";
import { loadAttempts, mergeAttempts, type ExamAttempt } from "@/lib/alevel/exam-attempts";
import { GRADE_COLOUR, type ALevelGrade } from "@/lib/alevel/grades";

export interface LastTopic {
  topicId: string;
  right: number;
  total: number;
  /** ISO time of the latest answer. */
  at: string;
}

function ago(iso: string): string {
  const days = Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
}

const CARD = "flex flex-col rounded-2xl border border-gray-200 bg-white p-4";

export default function HubStrip({ last }: { last: LastTopic | null }) {
  const [board, setBoard] = useState<BoardSlug | null>(null);
  const [attempts, setAttempts] = useState<ExamAttempt[] | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const first = setTimeout(() => {
      setBoard(loadMyBoard());
      setNow(new Date());
    }, 0);
    const onBoard = (e: Event) => setBoard(isBoardSlug((e as CustomEvent).detail) ? (e as CustomEvent).detail : null);
    window.addEventListener(BOARD_EVENT, onBoard);
    let cancelled = false;
    void (async () => {
      let server: ExamAttempt[] = [];
      try {
        const res = await fetch("/api/alevel/exam-attempts", { cache: "no-store" });
        if (res.ok) server = ((await res.json()) as { attempts?: ExamAttempt[] }).attempts ?? [];
      } catch {
        /* offline: this browser's */
      }
      if (!cancelled) setAttempts(mergeAttempts(loadAttempts(), server));
    })();
    return () => {
      cancelled = true;
      clearTimeout(first);
      window.removeEventListener(BOARD_EVENT, onBoard);
    };
  }, []);

  const topic = last ? alevelTopicById(last.topicId) : null;
  const exam = now ? nextExam(now) : null;
  const recent = (attempts ?? []).slice(-6);
  const latest = recent[recent.length - 1];

  return (
    <div className="mt-6 grid gap-3 md:grid-cols-3">
      {/* Continue where you left off */}
      <div className={CARD}>
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
          <PlayCircle size={14} /> Continue where you left off
        </p>
        {topic && last ? (
          <>
            <div className="mt-2 flex items-center gap-3">
              <span className="relative">
                <ProgressRing value={last.total ? last.right / last.total : 0} size={44} />
                <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-gray-900">
                  {last.total ? Math.round((last.right / last.total) * 100) : 0}%
                </span>
              </span>
              <div className="min-w-0">
                <p className="truncate font-bold text-gray-900">{topic.name}</p>
                <p className="text-xs text-gray-500">
                  {last.right} of {last.total} right · {ago(last.at)}
                </p>
              </div>
            </div>
            <div className="mt-auto flex gap-2 pt-3">
              <Link href={`/a-level/topics/${topic.id}`} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
                <PencilLine size={15} /> Carry on
              </Link>
              <Link
                href={`/a-level/revision/${topic.id}`}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 hover:border-indigo-300"
              >
                <NotebookPen size={15} /> Revise
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-gray-600">Nothing practised yet. The check-in shows where to start, or pick any topic.</p>
            <Link href="/a-level/check-in" className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-indigo-600 hover:underline">
              Take the check-in <ArrowRight size={14} />
            </Link>
          </>
        )}
      </div>

      {/* Countdown and board */}
      <div className={CARD}>
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
          <CalendarClock size={14} /> {EXAM_SERIES} exams
        </p>
        {exam ? (
          <>
            <p className="mt-2 text-gray-900">
              <span className="text-3xl font-extrabold">{exam.days}</span>{" "}
              <span className="font-semibold">{exam.days === 1 ? "day" : "days"} to Paper {exam.paper}</span>
            </p>
            <p className="text-xs text-gray-500">
              {ALEVEL_EXAM_DATES.map((p) => `Paper ${p.paper}: ${examDay(p.date).replace(/^\w+ /, "")}`).join(" · ")}, all afternoons
            </p>
          </>
        ) : now ? (
          <p className="mt-2 text-sm text-gray-600">This year&apos;s exams are over. Next year&apos;s dates appear here once the boards publish them.</p>
        ) : (
          <div className="mt-2 h-12 animate-pulse rounded-lg bg-gray-100" />
        )}
        <label className="mt-3 flex items-center gap-2 text-sm text-gray-700">
          <span className="shrink-0 font-medium">Your board</span>
          <select
            value={board ?? ""}
            onChange={(e) => saveMyBoard(isBoardSlug(e.target.value) ? e.target.value : null)}
            className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm focus:border-indigo-400 outline-none"
          >
            <option value="">Not chosen</option>
            {(Object.entries(BOARD_SLUGS) as Array<[BoardSlug, string]>).map(([slug, name]) => (
              <option key={slug} value={slug}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-3 text-sm font-semibold">
          <Link href={board ? `/a-level/mocks#${board}` : "/a-level/mocks"} className="text-indigo-600 hover:underline">
            {board ? `${BOARD_SLUGS[board]} mocks` : "Mock papers"}
          </Link>
          <Link href={board ? `/a-level/past-papers?board=${board}` : "/a-level/past-papers"} className="text-indigo-600 hover:underline">
            Past papers
          </Link>
        </div>
      </div>

      {/* Exam results */}
      <div className={CARD}>
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
          <TrendingUp size={14} /> Your exams and mocks
        </p>
        {attempts === null ? (
          <div className="mt-2 h-16 animate-pulse rounded-lg bg-gray-100" />
        ) : latest ? (
          <>
            <ol className="mt-2 flex h-16 items-end gap-1.5 border-b border-gray-200" aria-label="Your latest papers' marks">
              {recent.map((a, i) => {
                const pct = Math.round((a.score / a.total) * 100);
                return (
                  <li key={`${a.paper}-${a.at}-${i}`} className="flex h-full w-8 flex-col justify-end" title={`${a.title}: ${a.score}/${a.total} (${pct}%)`}>
                    <span className={`block rounded-t-md ${i === recent.length - 1 ? "bg-indigo-600" : "bg-indigo-300"}`} style={{ height: `${Math.max(6, pct)}%` }} aria-label={`${a.title}: ${pct}%`} />
                  </li>
                );
              })}
            </ol>
            <p className="mt-2 truncate text-sm text-gray-900">
              <span className="font-semibold">Latest:</span> {latest.title}
            </p>
            <p className="flex items-center gap-1.5 text-xs text-gray-500">
              {latest.score}/{latest.total} ({Math.round((latest.score / latest.total) * 100)}%)
              {latest.grade && (
                <span className={`rounded-md px-1.5 font-extrabold ${GRADE_COLOUR[latest.grade as ALevelGrade] ?? "bg-gray-100 text-gray-700"}`}>{latest.grade}</span>
              )}
              · {ago(latest.at)}
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm text-gray-600">Sit a mock or a topic exam online: it&apos;s marked for you, with a grade, and your results show here.</p>
        )}
        <Link href="/a-level/mocks" className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-indigo-600 hover:underline">
          <ClipboardCheck size={14} /> Sit a mock <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}

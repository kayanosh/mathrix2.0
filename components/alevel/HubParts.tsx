"use client";

/**
 * Pieces of the A-level hub (ALevelProgressPanel): the student's board, the
 * exam countdown, and their exam and mock results.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardCheck } from "lucide-react";
import { BOARD_SLUGS, type BoardSlug } from "@/lib/alevel/boards";
import { BOARD_EVENT, isBoardSlug, loadMyBoard, saveMyBoard } from "@/lib/alevel/my-board";
import { YEAR_EVENT, isSchoolYear, loadMyYear, saveMyYear, type SchoolYear } from "@/lib/alevel/my-year";
import { loadAttempts, mergeAttempts, type ExamAttempt } from "@/lib/alevel/exam-attempts";
import { GRADE_COLOUR, type ALevelGrade } from "@/lib/alevel/grades";

/** The student's board, kept in step with every picker on the page. */
export function useMyBoard(): BoardSlug | null {
  const [board, setBoard] = useState<BoardSlug | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setBoard(loadMyBoard()), 0);
    const onBoard = (e: Event) => setBoard(isBoardSlug((e as CustomEvent).detail) ? (e as CustomEvent).detail : null);
    window.addEventListener(BOARD_EVENT, onBoard);
    return () => {
      clearTimeout(first);
      window.removeEventListener(BOARD_EVENT, onBoard);
    };
  }, []);
  return board;
}

/** The student's year as saved; null until it's read, or if never chosen. `ready` once read. */
export function useMyYear(): { year: SchoolYear | null; ready: boolean } {
  const [state, setState] = useState<{ year: SchoolYear | null; ready: boolean }>({ year: null, ready: false });
  useEffect(() => {
    const first = setTimeout(() => setState({ year: loadMyYear(), ready: true }), 0);
    const onYear = (e: Event) => {
      const y = (e as CustomEvent).detail;
      if (isSchoolYear(y)) setState({ year: y, ready: true });
    };
    window.addEventListener(YEAR_EVENT, onYear);
    return () => {
      clearTimeout(first);
      window.removeEventListener(YEAR_EVENT, onYear);
    };
  }, []);
  return state;
}

/** Year 12 or Year 13, as two tabs; choosing one saves it for every A-level page. */
export function YearSwitch({ year, tone = "light", className = "" }: { year: SchoolYear; tone?: "light" | "dark"; className?: string }) {
  return (
    <div role="tablist" aria-label="Your year" className={`inline-flex rounded-xl p-1 ${tone === "dark" ? "bg-white/15" : "bg-gray-100"} ${className}`}>
      {([12, 13] as const).map((y) => {
        const on = y === year;
        return (
          <button
            key={y}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => saveMyYear(y)}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-bold ${
              on
                ? tone === "dark"
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "bg-white text-indigo-700 shadow-sm"
                : tone === "dark"
                  ? "text-indigo-50 hover:bg-white/10"
                  : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Year {y}
          </button>
        );
      })}
    </div>
  );
}

/** Finished exams and mocks, from this browser and the server; null while loading. */
export function useExamAttempts(): ExamAttempt[] | null {
  const [attempts, setAttempts] = useState<ExamAttempt[] | null>(null);
  useEffect(() => {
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
    };
  }, []);
  return attempts;
}

export function ago(iso: string): string {
  const days = Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
}

/** Choose a board; `tone` suits a dark (hero) or light background. */
export function BoardSelect({ board, tone = "light" }: { board: BoardSlug | null; tone?: "light" | "dark" }) {
  return (
    <label className={`flex items-center gap-2 text-sm ${tone === "dark" ? "text-indigo-50" : "text-gray-700"}`}>
      <span className="shrink-0 font-medium">Your board</span>
      <select
        value={board ?? ""}
        onChange={(e) => saveMyBoard(isBoardSlug(e.target.value) ? e.target.value : null)}
        className={`min-w-0 rounded-lg px-2 py-1.5 text-sm outline-none ${
          tone === "dark" ? "border border-white/30 bg-white/10 text-white [&>option]:text-gray-900" : "border border-gray-300 bg-white focus:border-indigo-400"
        }`}
      >
        <option value="">Not chosen</option>
        {(Object.entries(BOARD_SLUGS) as Array<[BoardSlug, string]>).map(([slug, name]) => (
          <option key={slug} value={slug}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

/** The last six papers' marks as bars, and the latest with its grade. */
export function ResultsCard({ attempts, board, year }: { attempts: ExamAttempt[] | null; board: BoardSlug | null; year: SchoolYear }) {
  const recent = (attempts ?? []).slice(-6);
  const latest = recent[recent.length - 1];
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4">
      <h3 className="text-sm font-bold text-gray-900">Exams and mocks</h3>
      {attempts === null ? (
        <div className="mt-3 h-16 animate-pulse rounded-lg bg-gray-100" />
      ) : latest ? (
        <>
          <ol className="mt-3 flex h-16 items-end gap-1.5 border-b border-gray-200" aria-label="Your latest papers' marks">
            {recent.map((a, i) => {
              const pct = Math.round((a.score / a.total) * 100);
              return (
                <li key={`${a.paper}-${a.at}-${i}`} className="flex h-full w-8 flex-col justify-end" title={`${a.title}: ${a.score}/${a.total} (${pct}%)`}>
                  <span
                    className={`block rounded-t-md ${i === recent.length - 1 ? "bg-indigo-600" : "bg-indigo-300"}`}
                    style={{ height: `${Math.max(6, pct)}%` }}
                    aria-label={`${a.title}: ${pct}%`}
                  />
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
        <p className="mt-2 text-sm text-gray-600">Sit a mock or a topic exam online. It&apos;s marked for you, with a grade, and your results show here.</p>
      )}
      <Link
        href={year === 12 ? "/a-level/mocks#year-12" : board ? `/a-level/mocks#${board}` : "/a-level/mocks#year-13"}
        className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:underline"
      >
        <ClipboardCheck size={14} /> {year === 12 ? "Year 12 mocks" : board ? `${BOARD_SLUGS[board]} mocks` : "Sit a mock"} <ArrowRight size={14} />
      </Link>
    </div>
  );
}

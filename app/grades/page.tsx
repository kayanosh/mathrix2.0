"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronDown, FileText, GraduationCap, MonitorPlay, Printer, Search } from "lucide-react";
import { AnimatePresence } from "framer-motion";
import PracticeWhiteboardModal from "@/components/PracticeWhiteboardModal";
import {
  GRADES,
  GRADE_TOPICS,
  PRACTICE_SETS,
  gradeLabel,
  gradeTier,
  type Grade,
  type GradeTopic,
} from "@/lib/grade-topics";
import { loadProgress, setScore, topicScore, type GradeProgress } from "@/lib/grade-progress";
import BoardPicker, { onBoard, useStudyBoard } from "@/components/BoardPicker";

const SET_IDS = PRACTICE_SETS.map((s) => s.id);

const TIER_LABEL = { foundation: "Foundation", both: "Foundation & Higher", higher: "Higher" } as const;

/** A ring that fills as a topic or set is done. */
function ProgressRing({ value, size = 22 }: { value: number; size?: number }) {
  const r = size / 2 - 2.5;
  const c = 2 * Math.PI * r;
  const done = value >= 0.999;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="flex-shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill={done ? "#16a34a" : "none"} stroke="#e5e7eb" strokeWidth="2.5" />
      {!done && value > 0 && (
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#16a34a"
          strokeWidth="2.5"
          strokeDasharray={`${c * value} ${c}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      )}
      {done && (
        <path
          d={`M${size * 0.3} ${size * 0.52} l${size * 0.14} ${size * 0.14} l${size * 0.26} -${size * 0.3}`}
          fill="none"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

function TopicRow({
  topic,
  progress,
  open,
  onToggle,
  onTeach,
}: {
  topic: GradeTopic;
  progress: GradeProgress;
  open: boolean;
  onToggle: () => void;
  onTeach: () => void;
}) {
  const score = topicScore(progress, topic.id, SET_IDS);
  return (
    <li className="border-b border-gray-100 last:border-0" data-topic={topic.id}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full flex items-center gap-3 px-3 sm:px-4 py-3 text-left hover:bg-gray-50 transition-colors"
      >
        <ProgressRing value={score} />
        <span className="flex-1 min-w-0">
          <span className="block font-medium text-gray-900">{topic.name}</span>
          <span className="block text-xs text-gray-500">{topic.strand}</span>
        </span>
        <ChevronDown size={18} className={`text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="px-3 sm:px-4 pb-4 pl-11 sm:pl-12">
          <p className="text-sm text-gray-600 mb-3">Covers {topic.covers}.</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {PRACTICE_SETS.map((set) => {
              const p = progress[topic.id]?.[set.id];
              return (
                <Link
                  key={set.id}
                  href={`/grades/${topic.id}?set=${set.id}`}
                  className="flex items-center gap-2.5 rounded-xl border border-gray-200 px-3 py-2.5 hover:border-indigo-300 hover:bg-indigo-50 transition-colors"
                >
                  <ProgressRing value={setScore(p)} size={20} />
                  <span className="flex-1">
                    <span className="block text-sm font-semibold text-gray-900">{set.name}</span>
                    <span className="block text-xs text-gray-500">
                      {p ? `${p.right.length} of ${p.total} right` : "Not started"}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={onTeach}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              <MonitorPlay size={15} /> Learn it first with Mr Mathrix
            </button>
            <Link
              href={`/grades/${topic.id}/print`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-700 hover:text-gray-900"
            >
              <Printer size={15} /> Print worksheet
            </Link>
          </div>
        </div>
      )}
    </li>
  );
}

export default function GradesPage() {
  const [search, setSearch] = useState("");
  const [progress, setProgress] = useState<GradeProgress>({});
  const [openTopic, setOpenTopic] = useState<string | null>(null);
  const [closedGrades, setClosedGrades] = useState<Set<Grade>>(new Set());
  // The topic Mr Mathrix is teaching on the whiteboard, over this page.
  const [teaching, setTeaching] = useState<string | null>(null);
  // International GCSE boards have a few topics of their own (set notation, calculus).
  const [board, setBoard] = useStudyBoard();

  // Progress lives in this browser; read it after the first render so the
  // server's page and the browser's first paint are the same.
  useEffect(() => {
    const read = () => setProgress(loadProgress());
    const first = setTimeout(read, 0);
    window.addEventListener("focus", read);
    return () => {
      clearTimeout(first);
      window.removeEventListener("focus", read);
    };
  }, []);

  const term = search.trim().toLowerCase();
  const grades = useMemo(
    () =>
      GRADES.map((grade) => ({
        grade,
        topics: GRADE_TOPICS.filter(
          (t) =>
            t.grade === grade &&
            onBoard(t.boards, board) &&
            (!term || t.name.toLowerCase().includes(term) || t.strand.toLowerCase().includes(term) || t.covers.toLowerCase().includes(term)),
        ),
      })).filter((g) => g.topics.length > 0),
    [term, board],
  );

  const toggleGrade = (grade: Grade) =>
    setClosedGrades((prev) => {
      const next = new Set(prev);
      if (next.has(grade)) next.delete(grade);
      else next.add(grade);
      return next;
    });

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-100 px-4 sm:px-8 py-4 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium">
          <ArrowLeft size={16} /> Back to Mathrix
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/topics" className="hidden sm:inline text-gray-500 hover:text-gray-900">
            Topic tests
          </Link>
          <Link href="/exam-papers" className="hidden sm:inline text-gray-500 hover:text-gray-900">
            Past papers
          </Link>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Mathrix" className="h-6 sm:h-8" />
        </nav>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 sm:py-12">
        <div className="flex items-center gap-2 text-sm font-semibold text-indigo-600">
          <GraduationCap size={16} /> GCSE and IGCSE Maths
        </div>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900">Topics by grade</h1>
        <p className="mt-2 text-gray-600 max-w-2xl">
          Pick a grade, then a topic. Each topic has three sets of questions: a Warm-up, Practice, and Exam-style. Answer
          on screen and check as you go. Aiming for a 5? Get secure on every topic from grade 1 to grade 5.
        </p>

        <div className="mt-5">
          <BoardPicker board={board} onChange={setBoard} />
        </div>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <label className="relative flex-1 max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topics"
              aria-label="Search topics"
              className="w-full rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-3 py-2.5 text-sm focus:bg-white focus:border-indigo-300 outline-none"
            />
          </label>
          <nav aria-label="Jump to a grade" className="flex flex-wrap gap-1.5">
            {GRADES.map((grade) => (
              <a
                key={grade}
                href={`#grade-${grade}`}
                className="min-w-9 text-center rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm font-semibold text-gray-700 hover:border-indigo-300 hover:text-indigo-700"
              >
                {grade === 8 ? "8–9" : grade}
              </a>
            ))}
          </nav>
        </div>

        <div className="mt-8 space-y-4">
          {grades.length === 0 && <p className="text-gray-500">No topic matches &ldquo;{search}&rdquo;.</p>}
          {grades.map(({ grade, topics }) => {
            const closed = closedGrades.has(grade) && !term;
            const done = topics.filter((t) => topicScore(progress, t.id, SET_IDS) >= 0.999).length;
            return (
              <section key={grade} id={`grade-${grade}`} className="rounded-2xl border border-gray-200 overflow-hidden scroll-mt-4">
                <button
                  type="button"
                  onClick={() => toggleGrade(grade)}
                  aria-expanded={!closed}
                  className="w-full flex items-center gap-3 px-4 py-3.5 bg-gray-50 text-left"
                >
                  <span className="text-lg font-bold text-gray-900 whitespace-nowrap">{gradeLabel(grade)}</span>
                  <span className="text-xs font-semibold rounded-full bg-white border border-gray-200 px-2 py-0.5 text-gray-600">
                    {TIER_LABEL[gradeTier(grade)]}
                  </span>
                  <span className="ml-auto text-xs text-gray-500">
                    {done} of {topics.length} done
                  </span>
                  <ChevronDown size={18} className={`text-gray-400 transition-transform ${closed ? "" : "rotate-180"}`} />
                </button>
                {!closed && (
                  <>
                    <ul>
                      {topics.map((topic) => (
                        <TopicRow
                          key={topic.id}
                          topic={topic}
                          progress={progress}
                          open={openTopic === topic.id}
                          onToggle={() => setOpenTopic((cur) => (cur === topic.id ? null : topic.id))}
                          onTeach={() => setTeaching(topic.name)}
                        />
                      ))}
                    </ul>
                    {!term && (
                      <Link
                        href={`/grades/exam/${grade}`}
                        className="flex items-center gap-3 border-t border-gray-100 bg-indigo-50/60 px-4 py-3 hover:bg-indigo-50 transition-colors"
                      >
                        <FileText size={18} className="text-indigo-600 shrink-0" />
                        <span className="flex-1 min-w-0">
                          <span className="block text-sm font-semibold text-gray-900">{gradeLabel(grade)} end of grade exam</span>
                          <span className="block text-xs text-gray-500">Every {gradeLabel(grade)} topic in one timed paper, with a mark scheme to print</span>
                        </span>
                      </Link>
                    )}
                  </>
                )}
              </section>
            );
          })}
        </div>
      </main>

      <AnimatePresence>
        {teaching && <PracticeWhiteboardModal mode="teach" question={teaching} onClose={() => setTeaching(null)} />}
      </AnimatePresence>
    </div>
  );
}

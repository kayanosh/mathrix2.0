"use client";

import Link from "next/link";
import { AlertTriangle, Printer } from "lucide-react";
import type { PupilReport } from "@/lib/homework/summary";
import { scoreTone } from "./ResultsGrid";

interface Practice {
  skill_key: string;
  attempts: number;
  correct: number;
  mastered_at: string | null;
  last_seen: string | null;
}

export interface LearnLine {
  id: string;
  title: string;
  topicName: string;
  dueDate: string | null;
  status: "not_started" | "done" | "done_late";
  starred: number;
  total: number;
  doneAt: string | null;
}

export interface StarLine {
  skillKey: string;
  earnedAt: string;
}

export interface QuizLine {
  topicName: string;
  skill: string;
  tier: string | null;
  score: number;
  total: number;
  passed: boolean;
  takenAt: string;
}

interface Props {
  report: PupilReport;
  className: string;
  /** What they have practised on their own in the lessons. */
  practice?: Practice[];
  /** Skills set for them to learn: done when the star is earned. */
  learn?: LearnLine[];
  /** Every star they have earned, newest first. */
  stars?: StarLine[];
  /** Their mastery quiz marks, newest first, where these are kept. */
  quizzes?: QuizLine[];
  homeworkHref?: (homeworkId: string) => string;
}

const LEVEL: Record<string, string> = { developing: "Working Towards", secure: "Expected", greater_depth: "Greater Depth" };

const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

/** One pupil: what they have handed in, what they got wrong, and where the gaps are. */
export default function PupilReportView({ report, className, practice = [], learn = [], stars = [], quizzes = [], homeworkHref }: Props) {
  const done = report.homework.filter((h) => h.first);

  return (
    <div className="tutor-print-root space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{report.pupil.name}</h1>
          <p className="text-sm text-slate-500">{className}</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="print-hide inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <Printer size={15} /> Print for parents&apos; evening
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Figure label="Homework handed in" value={`${done.length} of ${report.homework.length}`} />
        <Figure label="Average, first go" value={report.average === null ? "—" : `${report.average}%`} tone={scoreTone(report.average)} />
        <Figure label="Not done" value={String(report.missing + learn.filter((l) => l.status === "not_started").length)} />
        <Figure label="Stars earned" value={`★ ${stars.length}`} />
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white">
        <p className="border-b border-slate-100 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Where the gaps are</p>
        {report.gaps.length === 0 ? (
          <p className="px-4 py-4 text-sm text-slate-500">
            {done.length === 0 ? "Nothing handed in yet." : "No skill stands out as a gap."}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {report.gaps.map((gap) => (
              <li key={gap.skill} className="flex items-center gap-3 px-4 py-3 text-sm">
                <AlertTriangle size={16} className="flex-shrink-0 text-amber-500" aria-hidden />
                <span className="min-w-0 flex-1 text-slate-900">{gap.skill}</span>
                <span className="flex-shrink-0 rounded-lg bg-rose-100 px-2 py-1 text-xs font-bold tabular-nums text-rose-800">
                  {gap.wrong} of {gap.asked} wrong
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white">
        <p className="border-b border-slate-100 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Homework</p>
        {report.homework.length === 0 ? (
          <p className="px-4 py-4 text-sm text-slate-500">No homework has been set for this pupil.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {report.homework.map((hw) => (
              <li key={hw.id} className="px-4 py-3">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900">
                      {homeworkHref ? (
                        <Link href={homeworkHref(hw.id)} className="hover:text-indigo-700 hover:underline">
                          {hw.title}
                        </Link>
                      ) : (
                        hw.title
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      {hw.topicName}
                      {hw.dueDate ? ` · due ${day(`${hw.dueDate}T12:00:00`)}` : ""}
                      {hw.submittedAt ? ` · handed in ${day(hw.submittedAt)}` : ""}
                      {hw.status === "done_late" ? " (late)" : ""}
                      {hw.attempts > 1 ? ` · ${hw.attempts} goes, best ${hw.best?.score}/${hw.best?.total}` : ""}
                    </p>
                  </div>
                  <span className={`flex-shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums ${hw.first ? scoreTone(hw.first.percent) : "border border-dashed border-rose-300 text-rose-500"}`}>
                    {hw.first ? `${hw.first.score}/${hw.first.total}` : "Not handed in"}
                  </span>
                </div>
                {hw.wrong.length > 0 && (
                  <ul className="mt-2 space-y-1.5 rounded-xl bg-slate-50 px-3 py-2.5 text-[13px]">
                    {hw.wrong.map((w, i) => (
                      <li key={i} className="text-slate-700">
                        <span className="text-slate-900">{w.question}</span>{" "}
                        <span className="text-rose-700">Typed: {w.response || "nothing"}.</span>{" "}
                        <span className="text-emerald-700">Answer: {w.answer}.</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {learn.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white">
          <p className="border-b border-slate-100 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Skills set to learn</p>
          <ul className="divide-y divide-slate-100">
            {learn.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900">
                    {homeworkHref ? (
                      <Link href={homeworkHref(item.id)} className="hover:text-indigo-700 hover:underline">
                        {item.title}
                      </Link>
                    ) : (
                      item.title
                    )}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.topicName}
                    {item.dueDate ? ` · due ${day(`${item.dueDate}T12:00:00`)}` : ""}
                    {item.doneAt ? ` · star earned ${day(item.doneAt)}` : ""}
                    {item.status === "done_late" ? " (late)" : ""}
                  </p>
                </div>
                <span
                  className={`flex-shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums ${
                    item.status === "not_started" ? "border border-dashed border-rose-300 text-rose-500" : "bg-amber-100 text-amber-800"
                  }`}
                >
                  ★ {item.starred}/{item.total}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(stars.length > 0 || quizzes.length > 0) && (
        <section className="rounded-2xl border border-slate-200 bg-white">
          <p className="border-b border-slate-100 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Stars and mastery quizzes</p>
          {quizzes.length > 0 ? (
            <ul className="divide-y divide-slate-100">
              {quizzes.slice(0, 20).map((quiz, i) => (
                <li key={i} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="min-w-0 flex-1 truncate text-slate-800">
                    {quiz.topicName}: {quiz.skill}
                  </span>
                  <span className="flex-shrink-0 text-xs text-slate-500">
                    {quiz.tier ? `${LEVEL[quiz.tier] ?? quiz.tier} · ` : ""}
                    {day(quiz.takenAt)}
                  </span>
                  <span className={`flex-shrink-0 rounded-lg px-2 py-1 text-xs font-bold tabular-nums ${quiz.passed ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}>
                    {quiz.passed ? "★ " : ""}
                    {quiz.score}/{quiz.total}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="divide-y divide-slate-100">
              {stars.slice(0, 20).map((star) => (
                <li key={star.skillKey} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="text-amber-500" aria-hidden>
                    ★
                  </span>
                  <span className="min-w-0 flex-1 truncate text-slate-800">{star.skillKey.replace(" — ", ": ")}</span>
                  <span className="flex-shrink-0 text-xs text-slate-500">{day(star.earnedAt)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400">
            A star is earned by passing a skill&apos;s Mastery Quiz, three right of four. The quiz is marked by the site.
          </p>
        </section>
      )}

      {practice.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white">
          <p className="border-b border-slate-100 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
            Practised on their own
          </p>
          <ul className="divide-y divide-slate-100">
            {practice.slice(0, 12).map((p) => (
              <li key={p.skill_key} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span className="min-w-0 flex-1 truncate text-slate-800">{p.skill_key}</span>
                <span className="flex-shrink-0 text-xs tabular-nums text-slate-500">
                  {p.correct} right of {p.attempts}
                  {p.mastered_at ? " · star earned" : ""}
                </span>
              </li>
            ))}
          </ul>
          <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400">
            Questions answered in lessons, guided practice and quizzes: how many they got right of how many they tried.
          </p>
        </section>
      )}
    </div>
  );
}

function Figure({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-1">
        <span className={`inline-block rounded-lg text-2xl font-bold tabular-nums ${tone ? `${tone} px-2` : "text-slate-900"}`}>{value}</span>
      </p>
    </div>
  );
}

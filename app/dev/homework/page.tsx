"use client";

import { useEffect, useMemo, useState } from "react";
import { notFound } from "next/navigation";
import ActionDialog from "@/components/homework/ActionDialog";
import ClassOverview from "@/components/homework/ClassOverview";
import type { DialogSpec } from "@/lib/homework/dialog";
import HomeworkRunner from "@/components/homework/HomeworkRunner";
import LoginSheet from "@/components/homework/LoginSheet";
import PupilReportView from "@/components/homework/PupilReportView";
import ResultsGrid from "@/components/homework/ResultsGrid";
import { forPupil, markAttempt, type HomeworkQuestion } from "@/lib/homework/marking";
import { classOverview, homeworkResults, pupilReport, type Attempt, type Homework, type Pupil } from "@/lib/homework/summary";

/**
 * Development-only: the homework screens with a made-up class, so they can be
 * looked at without a database, a login or a model call. The figures come from
 * the same marking and summary code the real pages use.
 *
 *   /dev/homework?view=results | overview | pupil | slips | runner
 *
 * Not available in production builds.
 */
const PUPILS: Pupil[] = ["Amara K", "Ben T", "Chloe W", "Dawud H", "Eleni P", "Farah S", "George M", "Hana Y"].map((name, i) => ({
  id: `p${i + 1}`,
  name,
}));

const FRACTIONS: HomeworkQuestion[] = [
  { id: "f1", question: "What is 1/2 + 1/4?", answer: "3/4", skill: "Adding fractions" },
  { id: "f2", question: "Write 6/8 in its simplest form.", answer: "3/4", skill: "Equivalent fractions" },
  { id: "f3", question: "What is 2/5 + 1/5?", answer: "3/5", skill: "Adding fractions" },
  { id: "f4", question: "Which is bigger: 2/3 or 3/5?", answer: "2/3", skill: "Comparing fractions" },
  { id: "f5", question: "What is 3/4 as a decimal?", answer: "0.75", skill: "Fractions and decimals" },
  { id: "f6", question: "What is 5/6 − 1/3?", answer: "1/2", accept: ["3/6"], skill: "Subtracting fractions" },
  { id: "f7", question: "A ribbon is 3 metres long. How many centimetres is 1/4 of it?", answer: "75 cm", skill: "Fractions of amounts" },
  { id: "f8", question: "What is 1/3 of 240?", answer: "80", skill: "Fractions of amounts" },
];

const PLACE_VALUE: HomeworkQuestion[] = [
  { id: "v1", question: "Round 47,382 to the nearest thousand.", answer: "47,000", skill: "Rounding" },
  { id: "v2", question: "What is the value of the 6 in 362,514?", answer: "60,000", accept: ["sixty thousand"], skill: "Place value" },
  { id: "v3", question: "Write four hundred and six thousand and twelve in digits.", answer: "406,012", skill: "Place value" },
  { id: "v4", question: "What is 1,000 more than 59,430?", answer: "60,430", skill: "Counting in powers of ten" },
  { id: "v5", question: "Round 8,450 to the nearest hundred.", answer: "8,500", skill: "Rounding" },
];

const ANGLES: HomeworkQuestion[] = [
  { id: "a1", question: "How many degrees are in a right angle?", answer: "90", skill: "Types of angle" },
  { id: "a2", question: "What do the angles on a straight line add up to?", answer: "180", skill: "Angle facts" },
  { id: "a3", question: "An angle of 135 degrees is called what?", answer: "obtuse", skill: "Types of angle" },
  { id: "a4", question: "Two angles on a straight line. One is 65 degrees. What is the other?", answer: "115", skill: "Angle facts" },
];

const HOMEWORK: Homework[] = [
  { id: "h3", title: "Angles", topicName: "Angles", dueDate: "2026-12-11", createdAt: "2026-12-01T09:00:00Z", pupilIds: null, questions: ANGLES },
  { id: "h2", title: "Fractions: adding and comparing", topicName: "Fractions", dueDate: "2026-11-27", createdAt: "2026-11-20T09:00:00Z", pupilIds: null, questions: FRACTIONS },
  { id: "h1", title: "Rounding and place value", topicName: "Place value", dueDate: "2026-11-13", createdAt: "2026-11-06T09:00:00Z", pupilIds: null, questions: PLACE_VALUE },
];

/** What each pupil typed, first go then any second go. An empty list: not handed in. */
const TYPED: Record<string, Record<string, string[][]>> = {
  h1: {
    p1: [["47000", "60,000", "406,012", "60430", "8500"]],
    p2: [["47,000", "6000", "406012", "60,430", "8,400"], ["47,000", "60,000", "406012", "60,430", "8,500"]],
    p3: [["47,000", "sixty thousand", "406,012", "60,430", "8,500"]],
    p4: [["48,000", "600", "46,012", "59,431", "8,400"]],
    p5: [["47,000", "60,000", "406,012", "60,430", "8,500"]],
    p6: [["47,000", "60,000", "4,612", "60,430", "8,500"]],
    p7: [["47,400", "60,000", "406,012", "69,430", "8,500"]],
    p8: [["47,000", "60,000", "406,012", "60,430", "8,450"]],
  },
  h2: {
    p1: [["3/4", "3/4", "3/5", "2/3", "0.75", "1/2", "75cm", "80"]],
    p2: [["2/6", "3/4", "3/10", "3/5", "0.34", "4/3", "75", "80"]],
    p3: [["3/4", "3/4", "3/5", "2/3", "0.75", "3/6", "75 centimetres", "80"]],
    p4: [["2/6", "6/8", "3/10", "3/5", "3.4", "4/3", "", "8"], ["3/4", "3/4", "3/5", "3/5", "0.75", "4/3", "75 cm", "80"]],
    p5: [["3/4", "3/4", "3/5", "2/3", "0.75", "1/2", "0.75 m", "80"]],
    p6: [["3/4", "3/4", "3/10", "2/3", "0.75", "4/3", "75 cm", "80"]],
    p8: [["3/4", "3/4", "3/5", "3/5", "0.75", "1/2", "75 cm", "80"]],
  },
  h3: {
    p1: [["90", "180", "obtuse", "115"]],
    p3: [["90", "180", "Obtuse", "115"]],
    p5: [["90", "360", "obtuse", "115"]],
  },
};

const LATE = new Set(["h1:p7", "h2:p6"]);

function buildAttempts(): Attempt[] {
  const out: Attempt[] = [];
  for (const hw of HOMEWORK) {
    for (const [pupilId, goes] of Object.entries(TYPED[hw.id] ?? {})) {
      goes.forEach((typed, go) => {
        const marked = markAttempt(hw.questions, hw.questions.map((q, i) => ({ id: q.id, response: typed[i] ?? "" })));
        const due = new Date(`${hw.dueDate}T16:00:00Z`).getTime();
        const when = due + (LATE.has(`${hw.id}:${pupilId}`) ? 2 : -2) * 86_400_000 + go * 3_600_000;
        out.push({
          id: `${hw.id}-${pupilId}-${go + 1}`,
          homeworkId: hw.id,
          pupilId,
          attemptNo: go + 1,
          answers: marked.answers,
          score: marked.score,
          total: marked.total,
          submittedAt: new Date(when).toISOString(),
        });
      });
    }
  }
  return out;
}

const VIEWS = ["results", "overview", "pupil", "slips", "runner", "dialogs"] as const;

/** Stands in for the server on this page: answers after a pause, as the live site does. */
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
type View = (typeof VIEWS)[number];

export default function HomeworkDevPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const [view, setView] = useState<View>("results");
  useEffect(() => {
    // Read after the page is up, so the first paint matches what the server sent.
    const asked = new URLSearchParams(window.location.search).get("view") as View | null;
    if (asked && VIEWS.includes(asked)) queueMicrotask(() => setView(asked));
  }, []);
  const [attempts, setAttempts] = useState<Attempt[]>(buildAttempts);
  const [dialog, setDialog] = useState<DialogSpec | null>(null);
  const [className, setClassName] = useState("5 Falcons");
  const [lastAction, setLastAction] = useState("");
  const fractions = HOMEWORK[1];
  const results = useMemo(() => homeworkResults(fractions, PUPILS, attempts), [fractions, attempts]);
  const overview = useMemo(() => classOverview(HOMEWORK, PUPILS, attempts), [attempts]);
  const report = useMemo(() => pupilReport(PUPILS[3], HOMEWORK, attempts), [attempts]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="print-hide flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-4 py-3">
        <span className="mr-2 text-sm font-bold">Homework screens, sample class</span>
        {VIEWS.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${view === v ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"}`}
          >
            {v}
          </button>
        ))}
      </div>

      <main className={`mx-auto px-4 py-7 sm:px-6 ${view === "pupil" || view === "runner" ? "max-w-4xl" : "max-w-6xl"}`}>
        {view === "results" && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{fractions.title}</h1>
              <p className="mt-1 text-sm text-slate-600">5 Falcons · Fractions · due Friday 27 November</p>
            </div>
            <ResultsGrid
              results={results}
              pupilHref={() => "#"}
              onOverride={async (row, questionId, correct) => {
                await pause(900);
                setAttempts((list) =>
                  list.map((a) => {
                    if (a.id !== row.firstAttemptId) return a;
                    const answers = a.answers.map((x) => (x.id === questionId ? { ...x, correct, overridden: true } : x));
                    return { ...a, answers, score: answers.filter((x) => x.correct).length };
                  }),
                );
              }}
            />
          </div>
        )}

        {view === "overview" && (
          <div className="space-y-5">
            <h1 className="text-2xl font-bold tracking-tight">5 Falcons</h1>
            <ClassOverview homework={HOMEWORK} rows={overview} pupilHref={() => "#"} homeworkHref={() => "#"} />
          </div>
        )}

        {view === "pupil" && (
          <PupilReportView
            report={report}
            className="5 Falcons"
            practice={[
              { skill_key: "Fractions — Equivalent fractions", attempts: 9, correct: 5, mastered_at: null, last_seen: "2026-11-25T10:00:00Z" },
              { skill_key: "Place value — Rounding", attempts: 12, correct: 10, mastered_at: "2026-11-10T10:00:00Z", last_seen: "2026-11-10T10:00:00Z" },
            ]}
            homeworkHref={() => "#"}
          />
        )}

        {view === "slips" && (
          <LoginSheet
            className="5 Falcons"
            joinCode="K7MQ4P"
            pupils={PUPILS.map((p, i) => ({ ...p, passcode: ["blue-fox-27", "red-owl-53", "green-bee-41", "gold-cat-88", "pink-yak-19", "grey-elk-64", "teal-ant-35", "lime-hen-72"][i] }))}
            onClose={() => setView("results")}
          />
        )}

        {view === "dialogs" && (
          <div className="space-y-4">
            <h1 className="text-2xl font-bold tracking-tight">{className}</h1>
            <p className="text-sm text-slate-600">The boxes teachers see before a change. Each one waits a moment, as the live site does.</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setDialog({
                    title: "Rename class",
                    body: <p>Pupils see the new name when they sign in. The class code stays the same.</p>,
                    input: { label: "Class name", initial: className, mustChange: true },
                    confirmLabel: "Rename",
                    onConfirm: async (name) => {
                      await pause(900);
                      setClassName(name);
                      setLastAction(`Renamed to ${name}`);
                      return null;
                    },
                  })
                }
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold"
              >
                Rename class
              </button>
              <button
                type="button"
                onClick={() =>
                  setDialog({
                    title: `Delete ${className}?`,
                    body: (
                      <>
                        <p>This deletes the class, its 8 pupils&apos; logins, all their homework answers and their stars.</p>
                        <p className="font-semibold text-rose-700">It cannot be undone.</p>
                      </>
                    ),
                    input: { label: `Type the class name, ${className}, to confirm`, placeholder: className, mustMatch: className },
                    confirmLabel: "Delete class",
                    busyLabel: "Deleting…",
                    danger: true,
                    onConfirm: async () => {
                      await pause(900);
                      setLastAction("Deleted");
                      return null;
                    },
                  })
                }
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold"
              >
                Delete class
              </button>
              <button
                type="button"
                onClick={() =>
                  setDialog({
                    title: "New passcodes for 5 Falcons?",
                    body: <p>All 8 pupils get a new passcode, and their old ones stop working.</p>,
                    confirmLabel: "Make new passcodes",
                    busyLabel: "Making passcodes…",
                    onConfirm: async () => {
                      await pause(900);
                      return "Could not make new passcodes.";
                    },
                  })
                }
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold"
              >
                New slips (fails)
              </button>
            </div>
            <p role="status" className="text-sm font-semibold text-emerald-700">
              {lastAction}
            </p>
            <ActionDialog spec={dialog} onClose={() => setDialog(null)} />
          </div>
        )}

        {view === "runner" && (
          <HomeworkRunner
            title={fractions.title}
            questions={forPupil(fractions.questions)}
            onSubmit={async (answers) => {
              const marked = markAttempt(fractions.questions, answers);
              const answerOf = new Map(fractions.questions.map((q) => [q.id, q.answer]));
              return {
                score: marked.score,
                total: marked.total,
                results: marked.answers.map((a) => ({ id: a.id, response: a.response, correct: a.correct, answer: answerOf.get(a.id) ?? "" })),
                canTryAgain: true,
              };
            }}
            onDone={() => setView("results")}
          />
        )}
      </main>
    </div>
  );
}

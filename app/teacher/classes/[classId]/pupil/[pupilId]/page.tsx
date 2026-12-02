"use client";

import { use, useEffect, useState } from "react";
import PupilReportView, { type LearnLine, type QuizLine, type StarLine } from "@/components/homework/PupilReportView";
import TeacherShell, { stateFor, type PageState } from "@/components/homework/TeacherShell";
import type { PupilReport } from "@/lib/homework/summary";

interface Data {
  class: { id: string; name: string };
  report: PupilReport;
  learn?: LearnLine[];
  stars?: StarLine[];
  quizzes?: QuizLine[];
  practice: Array<{ skill_key: string; attempts: number; correct: number; mastered_at: string | null; last_seen: string | null }>;
}

/** One pupil's report, for the teacher and for printing. */
export default function PupilPage({ params }: { params: Promise<{ classId: string; pupilId: string }> }) {
  const { classId, pupilId } = use(params);
  const [state, setState] = useState<PageState>("loading");
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    let live = true;
    fetch(`/api/classes?classId=${encodeURIComponent(classId)}&pupilId=${encodeURIComponent(pupilId)}`)
      .then(async (res) => ({ res, body: await res.json().catch(() => null) }))
      .then(({ res, body }) => {
        if (!live) return;
        const next = stateFor(res.status, body);
        if (next === "ready") setData(body);
        setState(next);
      })
      .catch(() => live && setState("missing"));
    return () => {
      live = false;
    };
  }, [classId, pupilId]);

  return (
    <TeacherShell title={data?.report.pupil.name ?? "Pupil"} back={{ href: `/teacher/classes/${classId}`, label: data?.class.name ?? "Class" }} state={state}>
      {data && (
        <PupilReportView
          report={data.report}
          className={data.class.name}
          practice={data.practice}
          learn={data.learn}
          stars={data.stars}
          quizzes={data.quizzes}
          homeworkHref={(id) => `/teacher/homework/${id}`}
        />
      )}
    </TeacherShell>
  );
}

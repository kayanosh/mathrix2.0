"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, NotebookPen } from "lucide-react";
import ProgressRing from "@/components/alevel/ProgressRing";
import { loadALevelProgress, shareRight, type ALevelProgress } from "@/lib/alevel/progress";
import { ALEVEL_GRADES, GRADE_BLURB, GRADE_TOPICS } from "@/lib/alevel/grades";
import type { ALevelTopic } from "@/lib/alevel/syllabus";

const GRADE_COLOUR: Record<string, string> = {
  E: "bg-slate-100 text-slate-700",
  D: "bg-sky-100 text-sky-700",
  C: "bg-emerald-100 text-emerald-700",
  B: "bg-amber-100 text-amber-800",
  A: "bg-orange-100 text-orange-800",
  "A*": "bg-rose-100 text-rose-700",
};

/** The A-level topics grouped by grade, E to A*, each with the student's progress, a link to practise and a link to revise. */
export default function GradesList({ topics, questionIds }: { topics: ALevelTopic[]; questionIds: Record<string, string[]> }) {
  const [progress, setProgress] = useState<ALevelProgress>({ right: [], tried: [] });
  useEffect(() => {
    const first = setTimeout(() => setProgress(loadALevelProgress()), 0);
    return () => clearTimeout(first);
  }, []);
  const byId = new Map(topics.map((t) => [t.id, t]));

  return (
    <>
      <nav aria-label="Jump to a grade" className="mt-6 flex flex-wrap gap-1.5">
        {ALEVEL_GRADES.map((g) => (
          <a key={g} href={`#grade-${g === "A*" ? "a-star" : g.toLowerCase()}`} className={`rounded-full px-3 py-1.5 text-sm font-bold ${GRADE_COLOUR[g]} hover:opacity-80`}>
            {g}
          </a>
        ))}
      </nav>
      {ALEVEL_GRADES.map((g) => {
        const list = GRADE_TOPICS[g].map((id) => byId.get(id)).filter((t): t is ALevelTopic => !!t);
        const ids = list.flatMap((t) => questionIds[t.id] ?? []);
        return (
          <section key={g} id={`grade-${g === "A*" ? "a-star" : g.toLowerCase()}`} className="mt-6 scroll-mt-28 rounded-2xl border border-gray-200 overflow-hidden">
            <div className="flex items-center gap-3 bg-gray-50 px-4 py-3">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg font-extrabold ${GRADE_COLOUR[g]}`}>{g}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-gray-900">Grade {g}</span>
                <span className="block text-sm text-gray-600">{GRADE_BLURB[g]}</span>
              </span>
              <span className="hidden sm:flex items-center gap-2 text-xs text-gray-500">
                <ProgressRing value={shareRight(progress, ids)} /> {list.length} topics
              </span>
            </div>
            <ul>
              {list.map((t) => (
                <li key={t.id} className="flex items-center border-t border-gray-100">
                  <Link href={`/a-level/topics/${t.id}`} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 hover:bg-gray-50">
                    <ProgressRing value={shareRight(progress, questionIds[t.id] ?? [])} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-gray-900">{t.name}</span>
                      <span className="block text-xs text-gray-500">
                        Year {t.year} · {t.strand}
                      </span>
                    </span>
                    <ChevronRight size={16} className="text-gray-300" />
                  </Link>
                  <Link
                    href={`/a-level/revision/${t.id}`}
                    aria-label={`Revise ${t.name}`}
                    className="mr-3 inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                  >
                    <NotebookPen size={14} /> Revise
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

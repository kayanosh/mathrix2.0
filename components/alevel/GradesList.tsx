"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, NotebookPen } from "lucide-react";
import ProgressRing from "@/components/alevel/ProgressRing";
import { HASH_YEARS, YearBar, useShownYear } from "@/components/alevel/YearSections";
import { loadALevelProgress, shareRight, type ALevelProgress } from "@/lib/alevel/progress";
import { ALEVEL_GRADES, GRADE_BLURB, GRADE_COLOUR, GRADE_TOPICS } from "@/lib/alevel/grades";
import type { ALevelTopic } from "@/lib/alevel/syllabus";

/** The A-level topics grouped by grade, E to A*, each with the student's progress, a link to practise and a link to revise. */
export default function GradesList({ topics, questionIds }: { topics: ALevelTopic[]; questionIds: Record<string, string[]> }) {
  const [progress, setProgress] = useState<ALevelProgress>({ right: [], tried: [] });
  useEffect(() => {
    const first = setTimeout(() => setProgress(loadALevelProgress()), 0);
    return () => clearTimeout(first);
  }, []);
  // One year at a time: its own topics, at the grades they're at (Year 12 runs E to B, Year 13 B to A*).
  const year = useShownYear(HASH_YEARS.grades);
  const byId = new Map(topics.filter((t) => t.year === year).map((t) => [t.id, t]));
  const grades = ALEVEL_GRADES.filter((g) => GRADE_TOPICS[g].some((id) => byId.has(id)));

  return (
    <>
      <YearBar
        year={year}
        note={year === 12 ? "Year 12 topics run from grade E to grade B" : "Year 13 topics run from grade B to A*, on top of Year 12"}
      />
      <nav aria-label="Jump to a grade" className="mt-4 flex flex-wrap gap-1.5">
        {grades.map((g) => (
          <a key={g} href={`#grade-${g === "A*" ? "a-star" : g.toLowerCase()}`} className={`rounded-full px-3 py-1.5 text-sm font-bold ${GRADE_COLOUR[g]} hover:opacity-80`}>
            {g}
          </a>
        ))}
      </nav>
      {/* Two grades to a row on a wide screen, in order E, D / C, B / A, A*. */}
      <div className="mt-6 grid grid-cols-1 items-start gap-4 lg:grid-cols-2 [&>*]:min-w-0">
      {grades.map((g) => {
        const list = GRADE_TOPICS[g].map((id) => byId.get(id)).filter((t): t is ALevelTopic => !!t);
        const ids = list.flatMap((t) => questionIds[t.id] ?? []);
        return (
          <section key={g} id={`grade-${g === "A*" ? "a-star" : g.toLowerCase()}`} className="scroll-mt-28 rounded-2xl border border-gray-200 overflow-hidden">
            <div className="flex items-center gap-3 bg-gray-50 px-4 py-3">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg font-extrabold ${GRADE_COLOUR[g]}`}>{g}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-gray-900">Grade {g}</span>
                <span className="block text-sm text-gray-600">{year === 12 && g === "B" ? "The hardest of Year 12: hypothesis testing, and longer exam questions." : GRADE_BLURB[g]}</span>
              </span>
              <span className="hidden sm:flex items-center gap-2 text-xs text-gray-500">
                <ProgressRing value={shareRight(progress, ids)} /> {list.length} topics
              </span>
            </div>
            <ul>
              {list.map((t) => (
                <li key={t.id} className="flex items-center border-t border-gray-100">
                  <Link href={`/a-level/topics/${t.id}`} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-2.5 hover:bg-gray-50">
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
      </div>
    </>
  );
}

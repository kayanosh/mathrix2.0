"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import { YearBar, useShownYear } from "@/components/alevel/YearSections";
import { loadALevelProgress, type ALevelProgress } from "@/lib/alevel/progress";
import { ALEVEL_STRANDS, type ALevelStrand, type ALevelYear } from "@/lib/alevel/syllabus";

export interface ChallengeRow {
  id: string;
  topicId: string;
  topic: string;
  year: ALevelYear;
  strand: ALevelStrand;
  subtopic: string;
  marks: number;
  /** Other topics it joins in, by name. */
  also: string[];
}

/** Every Challenge question, one year at a time, by strand, with which have been tried and got right. */
export default function ChallengeList({ rows }: { rows: ChallengeRow[] }) {
  const [progress, setProgress] = useState<ALevelProgress>({ right: [], tried: [] });
  const year = useShownYear();
  useEffect(() => {
    const first = setTimeout(() => setProgress(loadALevelProgress()), 0);
    return () => clearTimeout(first);
  }, []);
  const inYear = rows.filter((r) => r.year === year);
  const right = inYear.filter((r) => progress.right.includes(r.id)).length;
  const tried = inYear.filter((r) => progress.right.includes(r.id) || progress.tried.includes(r.id)).length;
  return (
    <>
      <YearBar year={year} />
      <p className="mt-4 text-sm text-gray-600">
        <span className="font-semibold text-gray-900">
          {tried} of {inYear.length}
        </span>{" "}
        tried{right ? `, ${right} right` : ""}
      </p>
      {ALEVEL_STRANDS.map((strand) => {
        const list = inYear.filter((r) => r.strand === strand);
        if (!list.length) return null;
        return (
          <section key={strand} className="mt-6">
            <h2 className="text-lg font-bold text-gray-900">{strand}</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {list.map((r) => {
                const got = progress.right.includes(r.id);
                const seen = got || progress.tried.includes(r.id);
                return (
                  <li key={r.id}>
                    <Link href={`/a-level/topics/${r.topicId}?set=challenge#q-${r.id}`} className="flex h-full items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 hover:border-indigo-300 hover:shadow-sm">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${got ? "bg-green-600 text-white" : seen ? "bg-amber-100 text-amber-900" : "bg-gray-100 text-gray-500"}`}
                        title={got ? "Right" : seen ? "Tried" : "Not tried"}
                      >
                        {got ? <Check size={14} /> : r.marks}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-gray-900">{r.topic}</span>
                        <span className="block text-xs text-gray-500">
                          {r.marks} marks · {r.also.length ? `with ${r.also.join(" and ")}` : r.subtopic}
                        </span>
                      </span>
                      <ChevronRight size={16} className="shrink-0 text-gray-300" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}

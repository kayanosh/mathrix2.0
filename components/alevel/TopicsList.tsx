"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { loadALevelProgress, shareRight, type ALevelProgress } from "@/lib/alevel/progress";
import ProgressRing from "@/components/alevel/ProgressRing";
import { YearBar, useShownYear } from "@/components/alevel/YearSections";
import { ALEVEL_STRANDS, ALEVEL_YEARS, type ALevelTopic } from "@/lib/alevel/syllabus";

/** Every A-level topic, by year and strand, with how much of each the student has got right. */
export default function TopicsList({ topics, questionIds }: { topics: ALevelTopic[]; questionIds: Record<string, string[]> }) {
  const [progress, setProgress] = useState<ALevelProgress>({ right: [], tried: [] });
  const [search, setSearch] = useState("");
  const year = useShownYear();
  useEffect(() => {
    const first = setTimeout(() => setProgress(loadALevelProgress()), 0);
    return () => clearTimeout(first);
  }, []);

  const term = search.trim().toLowerCase();
  const shown = useMemo(
    () => topics.filter((t) => !term || `${t.name} ${t.subtopics.join(" ")}`.toLowerCase().includes(term)),
    [topics, term],
  );

  /** One strand's topics as a card. */
  const strandCard = (strand: string, list: ALevelTopic[]) => (
    <div key={strand} className="rounded-2xl border border-gray-200 overflow-hidden">
      <h3 className="flex items-baseline justify-between bg-gray-50 px-4 py-2.5 text-sm font-semibold text-gray-700">
        {strand} <span className="text-xs font-normal text-gray-400">{list.length} topics</span>
      </h3>
      <ul>
        {list.map((t) => {
          const ids = questionIds[t.id] ?? [];
          return (
            <li key={t.id} className="border-t border-gray-100">
              <Link href={`/a-level/topics/${t.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50">
                <ProgressRing value={shareRight(progress, ids)} />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-gray-900">{t.name}</span>
                  <span className="block text-xs text-gray-500 truncate">{t.summary}</span>
                </span>
                <span className="text-xs text-gray-400 whitespace-nowrap">{ids.length ? `${ids.length} questions` : "Coming soon"}</span>
                <ChevronRight size={16} className="text-gray-300" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <>
      <label className="flex w-full items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 focus-within:border-indigo-400 lg:absolute lg:right-0 lg:top-0 lg:w-80">
        <Search size={16} className="text-gray-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search topics" aria-label="Search topics" className="flex-1 text-sm outline-none" />
      </label>
      {/* The student's own year; a search looks through both. */}
      {!term && <YearBar year={year} />}
      {shown.length === 0 && <p className="mt-6 text-gray-500">No topic matches &ldquo;{search}&rdquo;.</p>}
      {ALEVEL_YEARS.filter((y) => term || y === year).map((year) => {
        const inYear = shown.filter((t) => t.year === year);
        if (inYear.length === 0) return null;
        const byStrand = ALEVEL_STRANDS.map((strand) => [strand, inYear.filter((t) => t.strand === strand)] as const).filter(([, list]) => list.length);
        // Pure on the left; Statistics and Mechanics stacked on the right. One column on a phone.
        const [first, ...rest] = byStrand;
        return (
          <section key={year} className="mt-6 scroll-mt-28">
            <h2 className="text-xl font-bold text-gray-900">
              Year {year} <span className="text-sm font-medium text-gray-500">{year === 12 ? "· AS content" : "· the rest of the A level"}</span>
            </h2>
            <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-2 [&>*]:min-w-0">
              {first && strandCard(first[0], first[1])}
              {rest.length > 0 && <div className="space-y-4">{rest.map(([strand, list]) => strandCard(strand, list))}</div>}
            </div>
          </section>
        );
      })}
    </>
  );
}

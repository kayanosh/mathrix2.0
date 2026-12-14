"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { loadALevelProgress, shareRight, type ALevelProgress } from "@/lib/alevel/progress";
import { ALEVEL_STRANDS, ALEVEL_YEARS, type ALevelTopic } from "@/lib/alevel/syllabus";

function Ring({ value }: { value: number }) {
  const r = 9;
  const c = 2 * Math.PI * r;
  return (
    <svg width={22} height={22} viewBox="0 0 22 22" aria-hidden className="shrink-0">
      <circle cx={11} cy={11} r={r} fill="none" stroke="#e5e7eb" strokeWidth={2.5} />
      <circle
        cx={11}
        cy={11}
        r={r}
        fill="none"
        stroke={value >= 0.999 ? "#16a34a" : "#4f46e5"}
        strokeWidth={2.5}
        strokeDasharray={`${c * value} ${c}`}
        transform="rotate(-90 11 11)"
      />
    </svg>
  );
}

/** Every A-level topic, by year and strand, with how much of each the student has got right. */
export default function TopicsList({ topics, questionIds }: { topics: ALevelTopic[]; questionIds: Record<string, string[]> }) {
  const [progress, setProgress] = useState<ALevelProgress>({ right: [], tried: [] });
  const [search, setSearch] = useState("");
  useEffect(() => {
    const first = setTimeout(() => setProgress(loadALevelProgress()), 0);
    return () => clearTimeout(first);
  }, []);

  const term = search.trim().toLowerCase();
  const shown = useMemo(
    () => topics.filter((t) => !term || `${t.name} ${t.subtopics.join(" ")}`.toLowerCase().includes(term)),
    [topics, term],
  );

  return (
    <>
      <label className="mt-6 flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 focus-within:border-indigo-400">
        <Search size={16} className="text-gray-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search topics" aria-label="Search topics" className="flex-1 text-sm outline-none" />
      </label>
      {shown.length === 0 && <p className="mt-6 text-gray-500">No topic matches &ldquo;{search}&rdquo;.</p>}
      {ALEVEL_YEARS.map((year) => {
        const inYear = shown.filter((t) => t.year === year);
        if (inYear.length === 0) return null;
        return (
          <section key={year} id={`year-${year}`} className="mt-8 scroll-mt-4">
            <h2 className="text-xl font-bold text-gray-900">
              Year {year} <span className="text-sm font-medium text-gray-500">{year === 12 ? "· AS content" : "· the rest of the A level"}</span>
            </h2>
            {ALEVEL_STRANDS.map((strand) => {
              const list = inYear.filter((t) => t.strand === strand);
              if (list.length === 0) return null;
              return (
                <div key={strand} className="mt-4 rounded-2xl border border-gray-200 overflow-hidden">
                  <h3 className="bg-gray-50 px-4 py-2.5 text-sm font-semibold text-gray-700">{strand}</h3>
                  <ul>
                    {list.map((t) => {
                      const ids = questionIds[t.id] ?? [];
                      return (
                        <li key={t.id} className="border-t border-gray-100">
                          <Link href={`/a-level/topics/${t.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50">
                            <Ring value={shareRight(progress, ids)} />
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
            })}
          </section>
        );
      })}
    </>
  );
}

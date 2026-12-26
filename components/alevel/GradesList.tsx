"use client";

/**
 * A year's topics by grade band (lib/alevel/bands.ts): pick a band, and see how
 * far each topic has got with that band's questions. Every topic is in every
 * band, as every topic has routine questions and demanding ones.
 */
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, NotebookPen } from "lucide-react";
import ProgressRing from "@/components/alevel/ProgressRing";
import { HASH_YEARS, YearBar, useShownYear } from "@/components/alevel/YearSections";
import { bandFromHash, bandHash, bandName, YEAR_BANDS, type BandId, type TopicLevels } from "@/lib/alevel/bands";
import { fetchALevelRecord, loadALevelProgress, type ALevelProgress } from "@/lib/alevel/progress";
import { alevelStanding, mergeProgress } from "@/lib/alevel/standing";
import { ALEVEL_STRANDS, type ALevelTopic } from "@/lib/alevel/syllabus";

export default function GradesList({ topics, levels }: { topics: ALevelTopic[]; levels: Record<string, TopicLevels> }) {
  const [progress, setProgress] = useState<ALevelProgress>({ right: [], tried: [] });
  const [picked, setPicked] = useState<BandId | null>(null);
  useEffect(() => {
    let cancelled = false;
    const readHash = () => setPicked(bandFromHash(window.location.hash.slice(1))?.band.id ?? null);
    const first = setTimeout(() => {
      setProgress(loadALevelProgress());
      readHash();
    }, 0);
    // Signed in: with what they've done on any device.
    void fetchALevelRecord().then((record) => {
      if (record && !cancelled) setProgress(mergeProgress(loadALevelProgress(), record.done));
    });
    window.addEventListener("hashchange", readHash);
    return () => {
      cancelled = true;
      clearTimeout(first);
      window.removeEventListener("hashchange", readHash);
    };
  }, []);

  const year = useShownYear(HASH_YEARS.grades);
  const s = useMemo(() => alevelStanding(year, new Map(), levels, progress), [year, levels, progress]);
  // The band picked, else the one being worked towards. A band the other year doesn't have falls back too.
  const bands = YEAR_BANDS[year];
  const shown = bands.find((b) => b.id === picked) ?? s.target ?? bands[bands.length - 1];
  const index = bands.indexOf(shown);
  const now = s.bands[index];

  return (
    <>
      <YearBar
        year={year}
        note={year === 12 ? "On the AS scale, which stops at A: there is no A* at AS" : "On the A-level scale. The A-level papers test Year 12 topics as well"}
      />
      <div role="group" aria-label="Pick a grade" className={`mt-4 grid grid-cols-2 gap-2 ${bands.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-4"}`}>
        {s.bands.map(({ band, topics: n, need, met }) => (
          <button
            key={band.id}
            type="button"
            aria-pressed={band.id === shown.id}
            onClick={() => {
              setPicked(band.id);
              window.history.replaceState(null, "", `#${bandHash(band, year)}`);
            }}
            className={`flex items-center gap-3 rounded-2xl border p-3 text-left ${band.id === shown.id ? "border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500" : "border-gray-200 hover:border-indigo-300"}`}
          >
            <span className={`flex h-10 min-w-[3rem] shrink-0 items-center justify-center rounded-xl px-2 text-base font-extrabold ${band.colour}`}>{band.name}</span>
            <span className="min-w-0">
              <span className="block text-sm font-bold leading-tight text-gray-900">{band.about}</span>
              <span className={`block text-xs ${met ? "font-semibold text-green-700" : "text-gray-500"}`}>{met ? `Met on ${n} topics` : `${n} of ${need} topics`}</span>
            </span>
          </button>
        ))}
      </div>

      <section aria-label={bandName(shown, year)} className="mt-4 rounded-2xl border border-gray-200 p-4 sm:p-5">
        <h2 className="text-lg font-bold text-gray-900">
          {bandName(shown, year)}: {shown.about.toLowerCase()}
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-gray-600">
          {shown.blurb} A topic meets it with {shown.need} different questions right at this level{index < bands.length - 1 ? " or above" : ""}; you&apos;re working at it when{" "}
          {now.need} of the {now.total} Year {year} topics do{index > 0 ? ", and the grades below are met" : ""}.
        </p>
        <div className="mt-4 grid items-start gap-3 md:grid-cols-3">
          {ALEVEL_STRANDS.map((strand) => (
            <div key={strand} className="min-w-0 rounded-xl bg-gray-50/70 p-3 ring-1 ring-gray-100">
              <h3 className="px-1 text-sm font-bold text-gray-900">{strand}</h3>
              <ul className="mt-1.5 space-y-0.5">
                {topics
                  .filter((t) => t.year === year && t.strand === strand)
                  .map((t) => {
                    const here = s.byTopic.get(t.id)![index];
                    return (
                      <li key={t.id} className="flex items-center">
                        <Link
                          href={`/a-level/topics/${t.id}?band=${shown.id}`}
                          className="flex min-h-[40px] min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1.5 hover:bg-white"
                          aria-label={`${t.name}: ${here.met ? "met" : `${here.right} of ${shown.need} right`}. Practise its ${bandName(shown, year)} questions`}
                        >
                          {here.met ? (
                            <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-green-600 text-white">
                              <Check size={13} />
                            </span>
                          ) : (
                            // Enough right but too many wrong is close, not done.
                            <ProgressRing value={Math.min(0.95, here.right / shown.need)} />
                          )}
                          <span className="min-w-0 flex-1 text-sm font-medium leading-tight text-gray-900">{t.name}</span>
                          <span className="text-xs text-gray-500">{here.met ? "Met" : `${here.right}/${shown.need}`}</span>
                        </Link>
                        <Link
                          href={`/a-level/revision/${t.id}`}
                          aria-label={`Revise ${t.name}`}
                          title="Revise"
                          className="ml-1 inline-flex h-10 w-9 shrink-0 items-center justify-center rounded-lg text-indigo-600 hover:bg-indigo-50"
                        >
                          <NotebookPen size={15} />
                        </Link>
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

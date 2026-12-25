"use client";

/**
 * One year at a time on a list of A-level topics (the topics and revision
 * pages): the student's own year (lib/alevel/my-year.ts), with a switch to the
 * other. A link to #year-13 opens on Year 13.
 */
import { useEffect, useState, type ReactNode } from "react";
import { YearSwitch, useMyYear } from "@/components/alevel/HubParts";
import { YEAR_EVENT, type SchoolYear } from "@/lib/alevel/my-year";

/**
 * The year to show: one named in the address (#year-13, or what `hashYear`
 * makes of another anchor, such as a board's mocks), else the saved one, else Year 12.
 */
export function useShownYear(hashYear?: (hash: string) => SchoolYear | null): SchoolYear {
  const { year: saved } = useMyYear();
  const [fromHash, setFromHash] = useState<SchoolYear | null>(null);
  useEffect(() => {
    const read = () => {
      const hash = window.location.hash;
      const m = /^#year-(12|13)$/.exec(hash);
      setFromHash(m ? (Number(m[1]) as SchoolYear) : hash.length > 1 && hashYear ? hashYear(hash.slice(1)) : null);
      // The anchor's part is drawn once the year is known: then go to it, as the browser would have.
      if (hash.length > 1 && !m) setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 120);
    };
    const first = setTimeout(read, 0);
    window.addEventListener("hashchange", read);
    return () => {
      clearTimeout(first);
      window.removeEventListener("hashchange", read);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // A choice made on the page (not the saved year loading) wins over the address it was opened with.
  useEffect(() => {
    const onChoice = () => setFromHash(null);
    window.addEventListener(YEAR_EVENT, onChoice);
    return () => window.removeEventListener(YEAR_EVENT, onChoice);
  }, []);
  return fromHash ?? saved ?? 12;
}

export function YearBar({ year, note }: { year: SchoolYear; note?: string }) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      <YearSwitch year={year} />
      <p className="text-sm text-gray-500">{note ?? (year === 12 ? "AS content: the first year of the A level" : "The rest of the A level, building on Year 12")}</p>
    </div>
  );
}

/** Anchors that belong to one year, for the pages that use them. */
export const HASH_YEARS = {
  /** A board's mocks (#aqa) are full A-level papers: Year 13. */
  mocks: (hash: string): SchoolYear | null => (hash === "edexcel-as" ? 12 : ["aqa", "edexcel", "ocr-a", "ocr-b-mei"].includes(hash) ? 13 : null),
  /** E, D and C are Year 12 grades (AS) and A* Year 13; B and A are on both years' scales. */
  grades: (hash: string): SchoolYear | null => (/^grade-(e|d|c)$/.test(hash) ? 12 : hash === "grade-a-star" ? 13 : null),
} as const;

export default function YearSections({
  sections,
  hashes,
  notes,
}: {
  sections: Array<{ year: SchoolYear; node: ReactNode }>;
  /** Which page's anchors to read (HASH_YEARS). */
  hashes?: keyof typeof HASH_YEARS;
  /** What each year's part of the page holds, beside the switch. */
  notes?: Partial<Record<SchoolYear, string>>;
}) {
  const year = useShownYear(hashes ? HASH_YEARS[hashes] : undefined);
  return (
    <>
      <YearBar year={year} note={notes?.[year]} />
      {sections.filter((s) => s.year === year).map((s) => (
        <div key={s.year}>{s.node}</div>
      ))}
    </>
  );
}

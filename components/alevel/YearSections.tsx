"use client";

/**
 * One year at a time on a list of A-level topics (the topics and revision
 * pages): the student's own year (lib/alevel/my-year.ts), with a switch to the
 * other. A link to #year-13 opens on Year 13.
 */
import { useEffect, useState, type ReactNode } from "react";
import { YearSwitch, useMyYear } from "@/components/alevel/HubParts";
import { YEAR_EVENT, type SchoolYear } from "@/lib/alevel/my-year";

/** The year to show: one named in the address (#year-13), else the saved one, else Year 12. */
export function useShownYear(): SchoolYear {
  const { year: saved } = useMyYear();
  const [fromHash, setFromHash] = useState<SchoolYear | null>(null);
  useEffect(() => {
    const read = () => {
      const m = /^#year-(12|13)$/.exec(window.location.hash);
      setFromHash(m ? (Number(m[1]) as SchoolYear) : null);
    };
    const first = setTimeout(read, 0);
    window.addEventListener("hashchange", read);
    return () => {
      clearTimeout(first);
      window.removeEventListener("hashchange", read);
    };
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

export default function YearSections({ sections }: { sections: Array<{ year: SchoolYear; node: ReactNode }> }) {
  const year = useShownYear();
  return (
    <>
      <YearBar year={year} />
      {sections.filter((s) => s.year === year).map((s) => (
        <div key={s.year}>{s.node}</div>
      ))}
    </>
  );
}

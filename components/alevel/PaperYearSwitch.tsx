"use client";

/**
 * The past papers page's year switch: Year 12 shows the AS papers (the Year 12
 * content), Year 13 the A-level papers. Choosing one keeps it for every
 * A-level page (lib/alevel/my-year.ts), like the switch on the hub.
 */
import Link from "next/link";
import { saveMyYear, type SchoolYear } from "@/lib/alevel/my-year";

export default function PaperYearSwitch({ year, hrefs, codes }: { year: SchoolYear; hrefs: Record<SchoolYear, string>; codes: Record<SchoolYear, string> }) {
  return (
    <nav aria-label="Your year" className="inline-flex rounded-xl bg-gray-100 p-1">
      {([12, 13] as const).map((y) => (
        <Link
          key={y}
          href={hrefs[y]}
          onClick={() => saveMyYear(y)}
          aria-current={y === year ? "page" : undefined}
          className={`rounded-lg px-3.5 py-1.5 text-sm font-bold ${y === year ? "bg-white text-indigo-700 shadow-sm" : "text-gray-600 hover:text-gray-900"}`}
        >
          Year {y} <span className="font-medium opacity-70">· {y === 12 ? "AS" : "A-level"} {codes[y]}</span>
        </Link>
      ))}
    </nav>
  );
}

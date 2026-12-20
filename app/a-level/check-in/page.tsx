import Link from "next/link";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import CheckIn from "@/components/alevel/CheckIn";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { checkInQuestions, type CheckInYear } from "@/lib/alevel/checkin";

export const metadata = { title: "Where am I? · A-level Maths · Mathrix" };

const ABOUT: Record<CheckInYear, string> = {
  12: "Starting A-level, or partway through Year 12? This covers the Year 12 (AS) basics.",
  13: "In Year 13, or revising the whole course? This covers the Year 13 topics: the Pure, Statistics and Mechanics that build on Year 12.",
};

/** A check-in on one year's basics that says where to start: Year 12 unless ?year=13. */
export default async function ALevelCheckInPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const year: CheckInYear = (await searchParams).year === "13" ? 13 : 12;
  const items = checkInQuestions(ALEVEL_QUESTIONS, year);
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <main className="max-w-2xl mx-auto px-4 py-8 sm:py-12">
        <p className="text-sm font-semibold text-indigo-600">A-level Maths</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-gray-900">Where am I?</h1>

        <nav aria-label="Which year" className="mt-4 inline-flex rounded-xl bg-gray-100 p-1">
          {([12, 13] as const).map((y) => (
            <Link
              key={y}
              href={y === 12 ? "/a-level/check-in" : "/a-level/check-in?year=13"}
              aria-current={y === year ? "page" : undefined}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${y === year ? "bg-white text-indigo-700 shadow-sm" : "text-gray-600 hover:text-gray-900"}`}
            >
              Year {y}
            </Link>
          ))}
        </nav>

        <p className="mt-4 mb-6 text-gray-600">
          {ABOUT[year]} {items.length} short questions, one from each topic. About 20 minutes. At the end you&apos;ll see which topics to start
          with. If you don&apos;t know one, say so: that&apos;s what this is for.
        </p>
        <CheckIn key={year} items={items} year={year} />
      </main>
    </div>
  );
}

import Link from "next/link";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import CheckIn, { type CheckInKind } from "@/components/alevel/CheckIn";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { FOCUSES, checkInQuestions, diagnosticQuestions, isFocus, readyQuestions, type CheckInYear, type Focus } from "@/lib/alevel/checkin";

export const metadata = { title: "Where am I? · A-level Maths · Mathrix" };

const ABOUT: Record<CheckInYear, string> = {
  12: "Starting A-level, or partway through Year 12? This covers the Year 12 (AS) basics.",
  13: "In Year 13, or revising the whole course? This covers the Year 13 topics: the Pure, Statistics and Mechanics that build on Year 12.",
};

const tab = (on: boolean) => `rounded-lg px-4 py-1.5 text-sm font-semibold ${on ? "bg-white text-indigo-700 shadow-sm" : "text-gray-600 hover:text-gray-900"}`;
const chip = (on: boolean) =>
  `rounded-full px-3 py-1 text-sm font-semibold ring-1 ${on ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-gray-600 ring-gray-200 hover:ring-indigo-300"}`;

/** A check-in that says where to start: a year's basics (?year=13), one strand of it (?focus=pure), or the GCSE work before it (?focus=gcse). */
export default async function ALevelCheckInPage({ searchParams }: { searchParams: Promise<{ year?: string; focus?: string }> }) {
  const { year: y, focus: f } = await searchParams;
  const year: CheckInYear = y === "13" ? 13 : 12;
  const ready = f === "gcse";
  const focus: Focus | null = isFocus(f) ? f : null;
  const kind: CheckInKind = ready ? "gcse" : focus ? "strand" : "year";
  const items = ready ? readyQuestions() : focus ? diagnosticQuestions(ALEVEL_QUESTIONS, focus, year) : checkInQuestions(ALEVEL_QUESTIONS, year);
  const href = (nextYear: CheckInYear, nextFocus: Focus | null) => {
    const params = new URLSearchParams({ ...(nextYear === 13 ? { year: "13" } : {}), ...(nextFocus ? { focus: nextFocus } : {}) }).toString();
    return `/a-level/check-in${params ? `?${params}` : ""}`;
  };
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <main className="max-w-2xl mx-auto px-4 py-8 sm:py-12">
        <p className="text-sm font-semibold text-indigo-600">A-level Maths</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-gray-900">{ready ? "Ready for A-level?" : focus ? `${FOCUSES[focus]} diagnostic` : "Where am I?"}</h1>

        <nav aria-label="Which check-in" className="mt-4 inline-flex rounded-xl bg-gray-100 p-1">
          <Link href="/a-level/check-in?focus=gcse" aria-current={ready ? "page" : undefined} className={tab(ready)}>
            Before Year 12
          </Link>
          {([12, 13] as const).map((n) => (
            <Link key={n} href={href(n, focus)} aria-current={!ready && n === year ? "page" : undefined} className={tab(!ready && n === year)}>
              Year {n}
            </Link>
          ))}
        </nav>

        {!ready && (
          <nav aria-label="Which part" className="mt-3 flex flex-wrap gap-1.5">
            <Link href={href(year, null)} aria-current={!focus ? "page" : undefined} className={chip(!focus)}>
              Everything
            </Link>
            {(Object.keys(FOCUSES) as Focus[]).map((k) => (
              <Link key={k} href={href(year, k)} aria-current={focus === k ? "page" : undefined} className={chip(focus === k)}>
                {FOCUSES[k]}
              </Link>
            ))}
          </nav>
        )}

        <p className="mt-4 mb-6 text-gray-600">
          {ready
            ? `${items.length} short questions on the GCSE Higher work A-level starts from. About 20 minutes. At the end you'll see which GCSE topics to go back over, and which A-level topics need them.`
            : focus
              ? `A closer look at Year ${year} ${FOCUSES[focus]}: ${items.length} questions at Practice level, across every topic. Have paper and a calculator ready. At the end you'll see which topics to work on.`
              : `${ABOUT[year]} ${items.length} short questions, one from each topic. About 20 minutes. At the end you'll see which topics to start with.`}{" "}
          If you don&apos;t know one, say so: that&apos;s what this is for.
        </p>
        <CheckIn key={`${year}-${f ?? ""}`} items={items} year={year} kind={kind} />
      </main>
    </div>
  );
}

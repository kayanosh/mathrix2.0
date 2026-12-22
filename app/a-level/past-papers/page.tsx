import Link from "next/link";
import { Download, ExternalLink, FileText, PenLine } from "lucide-react";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import MyBoardRedirect from "@/components/alevel/MyBoardRedirect";
import PaperYearSwitch from "@/components/alevel/PaperYearSwitch";
import { ALEVEL_PAPER_BOARDS, ALEVEL_PAPERS_CHECKED_ON, alevelPaperSeries, type ALevelPastPaper, type PaperLevel } from "@/lib/alevel/past-papers";
import { paperId, solutionsHref } from "@/lib/paper-solutions";
import { papersWithSolutions } from "@/lib/paper-solution-writing";

export const metadata = {
  title: "A-level Maths past papers · AQA, Edexcel, OCR A, OCR B (MEI) · Mathrix",
  description:
    "Every A-level and AS Maths past paper and mark scheme the boards have published, linked from their own websites, with worked answers checked against the mark scheme.",
};


/** A-level and AS past papers by board, linked from the boards' own sites. */
export default async function ALevelPastPapersPage({ searchParams }: { searchParams: Promise<{ board?: string; level?: string; year?: string }> }) {
  const params = await searchParams;
  const info = ALEVEL_PAPER_BOARDS.find((b) => b.slug === params.board) ?? ALEVEL_PAPER_BOARDS[0];
  // Year 12 is the AS papers (the Year 12 content), Year 13 the A-level papers. ?level=as is the older address for Year 12.
  const year = params.year === "12" || params.level === "as" ? 12 : 13;
  const level: PaperLevel = year === 12 ? "AS" : "A-level";
  const series = alevelPaperSeries(info.board, level);
  // Worked answers are offered where they have been written and checked. If
  // the database cannot be asked, every paper with a mark scheme offers them
  // (they are written on the spot if need be).
  const withSolutions = await papersWithSolutions(series.flatMap((s) => s.papers).filter((p) => p.markScheme));
  const hasAnswers = (p: ALevelPastPaper) => Boolean(p.markScheme) && (!withSolutions || withSolutions.has(paperId(p)));
  const href = (board: string, y: 12 | 13) => `/a-level/past-papers?board=${board}&year=${y}`;
  const checked = new Date(ALEVEL_PAPERS_CHECKED_ON).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <MyBoardRedirect shown={info.slug} shownYear={params.year || params.level ? undefined : year} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <p className="text-sm font-semibold text-indigo-600">A-level Maths</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-gray-900">Past papers</h1>
        <p className="mt-2 max-w-2xl text-gray-600">
          Every paper and mark scheme your board has published, straight from its own website. Sit one timed, then mark it with the mark
          scheme. Stuck on a question? Each paper&apos;s worked answers show the method step by step, checked against the mark scheme. For
          more practice, try a{" "}
          <Link href="/a-level/mocks" className="font-semibold text-indigo-700 hover:underline">
            mock paper
          </Link>
          .
        </p>

        <nav aria-label="Exam board" className="mt-6 flex flex-wrap gap-2">
          {ALEVEL_PAPER_BOARDS.map((b) => (
            <Link
              key={b.slug}
              href={href(b.slug, year)}
              aria-current={b.slug === info.slug ? "page" : undefined}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${b.slug === info.slug ? "bg-indigo-600 text-white" : "border border-gray-200 text-gray-700 hover:bg-gray-50"}`}
            >
              {b.board}
            </Link>
          ))}
        </nav>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <PaperYearSwitch year={year} hrefs={{ 12: href(info.slug, 12), 13: href(info.slug, 13) }} codes={{ 12: info.codes.AS, 13: info.codes["A-level"] }} />
          <p className="text-sm text-gray-500">
            {year === 12
              ? "AS papers: on the Year 12 content only, nothing from Year 13."
              : "A-level papers: on the whole course, Year 12 and Year 13, as in the real exams."}
          </p>
        </div>

        {series.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-gray-200 p-5">
            <p className="text-gray-700">{info.note ?? `${info.board} hasn't released these papers to the public.`}</p>
            <a
              href={info.indexUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <ExternalLink size={16} /> {info.indexLabel}
            </a>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 items-start gap-4 lg:grid-cols-2 [&>*]:min-w-0">
            {series.map((s) => (
              <section key={s.label} className="rounded-2xl border border-gray-200 px-4 py-3">
                <h2 className="font-semibold text-gray-900">{s.label}</h2>
                <ul className="divide-y divide-gray-100">
                  {s.papers.map((p) => (
                    <li key={p.paper} className="py-3">
                      <p className="text-sm font-medium text-gray-900">{p.name}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <a
                          href={p.questionPaper}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                        >
                          <Download size={12} /> Question paper
                        </a>
                        {p.markScheme ? (
                          <a
                            href={p.markScheme}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-200"
                          >
                            <FileText size={12} /> Mark scheme
                          </a>
                        ) : (
                          <span className="px-3 py-2 text-xs text-gray-400">No mark scheme published</span>
                        )}
                        {hasAnswers(p) && (
                          <Link
                            href={solutionsHref(p)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            <PenLine size={12} /> Worked answers
                          </Link>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

        <p className="mt-10 text-xs text-gray-500">
          The papers are the exam boards&apos; copyright and open on their websites. Links checked {checked}.{" "}
          {series.length > 0 && (
            <a href={info.indexUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-gray-700">
              {info.indexLabel}
            </a>
          )}
        </p>
      </main>
    </div>
  );
}

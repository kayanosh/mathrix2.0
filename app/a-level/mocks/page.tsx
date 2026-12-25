import Link from "next/link";
import { Clock, Printer } from "lucide-react";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import BoardFilter from "@/components/alevel/BoardFilter";
import YearSections from "@/components/alevel/YearSections";
import { BOARD_PAPERS } from "@/lib/alevel/syllabus";
import { BOARD_SLUGS, type BoardSlug } from "@/lib/alevel/boards";
import { EDEXCEL_AS_PAPERS, EDEXCEL_AS_SLUG, MOCK_VERSIONS } from "@/lib/alevel/exams";

export const metadata = { title: "A-level Maths mock papers · Mathrix" };

/** Every mock paper: each board's A-level papers in three versions, and the Year 12 mocks. */
/** A mock's versions: sit each online (timed and marked), or print it. */
function Versions({ base }: { base: string }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {MOCK_VERSIONS.map((v) => (
        <span key={v} className="inline-flex overflow-hidden rounded-lg border border-indigo-200">
          <Link href={`${base}/online?v=${v}`} className="inline-flex items-center gap-1 bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700">
            <Clock size={14} /> Mock {v}
          </Link>
          <Link href={`${base}?v=${v}`} aria-label={`Print mock ${v}`} title="Print it" className="inline-flex items-center px-2 text-indigo-700 hover:bg-indigo-50">
            <Printer size={14} />
          </Link>
        </span>
      ))}
    </div>
  );
}

export default function ALevelMocksPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <p className="text-sm font-semibold text-indigo-600">A-level Maths</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-gray-900">Mock papers</h1>
        <p className="mt-2 max-w-2xl text-gray-600">
          Timed papers in your board&apos;s format, built from Mathrix&apos;s checked questions. Sit one online, or print it and photograph
          your pages: Mr Mathrix marks it, method marks included, with a grade estimate on this year&apos;s grade boundaries and the topics
          to work on. Every paper comes in three versions, so you can sit it again with different questions. For each topic on its own, use
          the end-of-topic exam on its page.
        </p>

        <YearSections
          hashes="mocks"
          notes={{ 12: "The AS content only", 13: "The whole course, as in the real exams" }}
          sections={[
            {
              year: 12,
              node: (
              <section className="mt-6">
                <h2 className="text-lg font-semibold text-gray-900">Year 12 mocks</h2>
                <p className="mt-1 max-w-2xl text-sm text-gray-600">
                  On the Year 12 (AS) content only, nothing from Year 13: one Pure paper and one Statistics and Mechanics paper. Sit them for your
                  end-of-Year 12 exams, or for AS if your school enters you for it.
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {([
                    ["pure", "Pure Mathematics", "80 marks · 1 hour 30"],
                    ["applied", "Statistics and Mechanics", "80 marks · 1 hour 30"],
                  ] as const).map(([slug, name, meta]) => (
                    <div key={slug} className="rounded-2xl border border-gray-200 p-4">
                      <p className="font-semibold text-gray-900">{name}</p>
                      <p className="text-sm text-gray-500">{meta}</p>
                      <Versions base={`/a-level/mock/year-12/${slug}`} />
                    </div>
                  ))}
                </div>
                <h2 id={EDEXCEL_AS_SLUG} className="mt-8 scroll-mt-24 text-lg font-semibold text-gray-900">
                  Edexcel AS papers <span className="text-sm font-medium text-gray-500">8MA0</span>
                </h2>
                <p className="mt-1 max-w-2xl text-sm text-gray-600">The two papers Edexcel sets for AS Maths, with the same marks and time.</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {EDEXCEL_AS_PAPERS.map((p) => (
                    <div key={p.paper} className="rounded-2xl border border-gray-200 p-4">
                      <p className="font-semibold text-gray-900">
                        Paper {p.paper}: {p.name}
                      </p>
                      <p className="text-sm text-gray-500">
                        {p.marks} marks · {p.minutes === 120 ? "2 hours" : "1 hour 15"}
                      </p>
                      <Versions base={`/a-level/mock/${EDEXCEL_AS_SLUG}/${p.paper}`} />
                    </div>
                  ))}
                </div>
              </section>
              ),
            },
            {
              year: 13,
              node: (
              <>
              <BoardFilter
                intro="Full A-level papers in your board's format. Like the real exams, they cover the whole course: Year 12 and Year 13."
                sections={(Object.entries(BOARD_SLUGS) as Array<[BoardSlug, keyof typeof BOARD_PAPERS]>).map(([slug, board]) => ({
                  slug,
                  node: (
                    <section id={slug} className="mt-6 scroll-mt-24">
                      <h2 className="text-lg font-semibold text-gray-900">
                        {board} <span className="text-sm font-medium text-gray-500">{BOARD_PAPERS[board].code}</span>
                      </h2>
                      <div className="mt-3 grid gap-3 sm:grid-cols-3">
                        {BOARD_PAPERS[board].papers.map((p) => (
                          <div key={p.paper} className="rounded-2xl border border-gray-200 p-4">
                            <p className="font-semibold text-gray-900">{p.name.startsWith("Paper") ? p.name : `Paper ${p.paper}: ${p.name}`}</p>
                            <p className="text-sm text-gray-500">
                              {p.strands.join(" and ")} · {p.marks} marks · 2 hours
                            </p>
                            <Versions base={`/a-level/mock/${slug}/${p.paper}`} />
                          </div>
                        ))}
                      </div>
                    </section>
                  ),
                }))}
              />
                <p className="mt-10 text-xs text-gray-500">
                  Mock papers follow each board&apos;s paper structure and marks. OCR B (MEI) Paper 3&apos;s comprehension section isn&apos;t
                  reproduced: its mock is Pure only.
                </p>
              </>
              ),
            },
          ]}
        />
      </main>
    </div>
  );
}

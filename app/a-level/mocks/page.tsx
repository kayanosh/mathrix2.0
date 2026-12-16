import Link from "next/link";
import { FileText } from "lucide-react";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import { BOARD_PAPERS } from "@/lib/alevel/syllabus";
import { BOARD_SLUGS, MOCK_VERSIONS, type BoardSlug } from "@/lib/alevel/exams";

export const metadata = { title: "A-level Maths mock papers · Mathrix" };

/** Every mock paper: each board's A-level papers in three versions, and the Year 12 mocks. */
export default function ALevelMocksPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <p className="text-sm font-semibold text-indigo-600">A-level Maths</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-gray-900">Mock papers</h1>
        <p className="mt-2 max-w-2xl text-gray-600">
          Timed papers in your board&apos;s format, built from Mathrix&apos;s checked questions, each with an answer sheet. Every paper
          comes in three versions, so you can sit it again with different questions. For each topic on its own, use the end-of-topic exam
          on its page.
        </p>

        <section className="mt-8">
          <h2 className="text-lg font-semibold text-gray-900">Year 12 (AS content)</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {([
              ["pure", "Pure Mathematics", "80 marks · 1 hour 30"],
              ["applied", "Statistics and Mechanics", "80 marks · 1 hour 30"],
            ] as const).map(([slug, name, meta]) => (
              <div key={slug} className="rounded-2xl border border-gray-200 p-4">
                <p className="font-semibold text-gray-900">{name}</p>
                <p className="text-sm text-gray-500">{meta}</p>
                <div className="mt-3 flex gap-2">
                  {MOCK_VERSIONS.map((v) => (
                    <Link key={v} href={`/a-level/mock/year-12/${slug}?v=${v}`} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">
                      <FileText size={14} /> Version {v}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {(Object.entries(BOARD_SLUGS) as Array<[BoardSlug, keyof typeof BOARD_PAPERS]>).map(([slug, board]) => (
          <section key={slug} className="mt-10">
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
                  <div className="mt-3 flex flex-wrap gap-2">
                    {MOCK_VERSIONS.map((v) => (
                      <Link key={v} href={`/a-level/mock/${slug}/${p.paper}?v=${v}`} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">
                        <FileText size={14} /> {v}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
        <p className="mt-10 text-xs text-gray-500">
          Mock papers follow each board&apos;s paper structure and marks. OCR B (MEI) Paper 3&apos;s comprehension section isn&apos;t reproduced: its
          mock is Pure only.
        </p>
      </main>
    </div>
  );
}

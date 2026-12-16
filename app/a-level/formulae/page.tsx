import Link from "next/link";
import { BookOpen, ExternalLink } from "lucide-react";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import InlineMath from "@/components/InlineMath";
import { FORMULA_BOOKLETS, FORMULA_SECTIONS, type Formula } from "@/lib/alevel/formulae";

export const metadata = {
  title: "A-level Maths formulae: what to learn and what's given · Mathrix",
  description: "The A-level Maths formulae you must learn, and the ones given in the formula booklet, for AQA, Edexcel, OCR A and OCR B (MEI).",
};

function FormulaList({ items }: { items: Formula[] }) {
  if (items.length === 0) return <p className="text-sm text-gray-400">Nothing for this part.</p>;
  return (
    <ul className="space-y-3">
      {items.map((f, i) => (
        <li key={i}>
          {f.name && (
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              <InlineMath text={f.name} />
              {f.y13 && <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-gray-500">Year 13</span>}
            </p>
          )}
          <div className="mt-1 overflow-x-auto overflow-y-hidden py-1 text-gray-900">
            <InlineMath text={f.tex} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** What to learn, and what the formula booklet gives you. */
export default function ALevelFormulaePage() {
  const strands = ["Pure", "Mechanics", "Statistics"] as const;
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <p className="text-sm font-semibold text-indigo-600">A-level Maths</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-gray-900">Formulae</h1>
        <p className="mt-2 max-w-2xl text-gray-600">
          In every A-level Maths exam you get a formula booklet. Anything not in it, you need to know by heart. The left column is
          the list of formulae every board expects you to learn. The right column is what the booklet gives you, so learn how to
          use those instead. Formulae marked Year 13 aren&apos;t needed for AS.
        </p>

        {strands.map((strand) => (
          <section key={strand} className="mt-10">
            <h2 className="text-xl font-bold text-gray-900">{strand}</h2>
            <div className="mt-4 space-y-4">
              {FORMULA_SECTIONS.filter((s) => s.strand === strand).map((s) => (
                <div key={s.heading} className="rounded-2xl border border-gray-200 p-4 sm:p-5">
                  <h3 className="font-semibold text-gray-900">{s.heading}</h3>
                  <div className="mt-3 grid gap-6 md:grid-cols-2">
                    <div>
                      <p className="mb-2 text-sm font-semibold text-indigo-700">Learn these</p>
                      <FormulaList items={s.learn} />
                    </div>
                    <div className="md:border-l md:border-gray-100 md:pl-6">
                      <p className="mb-2 text-sm font-semibold text-emerald-700">Given in the booklet</p>
                      <FormulaList items={s.given} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}

        <section className="mt-10 rounded-2xl bg-gray-50 p-5">
          <h2 className="flex items-center gap-2 font-semibold text-gray-900">
            <BookOpen size={18} /> Your board&apos;s booklet
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            The &ldquo;learn these&rdquo; list is the Department for Education&apos;s, and every board uses it. Booklets differ a little in what else they
            include, so practise with your own board&apos;s and treat it as the final word.
          </p>
          <ul className="mt-3 space-y-2">
            {FORMULA_BOOKLETS.map((b) => (
              <li key={b.board}>
                <a href={b.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:underline">
                  <ExternalLink size={14} /> {b.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
        <p className="mt-6 text-sm text-gray-600">
          Stuck using one?{" "}
          <Link href="/a-level/topics" className="font-semibold text-indigo-700 hover:underline">
            Every topic
          </Link>{" "}
          has questions that use it, and Mr Mathrix can explain any of them.
        </p>
      </main>
    </div>
  );
}

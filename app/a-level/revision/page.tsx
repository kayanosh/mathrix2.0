import Link from "next/link";
import { ChevronRight, NotebookPen } from "lucide-react";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import { ALEVEL_STRANDS, ALEVEL_TOPICS, ALEVEL_YEARS } from "@/lib/alevel/syllabus";
import { gradeOfTopic } from "@/lib/alevel/grades";
import { revisionExamples } from "@/lib/alevel/revision";

export const metadata = {
  title: "A-level Maths revision · Mathrix",
  description: "Revision for every A-level Maths topic: the key ideas, pictures that explain them, and five worked examples with full working.",
};

/** Every topic's revision page, by year and strand. */
export default function ALevelRevisionPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <main className="max-w-3xl mx-auto px-4 py-8 sm:py-12">
        <p className="text-sm font-semibold text-indigo-600">A-level Maths</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-gray-900">Revision</h1>
        <p className="mt-2 text-gray-600 max-w-2xl">
          For every topic: the key ideas, pictures that explain them, the mistakes to avoid, and five worked examples from warm-up to
          exam-style, with every step of the working. Use them as a model for setting out your own answers.
        </p>
        {ALEVEL_YEARS.map((year) => (
          <section key={year} className="mt-8">
            <h2 className="text-xl font-bold text-gray-900">
              Year {year} <span className="text-sm font-medium text-gray-500">{year === 12 ? "· AS content" : "· the rest of the A level"}</span>
            </h2>
            {ALEVEL_STRANDS.map((strand) => {
              const list = ALEVEL_TOPICS.filter((t) => t.year === year && t.strand === strand);
              if (list.length === 0) return null;
              return (
                <div key={strand} className="mt-4 rounded-2xl border border-gray-200 overflow-hidden">
                  <h3 className="bg-gray-50 px-4 py-2.5 text-sm font-semibold text-gray-700">{strand}</h3>
                  <ul>
                    {list.map((t) => (
                      <li key={t.id} className="border-t border-gray-100">
                        <Link href={`/a-level/revision/${t.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50">
                          <NotebookPen size={18} className="shrink-0 text-indigo-500" />
                          <span className="min-w-0 flex-1">
                            <span className="block font-medium text-gray-900">{t.name}</span>
                            <span className="block text-xs text-gray-500 truncate">{t.summary}</span>
                          </span>
                          <span className="hidden sm:inline text-xs text-gray-400 whitespace-nowrap">
                            {revisionExamples(t.id).length} worked examples · grade {gradeOfTopic(t.id)}
                          </span>
                          <ChevronRight size={16} className="text-gray-300" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </section>
        ))}
      </main>
    </div>
  );
}

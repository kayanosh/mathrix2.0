import Link from "next/link";
import { ChevronRight, NotebookPen } from "lucide-react";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import YearSections from "@/components/alevel/YearSections";
import { LessonStatusBadge, LessonsSummary } from "@/components/alevel/LessonCheck";
import { ALEVEL_STRANDS, ALEVEL_TOPICS, ALEVEL_YEARS } from "@/lib/alevel/syllabus";
import { gradeOfTopic } from "@/lib/alevel/grades";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { lessonCheck } from "@/lib/alevel/lesson-check";
import { revisionSections } from "@/lib/alevel/revision";

export const metadata = {
  title: "A-level Maths revision · Mathrix",
  description: "Revision for every A-level Maths topic: a lesson for every subtopic, with key points, what to watch out for, and worked examples with full working.",
};

/** The questions that finish each topic's lesson. */
const checkIds = (topicId: string) =>
  lessonCheck(ALEVEL_QUESTIONS, topicId, new Set(revisionSections(topicId).flatMap((s) => s.examples.map((e) => e.question.id)))).map((q) => q.id);

/** Every topic's revision page, by year and strand. */
export default function ALevelRevisionPage() {
  const checks = Object.fromEntries(ALEVEL_TOPICS.map((t) => [t.id, checkIds(t.id)]));
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <p className="text-sm font-semibold text-indigo-600">A-level Maths</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-gray-900">Revision</h1>
        <p className="mt-2 text-gray-600 max-w-2xl">
          For every topic: an overview, then a lesson for each subtopic with its key points, what to watch out for, a worked example
          with every step, one to try yourself, and a quick check at the end. Use the working as a model for setting out your own answers.
        </p>
        <YearSections
          sections={ALEVEL_YEARS.map((year) => {
          // Pure on the left; Statistics and Mechanics stacked on the right. One column on a phone.
          const [first, ...rest] = ALEVEL_STRANDS.map((strand) => [strand, ALEVEL_TOPICS.filter((t) => t.year === year && t.strand === strand)] as const).filter(
            ([, list]) => list.length,
          );
          const card = ([strand, list]: readonly [string, typeof ALEVEL_TOPICS]) => (
            <div key={strand} className="rounded-2xl border border-gray-200 overflow-hidden">
              <h3 className="flex items-baseline justify-between bg-gray-50 px-4 py-2.5 text-sm font-semibold text-gray-700">
                {strand} <span className="text-xs font-normal text-gray-400">{list.length} topics</span>
              </h3>
              <ul>
                {list.map((t) => (
                  <li key={t.id} className="border-t border-gray-100">
                    <Link href={`/a-level/revision/${t.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50">
                      <NotebookPen size={18} className="shrink-0 text-indigo-500" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-gray-900">{t.name}</span>
                        <span className="block text-xs text-gray-500 truncate">{t.summary}</span>
                      </span>
                      <span className="hidden sm:inline text-xs text-gray-400 whitespace-nowrap">
                        {t.subtopics.length} lessons · {revisionSections(t.id).reduce((n, x) => n + x.examples.length, 0)} examples · {t.year === 12 ? "AS " : ""}grade {gradeOfTopic(t.id)}
                      </span>
                      <LessonStatusBadge topicId={t.id} checkIds={checks[t.id]} />
                      <ChevronRight size={16} className="text-gray-300" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
          return {
            year,
            node: (
            <section className="mt-6">
              <h2 className="text-xl font-bold text-gray-900">
                Year {year} <span className="text-sm font-medium text-gray-500">{year === 12 ? "· AS content" : "· the rest of the A level"}</span>
              </h2>
              <LessonsSummary lessons={ALEVEL_TOPICS.filter((t) => t.year === year).map((t) => ({ topicId: t.id, checkIds: checks[t.id] }))} />
              <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-2 [&>*]:min-w-0">
                {first && card(first)}
                {rest.length > 0 && <div className="space-y-4">{rest.map(card)}</div>}
              </div>
            </section>
            ),
          };
        })}
        />
      </main>
    </div>
  );
}

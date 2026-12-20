import Link from "next/link";
import { BookOpen, ClipboardCheck, FileText, GraduationCap, MessageCircle, NotebookPen, RotateCcw, Sigma, Target } from "lucide-react";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import ALevelProgressPanel from "@/components/alevel/ALevelProgressPanel";
import { ALEVEL_BOARDS, ALEVEL_STRANDS, ALEVEL_TOPICS, ALEVEL_YEARS, BOARD_PAPERS } from "@/lib/alevel/syllabus";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { ALEVEL_PAST_PAPERS } from "@/lib/alevel/past-papers";
import { revisionExamples } from "@/lib/alevel/revision";

export const metadata = {
  title: "A-level Maths · Mathrix",
  description:
    "A-level Maths for AQA, Edexcel and OCR: every topic with revision notes, worked examples, marked practice questions, mock papers and past papers.",
};

const PARTS = [
  { href: "/a-level/topics", icon: BookOpen, title: "Topics", body: "Warm-up, practice and exam-style questions for every topic, marked as you go." },
  { href: "/a-level/revision", icon: NotebookPen, title: "Revision", body: "Key ideas, pictures and five fully worked examples for every topic." },
  { href: "/a-level/grades", icon: Target, title: "Topics by grade", body: "Work up from E to A*, one topic at a time." },
  { href: "/a-level/mocks", icon: ClipboardCheck, title: "Mocks and exams", body: "Timed mock papers in your board's format, and an exam for every topic." },
  { href: "/a-level/past-papers", icon: FileText, title: "Past papers", body: "Every board's real A-level and AS papers and mark schemes." },
  { href: "/a-level/formulae", icon: Sigma, title: "Formulae", body: "What to learn by heart, and what the formula booklet gives you." },
  { href: "/a-level/check-in", icon: GraduationCap, title: "Where am I?", body: "20 questions on the Year 12 or Year 13 basics that tell you where to start." },
  { href: "/a-level/mistakes", icon: RotateCcw, title: "Redo my mistakes", body: "Every question you got wrong, from practice, exams and the check-in, to try again." },
  { href: "/?level=A-Level", icon: MessageCircle, title: "Ask Mr Mathrix", body: "Type or photograph any A-level question for a step-by-step answer." },
];

/** The A-level Maths course in one place, like the GCSE hub (app/gcse/page.tsx). */
export default function ALevelHub() {
  const examples = ALEVEL_TOPICS.reduce((n, t) => n + revisionExamples(t.id).length, 0);
  const stats = [
    { value: ALEVEL_TOPICS.length, label: "topics" },
    { value: ALEVEL_QUESTIONS.length, label: "marked questions" },
    { value: examples, label: "worked examples" },
    { value: ALEVEL_PAST_PAPERS.length, label: "past papers" },
  ];

  const questionIds: Record<string, string[]> = {};
  for (const q of ALEVEL_QUESTIONS) (questionIds[q.topic] ??= []).push(q.id);

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/70 via-white to-white text-gray-900">
      <ALevelHeader />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <div>
            <p className="text-sm font-semibold text-indigo-600">Years 12 and 13 · Pure, Statistics and Mechanics</p>
            <h1 className="mt-0.5 text-2xl sm:text-3xl font-extrabold text-gray-900">A-level Maths</h1>
          </div>
          <p className="text-sm text-gray-500">{ALEVEL_BOARDS.map((b) => `${b} ${BOARD_PAPERS[b].code}`).join(" · ")}</p>
        </div>

        <div className="mt-5">
          <ALevelProgressPanel questionIds={questionIds} />
        </div>

        <h2 className="mt-10 text-xl font-bold text-gray-900">Everything in the course</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PARTS.map(({ href, icon: Icon, title, body }) => (
            <Link key={href} href={href} className="group rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-sm">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100">
                <Icon size={20} />
              </span>
              <span className="mt-3 block font-bold text-gray-900">{title}</span>
              <span className="mt-1 block text-sm leading-relaxed text-gray-600">{body}</span>
            </Link>
          ))}
        </div>

        <section className="mt-12" aria-labelledby="course">
          <h2 id="course" className="text-xl font-bold text-gray-900">
            The course at a glance
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            {stats.map((s) => `${s.value} ${s.label}`).join(" · ")}. The content is the same for every board, and every answer has been checked.
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {ALEVEL_YEARS.map((year) => (
              <div key={year} className="rounded-2xl border border-gray-200 bg-white p-5">
                <h3 className="font-bold text-gray-900">
                  Year {year} <span className="text-sm font-medium text-gray-500">{year === 12 ? "· AS content" : "· the rest of the A level"}</span>
                </h3>
                {ALEVEL_STRANDS.map((strand) => {
                  const list = ALEVEL_TOPICS.filter((t) => t.year === year && t.strand === strand);
                  return (
                    <div key={strand} className="mt-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{strand}</p>
                      <ul className="mt-1.5 flex flex-wrap gap-1.5">
                        {list.map((t) => (
                          <li key={t.id}>
                            <Link
                              href={`/a-level/revision/${t.id}`}
                              className="inline-block rounded-full bg-gray-50 px-2.5 py-1 text-xs text-gray-700 ring-1 ring-gray-200 hover:bg-indigo-50 hover:text-indigo-700 hover:ring-indigo-200"
                            >
                              {t.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

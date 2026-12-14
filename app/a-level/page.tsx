import Link from "next/link";
import { ArrowRight, BookOpen, ClipboardCheck, FileText, GraduationCap, MessageCircle, Sigma } from "lucide-react";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import { ALEVEL_BOARDS, ALEVEL_TOPICS, BOARD_PAPERS } from "@/lib/alevel/syllabus";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";

export const metadata = {
  title: "A-level Maths · Mathrix",
  description: "A-level Maths for AQA, Edexcel and OCR: every topic with marked practice questions, worked solutions from Mr Mathrix, and printable worksheets.",
};

/**
 * The A-level Maths course in one place, like the GCSE hub (app/gcse/page.tsx).
 * A part still being built can be listed without an href: it shows as coming soon, not linked.
 */
export default function ALevelHub() {
  const written = new Set(ALEVEL_QUESTIONS.map((q) => q.topic)).size;
  const parts: Array<{ href?: string; icon: typeof BookOpen; title: string; body: string }> = [
    {
      href: "/a-level/topics",
      icon: BookOpen,
      title: "Topics",
      body: `All ${ALEVEL_TOPICS.length} topics in Year 12 and Year 13: warm-up, practice and exam-style questions, marked as you go.`,
    },
    { href: "/?level=A-Level", icon: MessageCircle, title: "Ask Mr Mathrix", body: "Type or photograph any A-level question for a step-by-step answer on the whiteboard." },
    { href: "/a-level/mocks", icon: ClipboardCheck, title: "Mock papers and exams", body: "Timed mock papers in your board's format, an end-of-topic exam for every topic, all with answers." },
    { href: "/a-level/check-in", icon: GraduationCap, title: "Where am I?", body: "20 questions on the Year 12 basics that tell you which topics to start with." },
    { href: "/a-level/past-papers", icon: FileText, title: "Past papers", body: "Every board's real A-level and AS papers and mark schemes, from the boards' own sites." },
    { href: "/a-level/formulae", icon: Sigma, title: "Formulae", body: "What you must learn by heart, and what the formula booklet gives you." },
  ];

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader />
      <main className="max-w-4xl mx-auto px-4 py-8 sm:py-12">
        <p className="text-sm font-semibold text-indigo-600">Years 12 and 13</p>
        <h1 className="mt-1 text-3xl sm:text-4xl font-bold text-gray-900">A-level Maths</h1>
        <p className="mt-3 max-w-2xl text-gray-600">
          Pure, Statistics and Mechanics, for {ALEVEL_BOARDS.map((b) => `${b} ${BOARD_PAPERS[b].code}`).join(", ")}. The A-level content is
          the same for every board, so every topic here fits your course.
        </p>
        <p className="mt-4">
          <Link href="/a-level/check-in" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
            New here? Find where to start <ArrowRight size={16} />
          </Link>
        </p>
        <p className="mt-3 text-sm text-gray-500">
          {written === ALEVEL_TOPICS.length
            ? `${ALEVEL_QUESTIONS.length} questions across all ${ALEVEL_TOPICS.length} topics, every answer checked.`
            : `${ALEVEL_QUESTIONS.length} questions written so far, across ${written} of ${ALEVEL_TOPICS.length} topics.`}
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {parts.map(({ href, icon: Icon, title, body }) => {
            const inner = (
              <>
                <Icon size={22} className={href ? "text-indigo-600" : "text-gray-400"} />
                <span className="min-w-0">
                  <span className={`block font-semibold ${href ? "text-gray-900" : "text-gray-500"}`}>{title}</span>
                  <span className="block text-sm text-gray-500">{body}</span>
                </span>
              </>
            );
            return href ? (
              <Link key={title} href={href} className="flex gap-3 rounded-2xl border border-gray-200 p-4 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors">
                {inner}
              </Link>
            ) : (
              <div key={title} className="flex gap-3 rounded-2xl border border-dashed border-gray-200 p-4" aria-disabled>
                {inner}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

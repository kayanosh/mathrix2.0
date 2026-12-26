import Link from "next/link";
import { BookOpen, ClipboardCheck, FileText, GraduationCap, MessageCircle, Mountain, NotebookPen, RotateCcw, Sigma, Target, Timer } from "lucide-react";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import ALevelProgressPanel from "@/components/alevel/ALevelProgressPanel";
import { ALEVEL_BOARDS, ALEVEL_TOPICS, BOARD_PAPERS } from "@/lib/alevel/syllabus";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { levelsByTopic } from "@/lib/alevel/question-levels";
import { ALEVEL_PAST_PAPERS } from "@/lib/alevel/past-papers";
import { revisionExampleCount } from "@/lib/alevel/revision";

export const metadata = {
  title: "A-level Maths · Mathrix",
  description:
    "A-level Maths for AQA, Edexcel and OCR: every topic with revision notes, worked examples, marked practice questions, mock papers and past papers.",
};

const PARTS = [
  { href: "/a-level/topics", icon: BookOpen, title: "Topics", body: "Warm-up, practice and exam-style questions for every topic, marked as you go." },
  { href: "/a-level/revision", icon: NotebookPen, title: "Revision", body: "A lesson for every subtopic: key points, watch-outs and fully worked examples." },
  { href: "/a-level/grades", icon: Target, title: "By grade", body: "Work up a grade at a time: every topic's questions, from E to A*." },
  { href: "/a-level/mocks", icon: ClipboardCheck, title: "Mocks", body: "Timed mock papers in your board's format, and an exam for every topic." },
  { href: "/a-level/past-papers", icon: FileText, title: "Past papers", body: "Every board's real A-level and AS papers and mark schemes." },
  { href: "/a-level/formulae", icon: Sigma, title: "Formulae", body: "What to learn by heart, and what the formula booklet gives you." },
  { href: "/a-level/check-in", icon: GraduationCap, title: "Check-in", body: "Find where to start: the GCSE work A-level needs, a year's basics, or Pure, Statistics or Mechanics on its own." },
  { href: "/a-level/challenge", icon: Mountain, title: "Challenge", body: "Unfamiliar problems that join topics up, for A and A*." },
  { href: "/a-level/exam-technique", icon: Timer, title: "Exam technique", body: "How the papers are marked, how to pace them, and a plan from first diagnostic to final mock." },
  { href: "/a-level/mistakes", icon: RotateCcw, title: "Mistakes", body: "Every question you got wrong, from practice, exams and the check-in, to try again." },
  { href: "/?level=A-Level", icon: MessageCircle, title: "Ask Mr Mathrix", body: "Type or photograph any A-level question for a step-by-step answer." },
];

/** The A-level Maths course in one place, like the GCSE hub (app/gcse/page.tsx). */
export default function ALevelHub() {
  const examples = revisionExampleCount();
  const stats = [
    { value: ALEVEL_TOPICS.length, label: "topics" },
    { value: ALEVEL_QUESTIONS.length, label: "marked questions" },
    { value: examples, label: "worked examples" },
    { value: ALEVEL_PAST_PAPERS.length, label: "past papers" },
  ];

  const questionIds: Record<string, string[]> = {};
  for (const q of ALEVEL_QUESTIONS) if (!q.examOnly && q.set !== "challenge") (questionIds[q.topic] ??= []).push(q.id);

  return (
    <div className="min-h-screen bg-gray-50/70 text-gray-900">
      <ALevelHeader />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <div>
            <p className="text-sm font-semibold text-indigo-600">Pure, Statistics and Mechanics</p>
            <h1 className="mt-0.5 text-2xl sm:text-3xl font-extrabold text-gray-900">A-level Maths</h1>
          </div>
          <p className="text-sm text-gray-500">{ALEVEL_BOARDS.map((b) => `${b} ${BOARD_PAPERS[b].code}`).join(" · ")}</p>
        </div>

        <div className="mt-4">
          <ALevelProgressPanel questionIds={questionIds} levels={levelsByTopic(ALEVEL_QUESTIONS)} />
        </div>

        <section className="mt-8" aria-labelledby="everything">
          <h2 id="everything" className="text-lg font-bold text-gray-900">
            Everything in the course
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {PARTS.map(({ href, icon: Icon, title, body }) => (
              <li key={href}>
                <Link
                  href={href}
                  title={body}
                  className="group flex h-full items-center gap-2.5 rounded-xl border border-gray-200 bg-white px-3 py-2.5 transition hover:border-indigo-300 hover:shadow-sm lg:py-3"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100">
                    <Icon size={17} />
                  </span>
                  <span className="text-sm font-semibold leading-tight text-gray-900">{title}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-gray-500">
            {stats.map((s) => `${s.value} ${s.label}`).join(" · ")}. The content is the same for every board, and every answer has been checked.
          </p>
        </section>
      </main>
    </div>
  );
}

import ALevelHeader from "@/components/alevel/ALevelHeader";
import GradesList from "@/components/alevel/GradesList";
import { ALEVEL_TOPICS } from "@/lib/alevel/syllabus";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { levelsByTopic } from "@/lib/alevel/question-levels";

export const metadata = {
  title: "A-level Maths topics by grade · Mathrix",
  description: "A-level Maths practice by grade: every topic's questions from E to A* (E to A at AS), and how far you have got with each.",
};

export default function ALevelGradesPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <p className="text-sm font-semibold text-indigo-600">A-level Maths</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-gray-900">Topics by grade</h1>
        <p className="mt-2 text-gray-600 max-w-2xl">
          Every topic has routine questions and demanding ones, so work up a grade at a time across all of them. Exam boards don&apos;t give
          topics or questions a grade: these are Mathrix&apos;s own guide to how demanding each question is. Your real grade comes from your
          marks across the papers.
        </p>
        <GradesList topics={ALEVEL_TOPICS} levels={levelsByTopic(ALEVEL_QUESTIONS)} />
      </main>
    </div>
  );
}

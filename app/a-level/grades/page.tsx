import ALevelHeader from "@/components/alevel/ALevelHeader";
import GradesList from "@/components/alevel/GradesList";
import { ALEVEL_TOPICS } from "@/lib/alevel/syllabus";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";

export const metadata = {
  title: "A-level Maths topics by grade · Mathrix",
  description: "Every A-level Maths topic by the grade it takes you to, E to A*, with practice questions and revision for each.",
};

export default function ALevelGradesPage() {
  const questionIds: Record<string, string[]> = {};
  for (const q of ALEVEL_QUESTIONS) if (!q.examOnly && q.set !== "challenge") (questionIds[q.topic] ??= []).push(q.id);
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <p className="text-sm font-semibold text-indigo-600">A-level Maths</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-gray-900">Topics by grade</h1>
        <p className="mt-2 text-gray-600 max-w-2xl">
          Work up a grade at a time. Each topic sits at the grade where you need it secure: aiming for a B? Get every topic up to B
          solid. Year 12 is graded on the AS scale, E to A, as AS is sat at the end of Year 12; Year 13 builds on it from B to A*. A
          guide to what to learn first: exam grades come from your marks across the papers.
        </p>
        <GradesList topics={ALEVEL_TOPICS} questionIds={questionIds} />
      </main>
    </div>
  );
}

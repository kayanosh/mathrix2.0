import ALevelHeader from "@/components/alevel/ALevelHeader";
import TopicsList from "@/components/alevel/TopicsList";
import { ALEVEL_TOPICS } from "@/lib/alevel/syllabus";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";

export const metadata = { title: "A-level Maths topics · Mathrix" };

export default function ALevelTopicsPage() {
  const questionIds: Record<string, string[]> = {};
  for (const q of ALEVEL_QUESTIONS) if (!q.examOnly && q.set !== "challenge") (questionIds[q.topic] ??= []).push(q.id);
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* The search sits beside the title on a wide screen. */}
        <div className="relative">
          <div className="lg:pr-96">
            <p className="text-sm font-semibold text-indigo-600">A-level Maths</p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-gray-900">Topics</h1>
            <p className="mt-2 mb-5 text-gray-600 max-w-2xl lg:mb-0">
              Every topic in the A-level Maths course, the same for AQA, Edexcel and OCR. Each has warm-up, practice and exam-style
              questions, marked as you go, with Mr Mathrix to show the working.
            </p>
          </div>
          <TopicsList topics={ALEVEL_TOPICS} questionIds={questionIds} />
        </div>
      </main>
    </div>
  );
}

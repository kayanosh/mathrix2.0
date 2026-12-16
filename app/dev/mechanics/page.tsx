import { notFound } from "next/navigation";
import ALevelDiagram from "@/components/alevel/ALevelDiagram";
import InlineMath from "@/components/InlineMath";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { alevelTopicById } from "@/lib/alevel/syllabus";

/**
 * Development-only page: every A-level Mechanics question with its drawing,
 * so the drawings can be checked by eye against the questions.
 * ?topic=<id> shows one topic. Not available in production builds.
 */
export default async function MechanicsDrawingsPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { topic } = await searchParams;
  const questions = ALEVEL_QUESTIONS.filter((q) => alevelTopicById(q.topic)?.strand === "Mechanics" && (!topic || q.topic === topic));
  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="text-xl font-bold">Mechanics drawings ({questions.filter((q) => q.diagram).length} of {questions.length} drawn)</h1>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {questions.map((q) => (
          <section key={q.id} id={q.id} className={`rounded-xl border p-3 text-sm ${q.diagram ? "border-gray-200" : "border-red-400 bg-red-50"}`}>
            <p className="font-mono text-xs font-bold text-gray-500">{q.id}</p>
            <p className="mt-1 text-gray-800">
              <InlineMath text={q.question} />
            </p>
            {q.diagram ? <ALevelDiagram diagram={q.diagram} /> : <p className="mt-2 font-bold text-red-700">No drawing</p>}
          </section>
        ))}
      </div>
    </main>
  );
}

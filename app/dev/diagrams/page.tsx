import fs from "node:fs";
import { notFound } from "next/navigation";
import InlineMath from "@/components/InlineMath";
import QuestionDiagram from "@/components/QuestionDiagram";
import type { SheetQuestion } from "@/lib/topic-sheets";

/**
 * Development-only page: the sample written by scripts/sample-diagram-questions.ts,
 * each question with its diagram, so the drawings can be checked by eye.
 * Not available in production builds.
 */
export default function DiagramSamplePage() {
  if (process.env.NODE_ENV === "production") notFound();
  const file = "scripts/output/diagram-sample.json";
  if (!fs.existsSync(file)) return <p className="p-8">Run scripts/sample-diagram-questions.ts first.</p>;
  const topics = JSON.parse(fs.readFileSync(file, "utf8")) as { name: string; sheet: { questions: SheetQuestion[] } }[];
  return (
    <main className="mx-auto max-w-3xl p-8">
      {topics.map((t) => (
        <section key={t.name} className="mb-10">
          <h2 className="mb-4 text-2xl font-bold">{t.name}</h2>
          {t.sheet.questions
            .filter((q) => q.diagram)
            .map((q, i) => (
              <div key={i} data-q className="mb-6 border-b pb-4">
                <p>
                  <InlineMath text={q.question} />
                </p>
                <QuestionDiagram diagram={q.diagram} question={q.question} />
                <p className="text-sm text-gray-500">
                  Answer: <InlineMath text={q.answer} />
                </p>
              </div>
            ))}
        </section>
      ))}
    </main>
  );
}

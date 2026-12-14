import { Suspense } from "react";
import { notFound } from "next/navigation";
import PrintWorksheet from "@/components/alevel/PrintWorksheet";
import { alevelTopicById } from "@/lib/alevel/syllabus";
import { questionsForTopic } from "@/lib/alevel/questions";

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }) {
  const topic = alevelTopicById((await params).topic);
  return { title: topic ? `${topic.name} worksheet · A-level Maths · Mathrix` : "A-level Maths · Mathrix" };
}

export default async function ALevelWorksheetPage({ params }: { params: Promise<{ topic: string }> }) {
  const topic = alevelTopicById((await params).topic);
  if (!topic) notFound();
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <Suspense fallback={null}>
        <PrintWorksheet topic={topic} questions={questionsForTopic(topic.id)} />
      </Suspense>
    </div>
  );
}

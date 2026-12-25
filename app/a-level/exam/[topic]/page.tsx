import { Suspense } from "react";
import { notFound } from "next/navigation";
import PrintPaper from "@/components/alevel/PrintPaper";
import { alevelTopicById } from "@/lib/alevel/syllabus";
import { questionsForTopic } from "@/lib/alevel/questions";
import { topicExam } from "@/lib/alevel/exams";

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }) {
  const topic = alevelTopicById((await params).topic);
  return { title: topic ? `${topic.name} exam · A-level Maths · Mathrix` : "A-level Maths · Mathrix" };
}

/** A topic's end-of-topic exam to print: the same paper as online, so it can be photographed and marked there. */
export default async function ALevelTopicExamPage({ params }: { params: Promise<{ topic: string }> }) {
  const topic = alevelTopicById((await params).topic);
  if (!topic) notFound();
  const paper = topicExam(topic, questionsForTopic(topic.id));
  if (!paper) notFound();
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <Suspense fallback={null}>
        <PrintPaper
          paper={paper}
          back={{ href: `/a-level/topics/${topic.id}`, label: topic.name }}
          path={`/a-level/exam/${topic.id}`}
          documentTitle={`A-level Maths - ${topic.name} - End-of-topic exam`}
          teachTopic={topic.name}
          instructions={[
            "Answer every question in the time given, as you would in the real exam.",
            "Show all your working: most of the marks are for the method.",
            "Number every answer. When you finish, open this paper online on Mathrix, choose \"Done it on paper?\" and photograph your pages: Mr Mathrix marks it for you.",
          ]}
        />
      </Suspense>
    </div>
  );
}

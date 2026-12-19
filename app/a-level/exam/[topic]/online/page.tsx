import { notFound } from "next/navigation";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import OnlineExam from "@/components/alevel/OnlineExam";
import { ALEVEL_TOPICS, alevelTopicById } from "@/lib/alevel/syllabus";
import { questionsForTopic } from "@/lib/alevel/questions";
import { onlineTopicExam } from "@/lib/alevel/exams";

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }) {
  const topic = alevelTopicById((await params).topic);
  return { title: topic ? `${topic.name} exam (online) · A-level Maths · Mathrix` : "A-level Maths · Mathrix" };
}

/** A topic's end-of-topic exam, sat online, timed and marked. */
export default async function ALevelOnlineTopicExamPage({ params }: { params: Promise<{ topic: string }> }) {
  const topic = alevelTopicById((await params).topic);
  if (!topic) notFound();
  const paper = onlineTopicExam(topic, questionsForTopic(topic.id));
  if (!paper) notFound();
  return (
    <div className="min-h-screen bg-gray-50/60 text-gray-900">
      <ALevelHeader back={{ href: `/a-level/topics/${topic.id}`, label: topic.name }} />
      <OnlineExam
        paper={paper}
        path={`/a-level/exam/${topic.id}`}
        kind="topic"
        back={{ href: `/a-level/topics/${topic.id}`, label: `Back to ${topic.name}` }}
        printHref={`/a-level/exam/${topic.id}`}
        level={topic.year === 12 ? "AS" : "A-level"}
        topicNames={Object.fromEntries(ALEVEL_TOPICS.map((t) => [t.id, t.name]))}
      />
    </div>
  );
}

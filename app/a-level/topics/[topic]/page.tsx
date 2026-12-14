import { notFound } from "next/navigation";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import TopicPractice from "@/components/alevel/TopicPractice";
import { alevelTopicById } from "@/lib/alevel/syllabus";
import { questionsForTopic } from "@/lib/alevel/questions";
import type { ALevelSet } from "@/lib/alevel/question";

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }) {
  const topic = alevelTopicById((await params).topic);
  return { title: topic ? `${topic.name} · A-level Maths · Mathrix` : "A-level Maths · Mathrix" };
}

/** One A-level topic's practice. The questions are sent with the page: they're written by hand, not generated. */
export default async function ALevelTopicPage({ params, searchParams }: { params: Promise<{ topic: string }>; searchParams: Promise<{ set?: string }> }) {
  const topic = alevelTopicById((await params).topic);
  if (!topic) notFound();
  const requested = (await searchParams).set;
  const set: ALevelSet = requested === "practice" || requested === "exam" ? requested : "warm-up";
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <TopicPractice topic={topic} questions={questionsForTopic(topic.id)} initialSet={set} />
    </div>
  );
}

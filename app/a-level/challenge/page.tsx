import ALevelHeader from "@/components/alevel/ALevelHeader";
import ChallengeList, { type ChallengeRow } from "@/components/alevel/ChallengeList";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { ALEVEL_TOPICS, alevelTopicById } from "@/lib/alevel/syllabus";

export const metadata = {
  title: "A and A* challenge questions · A-level Maths · Mathrix",
  description: "Unfamiliar A-level Maths problems that join topics up, for students aiming at A and A*, with full worked solutions.",
};

/** Every Challenge question, for students aiming at the top grades. */
export default function ALevelChallengePage() {
  const rows: ChallengeRow[] = ALEVEL_TOPICS.flatMap((t) =>
    ALEVEL_QUESTIONS.filter((q) => q.topic === t.id && q.set === "challenge").map((q) => ({
      id: q.id,
      topicId: t.id,
      topic: t.name,
      year: t.year,
      strand: t.strand,
      subtopic: q.subtopic,
      marks: q.marks,
      also: (q.alsoTopics ?? []).flatMap((id) => alevelTopicById(id)?.name ?? []),
    })),
  );
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <p className="text-sm font-semibold text-indigo-600">A-level Maths</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-gray-900">Challenge</h1>
        <p className="mt-2 max-w-2xl text-gray-600">
          For the top grades: A at AS, A and A* at A level. These questions don&apos;t tell you which method to use, and most join two or more topics. Give each one ten
          minutes on paper before you ask for a hint, then read the working even if you got it right. Getting one wrong never lowers
          your grade here.
        </p>
        <ChallengeList rows={rows} />
      </main>
    </div>
  );
}

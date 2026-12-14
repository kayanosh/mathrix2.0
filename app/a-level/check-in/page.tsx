import ALevelHeader from "@/components/alevel/ALevelHeader";
import CheckIn from "@/components/alevel/CheckIn";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { checkInQuestions } from "@/lib/alevel/checkin";

export const metadata = { title: "Where am I? · A-level Maths · Mathrix" };

/** A check-in on the Year 12 basics that says where to start. */
export default function ALevelCheckInPage() {
  const items = checkInQuestions(ALEVEL_QUESTIONS);
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <main className="max-w-2xl mx-auto px-4 py-8 sm:py-12">
        <p className="text-sm font-semibold text-indigo-600">A-level Maths</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-gray-900">Where am I?</h1>
        <p className="mt-2 mb-6 text-gray-600">
          {items.length} short questions on the Year 12 basics, one from each topic. About 20 minutes. At the end you&apos;ll see which topics to
          start with. If you don&apos;t know one, say so: that&apos;s what this is for.
        </p>
        <CheckIn items={items} />
      </main>
    </div>
  );
}

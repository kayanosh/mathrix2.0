import { Suspense } from "react";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import PaperSolutionsView from "@/components/exam/PaperSolutionsView";

export const metadata = {
  title: "A-level Maths past paper worked answers · Mathrix",
  description: "Worked answers to A-level and AS Maths past papers, written on the board's own paper and checked against its mark scheme.",
};

/** An A-level or AS past paper's worked answers (?paper=<id>), in the A-level course's look. */
export default function ALevelPaperSolutionsPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <Suspense fallback={<div className="py-20 text-center text-gray-400">Loading…</div>}>
        <PaperSolutionsView course="alevel" />
      </Suspense>
    </div>
  );
}

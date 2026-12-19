import { Suspense } from "react";
import PaperSolutionsView from "@/components/exam/PaperSolutionsView";

/** A GCSE or International GCSE past paper's worked solutions (?paper=<id>). */
export default function PaperSolutionsPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <Suspense fallback={<div className="py-20 text-center text-gray-400">Loading…</div>}>
        <PaperSolutionsView course="gcse" />
      </Suspense>
    </div>
  );
}

import Link from "next/link";
import { ArrowLeft, CalendarCheck } from "lucide-react";
import StudyPlan from "@/components/StudyPlan";

export const metadata = { title: "Today's plan · Mathrix" };

/** Today's study plan: a few tasks made from the student's answers (lib/study-plan.ts). */
export default function PlanPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="border-b border-gray-100 px-4 sm:px-8 py-4 flex items-center justify-between">
        <Link href="/" className="flex min-h-[44px] items-center gap-2 text-[15px] text-blue-600 hover:text-blue-700 font-semibold">
          <ArrowLeft size={16} /> Back to Mathrix
        </Link>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Mathrix" className="h-6 sm:h-8" />
      </header>
      <main className="max-w-3xl mx-auto px-4 py-8 sm:py-12">
        <div className="flex items-center gap-2 text-sm font-semibold text-indigo-600">
          <CalendarCheck size={16} /> Your study plan
        </div>
        <p className="mt-1 mb-6 text-gray-600 max-w-2xl">
          A few tasks each day, picked from how your answers are going: help where you&apos;re stuck, refreshers before you forget, and
          the next new topic. About 20 minutes.
        </p>
        <StudyPlan />
        <p className="mt-8 text-sm text-gray-500">
          See every topic on your <Link href="/progress" className="font-semibold text-indigo-600 hover:text-indigo-800">progress page</Link>.
        </p>
      </main>
    </div>
  );
}

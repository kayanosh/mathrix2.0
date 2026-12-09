"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Sparkles, X } from "lucide-react";
import LessonPanel from "@/components/ks2/LessonPanel";
import { getKS2TopicById, sectionUsesYear } from "@/lib/ks2";
import { getTopicVisual } from "@/lib/ks2-visuals";
import { KS2_TARGETS, KS2_TIERS, targetMeta, tierMeta, type KS2Target, type KS2Tier } from "@/lib/ks2-pathway";

/**
 * Projector-friendly whole-class teaching view.
 * Big text, one teaching point at a time, prev/next navigation, and a button
 * that puts the lesson for the current point on the board.
 *
 * The lesson on the board is the same KS2 lesson a pupil gets for that skill
 * (components/ks2/LessonPanel, from /api/ks2-lesson): written for the skill
 * and the topic's own year, checked, saved, and reviewable, with the answers
 * shown because the teacher is staff. It used to send the chat solver a line
 * of text ("…for Year 5/6 pupils"), which read "5/6" as the sum to do and
 * taught bus-stop division in an equivalent-fractions lesson.
 */
export default function TeachPage({ params }: { params: Promise<{ topicId: string }> }) {
  const { topicId } = use(params);
  const ctx = useMemo(() => getKS2TopicById(topicId), [topicId]);

  const [step, setStep] = useState(0);
  // The topic's own target, as on the pupils' page, so the board teaches the
  // lesson its pupils are given (a SATs topic is taught for SATs).
  const [target, setTarget] = useState<KS2Target>(() => ctx?.section ?? "curriculum");
  const [tier, setTier] = useState<KS2Tier>("secure");
  // The skill whose lesson is on the board, over this page.
  const [lesson, setLesson] = useState<string | null>(null);

  if (!ctx) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-white">
        <p className="text-gray-600">That topic could not be found.</p>
        <Link href="/teacher/teach" className="text-indigo-600 font-medium flex items-center gap-1">
          <ArrowLeft size={16} /> Back
        </Link>
      </div>
    );
  }

  const { topic, subject, section, year } = ctx;
  const { Icon, accent } = getTopicVisual(topic.id, topic.name, subject.id);

  // Teaching points: an intro slide + one slide per subtopic.
  const points = ["Today's topic", ...topic.subtopics];
  const total = points.length;
  const current = points[step];
  const isIntro = step === 0;

  // From the title slide, the board starts with the first teaching point.
  function launchLesson() {
    if (isIntro) setStep(1);
    setLesson(isIntro ? topic.subtopics[0] : current);
  }

  return (
    <div className={`min-h-screen flex flex-col ${accent.bg}`}>
      {/* Top bar */}
      <header className="flex items-center justify-between px-6 py-4">
        <Link href="/teacher/teach" className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 font-medium">
          <ArrowLeft size={16} /> Exit
        </Link>
        <span className="text-sm text-gray-500">
          {subject.name} · {sectionUsesYear(section) ? year : section === "sats" ? "SATs" : "11+"}
        </span>
      </header>

      {/* Controls */}
      <div className="px-6 flex flex-wrap items-center gap-2">
        <div className="flex gap-1 bg-white/70 rounded-xl p-0.5">
          {KS2_TARGETS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTarget(t.id)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${target === t.id ? "bg-indigo-600 text-white" : "text-gray-600"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex gap-1 bg-white/70 rounded-xl p-0.5">
          {KS2_TIERS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTier(t.id)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${tier === t.id ? "bg-indigo-600 text-white" : "text-gray-600"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Slide */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className={`w-24 h-24 sm:w-32 sm:h-32 rounded-3xl bg-gradient-to-br ${accent.gradient} flex items-center justify-center mb-8 shadow-lg`}>
          <Icon size={64} className="text-white" strokeWidth={2} />
        </div>

        {isIntro ? (
          <>
            <p className="text-xl text-gray-500 mb-2">Today we are learning</p>
            <h1 className={`text-4xl sm:text-6xl font-extrabold ${accent.text} max-w-4xl`}>{topic.name}</h1>
            <p className="mt-6 text-lg text-gray-500">{topic.subtopics.length} things we&rsquo;ll master together</p>
          </>
        ) : (
          <>
            <p className="text-xl text-gray-500 mb-3">
              Step {step} of {total - 1}
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-gray-900 max-w-4xl leading-tight">{current}</h1>
          </>
        )}

        <button
          onClick={launchLesson}
          className="mt-10 flex items-center gap-2 rounded-2xl bg-indigo-600 text-white px-7 py-3.5 text-lg font-bold hover:bg-indigo-700 shadow-md"
        >
          <Sparkles size={20} /> {isIntro ? "Start the first lesson" : "Show me on the board"}
        </button>
      </main>

      {/* Footer nav */}
      <footer className="px-6 py-6 flex items-center justify-between">
        <button
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className="flex items-center gap-2 rounded-2xl bg-white px-6 py-3 text-lg font-semibold text-gray-700 shadow-sm disabled:opacity-40"
        >
          <ChevronLeft size={22} /> Back
        </button>

        <div className="flex items-center gap-1.5">
          {points.map((_, i) => (
            <span key={i} className={`h-2.5 rounded-full transition-all ${i === step ? "w-6 bg-indigo-600" : "w-2.5 bg-gray-300"}`} />
          ))}
        </div>

        <button
          onClick={() => setStep((s) => Math.min(total - 1, s + 1))}
          disabled={step === total - 1}
          className="flex items-center gap-2 rounded-2xl bg-white px-6 py-3 text-lg font-semibold text-gray-700 shadow-sm disabled:opacity-40"
        >
          Next <ChevronRight size={22} />
        </button>
      </footer>
      {lesson && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-white" role="dialog" aria-modal="true" aria-label={`Lesson: ${lesson}`}>
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-6 py-3 backdrop-blur">
            <div className="min-w-0">
              <p className="truncate text-sm text-slate-500">
                {topic.name} · {sectionUsesYear(section) ? year : section === "sats" ? "SATs" : "11+"}
                {target !== section || sectionUsesYear(section) ? ` · ${targetMeta(target).label}` : ""} · {tierMeta(tier).label}
              </p>
              <p className="truncate text-lg font-bold text-slate-900">{lesson}</p>
            </div>
            <button
              type="button"
              onClick={() => setLesson(null)}
              className="flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <X size={16} /> Back to the slides
            </button>
          </div>
          {/* A little larger than on a pupil's screen: it is read from the back of the room. */}
          <div className="mx-auto max-w-4xl px-6 py-6 text-lg">
            <LessonPanel
              subjectId={subject.id}
              subjectName={subject.name}
              topicId={topic.id}
              topicName={topic.name}
              skillName={lesson}
              subtopics={[lesson]}
              target={target}
              tier={tier}
              kind="lesson"
              accentHex={accent.hex}
            />
          </div>
        </div>
      )}
    </div>
  );
}

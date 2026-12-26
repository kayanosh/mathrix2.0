"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { ArrowLeft, ClipboardCheck, MonitorPlay, NotebookPen, Printer, Sigma } from "lucide-react";
import PracticeWhiteboardModal from "@/components/PracticeWhiteboardModal";
import ProgressRing from "@/components/alevel/ProgressRing";
import QuestionCard, { whiteboardRequest } from "@/components/alevel/QuestionCard";
import Prerequisites from "@/components/alevel/Prerequisites";
import { LEVELS, levelAdvice, levelStanding } from "@/lib/alevel/mastery";
import { bandName, bandOf, topicBands, YEAR_BANDS, type BandId, type TopicLevels } from "@/lib/alevel/bands";
import { ALEVEL_SETS, type ALevelQuestion, type ALevelSet } from "@/lib/alevel/question";
import { loadALevelProgress, noteLastTopic, recordALevelAnswer, type ALevelProgress } from "@/lib/alevel/progress";
import { recordAnswerForRecord } from "@/lib/learning-client";
import { myBoardName } from "@/lib/alevel/my-board";
import type { ALevelTopic } from "@/lib/alevel/syllabus";

/** A button's words: in full, or short on a phone. */
function Label({ full, short }: { full: string; short: string }) {
  return (
    <>
      <span className="hidden sm:inline">{full}</span>
      <span className="sm:hidden">{short}</span>
    </>
  );
}

/** A question's state for the navigator: right, tried and not yet right, or not tried. */
function stateOf(id: string, progress: ALevelProgress): "right" | "wrong" | "new" {
  if (progress.right.includes(id)) return "right";
  return progress.tried.includes(id) ? "wrong" : "new";
}

const DOT = {
  right: "bg-green-600 text-white ring-green-600",
  wrong: "bg-amber-100 text-amber-900 ring-amber-300",
  new: "bg-white text-gray-600 ring-gray-200 hover:ring-indigo-300",
} as const;

/**
 * A topic's practice: Warm-up, Practice and Exam-style, each question marked as
 * it's answered. A navigator shows which are right, wrong or not tried; the
 * subtopic chips (and ?sub=) narrow the questions to one subtopic; the sidebar
 * keeps the topic's progress and the ways to learn and test it in view.
 */
export default function TopicPractice({
  topic,
  questions,
  initialSet,
  initialSubtopic = null,
  initialBand = null,
  levels,
}: {
  topic: ALevelTopic;
  questions: ALevelQuestion[];
  initialSet: ALevelSet;
  initialSubtopic?: string | null;
  /** Open on one grade band's questions, from every set (?band=c-b). */
  initialBand?: string | null;
  /** Every question id on the topic by level, the exam-only ones too: they count once met in an exam. */
  levels: TopicLevels;
}) {
  const [set, setSet] = useState<ALevelSet>(initialSet);
  const [subtopic, setSubtopic] = useState<string | null>(initialSubtopic && topic.subtopics.includes(initialSubtopic) ? initialSubtopic : null);
  const [progress, setProgress] = useState<ALevelProgress>({ right: [], tried: [] });
  // The subtopics are fixed when the whiteboard opens: a new list on each render would make it
  // start its request again (PracticeWhiteboardModal fetches when its props change).
  const [whiteboard, setWhiteboard] = useState<{ question: string; mode: "teach" | "solve" | "hint"; subtopics: string[]; answerRef?: string; studentAnswer?: string } | null>(null);
  const [bandId, setBandId] = useState<BandId | null>(YEAR_BANDS[topic.year].find((b) => b.id === initialBand)?.id ?? null);

  useEffect(() => {
    const first = setTimeout(() => setProgress(loadALevelProgress()), 0);
    // Questions done on another device, from the learning record, added to this browser's.
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/learning-record?topic=${encodeURIComponent(`alevel:${topic.id}`)}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { done?: { right: string[]; tried: string[] } };
        if (cancelled || !data.done) return;
        const right = new Set(data.done.right);
        let merged = loadALevelProgress();
        for (const id of data.done.tried) if (!merged.tried.includes(id) || (right.has(id) && !merged.right.includes(id))) merged = recordALevelAnswer(merged, id, right.has(id));
        setProgress(merged);
      } catch {
        /* offline: this browser's progress stands */
      }
    })();
    return () => {
      cancelled = true;
      clearTimeout(first);
    };
  }, [topic.id]);

  // The URL keeps the set (or grade band) and subtopic, so a link (or a refresh) opens the same questions.
  const go = (nextSet: ALevelSet, nextSub: string | null, nextBand: BandId | null = null) => {
    setSet(nextSet);
    setSubtopic(nextSub);
    setBandId(nextBand);
    const params = new URLSearchParams({ ...(nextBand ? { band: nextBand } : { set: nextSet }), ...(nextSub ? { sub: nextSub } : {}) });
    window.history.replaceState(null, "", `?${params}`);
  };

  const bands = topicBands(topic.year, levels, progress);
  const band = bands.find((b) => b.band.id === bandId) ?? null;
  const inBand = (id: BandId) => questions.filter((q) => q.level && bandOf(topic.year, q.level).id === id);
  const inSet = band ? inBand(band.band.id) : questions.filter((q) => q.set === set);
  const shown = subtopic ? inSet.filter((q) => q.subtopic === subtopic) : inSet;
  const rightOf = (list: ALevelQuestion[]) => list.filter((q) => progress.right.includes(q.id)).length;
  // The topic's own ring leaves out Challenge, which goes beyond being secure.
  const core = questions.filter((q) => q.set !== "challenge");
  const share = core.length ? rightOf(core) / core.length : 0;
  const standing = (s: ALevelSet) => levelStanding(s, questions.filter((q) => q.set === s).map((q) => q.id), progress);
  const now = standing(set);

  const learnLinks = (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      <button
        type="button"
        onClick={() => setWhiteboard({ question: subtopic ? `${topic.name}: ${subtopic}` : topic.name, mode: "teach", subtopics: subtopic ? [subtopic] : topic.subtopics })}
        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
      >
        <MonitorPlay size={15} /> <Label full={subtopic ? "Teach me this part" : "Teach me this topic"} short="Teach me" />
      </button>
      <Link
        href={`/a-level/revision/${topic.id}`}
        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
      >
        <NotebookPen size={15} /> <Label full="Revision and worked examples" short="Revise" />
      </Link>
      <Link href={`/a-level/exam/${topic.id}/online`} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
        <ClipboardCheck size={15} /> <Label full="End-of-topic exam" short="Topic exam" />
      </Link>
      <Link href={`/a-level/topics/${topic.id}/print`} className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
        <Printer size={15} /> <Label full="Print worksheet" short="Worksheet" />
      </Link>
    </div>
  );

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <Link href="/a-level/topics" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900">
        <ArrowLeft size={14} /> All A-level topics
      </Link>

      {/* The topic */}
      <header className="mt-3 rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-600 px-5 py-6 text-white sm:px-8 sm:py-7">
        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-indigo-100">
          Year {topic.year} · {topic.strand}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{topic.name}</h1>
        <p className="mt-1.5 max-w-2xl text-indigo-50">{topic.summary}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex items-center gap-3">
            <span className="relative">
              <ProgressRing value={share} size={52} />
              <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">{Math.round(share * 100)}%</span>
            </span>
            <span className="text-sm text-indigo-50">
              <span className="block font-bold text-white">
                {rightOf(core)} of {core.length} right
              </span>
              {topic.subtopics.length} subtopics
            </span>
          </div>
          <div className="[&_a]:border-white/30 [&_a]:bg-white/10 [&_a]:text-white [&_a:hover]:bg-white/20 [&_button]:bg-white [&_button]:text-indigo-700 [&_button:hover]:bg-indigo-50">
            {learnLinks}
          </div>
        </div>
      </header>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] [&>*]:min-w-0">
        <section aria-label="Questions">
          {/* Sets */}
          <div role="tablist" aria-label="Question sets" className="flex flex-wrap gap-2">
            {ALEVEL_SETS.map((s) => {
              const list = questions.filter((q) => q.set === s.id);
              if (list.length === 0) return null;
              return (
                <button
                  key={s.id}
                  role="tab"
                  aria-selected={!band && set === s.id}
                  onClick={() => go(s.id, subtopic)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
                    !band && set === s.id ? "bg-gray-900 text-white" : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {s.name}
                  <span className={`rounded-full px-1.5 text-xs ${!band && set === s.id ? "bg-white/20" : "bg-gray-100 text-gray-500"}`}>
                    {rightOf(list)}/{list.length}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Or by grade: the same questions, picked by how demanding they are */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5" role="group" aria-label="Questions by grade">
            <span className="mr-0.5 text-xs font-semibold text-gray-500">{topic.year === 12 ? "Or by AS grade" : "Or by grade"}</span>
            {bands.map((b) => {
              if (inBand(b.band.id).length === 0) return null;
              const on = band?.band.id === b.band.id;
              return (
                <button
                  key={b.band.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => go(set, null, on ? null : b.band.id)}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${b.band.colour} ${on ? "ring-2 ring-gray-900" : "hover:opacity-80"}`}
                >
                  {b.band.name} <span className="font-semibold opacity-70">{b.met ? "✓" : `${b.right}/${b.band.need}`}</span>
                </button>
              );
            })}
          </div>

          {/* The level these questions are at, and when to move on */}
          {band ? (
          <p className="mt-3 text-sm text-gray-600">
            <span className={`mr-1.5 rounded-md px-1.5 py-0.5 text-xs font-bold ${band.band.colour}`}>{bandName(band.band, topic.year)}</span>
            {band.band.blurb}{" "}
            {band.met
              ? "You've met this grade on this topic."
              : band.right >= band.band.need
                ? `Get at least ${Math.round((band.band.target ?? 0) * 100)}% of them right to meet it: try again the ones you missed.`
                : `Get ${band.band.need} different ones right to meet it on this topic: ${band.right} so far${band.band.levels.includes(4) ? "" : ", counting harder ones"}.`}
          </p>
          ) : (
          <p className="mt-3 text-sm text-gray-600">
            <span className={`mr-1.5 rounded-md px-1.5 py-0.5 text-xs font-bold ${now.met ? "bg-green-100 text-green-800" : "bg-indigo-50 text-indigo-700"}`}>
              Level {LEVELS[set].level} · {LEVELS[set].name}
            </span>
            {LEVELS[set].about}. {levelAdvice(set, now)}
          </p>
          )}

          {/* Subtopics */}
          <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Subtopics">
            <button
              type="button"
              onClick={() => go(set, null, bandId)}
              className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${!subtopic ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-gray-600 ring-gray-200 hover:ring-indigo-300"}`}
            >
              All subtopics
            </button>
            {topic.subtopics.map((s) => {
              const n = inSet.filter((q) => q.subtopic === s).length;
              if (n === 0) return null;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => go(set, subtopic === s ? null : s, bandId)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${subtopic === s ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-gray-600 ring-gray-200 hover:ring-indigo-300"}`}
                >
                  {s} <span className="opacity-60">{n}</span>
                </button>
              );
            })}
          </div>

          {/* Navigator */}
          {shown.length > 0 && (
            <nav aria-label="Jump to a question" className="mt-4 flex flex-wrap items-center gap-1.5">
              {shown.map((q, i) => (
                <a
                  key={q.id}
                  href={`#q-${q.id}`}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold ring-1 ${DOT[stateOf(q.id, progress)]}`}
                  aria-label={`Question ${i + 1}: ${stateOf(q.id, progress) === "right" ? "right" : stateOf(q.id, progress) === "wrong" ? "not right yet" : "not tried"}`}
                >
                  {i + 1}
                </a>
              ))}
              <span className="ml-1 text-xs text-gray-500">
                {rightOf(shown)} of {shown.length} right
              </span>
            </nav>
          )}

          <ol className="mt-4 space-y-4">
            {shown.map((q, i) => (
              <QuestionCard
                key={q.id}
                q={q}
                number={i + 1}
                alreadyRight={progress.right.includes(q.id)}
                onResult={(right) => {
                  setProgress((p) => recordALevelAnswer(p, q.id, right));
                  noteLastTopic(topic.id);
                  recordAnswerForRecord({ topicKey: `alevel:${topic.id}`, source: "alevel_practice", correct: right, questionRef: q.id });
                }}
                onAsk={(how) => setWhiteboard(whiteboardRequest(q, how))}
              />
            ))}
          </ol>
          {shown.length === 0 && <p className="mt-6 text-gray-600">No questions in this set for that subtopic yet. Try another set or All subtopics.</p>}
        </section>

        {/* Sidebar: progress by set and subtopic, in view while working */}
        <aside className="hidden space-y-4 lg:sticky lg:top-24 lg:block">
          <div className="rounded-2xl border border-gray-200 bg-white p-4">
            <h2 className="text-sm font-bold text-gray-900">Your progress</h2>
            <ul className="mt-3 space-y-2.5">
              {ALEVEL_SETS.map((s) => {
                const list = questions.filter((q) => q.set === s.id);
                const r = rightOf(list);
                const level = LEVELS[s.id];
                const at = standing(s.id);
                if (list.length === 0) return null;
                return (
                  <li key={s.id}>
                    <div className="flex justify-between text-xs text-gray-600">
                      <span className="font-semibold">{s.name}</span>
                      <span>
                        {r}/{list.length}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100">
                      <div className={`h-full rounded-full ${r === list.length && r > 0 ? "bg-green-600" : "bg-indigo-500"}`} style={{ width: `${list.length ? (r / list.length) * 100 : 0}%` }} />
                    </div>
                    <p className={`mt-0.5 text-[11px] ${at.met ? "font-semibold text-green-700" : "text-gray-400"}`}>
                      {level.name}
                      {at.met ? " · ready" : level.target ? ` · aim for ${Math.round(level.target * 100)}%` : " · try them all"}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
          <Prerequisites topicId={topic.id} title="Builds on" />
          <div className="rounded-2xl border border-gray-200 bg-white p-4">
            <h2 className="text-sm font-bold text-gray-900">Subtopics</h2>
            <ul className="mt-2 space-y-0.5">
              {topic.subtopics.map((s) => {
                const list = questions.filter((q) => q.subtopic === s);
                return (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => go(set, subtopic === s ? null : s)}
                      className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-gray-50 ${subtopic === s ? "bg-indigo-50 text-indigo-800" : "text-gray-700"}`}
                    >
                      <ProgressRing value={list.length ? rightOf(list) / list.length : 0} size={18} />
                      <span className="min-w-0 flex-1 truncate">{s}</span>
                      <span className="text-xs text-gray-400">
                        {rightOf(list)}/{list.length}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <Link href="/a-level/formulae" className="flex items-center gap-2 rounded-2xl border border-gray-200 bg-white p-4 text-sm font-semibold text-gray-700 hover:border-indigo-300">
            <Sigma size={16} className="text-indigo-600" /> Formulae to learn, and the booklet
          </Link>
        </aside>
      </div>

      <AnimatePresence>
        {whiteboard && (
          <PracticeWhiteboardModal
            mode={whiteboard.mode}
            question={whiteboard.question}
            level="A-Level"
            subject="Maths"
            topic={topic.name}
            subtopics={whiteboard.subtopics}
            answerRef={whiteboard.answerRef}
            studentAnswer={whiteboard.studentAnswer}
            board={myBoardName()}
            onClose={() => setWhiteboard(null)}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

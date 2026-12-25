"use client";

/**
 * "Redo my mistakes": every A-level question the student got wrong and hasn't
 * got right since (lib/alevel/mistakes.ts), topic by topic, to answer again.
 * One got right leaves the list next time; this visit it shows as fixed.
 */
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { ArrowLeft, BookOpen, Check, GraduationCap, NotebookPen, PencilLine, PartyPopper, RotateCcw } from "lucide-react";
import PracticeWhiteboardModal from "@/components/PracticeWhiteboardModal";
import ProgressRing from "@/components/alevel/ProgressRing";
import QuestionCard, { whiteboardRequest } from "@/components/alevel/QuestionCard";
import type { ALevelQuestion } from "@/lib/alevel/question";
import { myBoardName } from "@/lib/alevel/my-board";
import { fromJson } from "@/lib/alevel/questions/generated/from-json";
import { loadALevelProgress, recordALevelAnswer } from "@/lib/alevel/progress";
import { alevelTopicById, type ALevelTopic } from "@/lib/alevel/syllabus";
import { recordAnswerForRecord } from "@/lib/learning-client";
import type { Mistake } from "@/lib/alevel/mistakes";

type Item = Mistake & { question: ALevelQuestion };
type Load = { kind: "loading" } | { kind: "failed" } | { kind: "ready"; items: Item[]; signedIn: boolean; answered: boolean };
type Board = { question: string; mode: "teach" | "solve" | "hint"; subtopics: string[]; answerRef?: string; studentAnswer?: string; topic: string };

function ago(iso: string | null): string | null {
  if (!iso) return null;
  const days = Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : days < 30 ? `${days} days ago` : `${Math.floor(days / 30)} month${days < 60 ? "" : "s"} ago`;
}

export default function Mistakes() {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [fixed, setFixed] = useState<Set<string>>(new Set());
  const [topicFilter, setTopicFilter] = useState<string | null>(null);
  const [whiteboard, setWhiteboard] = useState<Board | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const local = loadALevelProgress();
      try {
        const res = await fetch("/api/alevel/mistakes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ local, full: true }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { signedIn: boolean; mistakes: Item[] };
        // Sent as JSON, which has no infinity ("x > 5"): put it back.
        const items = data.mistakes.filter((m) => m.question).map((m) => ({ ...m, question: fromJson([m.question])[0] }));
        if (!cancelled) setLoad({ kind: "ready", items, signedIn: data.signedIn, answered: data.signedIn || local.tried.length > 0 });
      } catch {
        if (!cancelled) setLoad({ kind: "failed" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const items = useMemo(() => (load.kind === "ready" ? load.items : []), [load]);
  // Topics in teaching order (the list already is), with how many to redo in each.
  const topics = useMemo(() => {
    const out: { topic: ALevelTopic; count: number }[] = [];
    for (const m of items) {
      const last = out[out.length - 1];
      if (last && last.topic.id === m.topic) last.count++;
      else {
        const topic = alevelTopicById(m.topic);
        if (topic) out.push({ topic, count: 1 });
      }
    }
    return out;
  }, [items]);

  const shown = topicFilter ? items.filter((m) => m.topic === topicFilter) : items;
  const left = items.filter((m) => !fixed.has(m.id)).length;
  const share = items.length ? fixed.size / items.length : 0;

  const answer = (m: Item, right: boolean) => {
    recordALevelAnswer(loadALevelProgress(), m.id, right);
    recordAnswerForRecord({ topicKey: `alevel:${m.topic}`, source: "alevel_practice", correct: right, questionRef: m.id });
    setFixed((f) => {
      const next = new Set(f);
      if (right) next.add(m.id);
      else next.delete(m.id);
      return next;
    });
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <Link href="/a-level" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900">
        <ArrowLeft size={14} /> A-level Maths
      </Link>

      <header className="mt-3 rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-600 px-5 py-6 text-white sm:px-8 sm:py-7">
        <p className="text-sm font-semibold text-indigo-100">A-level Maths</p>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Redo my mistakes</h1>
        <p className="mt-1.5 max-w-2xl text-indigo-50">
          Every question you got wrong and haven&apos;t got right since: from practice, online exams and the check-in. Get one right and it leaves
          the list.
        </p>
        {load.kind === "ready" && items.length > 0 && (
          <div className="mt-4 flex items-center gap-3">
            <span className="relative">
              <ProgressRing value={share} size={52} />
              <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">{Math.round(share * 100)}%</span>
            </span>
            <span className="text-sm text-indigo-50">
              <span className="block font-bold text-white">
                {left} to redo{fixed.size > 0 ? ` · ${fixed.size} fixed` : ""}
              </span>
              across {topics.length} topic{topics.length === 1 ? "" : "s"}
            </span>
          </div>
        )}
      </header>

      {load.kind === "loading" && (
        <div aria-busy className="mt-6 space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      )}

      {load.kind === "failed" && (
        <p className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          Couldn&apos;t load your mistakes. Check your connection and refresh the page.
        </p>
      )}

      {load.kind === "ready" && items.length === 0 && (
        <section className="mt-6 rounded-3xl border border-gray-200 bg-white p-6 text-center sm:p-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-green-50 text-green-600">
            {load.answered ? <PartyPopper size={28} /> : <BookOpen size={28} />}
          </span>
          <h2 className="mt-4 text-xl font-bold text-gray-900">{load.answered ? "Nothing to redo" : "No answers yet"}</h2>
          <p className="mx-auto mt-2 max-w-md text-gray-600">
            {load.answered
              ? "Every question you've answered is right now. Keep going with new topics, or try a mock."
              : "Answer questions in any topic, or take the check-in. Any you get wrong come here, to try again."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/a-level/topics" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
              All topics
            </Link>
            <Link href={load.answered ? "/a-level/mocks" : "/a-level/check-in"} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
              {load.answered ? "Mocks and exams" : "Take the check-in"}
            </Link>
          </div>
          {!load.signedIn && load.answered && <p className="mt-4 text-xs text-gray-500">From this browser&apos;s practice. Sign in to include every device.</p>}
        </section>
      )}

      {load.kind === "ready" && items.length > 0 && (
        <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] [&>*]:min-w-0">
          <section aria-label="Questions to redo">
            {/* Topics, as chips on a phone (the sidebar does it on a wide screen) */}
            <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
              <Chip on={!topicFilter} onClick={() => setTopicFilter(null)} label="All" count={items.length} />
              {topics.map(({ topic, count }) => (
                <Chip key={topic.id} on={topicFilter === topic.id} onClick={() => setTopicFilter(topic.id)} label={topic.name} count={count} />
              ))}
            </div>

            {topics
              .filter(({ topic }) => !topicFilter || topic.id === topicFilter)
              .map(({ topic }) => {
                const list = shown.filter((m) => m.topic === topic.id);
                return (
                  <section key={topic.id} aria-labelledby={`t-${topic.id}`} className="mt-4 first:mt-0 lg:mt-8 lg:first:mt-0">
                    <div className="flex flex-wrap items-end justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-gray-500">
                          Year {topic.year} · {topic.strand}
                        </p>
                        <h2 id={`t-${topic.id}`} className="text-lg font-bold text-gray-900">
                          {topic.name}
                        </h2>
                      </div>
                      <div className="flex gap-2">
                        <Link
                          href={`/a-level/revision/${topic.id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
                        >
                          <NotebookPen size={14} /> Revise
                        </Link>
                        <Link
                          href={`/a-level/topics/${topic.id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                        >
                          <PencilLine size={14} /> Practise
                        </Link>
                      </div>
                    </div>
                    <ol className="mt-3 space-y-4">
                      {list.map((m) => (
                        <QuestionCard
                          key={m.id}
                          q={m.question}
                          number={items.indexOf(m) + 1}
                          alreadyRight={false}
                          onResult={(right) => answer(m, right)}
                          onAsk={(how) => setWhiteboard({ ...whiteboardRequest(m.question, how), topic: topic.name })}
                          note={
                            <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-gray-500">
                              {fixed.has(m.id) ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 font-semibold text-green-700">
                                  <Check size={13} /> Fixed
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 font-semibold text-rose-700">
                                  <RotateCcw size={12} /> Wrong {m.wrong === 1 ? "once" : `${m.wrong} times`}
                                </span>
                              )}
                              {ago(m.lastAt) && <span>· last tried {ago(m.lastAt)}</span>}
                              <span>· {m.question.subtopic}</span>
                            </p>
                          }
                        />
                      ))}
                    </ol>
                  </section>
                );
              })}
          </section>

          <aside className="hidden space-y-4 lg:sticky lg:top-24 lg:block">
            <nav aria-label="Topics with mistakes" className="rounded-2xl border border-gray-200 bg-white p-4">
              <h2 className="text-sm font-bold text-gray-900">By topic</h2>
              <ul className="mt-2 space-y-0.5">
                <li>
                  <SideItem on={!topicFilter} onClick={() => setTopicFilter(null)} label="All topics" count={items.length} done={fixed.size} />
                </li>
                {topics.map(({ topic, count }) => (
                  <li key={topic.id}>
                    <SideItem
                      on={topicFilter === topic.id}
                      onClick={() => setTopicFilter(topic.id)}
                      label={topic.name}
                      count={count}
                      done={items.filter((m) => m.topic === topic.id && fixed.has(m.id)).length}
                    />
                  </li>
                ))}
              </ul>
            </nav>
            <div className="rounded-2xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
              <p className="font-bold text-gray-900">Stuck on one?</p>
              <p className="mt-1">Open the worked solution, or ask Mr Mathrix to go through it. Then come back and try it again tomorrow.</p>
              <Link href="/a-level/check-in" className="mt-3 inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:underline">
                <GraduationCap size={15} /> Take a check-in
              </Link>
            </div>
            {!load.signedIn && <p className="px-1 text-xs text-gray-500">From this browser&apos;s practice. Sign in to include every device.</p>}
          </aside>
        </div>
      )}

      <AnimatePresence>
        {whiteboard && (
          <PracticeWhiteboardModal
            mode={whiteboard.mode}
            question={whiteboard.question}
            level="A-Level"
            subject="Maths"
            topic={whiteboard.topic}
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

function Chip({ on, onClick, label, count }: { on: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${on ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-gray-700 ring-gray-200 hover:ring-indigo-300"}`}
    >
      {label} <span className="opacity-60">{count}</span>
    </button>
  );
}

function SideItem({ on, onClick, label, count, done }: { on: boolean; onClick: () => void; label: string; count: number; done: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${on ? "bg-indigo-50 font-semibold text-indigo-700" : "text-gray-700 hover:bg-gray-50"}`}
    >
      <span className="flex-1 truncate">{label}</span>
      <span className={`text-xs ${done === count ? "font-semibold text-green-700" : "text-gray-500"}`}>
        {done > 0 ? `${done}/${count}` : count}
      </span>
    </button>
  );
}

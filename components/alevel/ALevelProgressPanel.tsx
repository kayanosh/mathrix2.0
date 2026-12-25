"use client";

/**
 * The A-level hub's own part, from the student's answers (lib/alevel/standing.ts):
 *
 *   Today      – the one next step (carry on, start a topic, or take the check-in),
 *                the exam countdown, their board, and their grade
 *   Study next – mistakes to redo, then the topics to study, no repeats
 *   Grade      – topics secure at each grade, and exam and mock results
 *   Course map – every topic, coloured by how it's going
 */
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, GraduationCap, History, NotebookPen, PencilLine, RotateCcw, Sparkles, TriangleAlert } from "lucide-react";
import ProgressRing from "@/components/alevel/ProgressRing";
import { BoardSelect, ResultsCard, YearSwitch, ago, useExamAttempts, useMyBoard, useMyYear } from "@/components/alevel/HubParts";
import { loadALevelProgress, loadLastTopic } from "@/lib/alevel/progress";
import { GRADE_COLOUR, gradeName, gradeOfTopic, type ALevelGrade } from "@/lib/alevel/grades";
import { ALEVEL_STRANDS, ALEVEL_TOPICS, alevelTopicById } from "@/lib/alevel/syllabus";
import { BOARD_SLUGS } from "@/lib/alevel/boards";
import { examDatesFor, examDay, nextExam } from "@/lib/alevel/exam-dates";
import { saveMyYear, yearOfPaper, type SchoolYear } from "@/lib/alevel/my-year";
import {
  alevelStanding,
  GRADE_SHARE,
  isSecure,
  mergeStandings,
  standingsFromProgress,
  standingsFromRecord,
  type ALevelStanding,
  type NextTopic,
  type RecordTopic,
  type TopicStanding,
  type TopicState,
} from "@/lib/alevel/standing";

interface LastTopic {
  topicId: string;
  right: number;
  total: number;
  at: string;
}

type Ready = {
  states: Map<string, TopicStanding>;
  signedIn: boolean;
  /** The topic of each question to redo. */
  mistakeTopics: string[];
  /** The topic last practised in each year. */
  lastByYear: Record<SchoolYear, LastTopic | null>;
};
type Load = { kind: "loading" } | ({ kind: "ready" } & Ready);

const topicYear = (id: string): SchoolYear | null => alevelTopicById(id)?.year ?? null;

const pct = (x: number | null | undefined) => `${Math.round((x ?? 0) * 100)}%`;

const REASON: Record<NextTopic["reason"], { label: string; icon: typeof Sparkles; tone: string }> = {
  fix: { label: "Needs work", icon: TriangleAlert, tone: "text-rose-700 bg-rose-50 ring-rose-200" },
  review: { label: "Due a refresher", icon: RotateCcw, tone: "text-amber-800 bg-amber-50 ring-amber-200" },
  continue: { label: "Keep going", icon: PencilLine, tone: "text-indigo-700 bg-indigo-50 ring-indigo-200" },
  new: { label: "Next new topic", icon: Sparkles, tone: "text-emerald-700 bg-emerald-50 ring-emerald-200" },
};

function why(n: NextTopic): string {
  switch (n.reason) {
    case "fix":
      return `Only ${pct(n.standing?.accuracy)} of your recent answers were right. Read the revision lesson, then try the warm-up again.`;
    case "review":
      return "You had this secure, but haven't practised it for a while. A quick refresher keeps it.";
    case "continue":
      return `You've started this: ${pct(n.standing?.accuracy)} right so far. A few more right answers make it secure.`;
    case "new":
      return `Not started yet. It's one of the ${gradeName(n.grade, n.topic.year).replace(/^Grade/, "grade")} topics.`;
  }
}

/** How a topic is going, as the course map shows it. */
const MAP: Record<TopicState, { label: string; chip: string; dot: string }> = {
  secure: { label: "Secure", chip: "bg-green-50 text-green-800 ring-green-200 hover:ring-green-400", dot: "bg-green-500" },
  review: { label: "Due a refresher", chip: "bg-amber-50 text-amber-900 ring-amber-200 hover:ring-amber-400", dot: "bg-amber-400" },
  learning: { label: "Learning", chip: "bg-indigo-50 text-indigo-800 ring-indigo-200 hover:ring-indigo-400", dot: "bg-indigo-500" },
  struggling: { label: "Needs work", chip: "bg-rose-50 text-rose-800 ring-rose-200 hover:ring-rose-400", dot: "bg-rose-500" },
  new: { label: "Not started", chip: "bg-white text-gray-600 ring-gray-200 hover:ring-indigo-300", dot: "bg-gray-300" },
};

export default function ALevelProgressPanel({ questionIds }: { questionIds: Record<string, string[]> }) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const board = useMyBoard();
  const attempts = useExamAttempts();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    let cancelled = false;
    const tick = setTimeout(() => setNow(new Date()), 0);
    (async () => {
      const progress = loadALevelProgress();
      const localStates = standingsFromProgress(progress, questionIds);
      let record = new Map<string, TopicStanding>();
      let signedIn = false;
      let mistakeTopics: string[] = [];
      const lastSeen: Array<{ topic: string; at: string }> = [];
      const [recordRes, mistakesRes] = await Promise.allSettled([
        fetch("/api/learning-record", { cache: "no-store" }),
        fetch("/api/alevel/mistakes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ local: progress }) }),
      ]);
      try {
        if (recordRes.status === "fulfilled" && recordRes.value.ok) {
          signedIn = true;
          const data = (await recordRes.value.json()) as { topics?: Array<RecordTopic & { lastAt?: string }> };
          record = standingsFromRecord(data.topics ?? []);
          for (const t of data.topics ?? []) {
            if (t.topicKey.startsWith("alevel:") && t.lastAt) lastSeen.push({ topic: t.topicKey.slice(7), at: t.lastAt });
          }
        }
        if (mistakesRes.status === "fulfilled" && mistakesRes.value.ok) {
          const data = (await mistakesRes.value.json()) as { mistakes?: Array<{ topic: string }> };
          mistakeTopics = (data.mistakes ?? []).map((m) => m.topic);
        }
      } catch {
        /* offline: this browser's practice alone */
      }
      // Each year's topic last practised, here or on another device, and how much of it is right.
      const local = loadLastTopic();
      if (local) lastSeen.push(local);
      const lastByYear: Record<SchoolYear, LastTopic | null> = { 12: null, 13: null };
      for (const year of [12, 13] as const) {
        const latest = lastSeen.filter((x) => questionIds[x.topic] && topicYear(x.topic) === year).sort((a, b) => b.at.localeCompare(a.at))[0];
        if (!latest) continue;
        const ids = questionIds[latest.topic];
        const right = new Set(progress.right.filter((id) => ids.includes(id)));
        if (signedIn) {
          try {
            const res = await fetch(`/api/learning-record?topic=${encodeURIComponent(`alevel:${latest.topic}`)}`, { cache: "no-store" });
            const data = res.ok ? ((await res.json()) as { done?: { right: string[] } }) : {};
            for (const id of data.done?.right ?? []) if (ids.includes(id)) right.add(id);
          } catch {
            /* this browser's count */
          }
        }
        lastByYear[year] = { topicId: latest.topic, right: right.size, total: ids.length, at: latest.at };
      }
      if (!cancelled) setLoad({ kind: "ready", states: mergeStandings(record, localStates), signedIn, mistakeTopics, lastByYear });
    })();
    return () => {
      cancelled = true;
      clearTimeout(tick);
    };
  }, [questionIds]);

  const { year: savedYear, ready: yearRead } = useMyYear();

  if (load.kind === "loading" || !yearRead) {
    return (
      <div aria-busy className="space-y-5">
        <div className="h-60 animate-pulse rounded-3xl bg-indigo-100/70" />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="h-72 animate-pulse rounded-2xl bg-gray-100" />
          <div className="h-72 animate-pulse rounded-2xl bg-gray-100" />
        </div>
      </div>
    );
  }

  // Not chosen yet: the year they've practised more of, else Year 12.
  const answersIn = (y: SchoolYear) => ALEVEL_TOPICS.filter((t) => t.year === y).reduce((n, t) => n + (load.states.get(t.id)?.attempts ?? 0), 0);
  const year: SchoolYear = savedYear ?? (answersIn(13) > answersIn(12) ? 13 : 12);

  return <Hub {...load} year={year} board={board} attempts={attempts} now={now} />;
}

function Hub({
  states,
  signedIn,
  mistakeTopics,
  lastByYear,
  year,
  board,
  attempts: allAttempts,
  now,
}: Ready & { year: SchoolYear; board: ReturnType<typeof useMyBoard>; attempts: ReturnType<typeof useExamAttempts>; now: Date | null }) {
  // Everything here is the chosen year's: its topics, grade, mistakes, papers and exams.
  const yearTopics = useMemo(() => ALEVEL_TOPICS.filter((t) => t.year === year), [year]);
  const s: ALevelStanding = useMemo(() => alevelStanding(states, yearTopics, 4), [states, yearTopics]);
  const mistakes = mistakeTopics.filter((id) => topicYear(id) === year).length;
  const last = lastByYear[year];
  const attempts = allAttempts?.filter((a) => yearOfPaper(a.paper, topicYear) === year) ?? null;
  const exam = now ? nextExam(now, examDatesFor(year)) : null;
  const lastTopic = last ? alevelTopicById(last.topicId) : null;
  const lastState = last ? states.get(last.topicId)?.state : undefined;

  // The one next step: carry on with the last topic unless it's now secure, else the first topic to study.
  const carryOn = lastTopic && last && !(lastState === "secure" || lastState === "review") ? { topic: lastTopic, last } : null;
  const first = s.next[0];
  const stepTopic = carryOn ? carryOn.topic : s.started && first ? first.topic : null;
  const next = s.next.filter((n) => n.topic.id !== stepTopic?.id).slice(0, 3);

  const targetBand = s.bands.find((b) => b.grade === s.target);
  const targetNeed = targetBand ? Math.ceil(targetBand.total * GRADE_SHARE) : 0;
  const ring = targetBand ? Math.min(1, targetBand.secure / Math.max(1, targetNeed)) : 1;
  const C = 2 * Math.PI * 9;

  const secondary = "inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold hover:bg-white/20";
  const primary = "inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 shadow-sm hover:bg-indigo-50";

  return (
    <div className="space-y-5">
      {/* ── Today ─────────────────────────────────────────────────────── */}
      <section aria-labelledby="today" className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 p-5 text-white shadow-sm sm:p-7">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-wrap items-center gap-3">
          <YearSwitch year={year} tone="dark" />
          {exam && (
            <p
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold"
              title={exam.level === "AS" ? "AS exams, for students their school enters for AS at the end of Year 12" : undefined}
            >
              <CalendarClock size={15} />
              {exam.days === 0
                ? `${exam.level ?? "A-level"} Paper ${exam.paper} is today`
                : `${exam.days} day${exam.days === 1 ? "" : "s"} to ${exam.level === "AS" ? "AS " : ""}Paper ${exam.paper}`}
              <span className="hidden font-normal text-indigo-100 sm:inline">
                · {examDay(exam.date)}
                {exam.level === "AS" ? " (if you sit AS)" : ""}
              </span>
            </p>
          )}
          <div className="ml-auto hidden sm:block">
            <BoardSelect board={board} tone="dark" />
          </div>
        </div>

        <div className="relative mt-5 grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <p id="today" className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
              Your next step
            </p>
            {carryOn ? (
              <>
                <h2 className="mt-1 text-2xl font-extrabold leading-tight sm:text-3xl">Carry on with {carryOn.topic.name}</h2>
                <p className="mt-1.5 text-indigo-50">
                  {carryOn.last.right} of {carryOn.last.total} questions right so far · last practised {ago(carryOn.last.at)}
                </p>
              </>
            ) : !s.started ? (
              <>
                <h2 className="mt-1 text-2xl font-extrabold leading-tight sm:text-3xl">Find out where to start in Year {year}</h2>
                <p className="mt-1.5 max-w-xl text-indigo-50">
                  20 short questions on the Year {year} topics, marked as you go. At the end you&apos;ll see which to start with, in order.
                </p>
              </>
            ) : first ? (
              <>
                <h2 className="mt-1 text-2xl font-extrabold leading-tight sm:text-3xl">
                  {first.reason === "new" ? "Start" : first.reason === "fix" ? "Fix up" : first.reason === "review" ? "Refresh" : "Keep going with"} {first.topic.name}
                </h2>
                <p className="mt-1.5 max-w-xl text-indigo-50">{why(first)}</p>
              </>
            ) : (
              <h2 className="mt-1 text-2xl font-extrabold leading-tight sm:text-3xl">Every Year {year} topic is secure. Sit a full mock.</h2>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              {stepTopic ? (
                <>
                  <Link href={`/a-level/topics/${stepTopic.id}`} className={primary}>
                    <PencilLine size={16} /> {carryOn ? "Carry on" : "Practise"}
                  </Link>
                  <Link href={`/a-level/revision/${stepTopic.id}`} className={secondary}>
                    <NotebookPen size={16} /> Revise it
                  </Link>
                </>
              ) : !s.started ? (
                <>
                  <Link href={year === 13 ? "/a-level/check-in?year=13" : "/a-level/check-in"} className={primary}>
                    <GraduationCap size={16} /> Take the Year {year} check-in
                  </Link>
                  <Link href={`/a-level/topics#year-${year}`} className={secondary}>
                    Year {year} topics
                  </Link>
                </>
              ) : (
                <Link href="/a-level/mocks" className={primary}>
                  Mock papers
                </Link>
              )}
              {mistakes > 0 && (
                <Link href="/a-level/mistakes" className={secondary}>
                  <History size={16} /> Redo {mistakes} mistake{mistakes === 1 ? "" : "s"}
                </Link>
              )}
            </div>
          </div>

          {/* The grade */}
          <Link
            href="/a-level/grades"
            className="flex items-center gap-4 rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 hover:bg-white/15 sm:w-48 sm:flex-col sm:gap-2 sm:text-center"
          >
            <span className="relative block shrink-0">
              <svg width={88} height={88} viewBox="0 0 22 22" aria-hidden className="-rotate-90">
                <circle cx={11} cy={11} r={9} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={2} />
                {ring > 0 && <circle cx={11} cy={11} r={9} fill="none" stroke="white" strokeWidth={2} strokeLinecap="round" strokeDasharray={`${C * ring} ${C}`} />}
              </svg>
              <span className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-extrabold leading-none">{s.grade ?? s.target ?? "A*"}</span>
                <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-100">{s.grade ? "Grade" : "Target"}</span>
              </span>
            </span>
            <span className="min-w-0">
              <span className="block font-bold">{s.grade ? `Working at ${gradeName(s.grade, year).replace(/^Grade/, "grade")}` : s.started ? `Working towards ${year === 12 ? "AS " : ""}${s.target ?? "E"}` : "No grade yet"}</span>
              <span className="block text-xs text-indigo-100">
                {targetBand ? `${targetBand.secure} of ${targetNeed} ${year === 12 ? "AS" : "Year 13"} grade ${s.target} topics secure` : year === 12 ? "The top AS grade" : "The top grade"}
              </span>
            </span>
          </Link>
        </div>

        <div className="relative mt-4 sm:hidden">
          <BoardSelect board={board} tone="dark" />
        </div>
      </section>

      {/* ── Study next, and the grade in detail ───────────────────────── */}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] [&>*]:min-w-0">
        <section aria-labelledby="study-next" className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="study-next" className="text-lg font-bold text-gray-900">
              Study next
            </h2>
            <p className="text-xs text-gray-500">{s.started ? "Picked from your answers" : "Where most students start"}</p>
          </div>
          <ol className="mt-1 divide-y divide-gray-100">
            {mistakes > 0 && (
              <li className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                    <History size={18} />
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-gray-900">
                      Redo {mistakes} question{mistakes === 1 ? "" : "s"} you got wrong
                    </p>
                    <p className="text-sm text-gray-600">Answering them again is the quickest way to gain marks.</p>
                  </div>
                </div>
                <Link href="/a-level/mistakes" className="inline-flex items-center justify-center gap-1 rounded-xl bg-rose-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-rose-700">
                  Redo them <ArrowRight size={15} />
                </Link>
              </li>
            )}
            {next.map((n) => {
              const r = REASON[n.reason];
              const Icon = r.icon;
              return (
                <li key={n.topic.id} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 gap-3">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${GRADE_COLOUR[n.grade]}`} title={`${gradeName(n.grade, n.topic.year)} topic`}>
                      {n.grade}
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-bold text-gray-900">{n.topic.name}</span>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${r.tone}`}>
                          <Icon size={12} aria-hidden /> {r.label}
                        </span>
                      </p>
                      <p className="text-sm text-gray-600">{why(n)}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Link
                      href={`/a-level/revision/${n.topic.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 hover:border-indigo-300 sm:flex-none"
                    >
                      <NotebookPen size={15} /> Revise
                    </Link>
                    <Link
                      href={`/a-level/topics/${n.topic.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700 sm:flex-none"
                    >
                      <PencilLine size={15} /> Practise
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>
          {!signedIn && s.started && (
            <p className="mt-2 text-xs text-gray-500">
              Saved in this browser only.{" "}
              <Link href="/" className="font-semibold text-indigo-600 hover:underline">
                Sign in
              </Link>{" "}
              to keep it on every device.
            </p>
          )}
        </section>

        <aside className="space-y-4" aria-label="Your grade and results">
          <div className="rounded-2xl border border-gray-200 bg-white p-4">
            <div className="flex items-center gap-3">
              <span className="relative">
                <ProgressRing value={s.topicsTotal ? s.topicsSecure / s.topicsTotal : 0} size={48} />
                <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-gray-900">
                  {pct(s.topicsTotal ? s.topicsSecure / s.topicsTotal : 0)}
                </span>
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-gray-900">
                  {s.topicsSecure} of {s.topicsTotal} Year {year} topics secure
                </h3>
                <p className="text-xs text-gray-500">
                  {s.topicsStarted} started · {s.answers} answer{s.answers === 1 ? "" : "s"}
                </p>
              </div>
            </div>
            <ol className="mt-3 grid gap-1" style={{ gridTemplateColumns: `repeat(${s.bands.length}, minmax(0, 1fr))` }} aria-label="Topics secure at each grade">
              {s.bands.map((b) => (
                <li key={b.grade} className="min-w-0 text-center">
                  <Link
                    href={`/a-level/grades#grade-${b.grade === "A*" ? "a-star" : b.grade.toLowerCase()}`}
                    className={`block rounded-lg px-0.5 py-1.5 ring-1 hover:ring-indigo-300 ${b.grade === s.target ? "ring-2 ring-indigo-400" : "ring-gray-200"}`}
                    aria-label={`${gradeName(b.grade, year)}: ${b.secure} of ${b.total} topics secure`}
                  >
                    <span className={`inline-block rounded-md px-1 text-[11px] font-extrabold ${GRADE_COLOUR[b.grade as ALevelGrade]}`}>{b.grade}</span>
                    <span className="mt-1 block text-[10px] text-gray-500">
                      {b.secure}/{b.total}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
            <details className="mt-3 text-xs text-gray-500">
              <summary className="cursor-pointer select-none font-medium hover:text-gray-700">How is my grade worked out?</summary>
              <p className="mt-1.5 leading-relaxed">
                A topic is secure when at least 80% of your last 5 or more answers on it are right. You&apos;re working at a grade when two thirds of
                its topics, and of every grade below it, are secure. It&apos;s a guide from your practice here, not an exam board prediction.
              </p>
            </details>
          </div>
          <ResultsCard attempts={attempts} board={board} year={year} />
          {board && (
            <p className="px-1 text-xs text-gray-500">
              {BOARD_SLUGS[board]}:{" "}
              <Link href={`/a-level/past-papers?board=${board}&year=${year}`} className="font-semibold text-indigo-600 hover:underline">
                past papers
              </Link>{" "}
              ·{" "}
              <Link href={year === 12 ? "/a-level/mocks#year-12" : `/a-level/mocks#${board}`} className="font-semibold text-indigo-600 hover:underline">
                mocks
              </Link>
            </p>
          )}
        </aside>
      </div>

      <CourseMap states={states} year={year} topics={yearTopics} />
    </div>
  );
}

/** A year's topics, by strand, coloured by how they're going, each opening its practice. */
function CourseMap({ states, year, topics }: { states: Map<string, TopicStanding>; year: SchoolYear; topics: typeof ALEVEL_TOPICS }) {
  const counts = useMemo(() => {
    const c: Record<TopicState, number> = { secure: 0, review: 0, learning: 0, struggling: 0, new: 0 };
    for (const t of topics) c[states.get(t.id)?.state ?? "new"]++;
    return c;
  }, [states, topics]);

  return (
    <section aria-labelledby="course-map" className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="course-map" className="text-lg font-bold text-gray-900">
            Your Year {year} map
          </h2>
          <p className="text-sm text-gray-600">
            All {topics.length} Year {year} topics{year === 12 ? " (the AS content)" : ""}, coloured by how they&apos;re going. Tap one to practise it.
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-600" aria-label="Key">
          {(["secure", "learning", "struggling", "review", "new"] as TopicState[]).map((k) => (
            <li key={k} className="inline-flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${MAP[k].dot}`} aria-hidden />
              {MAP[k].label} <span className="text-gray-400">{counts[k]}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {ALEVEL_STRANDS.map((strand) => {
          const list = topics.filter((t) => t.strand === strand);
          if (!list.length) return null;
          const secure = list.filter((t) => isSecure(states.get(t.id))).length;
          return (
            <div key={strand} className="rounded-xl bg-gray-50/70 p-3.5 ring-1 ring-gray-100">
              <h3 className="flex items-baseline justify-between gap-2 text-sm font-bold text-gray-900">
                {strand}
                <span className="text-xs font-medium text-gray-500">
                  {secure}/{list.length} secure
                </span>
              </h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {list.map((t) => {
                  const st: TopicState = states.get(t.id)?.state ?? "new";
                  const g = gradeOfTopic(t.id);
                  return (
                    <li key={t.id}>
                      <Link
                        href={`/a-level/topics/${t.id}`}
                        title={`${t.name}: ${MAP[st].label}${g ? ` · ${gradeName(g, t.year)} topic` : ""}`}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 transition ${MAP[st].chip}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${MAP[st].dot}`} aria-hidden />
                        {t.name}
                        <span className="sr-only">: {MAP[st].label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-gray-500">
        {year === 12 ? "Year 13 builds on all of these." : "Year 13 builds on Year 12: if a Year 13 topic is hard, check the Year 12 one it uses."}{" "}
        <button type="button" onClick={() => saveMyYear(year === 12 ? 13 : 12)} className="font-semibold text-indigo-600 hover:underline">
          See Year {year === 12 ? 13 : 12}
        </button>
      </p>
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, GraduationCap, History, NotebookPen, PencilLine, RotateCcw, Sparkles, TriangleAlert } from "lucide-react";
import ProgressRing from "@/components/alevel/ProgressRing";
import HubStrip, { type LastTopic } from "@/components/alevel/HubStrip";
import { loadALevelProgress, loadLastTopic } from "@/lib/alevel/progress";
import { GRADE_COLOUR, type ALevelGrade } from "@/lib/alevel/grades";
import {
  alevelStanding,
  GRADE_SHARE,
  mergeStandings,
  standingsFromProgress,
  standingsFromRecord,
  type ALevelStanding,
  type NextTopic,
  type RecordTopic,
  type TopicStanding,
} from "@/lib/alevel/standing";

type Load = { kind: "loading" } | { kind: "ready"; standing: ALevelStanding; signedIn: boolean; mistakes: number; last: LastTopic | null };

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
      return `Only ${pct(n.standing?.accuracy)} of your recent answers were right. Go through the worked examples, then try the warm-up again.`;
    case "review":
      return "You had this secure, but haven't practised it for a while. A quick refresher keeps it.";
    case "continue":
      return `You've started this: ${pct(n.standing?.accuracy)} right so far. A few more right answers make it secure.`;
    case "new":
      return `Not started yet. It's one of the grade ${n.grade} topics.`;
  }
}

/**
 * The top of /a-level: the student's current grade, how much of the course is
 * secure, and the three topics to study next, from their answers (lib/alevel/standing.ts).
 */
export default function ALevelProgressPanel({ questionIds }: { questionIds: Record<string, string[]> }) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const progress = loadALevelProgress();
      const local = standingsFromProgress(progress, questionIds);
      let record = new Map<string, TopicStanding>();
      let signedIn = false;
      let mistakes = 0;
      let lastServer: { topic: string; at: string } | null = null;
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
            if (t.topicKey.startsWith("alevel:") && t.lastAt && (!lastServer || t.lastAt > lastServer.at)) lastServer = { topic: t.topicKey.slice(7), at: t.lastAt };
          }
        }
        if (mistakesRes.status === "fulfilled" && mistakesRes.value.ok) {
          const data = (await mistakesRes.value.json()) as { mistakes?: unknown[] };
          mistakes = data.mistakes?.length ?? 0;
        }
      } catch {
        /* offline: this browser's practice alone */
      }
      // The topic last practised, here or on another device, and how much of it is right.
      const lastLocal = loadLastTopic();
      const lastAny = [lastLocal, lastServer].filter((x): x is { topic: string; at: string } => !!x && !!questionIds[x.topic]).sort((a, b) => b.at.localeCompare(a.at))[0];
      let last: LastTopic | null = null;
      if (lastAny) {
        const ids = questionIds[lastAny.topic];
        const right = new Set(progress.right.filter((id) => ids.includes(id)));
        if (signedIn) {
          try {
            const res = await fetch(`/api/learning-record?topic=${encodeURIComponent(`alevel:${lastAny.topic}`)}`, { cache: "no-store" });
            const data = res.ok ? ((await res.json()) as { done?: { right: string[] } }) : {};
            for (const id of data.done?.right ?? []) if (ids.includes(id)) right.add(id);
          } catch {
            /* this browser's count */
          }
        }
        last = { topicId: lastAny.topic, right: right.size, total: ids.length, at: lastAny.at };
      }
      if (!cancelled) setLoad({ kind: "ready", standing: alevelStanding(mergeStandings(record, local)), signedIn, mistakes, last });
    })();
    return () => {
      cancelled = true;
    };
  }, [questionIds]);

  if (load.kind === "loading") {
    return (
      <section aria-label="Your progress" aria-busy className="rounded-3xl border border-gray-200 bg-white p-5 sm:p-7 shadow-sm">
        <div className="h-5 w-32 animate-pulse rounded bg-gray-100" />
        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,19rem)_1fr]">
          <div className="h-36 animate-pulse rounded-2xl bg-gray-100" />
          <div className="h-36 animate-pulse rounded-2xl bg-gray-100" />
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      </section>
    );
  }

  const { standing: s, signedIn, mistakes, last } = load;
  const targetBand = s.bands.find((b) => b.grade === s.target);
  const targetNeed = targetBand ? Math.ceil(targetBand.total * GRADE_SHARE) : 0;
  const share = s.topicsTotal ? s.topicsSecure / s.topicsTotal : 0;

  return (
    <section aria-labelledby="your-progress" className="rounded-3xl border border-gray-200 bg-white p-5 sm:p-7 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="your-progress" className="text-lg font-bold text-gray-900">
          Your progress
        </h2>
        {s.started && !signedIn && (
          <p className="text-xs text-gray-500">
            Saved in this browser only.{" "}
            <Link href="/" className="font-semibold text-indigo-600 hover:underline">
              Sign in
            </Link>{" "}
            to keep it on every device.
          </p>
        )}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,19rem)_1fr]">
        {/* The grade */}
        <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-5 text-white">
          <span
            className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl text-4xl font-extrabold shadow-sm ${
              s.grade ? GRADE_COLOUR[s.grade] : "bg-white/15 text-white ring-1 ring-white/30"
            }`}
          >
            {s.grade ?? "–"}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-100">Current grade</p>
            <p className="mt-0.5 text-lg font-bold leading-snug">
              {s.grade ? `Working at grade ${s.grade}` : s.started ? "Working towards E" : "No grade yet"}
            </p>
            {targetBand && (s.started || s.grade) ? (
              <>
                <p className="mt-1 text-xs text-indigo-100">
                  {targetBand.secure} of {targetNeed} {s.target} topics secure to reach grade {s.target}
                </p>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/20">
                  <div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, (targetBand.secure / Math.max(1, targetNeed)) * 100)}%` }} />
                </div>
              </>
            ) : !s.target ? (
              <p className="mt-1 text-xs text-indigo-100">The top grade. Keep the topics secure.</p>
            ) : (
              <p className="mt-1 text-xs text-indigo-100">Answer a few questions and your grade appears here.</p>
            )}
          </div>
        </div>

        {/* The course */}
        <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-5">
          <div className="flex items-center gap-4">
            <span className="relative">
              <ProgressRing value={share} size={64} />
              <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-gray-900">{pct(share)}</span>
            </span>
            <div className="min-w-0">
              <p className="font-bold text-gray-900">
                {s.topicsSecure} of {s.topicsTotal} topics secure
              </p>
              <p className="text-sm text-gray-600">
                {s.topicsStarted} started · {s.answers} answer{s.answers === 1 ? "" : "s"}
              </p>
            </div>
          </div>
          <ol className="mt-4 grid grid-cols-6 gap-1.5" aria-label="Topics secure at each grade">
            {s.bands.map((b) => {
              const here = b.grade === s.grade;
              const next = b.grade === s.target;
              return (
                <li key={b.grade} className="min-w-0 text-center">
                  <Link
                    href={`/a-level/grades#grade-${b.grade === "A*" ? "a-star" : b.grade.toLowerCase()}`}
                    className={`block rounded-lg px-1 py-1.5 ring-1 transition hover:ring-indigo-300 ${
                      here ? "bg-white ring-indigo-500 ring-2" : next ? "bg-white ring-indigo-300" : "bg-white ring-gray-200"
                    }`}
                    aria-label={`Grade ${b.grade}: ${b.secure} of ${b.total} topics secure`}
                  >
                    <span className={`inline-block rounded-md px-1.5 text-xs font-extrabold ${GRADE_COLOUR[b.grade as ALevelGrade]}`}>{b.grade}</span>
                    <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-gray-100">
                      <span className={`block h-full rounded-full ${b.met ? "bg-green-600" : "bg-indigo-500"}`} style={{ width: `${(b.secure / Math.max(1, b.total)) * 100}%` }} />
                    </span>
                    <span className="mt-1 block text-[11px] text-gray-500">
                      {b.secure}/{b.total}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <HubStrip last={last} />

      {/* What to study next */}
      <div className="mt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-bold text-gray-900">Study next</h3>
          <p className="text-xs text-gray-500">{s.started ? "Picked from your answers" : "Where most students start"}</p>
        </div>
        <ol className="mt-3 grid gap-3 sm:grid-cols-3">
          {s.next.map((n, i) => {
            const r = REASON[n.reason];
            const Icon = r.icon;
            return (
              <li key={n.topic.id} className="flex flex-col rounded-2xl border border-gray-200 bg-white p-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-900 text-xs font-bold text-white">{i + 1}</span>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${r.tone}`}>
                    <Icon size={12} aria-hidden /> {r.label}
                  </span>
                  <span className={`ml-auto rounded-md px-1.5 text-xs font-extrabold ${GRADE_COLOUR[n.grade]}`} title={`Grade ${n.grade} topic`}>
                    {n.grade}
                  </span>
                </div>
                <p className="mt-2 font-bold text-gray-900">{n.topic.name}</p>
                <p className="mt-0.5 text-xs text-gray-500">
                  Year {n.topic.year} · {n.topic.strand}
                </p>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-600">{why(n)}</p>
                <div className="mt-3 flex gap-2">
                  <Link
                    href={`/a-level/revision/${n.topic.id}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    <NotebookPen size={15} /> Revise
                  </Link>
                  <Link
                    href={`/a-level/topics/${n.topic.id}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 hover:border-indigo-300"
                  >
                    <PencilLine size={15} /> Practise
                  </Link>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {mistakes > 0 && (
        <Link
          href="/a-level/mistakes"
          className="mt-5 flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/60 p-4 hover:border-rose-300 hover:bg-rose-50"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
            <History size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-gray-900">
              {mistakes} question{mistakes === 1 ? "" : "s"} to redo
            </span>
            <span className="block text-sm text-gray-600">Got wrong and not right since. Answering {mistakes === 1 ? "it" : "them"} again is the quickest way to gain marks.</span>
          </span>
          <ArrowRight size={18} className="text-rose-600" />
        </Link>
      )}

      {!s.started && (
        <Link
          href="/a-level/check-in"
          className="mt-5 flex items-center gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 hover:border-indigo-300 hover:bg-indigo-50"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <GraduationCap size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-gray-900">New here? Take the 20-question check-in</span>
            <span className="block text-sm text-gray-600">It marks the Year 12 (or Year 13) basics and fills this in with where to start.</span>
          </span>
          <ArrowRight size={18} className="text-indigo-600" />
        </Link>
      )}

      <details className="mt-4 text-xs text-gray-500">
        <summary className="cursor-pointer select-none font-medium hover:text-gray-700">How is my grade worked out?</summary>
        <p className="mt-1.5 max-w-2xl leading-relaxed">
          A topic is secure when at least 80% of your last 5 or more answers on it are right. You&apos;re working at a grade when two thirds of
          its topics, and of every grade below it, are secure (see Topics by grade). It&apos;s a guide from your practice here, not an exam
          board prediction.
        </p>
      </details>
    </section>
  );
}

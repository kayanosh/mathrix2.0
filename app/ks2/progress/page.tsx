"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Star } from "lucide-react";
import { KS2_SUBJECT_META } from "@/lib/ks2";
import { ks2Progress } from "@/lib/ks2-progress";
import { getSkillData, syncSkillsFromServer, type SkillData } from "@/lib/skills";
import { homeworkHref, type PupilHomeworkItem as HomeworkItem } from "@/lib/ks2-homework-item";

interface Me {
  signedIn: boolean;
  isPupil: boolean;
  name: string | null;
}

const dueLabel = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

/**
 * A pupil's own progress: their stars, their homework and marks, and what to
 * do next. For a pupil signed in to their class it is the same on any device.
 */
export default function KS2ProgressPage() {
  const [skills, setSkills] = useState<SkillData>({});
  const [homework, setHomework] = useState<HomeworkItem[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    queueMicrotask(() => live && setSkills(getSkillData()));
    Promise.all([
      syncSkillsFromServer().then((merged) => live && merged && setSkills(merged)),
      fetch("/api/me")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!live || !d) return;
          setMe(d);
          if (!d.signedIn) return;
          return fetch("/api/homework")
            .then((r) => (r.ok ? r.json() : null))
            .then((h) => live && h && setHomework(h.homework || []));
        }),
    ])
      .catch(() => {})
      .finally(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, []);

  const progress = useMemo(() => ks2Progress(skills), [skills]);
  const toDo = homework.filter((h) => !h.done);
  const handedIn = homework.filter((h) => h.done);
  const marked = handedIn.filter((h) => h.best);
  const firstName = me?.isPupil && me.name ? me.name.split(" ")[0] : null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-indigo-50/40 to-white text-gray-900">
      <nav className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/ks2" className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-white px-4 text-[15px] font-bold text-indigo-600 shadow-sm ring-1 ring-indigo-100">
          <ArrowLeft size={16} /> Back
        </Link>
        {me && !me.signedIn && (
          <Link href="/ks2/login" className="flex min-h-[44px] items-center rounded-full bg-indigo-600 px-4 text-[15px] font-bold text-white shadow-sm hover:bg-indigo-700">
            Class sign in
          </Link>
        )}
      </nav>

      <main className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
        <div className="rounded-[2rem] bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600 p-6 text-white shadow-xl shadow-indigo-200 sm:p-8">
          <h1 className="text-3xl font-extrabold sm:text-4xl">{firstName ? `${firstName}'s progress` : "My progress"}</h1>
          <div className="mt-5 grid grid-cols-3 gap-3">
            <Figure value={`${progress.stars}`} label={progress.stars === 1 ? "star" : "stars"} icon />
            <Figure value={`${handedIn.length}`} label="homework done" />
            <Figure value={`${toDo.length}`} label="to do" />
          </div>
        </div>

        {me && !me.signedIn && (
          <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-base text-amber-900">
            These stars are saved on this device only.{" "}
            <Link href="/ks2/login" className="font-bold underline">
              Sign in with your class code
            </Link>{" "}
            to keep them and see your homework.
          </p>
        )}

        {/* What to do next */}
        {(toDo.length > 0 || progress.next.length > 0) && (
          <section className="mt-6">
            <h2 className="text-xl font-extrabold">What to do next</h2>
            <ul className="mt-3 space-y-2">
              {toDo.map((h) => (
                <li key={h.id}>
                  <Link href={homeworkHref(h)} className="flex min-h-[64px] items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-2 ring-amber-200 hover:ring-amber-300">
                    <span className="text-2xl" aria-hidden>
                      📌
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-lg font-bold text-gray-900">{h.title}</span>
                      <span className="block text-base text-gray-600">
                        Homework{h.kind === "learn" ? `: earn ${h.total === 1 ? "the star" : `${h.total} stars`}` : `: ${h.questionCount} questions`}
                        {h.dueDate ? ` · due ${dueLabel(h.dueDate)}` : ""}
                      </span>
                    </span>
                    <ArrowRight size={20} className="flex-shrink-0 text-amber-500" />
                  </Link>
                </li>
              ))}
              {progress.next.map((n) => (
                <li key={`${n.topicId}-${n.skill}`}>
                  <Link
                    href={`/ks2/topic/${n.topicId}?skill=${encodeURIComponent(n.skill)}`}
                    className="flex min-h-[64px] items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-indigo-100 hover:ring-indigo-300"
                  >
                    <span className="text-2xl" aria-hidden>
                      ⭐
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-lg font-bold text-gray-900">{n.skill}</span>
                      <span className="block text-base text-gray-600">{n.topicName}: you have started this. Go for the star!</span>
                    </span>
                    <ArrowRight size={20} className="flex-shrink-0 text-indigo-400" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Homework and marks */}
        {handedIn.length > 0 && (
          <section className="mt-8">
            <h2 className="text-xl font-extrabold">My homework</h2>
            <ul className="mt-3 divide-y divide-gray-100 rounded-2xl bg-white ring-1 ring-gray-100">
              {handedIn.map((h) => (
                <li key={h.id}>
                  <Link href={homeworkHref(h)} className="flex min-h-[60px] items-center gap-3 px-4 py-3 hover:bg-gray-50">
                    <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                      <Check size={18} strokeWidth={3} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-lg font-semibold text-gray-900">{h.title}</span>
                    <span className="flex-shrink-0 rounded-full bg-emerald-100 px-3 py-1 text-base font-extrabold text-emerald-800">
                      {h.kind === "learn" ? "★ Star" : h.best ? `${h.best.score}/${h.best.total}` : "Done"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {marked.length > 0 && <p className="mt-2 text-base text-gray-600">Press one to see your answers.</p>}
          </section>
        )}

        {/* Stars by topic */}
        <section className="mt-8">
          <h2 className="text-xl font-extrabold">My stars</h2>
          {progress.topics.length === 0 ? (
            <div className="mt-3 rounded-2xl bg-white px-5 py-8 text-center ring-1 ring-gray-100">
              <p className="text-4xl" aria-hidden>
                ⭐
              </p>
              <p className="mt-2 text-lg font-semibold text-gray-800">{ready ? "No stars yet. Your first one is waiting!" : "Finding your stars…"}</p>
              {ready && (
                <Link href="/ks2/curriculum" className="mt-4 inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-indigo-600 px-6 text-lg font-bold text-white hover:bg-indigo-700">
                  Pick something to learn <ArrowRight size={20} />
                </Link>
              )}
            </div>
          ) : (
            <ul className="mt-3 space-y-3">
              {progress.topics.map((topic) => (
                <li key={topic.topicId} className="rounded-2xl bg-white p-4 ring-1 ring-gray-100">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl" aria-hidden>
                      {KS2_SUBJECT_META[topic.subjectId]?.icon ?? "📘"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/ks2/topic/${topic.topicId}`} className="flex min-h-[44px] items-center truncate text-lg font-extrabold text-gray-900 hover:text-indigo-700">
                        {topic.topicName}
                      </Link>
                      <p className="-mt-2 text-base text-gray-600">
                        {topic.subjectName}
                        {topic.section === "curriculum" ? ` · ${topic.year}` : topic.section === "sats" ? " · SATs" : " · 11+"}
                      </p>
                    </div>
                    <span className="flex flex-shrink-0 items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-base font-extrabold text-amber-800">
                      <Star size={16} className="fill-amber-500 text-amber-500" /> {topic.stars} of {topic.total}
                    </span>
                  </div>
                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-valuemin={0} aria-valuemax={topic.total} aria-valuenow={topic.stars} aria-label={`Stars in ${topic.topicName}`}>
                    <div className="h-full rounded-full bg-amber-400" style={{ width: `${(topic.stars / topic.total) * 100}%` }} />
                  </div>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {topic.skills.map((skill) => (
                      <li key={skill.name}>
                        <Link
                          href={`/ks2/topic/${topic.topicId}?skill=${encodeURIComponent(skill.name)}`}
                          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-[15px] font-semibold ${
                            skill.star ? "bg-amber-50 text-amber-900 ring-1 ring-amber-200" : skill.started ? "bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200" : "bg-gray-50 text-gray-600 ring-1 ring-gray-200"
                          }`}
                        >
                          <span aria-hidden>{skill.star ? "⭐" : skill.started ? "🔵" : "⚪"}</span>
                          {skill.name}
                          <span className="sr-only">{skill.star ? ": star earned" : skill.started ? ": started" : ": not started"}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
          {progress.topics.length > 0 && <p className="mt-3 text-base text-gray-600">⭐ star earned · 🔵 started · ⚪ not started yet</p>}
        </section>
      </main>
    </div>
  );
}

function Figure({ value, label, icon = false }: { value: string; label: string; icon?: boolean }) {
  return (
    <div className="rounded-2xl bg-white/15 px-3 py-3 text-center backdrop-blur-sm">
      <p className="flex items-center justify-center gap-1.5 text-3xl font-extrabold tabular-nums">
        {icon && <Star size={24} className="fill-amber-300 text-amber-300" />}
        {value}
      </p>
      <p className="text-sm font-semibold text-indigo-100">{label}</p>
    </div>
  );
}

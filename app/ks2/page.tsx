"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { TrendingUp, GraduationCap, ArrowRight, Star, Check, LogOut } from "lucide-react";
import { KS2_SECTIONS, ks2SectionPath, type KS2Section } from "@/lib/ks2";
import { clearSkillData } from "@/lib/skills";
import { homeworkHref, isOverdue, type PupilHomeworkItem as HomeworkItem } from "@/lib/ks2-homework-item";
import { createClient } from "@/lib/supabase/client";
import AdminLink from "@/components/AdminLink";

interface Me {
  signedIn: boolean;
  isPupil: boolean;
  name: string | null;
  school?: { name: string; stage: string; role: "admin" | "teacher" | "student" } | null;
}

const dueLabel = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

const SECTION_CARDS: Record<
  KS2Section,
  { emoji: string; gradient: string; shadow: string }
> = {
  curriculum: {
    emoji: "📚",
    gradient: "from-sky-400 to-blue-500",
    shadow: "hover:shadow-sky-200",
  },
  sats: {
    emoji: "📝",
    gradient: "from-emerald-400 to-green-500",
    shadow: "hover:shadow-emerald-200",
  },
  eleven_plus: {
    emoji: "🎯",
    gradient: "from-violet-400 to-purple-500",
    shadow: "hover:shadow-violet-200",
  },
};

const HOW_IT_WORKS = [
  { emoji: "📖", label: "Learn", text: "Watch a friendly lesson.", bg: "bg-sky-50" },
  { emoji: "✏️", label: "Practise", text: "Try questions at your level.", bg: "bg-emerald-50" },
  { emoji: "⭐", label: "Master", text: "Pass the quiz to win stars.", bg: "bg-amber-50" },
  { emoji: "🚀", label: "Level up", text: "Aim for Greater Depth!", bg: "bg-rose-50" },
];

export default function KS2Page() {
  const [homework, setHomework] = useState<HomeworkItem[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  const school = me?.school ?? null;

  useEffect(() => {
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setMe(d);
        if (!d.signedIn) return;
        return fetch("/api/homework")
          .then((r) => (r.ok ? r.json() : null))
          .then((h) => h && setHomework(h.homework || []));
      })
      .catch(() => {});
  }, []);

  async function signOut() {
    // Only this tablet: a pupil signed in at home stays signed in there.
    await createClient().auth.signOut({ scope: "local" });
    // The next pupil on this tablet must not start with this one's progress.
    clearSkillData();
    window.location.href = "/school";
  }

  const toDo = homework.filter((h) => !h.done);
  const handedIn = homework.filter((h) => h.done);

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-indigo-50/40 to-white text-gray-900">
      {/* Nav */}
      {/* On a phone the wordmark and the "Home" link give way: the logo is the
          way home, and four full-size buttons do not fit across. */}
      <nav className="flex items-center justify-between gap-2 px-4 sm:px-6 py-4 max-w-5xl mx-auto">
        <Link href="/" aria-label="Mathrix home" className="flex min-h-[44px] shrink-0 items-center gap-2">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-200">
            <GraduationCap size={17} className="text-white" />
          </div>
          <span className="hidden sm:inline font-extrabold text-gray-900">Mathrix · KS2</span>
        </Link>
        <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
          <AdminLink className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 min-h-[44px] text-[15px] font-bold text-indigo-700 shadow-sm ring-1 ring-indigo-100 hover:ring-indigo-300 transition-all" />
          <Link
            href="/ks2/progress"
            className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 min-h-[44px] text-[15px] font-bold text-indigo-600 shadow-sm ring-1 ring-indigo-100 hover:ring-indigo-300 transition-all"
          >
            <TrendingUp size={14} /> My Progress
          </Link>
          {me?.signedIn && me.school?.role === "student" ? (
            <button
              type="button"
              onClick={signOut}
              className="flex items-center gap-1.5 rounded-full px-3.5 py-2.5 min-h-[44px] text-[15px] font-semibold text-gray-500 hover:text-gray-900 transition-colors"
            >
              <LogOut size={14} /> Sign out
            </button>
          ) : (
            <>
              {me?.school && (
                <Link
                  href="/school"
                  className="rounded-full bg-indigo-600 px-4 py-2.5 min-h-[44px] inline-flex items-center text-[15px] font-bold text-white shadow-sm hover:bg-indigo-700 transition-colors"
                >
                  My school
                </Link>
              )}
              <Link
                href="/"
                className="hidden sm:flex items-center rounded-full px-3.5 py-2.5 min-h-[44px] text-[15px] font-semibold text-gray-500 hover:text-gray-900 transition-colors"
              >
                Home
              </Link>
            </>
          )}
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 pb-16">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 120, damping: 18 }}
          className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600 p-7 sm:p-10 mb-8 text-white shadow-xl shadow-indigo-200"
        >
          <div className="absolute -top-10 -right-10 h-44 w-44 rounded-full bg-white/10" aria-hidden />
          <div className="absolute -bottom-14 left-1/3 h-36 w-36 rounded-full bg-white/10" aria-hidden />
          <motion.div
            aria-hidden
            className="absolute right-6 sm:right-10 bottom-4 hidden sm:block w-28 lg:w-36"
            animate={{ y: [0, -8, 0], rotate: [0, 3, 0] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/mascot.png" alt="" className="w-full drop-shadow-xl" />
          </motion.div>
          <div className="relative">
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mb-2">
              {me?.isPupil && me.name ? `Hello, ${me.name.split(" ")[0]}!` : "Let\u2019s Learn!"}
            </h1>
            <p className="text-indigo-100 text-lg font-medium max-w-md">
              Choose your path. Learn it, practise it, and earn your stars.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {school && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-sm px-4 py-1.5 text-sm font-bold">
                  🏫 {school.name}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-sm px-4 py-1.5 text-sm font-bold">
                <Star size={14} className="fill-amber-300 text-amber-300" /> Collect stars as you master skills
              </span>
            </div>
          </div>
        </motion.div>

        {/* Your homework */}
        {homework.length > 0 && (
          <div className="mb-8 rounded-3xl border-2 border-amber-200 bg-amber-50 p-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl" aria-hidden>📌</span>
              <h2 className="font-extrabold text-amber-800 text-lg">
                Your homework
                {toDo.length > 0 && <span className="ml-2 rounded-full bg-amber-500 px-2.5 py-0.5 text-sm text-white">{toDo.length} to do</span>}
              </h2>
            </div>
            {toDo.length === 0 && <p className="mb-3 text-sm font-semibold text-amber-900">All handed in. Well done!</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {[...toDo, ...handedIn].map((h) => (
                <motion.div key={h.id} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    href={homeworkHref(h)}
                    className={`flex h-full items-center gap-3 rounded-2xl bg-white p-3.5 ring-1 transition-all hover:shadow-md ${
                      h.done ? "ring-emerald-200 hover:ring-emerald-300" : "ring-amber-200 hover:ring-amber-300"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-gray-800 text-sm truncate">{h.title}</p>
                      <p className={`text-sm ${!h.done && isOverdue(h.dueDate) ? "font-semibold text-rose-600" : "text-gray-500"}`}>
                        {h.kind === "learn" ? (h.total === 1 ? "Earn the star" : `Earn ${h.total} stars (${h.starred} so far)`) : `${h.questionCount} questions`}
                        {h.dueDate ? ` · ${!h.done && isOverdue(h.dueDate) ? "was due" : "due"} ${dueLabel(h.dueDate)}` : ""}
                      </p>
                    </div>
                    {h.done ? (
                      <span className="flex flex-shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-sm font-extrabold text-emerald-800">
                        <Check size={13} strokeWidth={3} /> {h.kind === "learn" ? "Star" : h.best ? `${h.best.score}/${h.best.total}` : "Done"}
                      </span>
                    ) : (
                      <span className="flex-shrink-0 rounded-full bg-amber-500 px-3 py-1 text-sm font-extrabold text-white">Start</span>
                    )}
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Section cards */}
        <motion.div
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.1 } } }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5"
        >
          {KS2_SECTIONS.map((s) => {
            const card = SECTION_CARDS[s.id];
            return (
              <motion.div
                key={s.id}
                variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } }}
                whileHover={{ y: -6 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: "spring", stiffness: 300, damping: 22 }}
              >
                <Link
                  href={ks2SectionPath(s.id)}
                  className={`group block h-full rounded-[1.75rem] bg-white ring-1 ring-gray-100 p-6 shadow-sm hover:shadow-xl ${card.shadow} transition-shadow`}
                >
                  <div
                    className={`w-18 h-18 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-br ${card.gradient} flex items-center justify-center text-4xl mb-4 shadow-lg group-hover:scale-105 group-hover:-rotate-3 transition-transform`}
                  >
                    {card.emoji}
                  </div>
                  <h2 className="text-2xl font-extrabold text-gray-900 mb-1">{s.label}</h2>
                  <p className="text-sm text-gray-500 mb-4">{s.blurb}</p>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-4 py-2 text-sm font-extrabold text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    Start learning <ArrowRight size={15} />
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>

        {/* How it works */}
        <div className="mt-10 rounded-3xl bg-white ring-1 ring-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xl" aria-hidden>✨</span>
            <span className="font-extrabold text-gray-800 text-lg">How it works</span>
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm text-gray-600">
            {HOW_IT_WORKS.map((step, i) => (
              <li key={step.label} className={`rounded-2xl ${step.bg} p-4`}>
                <span className="text-2xl" aria-hidden>{step.emoji}</span>
                <span className="block font-extrabold text-gray-800 mt-1">
                  {i + 1}. {step.label}
                </span>
                {step.text}
              </li>
            ))}
          </ol>
        </div>
      </main>
    </div>
  );
}

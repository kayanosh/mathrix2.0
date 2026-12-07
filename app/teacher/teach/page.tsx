"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Presentation, Search } from "lucide-react";
import { KS2_SECTIONS, KS2_SUBJECT_META, listAllKS2Topics, sectionUsesYear, type KS2Section } from "@/lib/ks2";

/**
 * Teach a lesson, for a KS2 school: choose a topic from the KS2 curriculum,
 * then teach it to the class on the board (/teacher/teach/[topicId]).
 * A GCSE school's "Teach a lesson" is /teacher.
 */
export default function TeachPickerPage() {
  const topics = useMemo(() => listAllKS2Topics(), []);
  const [section, setSection] = useState<KS2Section>("curriculum");
  const subjects = useMemo(() => [...new Set(topics.filter((t) => t.section === section).map((t) => t.subjectId))], [topics, section]);
  const [subject, setSubject] = useState<string>("maths");
  const [search, setSearch] = useState("");

  const shownSubject = subjects.includes(subject as never) ? subject : subjects[0];
  const query = search.trim().toLowerCase();
  const shown = topics.filter(
    (t) => t.section === section && (query ? t.name.toLowerCase().includes(query) || t.subjectName.toLowerCase().includes(query) : t.subjectId === shownSubject),
  );
  // Grouped by year for the curriculum; SATs and 11+ have one list each.
  const groups = useMemo(() => {
    const out = new Map<string, typeof shown>();
    for (const t of shown) {
      const key = sectionUsesYear(t.section) ? t.year : query ? t.subjectName : "";
      out.set(key, [...(out.get(key) ?? []), t]);
    }
    return [...out.entries()];
  }, [shown, query]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/60 to-white text-slate-900">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/school" className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-800">
          <ArrowLeft size={16} /> School
        </Link>
        <Link href="/teacher/assign" className="text-sm font-semibold text-slate-600 hover:text-slate-900">
          Set homework
        </Link>
      </nav>

      <main className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight">
          <Presentation className="h-7 w-7 text-indigo-600" /> Teach a lesson
        </h1>
        <p className="mt-1 text-slate-600">
          Choose a KS2 topic to teach to the whole class on the board, one teaching point at a time, with Mr Mathrix explaining each one.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="flex gap-1 rounded-xl bg-slate-100 p-1" role="radiogroup" aria-label="Section">
            {KS2_SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={section === s.id}
                onClick={() => setSection(s.id)}
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${section === s.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <label className="relative ml-auto w-full sm:w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Find a topic"
              aria-label="Find a topic"
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
            />
          </label>
        </div>

        {!query && (
          <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Subject">
            {subjects.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={shownSubject === id}
                onClick={() => setSubject(id)}
                className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
                  shownSubject === id ? "border-indigo-500 bg-indigo-50 text-indigo-800" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                }`}
              >
                {KS2_SUBJECT_META[id]?.icon} {KS2_SUBJECT_META[id]?.name ?? id}
              </button>
            ))}
          </div>
        )}

        {shown.length === 0 && <p className="mt-10 text-center text-slate-500">No topics match &ldquo;{search}&rdquo;.</p>}

        {groups.map(([group, list]) => (
          <section key={group || "all"} className="mt-6">
            {group && <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">{group}</h2>}
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((t) => (
                <Link
                  key={t.id}
                  href={`/teacher/teach/${t.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold hover:border-indigo-300 hover:shadow-sm"
                >
                  <span>
                    {t.name}
                    {query && <span className="block text-xs font-normal text-slate-500">{t.subjectName}</span>}
                  </span>
                  <Presentation size={15} className="shrink-0 text-indigo-500" />
                </Link>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}

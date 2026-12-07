"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  ClipboardList,
  FileText,
  GraduationCap,
  Layers,
  MessageCircle,
  NotebookPen,
  School,
  Target,
  Users,
} from "lucide-react";
import AdminLink from "@/components/AdminLink";

interface Me {
  signedIn: boolean;
  isStaff: boolean;
  school: { name: string; stage: string; role: "admin" | "teacher" | "student"; access: boolean } | null;
}

const PAGES = [
  { href: "/topics", icon: Layers, title: "Topic tests", body: "Questions and a 20-question exam for every topic, by board and tier." },
  { href: "/grades", icon: Target, title: "Topics by grade", body: "Work up from grade 1 to grade 9, one topic at a time." },
  { href: "/exam-papers", icon: FileText, title: "Past papers", body: "Real papers for every board, with worked solutions." },
  { href: "/revision", icon: NotebookPen, title: "Revision", body: "Revision notes and practice sets for every topic." },
  { href: "/grade-test", icon: BarChart3, title: "Grade test", body: "25 questions to find your grade, then a study plan to your target." },
  { href: "/syllabus", icon: BookOpen, title: "Syllabus", body: "Every board's topics, Foundation and Higher." },
  { href: "/", icon: MessageCircle, title: "Ask Mr Mathrix", body: "Type or photograph any question for a step-by-step answer." },
];

/** The GCSE pages in one place: where a GCSE school's teachers and pupils land after signing in. */
export default function GcsePage() {
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => live && setMe(body))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const school = me?.school?.stage === "gcse" ? me.school : null;
  const staff = school && school.role !== "student";

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/60 to-white text-slate-900">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-800">
          <ArrowLeft size={16} /> Mathrix
        </Link>
        <span className="flex items-center gap-2">
        <AdminLink className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-indigo-700 shadow-sm ring-1 ring-indigo-100 hover:ring-indigo-300" />
        {school && (
          <Link href="/school" className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-indigo-700 shadow-sm ring-1 ring-indigo-100 hover:ring-indigo-300">
            <School size={15} /> {school.name}
          </Link>
        )}
        </span>
      </nav>

      <main className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-br from-indigo-600 to-blue-600 p-7 text-white shadow-lg sm:p-9">
          <GraduationCap className="h-9 w-9" />
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">GCSE Maths</h1>
          <p className="mt-2 max-w-xl text-indigo-100">
            GCSE and International GCSE maths for AQA, Edexcel, OCR, Eduqas and Cambridge: learn it, practise it, and sit real papers.
          </p>
        </div>

        {school && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {staff ? (
              <>
                <Link href="/teacher/assign" className="flex items-center gap-3 rounded-2xl border border-indigo-200 bg-white p-5 hover:border-indigo-400">
                  <ClipboardList className="h-7 w-7 shrink-0 text-indigo-600" />
                  <span>
                    <span className="block text-lg font-extrabold">Set homework</span>
                    <span className="text-sm text-slate-600">Choose a topic, check the questions, send them to a class</span>
                  </span>
                </Link>
                <Link href="/teacher/classes" className="flex items-center gap-3 rounded-2xl border border-indigo-200 bg-white p-5 hover:border-indigo-400">
                  <Users className="h-7 w-7 shrink-0 text-indigo-600" />
                  <span>
                    <span className="block text-lg font-extrabold">My classes</span>
                    <span className="text-sm text-slate-600">Invite pupils and see their results</span>
                  </span>
                </Link>
              </>
            ) : (
              <Link href="/homework" className="flex items-center gap-3 rounded-2xl border border-indigo-200 bg-white p-5 hover:border-indigo-400 sm:col-span-2">
                <ClipboardList className="h-7 w-7 shrink-0 text-indigo-600" />
                <span>
                  <span className="block text-lg font-extrabold">My homework</span>
                  <span className="text-sm text-slate-600">What your teachers have set, and how you did</span>
                </span>
              </Link>
            )}
          </div>
        )}

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PAGES.map(({ href, icon: Icon, title, body }) => (
            <Link key={href} href={href} className="rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:border-indigo-300 hover:shadow-sm">
              <Icon className="h-6 w-6 text-indigo-600" />
              <p className="mt-3 font-bold">{title}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{body}</p>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarClock, CheckCircle2, ClipboardList, Loader2, Star, Users } from "lucide-react";

interface Item {
  id: string;
  kind: "questions" | "learn";
  title: string;
  topicName: string;
  dueDate: string | null;
  questionCount: number;
  done: boolean;
  best: { score: number; total: number } | null;
  starred?: number;
  total?: number;
}

type State = "loading" | "ready" | "signed_out" | "staff";

const dayText = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/London" });

/** Today in the UK, yyyy-mm-dd, to tell what is overdue. */
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });

/** A pupil's homework: what is still to do, and how they did on the rest. */
export default function HomeworkListPage() {
  const [state, setState] = useState<State>("loading");
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    let live = true;
    (async () => {
      const me = await fetch("/api/me", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
      if (!live) return;
      if (!me?.signedIn) return setState("signed_out");
      if (me.isStaff) return setState("staff");
      const body = await fetch("/api/homework", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
      if (!live) return;
      setItems(body?.homework ?? []);
      setState("ready");
    })();
    return () => {
      live = false;
    };
  }, []);

  const todo = items.filter((i) => !i.done);
  const done = items.filter((i) => i.done);
  const now = today();

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/60 to-white px-4 py-6 text-slate-900">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600">
            <ArrowLeft size={16} /> Mathrix
          </Link>
          <Link href="/join" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900">
            <Users size={15} /> Join a class
          </Link>
        </div>
        <h1 className="mt-5 flex items-center gap-2 text-3xl font-extrabold tracking-tight">
          <ClipboardList className="h-7 w-7 text-indigo-600" /> My homework
        </h1>

        {state === "loading" && <Loader2 className="mx-auto mt-16 h-7 w-7 animate-spin text-indigo-600" />}

        {state === "signed_out" && (
          <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-7 text-center">
            <p className="text-lg font-bold">Sign in to see your homework</p>
            <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
              <Link href="/join" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
                Sign in with your email
              </Link>
              <Link href="/ks2/login" className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50">
                I have a login slip
              </Link>
            </div>
          </div>
        )}

        {state === "staff" && (
          <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-7 text-center">
            <p className="text-lg font-bold">This page is for pupils</p>
            <p className="mt-2 text-sm text-slate-600">See what your pupils have handed in from My classes.</p>
            <Link href="/teacher/classes" className="mt-4 inline-block rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
              My classes
            </Link>
          </div>
        )}

        {state === "ready" && items.length === 0 && (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-lg font-bold">No homework yet</p>
            <p className="mt-2 text-sm text-slate-600">
              When your teacher sets homework it appears here, and you get a notification. Not in a class yet?{" "}
              <Link href="/join" className="font-semibold text-indigo-600 underline">
                Join with your class code
              </Link>
              .
            </p>
          </div>
        )}

        {state === "ready" && todo.length > 0 && (
          <section className="mt-6">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">To do</h2>
            <ul className="mt-2 space-y-2">
              {todo.map((i) => {
                const late = !!i.dueDate && i.dueDate < now;
                return (
                  <li key={i.id}>
                    <Link href={`/homework/${i.id}`} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:border-indigo-300 hover:shadow-sm">
                      <span>
                        <span className="block font-bold">{i.title}</span>
                        <span className="text-sm text-slate-600">
                          {i.kind === "learn" ? `Learn: ${i.starred ?? 0} of ${i.total ?? 0} stars` : `${i.questionCount} questions`} · {i.topicName}
                        </span>
                      </span>
                      {i.dueDate && (
                        <span className={`flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${late ? "bg-red-100 text-red-700" : i.dueDate === now ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"}`}>
                          <CalendarClock size={12} /> {late ? "Late" : i.dueDate === now ? "Due today" : `Due ${dayText(i.dueDate)}`}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {state === "ready" && done.length > 0 && (
          <section className="mt-8">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Done</h2>
            <ul className="mt-2 space-y-2">
              {done.map((i) => (
                <li key={i.id}>
                  <Link href={`/homework/${i.id}`} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/70 p-4 hover:bg-white">
                    <span>
                      <span className="block font-semibold">{i.title}</span>
                      <span className="text-sm text-slate-500">{i.topicName}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-emerald-700">
                      {i.kind === "learn" ? <Star size={15} /> : <CheckCircle2 size={15} />}
                      {i.best ? `${i.best.score}/${i.best.total}` : i.kind === "learn" ? `${i.starred ?? 0}/${i.total ?? 0}` : "Done"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

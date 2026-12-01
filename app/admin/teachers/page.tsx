"use client";

import { useEffect, useState } from "react";
import { UserMinus, UserPlus } from "lucide-react";
import TeacherShell, { stateFor, type PageState } from "@/components/homework/TeacherShell";

interface Teacher {
  id: string;
  email: string;
  full_name: string | null;
  school: string | null;
}

/** Who is a teacher. For the person who runs the site. */
export default function AdminTeachersPage() {
  const [state, setState] = useState<PageState>("loading");
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ good: boolean; text: string } | null>(null);

  async function load() {
    const res = await fetch("/api/admin/teachers");
    const body = await res.json().catch(() => null);
    const next = stateFor(res.status, body);
    if (next === "ready") setTeachers(body?.teachers ?? []);
    setState(next);
  }

  useEffect(() => {
    queueMicrotask(() => void load());
  }, []);

  async function change(address: string, teacher: boolean) {
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/admin/teachers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: address, teacher }),
    });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMessage({ good: false, text: body.error || "Could not change that account." });
      return;
    }
    setMessage({ good: true, text: teacher ? `${address} is now a teacher.` : `${address} is no longer a teacher.` });
    if (teacher) setEmail("");
    void load();
  }

  return (
    <TeacherShell title="Teachers" back={{ href: "/teacher", label: "Teacher tools" }} state={state} forbiddenText="This page is for the site's admins.">
      <h1 className="text-2xl font-bold tracking-tight">Teachers</h1>
      <p className="mt-1 text-sm text-slate-600">
        A teacher can make classes, add pupils and set homework. The teacher signs up on the site first; then add the
        email they signed up with here.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (email.trim()) void change(email.trim().toLowerCase(), true);
        }}
        className="mt-5 flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row"
      >
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="teacher@school.org.uk"
          aria-label="The teacher's email"
          className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
        />
        <button
          type="submit"
          disabled={busy || !email.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          <UserPlus size={15} /> Make a teacher
        </button>
      </form>

      {message && (
        <p className={`mt-3 rounded-xl px-4 py-2.5 text-sm font-medium ${message.good ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"}`}>
          {message.text}
        </p>
      )}

      <h2 className="mt-7 text-xs font-bold uppercase tracking-wider text-slate-500">Teachers now ({teachers.length})</h2>
      {teachers.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">Nobody yet.</p>
      ) : (
        <ul className="mt-2 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {teachers.map((t) => (
            <li key={t.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900">{t.full_name || t.email}</p>
                <p className="truncate text-xs text-slate-500">
                  {t.email}
                  {t.school ? ` · ${t.school}` : ""}
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (window.confirm(`Stop ${t.email} being a teacher?\n\nTheir classes and homework are kept, but they will not be able to open them.`)) void change(t.email, false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              >
                <UserMinus size={13} /> Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </TeacherShell>
  );
}

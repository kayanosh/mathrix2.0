"use client";

import { useEffect, useState } from "react";
import { Loader2, UserMinus, UserPlus } from "lucide-react";
import ActionDialog from "@/components/homework/ActionDialog";
import TeacherShell, { stateFor, type PageState } from "@/components/homework/TeacherShell";
import type { DialogSpec } from "@/lib/homework/dialog";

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
  const [dialog, setDialog] = useState<DialogSpec | null>(null);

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

  /** Makes an account a teacher, or stops it being one. Resolves with an error to show, or null. */
  async function change(address: string, teacher: boolean): Promise<string | null> {
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/admin/teachers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: address, teacher }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) {
      setBusy(false);
      const text = body.error || "Could not change that account.";
      setMessage({ good: false, text });
      return text;
    }
    await load();
    setBusy(false);
    setMessage({ good: true, text: teacher ? `${address} is now a teacher.` : `${address} is no longer a teacher.` });
    if (teacher) setEmail("");
    return null;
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
          {busy ? <Loader2 size={15} className="animate-spin" /> : <UserPlus size={15} />} {busy ? "Saving…" : "Make a teacher"}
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
                onClick={() =>
                  setDialog({
                    title: `Stop ${t.full_name || t.email} being a teacher?`,
                    body: <p>Their classes and homework are kept, but they cannot open them until they are made a teacher again.</p>,
                    confirmLabel: "Stop being a teacher",
                    busyLabel: "Saving…",
                    danger: true,
                    onConfirm: () => change(t.email, false),
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              >
                <UserMinus size={13} /> Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <ActionDialog spec={dialog} onClose={() => setDialog(null)} />
    </TeacherShell>
  );
}

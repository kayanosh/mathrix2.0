"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, ClipboardList, Loader2, Users } from "lucide-react";
import AuthModal from "@/components/AuthModal";

interface MyClass {
  id: string;
  name: string;
  school: string | null;
  teacher: string;
}

type Stage = "loading" | "signed_out" | "pupil_login" | "staff" | "ready";

/** A pupil with their own account joins their teacher's class by typing its code. */
function JoinInner() {
  const params = useSearchParams();
  const [stage, setStage] = useState<Stage>("loading");
  const [code, setCode] = useState((params.get("code") || "").toUpperCase());
  const [over13, setOver13] = useState(false);
  const [classes, setClasses] = useState<MyClass[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [joined, setJoined] = useState<string | null>(null);
  const [showAuth, setShowAuth] = useState(false);

  const load = useCallback(async () => {
    const me = await fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    if (!me?.signedIn) return setStage("signed_out");
    if (me.isPupil) return setStage("pupil_login");
    if (me.isStaff) return setStage("staff");
    const mine = await fetch("/api/classes/join", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    setClasses(mine?.classes ?? []);
    setStage("ready");
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setJoined(null);
    const res = await fetch("/api/classes/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, over13 }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) return setError(body.error || "Could not join. Try again.");
    setJoined(body.class?.school ? `${body.class.name} at ${body.class.school}` : body.class?.name ?? "the class");
    setCode("");
    void load();
  }

  async function leave(c: MyClass) {
    if (!window.confirm(`Leave ${c.name}? You will stop getting its homework.`)) return;
    const res = await fetch("/api/classes/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "leave", classId: c.id }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) return setError(body.error || "Could not leave the class.");
    void load();
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 to-white px-4 py-6 text-slate-900">
      <div className="mx-auto max-w-md">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600">
          <ArrowLeft size={16} /> Mathrix
        </Link>

        <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <Users className="h-8 w-8 text-indigo-600" />
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight">Join your class</h1>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Type the code your teacher gave you. Homework they set will then come to you.
          </p>

          {stage === "loading" && <Loader2 className="mx-auto mt-8 h-6 w-6 animate-spin text-indigo-600" />}

          {stage === "signed_out" && (
            <>
              <p className="mt-5 text-sm text-slate-700">First sign in, or make your own account with your email.</p>
              <button
                type="button"
                onClick={() => setShowAuth(true)}
                className="mt-3 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700"
              >
                Sign in or make an account
              </button>
              <p className="mt-4 text-xs leading-relaxed text-slate-500">
                Under 13, or given a login slip with a passcode? Use the slip instead: sign in with it on the{" "}
                <Link href="/ks2/login" className="underline">pupil sign-in</Link>.
              </p>
            </>
          )}

          {stage === "pupil_login" && (
            <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              You signed in with a login slip from your teacher, so you are already in their class.{" "}
              <Link href="/homework" className="font-semibold text-indigo-600 underline">See your homework</Link>
            </p>
          )}

          {stage === "staff" && (
            <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              This is for pupils. As a teacher, make your classes in{" "}
              <Link href="/teacher/classes" className="font-semibold text-indigo-600 underline">My classes</Link>.
            </p>
          )}

          {stage === "ready" && (
            <form onSubmit={join} className="mt-5">
              <label className="block text-sm font-medium text-slate-700">
                Class code
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  autoCapitalize="characters"
                  autoComplete="off"
                  maxLength={12}
                  placeholder="e.g. K7RM3Q"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3 text-center font-mono text-xl tracking-[0.3em] focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </label>
              <label className="mt-3 flex items-start gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={over13} onChange={(e) => setOver13(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600" />
                I am 13 or over. (If you are younger, ask your teacher for a login slip.)
              </label>
              {error && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
              {joined && (
                <p className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">
                  <CheckCircle2 size={16} /> You joined {joined}.
                </p>
              )}
              <button
                type="submit"
                disabled={busy || code.length < 4 || !over13}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Join class
              </button>
            </form>
          )}
        </div>

        {stage === "ready" && classes.length > 0 && (
          <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <p className="font-bold">Your classes</p>
              <Link href="/homework" className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600">
                <ClipboardList size={15} /> My homework
              </Link>
            </div>
            <ul className="mt-2 divide-y divide-slate-100">
              {classes.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <span>
                    <span className="font-semibold">{c.name}</span>
                    <span className="ml-2 text-slate-500">
                      {c.teacher}
                      {c.school ? ` · ${c.school}` : ""}
                    </span>
                  </span>
                  <button type="button" onClick={() => leave(c)} className="text-xs font-semibold text-slate-400 hover:text-red-600">
                    Leave
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onAuthenticated={() => {
            setShowAuth(false);
            setStage("loading");
            void load();
          }}
        />
      )}
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={null}>
      <JoinInner />
    </Suspense>
  );
}

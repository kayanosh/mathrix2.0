"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, School } from "lucide-react";
import AuthModal from "@/components/AuthModal";
import { createClient } from "@/lib/supabase/client";

interface Invite {
  school: string;
  stage: "ks2" | "gcse";
  className: string | null;
  email: string;
  name: string;
  role: "admin" | "teacher" | "student";
  hasAccount: boolean;
  accepted: boolean;
  expired: boolean;
}

const field = "mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300";

/** Where to go once in: KS2 pupils to KS2, other pupils to their homework, staff to their school. */
function landing(role: string, stage: string): string {
  if (role !== "student") return "/school";
  return stage === "ks2" ? "/ks2" : "/homework";
}

/** Where an invited teacher or pupil lands from their email. */
export default function SchoolInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [invite, setInvite] = useState<Invite | null>(null);
  const [broken, setBroken] = useState(false);
  const [signedInAs, setSignedInAs] = useState<string | null | undefined>(undefined);
  const [showAuth, setShowAuth] = useState(false);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const whoAmI = useCallback(async () => {
    const {
      data: { user },
    } = await createClient().auth.getUser();
    setSignedInAs(user?.email?.toLowerCase() ?? null);
  }, []);

  useEffect(() => {
    fetch(`/api/school/invite?token=${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return setBroken(true);
        const body: Invite = await res.json();
        setInvite(body);
        setName(body.name);
      })
      .catch(() => setBroken(true));
    queueMicrotask(() => void whoAmI());
  }, [token, whoAmI]);

  async function accept(extra: Record<string, unknown> = {}) {
    setBusy(true);
    setError("");
    const res = await fetch("/api/school/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, ...extra }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) {
      setBusy(false);
      if (body.hasAccount) setInvite((i) => (i ? { ...i, hasAccount: true } : i));
      return setError(body.error || "Could not accept the invitation. Try again.");
    }
    if (body.signIn && invite) {
      const { error: signInError } = await createClient().auth.signInWithPassword({ email: invite.email, password: String(extra.password) });
      if (signInError) {
        setBusy(false);
        return setError("Your account is ready, but signing in failed. Sign in with your email and new password.");
      }
    }
    setDone(true);
    setTimeout(() => (window.location.href = landing(body.role, body.stage)), 1000);
  }

  function makeAccount(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError("Choose a password of at least 8 characters.");
    if (password !== again) return setError("The two passwords are different.");
    void accept({ password, name });
  }

  async function signOut() {
    await createClient().auth.signOut();
    setSignedInAs(null);
  }

  const rightAccount = !!invite && signedInAs === invite.email.toLowerCase();
  const pupil = invite?.role === "student";
  const what = !invite
    ? ""
    : pupil
      ? `${invite.name ? `${invite.name} has` : "You have"} been invited to join ${invite.className ?? "a class"} at ${invite.school}. Homework set for the class will show up here, with a notification each time.`
      : `You have been invited as ${invite.role === "admin" ? "an admin" : "a teacher"}. You will be able to make classes, invite your pupils and set homework that Mathrix marks.`;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-indigo-50 to-white px-4 py-8 text-slate-900">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <School className="mx-auto h-9 w-9 text-indigo-600" />
        {!invite && !broken && <Loader2 className="mx-auto mt-6 h-6 w-6 animate-spin text-indigo-600" />}

        {broken && (
          <div className="text-center">
            <p className="mt-4 text-lg font-bold">This link does not work</p>
            <p className="mt-2 text-sm text-slate-600">Ask whoever invited you to send a new invitation.</p>
          </div>
        )}

        {invite && (
          <>
            <p className="mt-4 text-center text-xl font-extrabold">
              Join {pupil && invite.className ? invite.className : invite.school}
            </p>
            <p className="mt-2 text-center text-sm leading-relaxed text-slate-600">{what}</p>

            {done ? (
              <p className="mt-6 flex items-center justify-center gap-2 font-bold text-emerald-700">
                <CheckCircle2 size={18} /> You are in. Opening Mathrix…
              </p>
            ) : invite.accepted ? (
              <p className="mt-6 text-center text-sm font-semibold text-slate-700">
                This invitation has been used. <Link href="/school" className="text-indigo-600 underline">Sign in</Link>
              </p>
            ) : invite.expired ? (
              <p className="mt-6 text-center text-sm font-semibold text-red-700">This invitation has run out. Ask for a new one.</p>
            ) : signedInAs === undefined ? (
              <Loader2 className="mx-auto mt-6 h-5 w-5 animate-spin text-indigo-600" />
            ) : rightAccount ? (
              <button
                type="button"
                onClick={() => accept()}
                disabled={busy}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Join {pupil && invite.className ? invite.className : invite.school}
              </button>
            ) : signedInAs ? (
              <div className="text-center">
                <p className="mt-5 text-sm text-slate-700">
                  You are signed in as <b>{signedInAs}</b>, but this invitation is for <b>{invite.email}</b>.
                </p>
                <button type="button" onClick={signOut} className="mt-4 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50">
                  Sign out and use {invite.email}
                </button>
              </div>
            ) : invite.hasAccount ? (
              <div className="text-center">
                <p className="mt-5 text-sm text-slate-700">
                  <b>{invite.email}</b> already has a Mathrix account. Sign in with it to join.
                </p>
                <button type="button" onClick={() => setShowAuth(true)} className="mt-4 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700">
                  Sign in
                </button>
              </div>
            ) : (
              <form onSubmit={makeAccount} className="mt-5">
                <p className="text-sm font-bold">Set up {pupil ? "the" : "your"} account</p>
                <p className="mt-1 text-xs text-slate-500">
                  Sign-in email: <b>{invite.email}</b>
                  {pupil ? ". If this is a parent's email, it signs in your child's account." : ""}
                </p>
                <label className="mt-3 block text-sm font-medium text-slate-700">
                  {pupil ? "Pupil's name" : "Your name"}
                  <input value={name} onChange={(e) => setName(e.target.value)} className={field} required autoComplete="name" />
                </label>
                <label className="mt-3 block text-sm font-medium text-slate-700">
                  Choose a password
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} minLength={8} required autoComplete="new-password" />
                </label>
                <label className="mt-3 block text-sm font-medium text-slate-700">
                  Type it again
                  <input type="password" value={again} onChange={(e) => setAgain(e.target.value)} className={field} minLength={8} required autoComplete="new-password" />
                </label>
                <button
                  type="submit"
                  disabled={busy}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />} Make the account and join
                </button>
              </form>
            )}
            {error && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          </>
        )}
      </div>

      {showAuth && (
        <AuthModal
          initialTab="signin"
          who={invite?.role === "student" ? "student" : "school"}
          onClose={() => setShowAuth(false)}
          onAuthenticated={() => {
            setShowAuth(false);
            void whoAmI();
          }}
        />
      )}
    </div>
  );
}

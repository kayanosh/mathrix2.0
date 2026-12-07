"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { placeAfterSignIn } from "@/lib/after-sign-in";

type Stage = "checking" | "ready" | "broken" | "done";

const field = "mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300";

/**
 * Where the "choose a new password" email lands (app/api/auth/forgot). The
 * link's token signs the person in for this one purpose; they then set a new
 * password and carry on to their pages.
 */
function ResetInner() {
  const params = useSearchParams();
  const [stage, setStage] = useState<Stage>("checking");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // For a link that has run out: send another.
  const [email, setEmail] = useState("");
  const [resent, setResent] = useState(false);

  useEffect(() => {
    const tokenHash = params.get("token_hash");
    if (!tokenHash || params.get("type") !== "recovery") {
      queueMicrotask(() => setStage("broken"));
      return;
    }
    createClient()
      .auth.verifyOtp({ token_hash: tokenHash, type: "recovery" })
      .then(({ error: verifyError }) => setStage(verifyError ? "broken" : "ready"))
      .catch(() => setStage("broken"));
  }, [params]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("Choose a password of at least 8 characters.");
    if (password !== again) return setError("The two passwords are different.");
    setBusy(true);
    const { error: updateError } = await createClient().auth.updateUser({ password });
    if (updateError) {
      setBusy(false);
      return setError(updateError.message || "Could not save the new password. Try again.");
    }
    setStage("done");
    const place = await placeAfterSignIn(null);
    setTimeout(() => (window.location.href = place ?? "/"), 1200);
  }

  async function sendAnother(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/forgot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) return setError(body.error || "Could not send it. Try again.");
    setResent(true);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-indigo-50 to-white px-4 text-slate-900">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <KeyRound className="mx-auto h-9 w-9 text-indigo-600" />

        {stage === "checking" && <Loader2 className="mx-auto mt-6 h-6 w-6 animate-spin text-indigo-600" />}

        {stage === "ready" && (
          <form onSubmit={save}>
            <h1 className="mt-4 text-center text-xl font-extrabold">Choose a new password</h1>
            <label className="mt-5 block text-sm font-medium text-slate-700">
              New password
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} minLength={8} required autoComplete="new-password" />
            </label>
            <label className="mt-3 block text-sm font-medium text-slate-700">
              Type it again
              <input type="password" value={again} onChange={(e) => setAgain(e.target.value)} className={field} minLength={8} required autoComplete="new-password" />
            </label>
            {error && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save new password
            </button>
          </form>
        )}

        {stage === "done" && (
          <p className="mt-5 flex items-center justify-center gap-2 font-bold text-emerald-700">
            <CheckCircle2 size={18} /> Password saved. Signing you in…
          </p>
        )}

        {stage === "broken" && (
          <div>
            <h1 className="mt-4 text-center text-xl font-extrabold">This link has run out</h1>
            <p className="mt-2 text-center text-sm text-slate-600">
              A reset link works once, for an hour. Type your email and we will send a new one.
            </p>
            {resent ? (
              <p className="mt-5 rounded-xl bg-emerald-50 px-3 py-2 text-center text-sm font-semibold text-emerald-800">
                If that email has an account, a new link is on its way. Check your inbox.
              </p>
            ) : (
              <form onSubmit={sendAnother} className="mt-4">
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" aria-label="Email address" className={field} required />
                {error && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
                <button
                  type="submit"
                  disabled={busy}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />} Send a new link
                </button>
              </form>
            )}
            <Link href="/" className="mt-4 block text-center text-sm font-semibold text-slate-500 hover:text-slate-800">
              Back to Mathrix
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetInner />
    </Suspense>
  );
}

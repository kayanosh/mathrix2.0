"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, School } from "lucide-react";
import AuthModal from "@/components/AuthModal";
import { createClient } from "@/lib/supabase/client";

interface Invite {
  school: string;
  email: string;
  role: string;
  accepted: boolean;
  expired: boolean;
}

/** Where an invited teacher lands from their email. */
export default function SchoolInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  const [invite, setInvite] = useState<Invite | null>(null);
  const [broken, setBroken] = useState(false);
  const [signedInAs, setSignedInAs] = useState<string | null | undefined>(undefined);
  const [showAuth, setShowAuth] = useState(false);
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
      .then(async (res) => (res.ok ? setInvite(await res.json()) : setBroken(true)))
      .catch(() => setBroken(true));
    queueMicrotask(() => void whoAmI());
  }, [token, whoAmI]);

  async function accept() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/school/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) return setError(body.error || "Could not accept the invitation. Try again.");
    setDone(true);
    setTimeout(() => router.push("/school"), 1200);
  }

  async function signOut() {
    await createClient().auth.signOut();
    setSignedInAs(null);
  }

  const rightAccount = !!invite && signedInAs === invite.email.toLowerCase();

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-indigo-50 to-white px-4 text-slate-900">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm">
        <School className="mx-auto h-9 w-9 text-indigo-600" />
        {!invite && !broken && <Loader2 className="mx-auto mt-6 h-6 w-6 animate-spin text-indigo-600" />}

        {broken && (
          <>
            <p className="mt-4 text-lg font-bold">This link does not work</p>
            <p className="mt-2 text-sm text-slate-600">Ask your school&apos;s Mathrix admin to send you a new invitation.</p>
          </>
        )}

        {invite && (
          <>
            <p className="mt-4 text-xl font-extrabold">Join {invite.school}</p>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              You have been invited as {invite.role === "admin" ? "an admin" : "a teacher"}. You will be able to make classes, set
              homework that Mathrix marks, and use everything on the site.
            </p>

            {done ? (
              <p className="mt-6 flex items-center justify-center gap-2 font-bold text-emerald-700">
                <CheckCircle2 size={18} /> You are in. Opening your school…
              </p>
            ) : invite.accepted ? (
              <p className="mt-6 text-sm font-semibold text-slate-700">
                This invitation has been used. <Link href="/school" className="text-indigo-600 underline">Open your school</Link>
              </p>
            ) : invite.expired ? (
              <p className="mt-6 text-sm font-semibold text-red-700">This invitation has run out. Ask for a new one.</p>
            ) : signedInAs === undefined ? (
              <Loader2 className="mx-auto mt-6 h-5 w-5 animate-spin text-indigo-600" />
            ) : signedInAs === null ? (
              <>
                <p className="mt-5 text-sm text-slate-700">
                  Sign in or make your account with <b>{invite.email}</b>.
                </p>
                <button
                  type="button"
                  onClick={() => setShowAuth(true)}
                  className="mt-4 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700"
                >
                  Sign in or make an account
                </button>
              </>
            ) : rightAccount ? (
              <button
                type="button"
                onClick={accept}
                disabled={busy}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Join {invite.school}
              </button>
            ) : (
              <>
                <p className="mt-5 text-sm text-slate-700">
                  You are signed in as <b>{signedInAs}</b>, but this invitation is for <b>{invite.email}</b>.
                </p>
                <button
                  type="button"
                  onClick={signOut}
                  className="mt-4 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50"
                >
                  Sign out and use {invite.email}
                </button>
              </>
            )}
            {error && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          </>
        )}
      </div>

      {showAuth && (
        <AuthModal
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

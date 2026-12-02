"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, GraduationCap, Loader2 } from "lucide-react";
import { clearSkillData } from "@/lib/skills";
import { DEFAULT_KS2_SCHOOL_ID, getKS2School, setKS2School } from "@/lib/ks2-school";

interface Roster {
  className: string;
  pupils: Array<{ id: string; name: string }>;
}

async function ask(body: Record<string, unknown>) {
  const res = await fetch("/api/pupil-login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

/**
 * A pupil signing in: the class code, their name from the class list, then
 * the passcode on their slip. No email, nothing to remember but the slip.
 */
export default function PupilLoginPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [roster, setRoster] = useState<Roster | null>(null);
  const [pupil, setPupil] = useState<{ id: string; name: string } | null>(null);
  const [passcode, setPasscode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Someone already signed in here who is not a pupil: a teacher showing the
  // class how to sign in, say. Signing a pupil in replaces their session on
  // this browser, so they are told first and asked.
  const [signedInAs, setSignedInAs] = useState<string | null>(null);
  const [goAhead, setGoAhead] = useState(false);

  useEffect(() => {
    let live = true;
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((me) => {
        if (live && me?.signedIn && !me.isPupil) setSignedInAs(me.name || "your account");
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  async function findClass(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setError("");
    const { ok, data } = await ask({ action: "roster", code });
    setBusy(false);
    if (!ok) {
      setError(data.setupNeeded ? "Class logins are not switched on yet. Tell your teacher." : data.error || "We could not find that class code.");
      return;
    }
    setRoster(data);
  }

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    if (!pupil || !passcode.trim()) return;
    setBusy(true);
    setError("");
    const { ok, data } = await ask({ action: "login", code, pupilId: pupil.id, passcode });
    if (!ok) {
      setBusy(false);
      setError(data.error || "Could not sign you in. Try again.");
      return;
    }
    // Whoever used this tablet before has their own record; this one starts clean.
    clearSkillData();
    if (!getKS2School()) setKS2School(DEFAULT_KS2_SCHOOL_ID);
    router.replace("/ks2");
    router.refresh();
  }

  const back = pupil
    ? () => {
        setPupil(null);
        setPasscode("");
        setError("");
      }
    : roster
      ? () => {
          setRoster(null);
          setError("");
        }
      : null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-indigo-50/40 to-white px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between">
          {back ? (
            <button type="button" onClick={back} className="flex min-h-[44px] items-center gap-1.5 pr-3 text-base font-bold text-indigo-600">
              <ArrowLeft size={16} /> Back
            </button>
          ) : (
            <Link href="/" className="flex min-h-[44px] items-center gap-1.5 pr-3 text-base font-bold text-indigo-600">
              <ArrowLeft size={16} /> Home
            </Link>
          )}
          <span className="flex items-center gap-2 font-extrabold">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
              <GraduationCap size={16} />
            </span>
            Mathrix
          </span>
        </div>

        <div className="mt-8 rounded-3xl bg-white p-6 shadow-lg shadow-indigo-100 ring-1 ring-indigo-100 sm:p-8">
          {signedInAs && !goAhead ? (
            <div>
              <h1 className="text-2xl font-extrabold">You are signed in as {signedInAs}</h1>
              <p className="mt-2 text-base leading-relaxed text-slate-600">
                Signing a pupil in on this browser will sign you out of your own account here. To show a class how to sign in, a different browser or a private window
                keeps you signed in.
              </p>
              <div className="mt-5 flex flex-col gap-3">
                <Link href="/" className="flex min-h-[52px] items-center justify-center rounded-2xl bg-indigo-600 px-5 text-lg font-extrabold text-white hover:bg-indigo-700">
                  Stay signed in
                </Link>
                <button
                  type="button"
                  onClick={() => setGoAhead(true)}
                  className="min-h-[52px] rounded-2xl border-2 border-slate-200 bg-white px-5 text-base font-bold text-slate-700 hover:bg-slate-50"
                >
                  Sign a pupil in anyway
                </button>
              </div>
            </div>
          ) : (
          <>
          {!roster && (
            <form onSubmit={findClass}>
              <h1 className="text-2xl font-extrabold">Sign in to your class</h1>
              <p className="mt-1 text-slate-600">Type the class code on your slip.</p>
              <label htmlFor="class-code" className="mt-5 block text-sm font-bold text-slate-700">
                Class code
              </label>
              <input
                id="class-code"
                autoFocus
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                maxLength={10}
                className="mt-1.5 w-full rounded-2xl border-2 border-slate-200 px-4 py-3 text-center font-mono text-2xl font-bold tracking-[0.3em] focus:border-indigo-400 focus:outline-none"
              />
              <BigButton busy={busy} disabled={!code.trim()}>
                Next
              </BigButton>
            </form>
          )}

          {roster && !pupil && (
            <>
              <h1 className="text-2xl font-extrabold">{roster.className}</h1>
              <p className="mt-1 text-slate-600">Press your name.</p>
              {roster.pupils.length === 0 ? (
                <p className="mt-5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  Nobody has been added to this class yet. Ask your teacher.
                </p>
              ) : (
                <ul className="mt-5 grid grid-cols-2 gap-2">
                  {roster.pupils.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setPupil(p);
                          setError("");
                        }}
                        className="w-full truncate rounded-2xl border-2 border-indigo-100 bg-indigo-50/60 px-3 py-3 text-base font-bold text-indigo-900 hover:border-indigo-300 hover:bg-indigo-100"
                      >
                        {p.name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {roster && pupil && (
            <form onSubmit={signIn}>
              <h1 className="text-2xl font-extrabold">Hello, {pupil.name}!</h1>
              <p className="mt-1 text-slate-600">Type the passcode on your slip.</p>
              <label htmlFor="passcode" className="mt-5 block text-sm font-bold text-slate-700">
                Your passcode
              </label>
              <input
                id="passcode"
                autoFocus
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="blue-fox-27"
                className="mt-1.5 w-full rounded-2xl border-2 border-slate-200 px-4 py-3 text-center font-mono text-xl font-bold placeholder:font-normal placeholder:text-slate-300 focus:border-indigo-400 focus:outline-none"
              />
              <BigButton busy={busy} disabled={!passcode.trim()}>
                Sign in
              </BigButton>
            </form>
          )}

          {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-2.5 text-center text-sm font-semibold text-rose-700">{error}</p>}
          </>
          )}
        </div>

        <p className="mt-5 text-center text-sm text-slate-500">
          Lost your slip? Ask your teacher for a new passcode.
        </p>
      </div>
    </div>
  );
}

function BigButton({ busy, disabled, children }: { busy: boolean; disabled: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy || disabled}
      className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-lg font-extrabold text-white shadow-md hover:bg-indigo-700 disabled:opacity-50"
    >
      {busy && <Loader2 size={18} className="animate-spin" />}
      {children}
    </button>
  );
}

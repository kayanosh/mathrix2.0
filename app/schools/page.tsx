"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BellRing, CheckCircle2, ClipboardList, GraduationCap, Loader2, School, Users } from "lucide-react";
import AuthModal from "@/components/AuthModal";

type Stage = "loading" | "signed_out" | "form" | "has_school";

const field = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300";

const POINTS = [
  { icon: Users, title: "Every teacher and pupil", body: "Full access to everything on Mathrix for your whole school, with no limit on questions." },
  { icon: ClipboardList, title: "Homework, set and marked", body: "Teachers choose a topic, check the questions, and set them. Mathrix marks every answer." },
  { icon: BellRing, title: "Sent straight to pupils", body: "Pupils see new homework when they sign in, get an email, and a reminder on the day it is due." },
  { icon: GraduationCap, title: "KS2 or GCSE", body: "Choose KS2 (maths, English, science and more) or GCSE maths for AQA, Edexcel, OCR, Eduqas and the IGCSEs." },
];

/** Where a school signs up. The person who fills it in becomes the school's admin. */
export default function SchoolsPage() {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("loading");
  const [schoolName, setSchoolName] = useState("");
  const [showAuth, setShowAuth] = useState(false);
  const [keyStage, setKeyStage] = useState<"ks2" | "gcse" | "">("");
  const [form, setForm] = useState({ name: "", urn: "", postcode: "", contactName: "", contactRole: "", contactPhone: "", pupilEstimate: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const me = await fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    if (!me?.signedIn) return setStage("signed_out");
    if (me.isPupil) return setStage("signed_out");
    const school = await fetch("/api/school", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    if (school?.school) {
      setSchoolName(school.school.name);
      return setStage("has_school");
    }
    setForm((f) => ({ ...f, contactName: f.contactName || me.name || "" }));
    setStage("form");
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/schools", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, stage: keyStage }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) return setError(body.error || "Could not send it. Try again.");
    router.push("/school");
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 via-white to-white text-slate-900">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800">
          <ArrowLeft size={16} /> Mathrix
        </Link>
        <Link href="/school" className="text-sm font-semibold text-slate-600 hover:text-slate-900">
          Already signed up? Sign in
        </Link>
      </nav>

      <main className="mx-auto grid max-w-5xl gap-10 px-4 pb-16 pt-6 sm:px-6 lg:grid-cols-[1fr_440px]">
        <section>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700">
            <School size={13} /> For schools
          </p>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Mathrix for your whole school</h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-600">
            Sign your school up, invite your teachers, and set homework that reaches every pupil. Start with a free{" "}
            30-day trial: no card needed.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {POINTS.map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-2xl border border-slate-200 bg-white p-5">
                <Icon className="h-5 w-5 text-indigo-600" />
                <p className="mt-3 font-bold">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{body}</p>
              </div>
            ))}
          </div>
          <ol className="mt-8 space-y-2 text-sm text-slate-700">
            <li><b>1.</b> Fill in the form. We check it and approve your school, usually the same day.</li>
            <li><b>2.</b> Invite your teachers by email. Each one makes their classes.</li>
            <li><b>3.</b> Teachers invite their pupils by email: a pupil&apos;s own, or a parent&apos;s for younger pupils.</li>
          </ol>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          {stage === "loading" && (
            <div className="flex justify-center py-16">
              <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
            </div>
          )}

          {stage === "signed_out" && (
            <div className="py-6 text-center">
              <p className="text-lg font-bold">Sign up your school</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                First make an account with your school email (or sign in). You will be the school&apos;s admin on Mathrix.
              </p>
              <button
                type="button"
                onClick={() => setShowAuth(true)}
                className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700"
              >
                Make an account or sign in
              </button>
            </div>
          )}

          {stage === "has_school" && (
            <div className="py-6 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
              <p className="mt-3 text-lg font-bold">You belong to {schoolName}</p>
              <Link href="/school" className="mt-5 inline-block rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700">
                Open your school
              </Link>
            </div>
          )}

          {stage === "form" && (
            <form onSubmit={submit}>
              <p className="text-lg font-bold">What will you use Mathrix for?</p>
              <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Key stage">
                {(
                  [
                    ["ks2", "KS2", "Years 3 to 6: maths, English, science and more, with SATs and 11+"],
                    ["gcse", "GCSE", "Years 9 to 11: GCSE and IGCSE maths for every board"],
                  ] as const
                ).map(([value, label, blurb]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={keyStage === value}
                    onClick={() => setKeyStage(value)}
                    className={`rounded-xl border-2 p-3 text-left ${keyStage === value ? "border-indigo-500 bg-indigo-50" : "border-slate-200 hover:border-slate-300"}`}
                  >
                    <span className="block text-base font-extrabold">{label}</span>
                    <span className="mt-0.5 block text-xs leading-snug text-slate-600">{blurb}</span>
                  </button>
                ))}
              </div>

              <p className="mt-6 text-lg font-bold">Your school</p>
              <label className="mt-4 block text-sm font-medium text-slate-700">
                School name
                <input required value={form.name} onChange={set("name")} className={field} placeholder="e.g. Hillside Academy" />
              </label>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="block text-sm font-medium text-slate-700">
                  Postcode
                  <input required value={form.postcode} onChange={set("postcode")} className={field} placeholder="AB1 2CD" />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  URN <span className="font-normal text-slate-500">(optional)</span>
                  <input inputMode="numeric" value={form.urn} onChange={set("urn")} className={field} placeholder="123456" />
                </label>
              </div>
              <label className="mt-3 block text-sm font-medium text-slate-700">
                About how many pupils will use it? <span className="font-normal text-slate-500">(optional)</span>
                <input inputMode="numeric" value={form.pupilEstimate} onChange={set("pupilEstimate")} className={field} placeholder="e.g. 180" />
              </label>

              <p className="mt-6 text-lg font-bold">You</p>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <label className="block text-sm font-medium text-slate-700">
                  Your name
                  <input required value={form.contactName} onChange={set("contactName")} className={field} />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Your role
                  <input required value={form.contactRole} onChange={set("contactRole")} className={field} placeholder="Head of Maths" />
                </label>
              </div>
              <label className="mt-3 block text-sm font-medium text-slate-700">
                Phone <span className="font-normal text-slate-500">(optional)</span>
                <input type="tel" value={form.contactPhone} onChange={set("contactPhone")} className={field} />
              </label>

              {error && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
              <button
                type="submit"
                disabled={busy || !keyStage}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} {keyStage ? "Sign up my school" : "Choose KS2 or GCSE first"}
              </button>
              <p className="mt-3 text-center text-xs text-slate-500">
                By signing up you agree to our <Link href="/terms" className="underline">terms</Link> and{" "}
                <Link href="/privacy" className="underline">privacy policy</Link>.
              </p>
            </form>
          )}
        </section>
      </main>

      {showAuth && (
        <AuthModal
          who="school"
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

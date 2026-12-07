"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Check, ChevronRight, ClipboardList, Copy, GraduationCap, Loader2, Mail, Presentation, School, Shield, Trash2, UserPlus } from "lucide-react";
import { scoreTone } from "@/components/homework/ResultsGrid";
import AuthModal from "@/components/AuthModal";
import TeacherShell, { stateFor, type PageState } from "@/components/homework/TeacherShell";
import AdminLink from "@/components/AdminLink";

interface SchoolInfo {
  id: string;
  name: string;
  status: "pending" | "trial" | "active" | "suspended" | "declined";
  stage: "ks2" | "gcse";
  access: boolean;
  label: string;
}

interface Stats {
  pupils: number;
  homeworkSet: number;
  completion: number | null;
  average: number | null;
  overdue: number;
}

interface ClassLine extends Stats {
  id: string;
  name: string;
  teacher: string;
  mine: boolean;
  lastSetAt: string | null;
}

interface TeacherLine {
  id: string;
  role: "admin" | "teacher";
  name: string;
  email: string;
  you: boolean;
  /** False for someone who made classes here but has since left the school. */
  inSchool: boolean;
  classes: ClassLine[];
  totals: Stats;
}

interface Invite {
  id: string;
  email: string;
  role: string;
  expiresAt: string;
  expired: boolean;
}

interface Data {
  school: SchoolInfo | null;
  role?: "admin" | "teacher" | "student";
  pupils?: number;
  /** The super admin's view: every teacher, with their classes. */
  teachers?: TeacherLine[];
  classes?: ClassLine[];
  totals?: Stats;
  invites?: Invite[];
  /** The site's admin looking at a school that is not their own. */
  siteAdmin?: boolean;
}

interface InviteResult {
  email: string;
  link?: string;
  emailed?: boolean;
  skipped?: string;
}

const badge: Record<SchoolInfo["status"], string> = {
  pending: "bg-amber-100 text-amber-800",
  trial: "bg-sky-100 text-sky-800",
  active: "bg-emerald-100 text-emerald-800",
  suspended: "bg-slate-200 text-slate-700",
  declined: "bg-red-100 text-red-700",
};

const pct = (value: number | null) => (value === null ? "—" : `${value}%`);

/** Classes with how their pupils are doing; each opens the class's results. */
function ClassTable({ classes }: { classes: ClassLine[] }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-sm [&_td]:px-2 [&_th]:px-2 [&_th]:whitespace-nowrap">
        <thead className="text-xs uppercase tracking-wider text-slate-500">
          <tr>
            <th className="py-1.5 font-semibold">Class</th>
            <th className="py-1.5 text-right font-semibold">Pupils</th>
            <th className="py-1.5 text-right font-semibold">Homework</th>
            <th className="py-1.5 text-right font-semibold">Handed in</th>
            <th className="py-1.5 text-right font-semibold">Average</th>
            <th className="py-1.5 text-right font-semibold">Overdue</th>
            <th className="py-1.5" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {classes.map((c) => (
            <tr key={c.id} className="hover:bg-slate-50">
              <td className="py-2 font-semibold">
                <Link href={`/teacher/classes/${c.id}`} className="text-indigo-700 hover:underline">
                  {c.name}
                </Link>
              </td>
              <td className="py-2 text-right tabular-nums">{c.pupils}</td>
              <td className="py-2 text-right tabular-nums">{c.homeworkSet}</td>
              <td className="py-2 text-right tabular-nums">{pct(c.completion)}</td>
              <td className="py-2 text-right">
                <span className={`rounded-md px-1.5 py-0.5 text-xs font-bold tabular-nums ${scoreTone(c.average)}`}>{pct(c.average)}</span>
              </td>
              <td className={`py-2 text-right tabular-nums ${c.overdue ? "font-semibold text-rose-700" : "text-slate-400"}`}>{c.overdue}</td>
              <td className="py-2 text-right">
                <Link href={`/teacher/classes/${c.id}`} aria-label={`Open ${c.name}`} className="inline-flex text-slate-400 hover:text-indigo-600">
                  <ChevronRight size={16} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * A school's home. The super admin (who signed the school up) sees every
 * teacher with their classes and how those pupils are doing, and invites the
 * teachers. A teacher sees only their own classes, and can teach, make
 * classes, invite pupils and set homework.
 */
export default function SchoolPage() {
  const [state, setState] = useState<PageState>("loading");
  const [data, setData] = useState<Data | null>(null);
  const [emails, setEmails] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ good: boolean; text: string } | null>(null);
  const [results, setResults] = useState<InviteResult[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [showAuth, setShowAuth] = useState(false);

  // The site's admin opens any school as /school?id=<school>.
  const [viewId, setViewId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const id = new URLSearchParams(window.location.search).get("id");
    setViewId(id);
    const res = await fetch(`/api/school${id ? `?schoolId=${encodeURIComponent(id)}` : ""}`, { cache: "no-store" });
    const body = await res.json().catch(() => null);
    const next = stateFor(res.status, body);
    if (next === "ready") setData(body);
    setState(next);
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  async function post(payload: Record<string, unknown>, key: string): Promise<Record<string, unknown> | null> {
    setBusy(key);
    setMessage(null);
    const res = await fetch("/api/school", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(viewId ? { ...payload, schoolId: viewId } : payload),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(null);
    if (!res?.ok) {
      setMessage({ good: false, text: body.error || "That did not work. Try again." });
      return null;
    }
    return body;
  }

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    const body = await post({ action: "invite", emails, role: "teacher" }, "invite");
    if (!body) return;
    const list = (body.results as InviteResult[]) ?? [];
    setResults(list);
    const sent = list.filter((r) => r.link).length;
    setMessage({ good: true, text: sent ? `${sent} invitation${sent === 1 ? "" : "s"} made.` : "Nobody new to invite." });
    setEmails("");
    void load();
  }

  async function copy(link: string) {
    await navigator.clipboard.writeText(link).catch(() => undefined);
    setCopied(link);
    setTimeout(() => setCopied(null), 1500);
  }

  const school = data?.school ?? null;
  const isAdmin = data?.role === "admin";
  const isStaff = data?.role === "admin" || data?.role === "teacher";
  const totals = data?.totals ?? null;
  // Links to the class and homework pages carry the school when the site's admin is looking at it.
  const asSchool = data?.siteAdmin && school ? `?schoolId=${school.id}` : "";

  /** After signing in here: a KS2 school's pupils go straight to KS2, a GCSE school's to their homework. */
  async function afterSignIn() {
    setShowAuth(false);
    setState("loading");
    const res = await fetch("/api/school", { cache: "no-store" });
    const body = await res.json().catch(() => null);
    if (body?.role === "student" && body.school?.access) {
      window.location.href = body.school.stage === "ks2" ? "/ks2" : "/gcse";
      return;
    }
    setData(body);
    setState(stateFor(res.status, body));
  }

  if (state === "signed_out") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-indigo-50 to-white px-4 text-slate-900">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm">
          <School className="mx-auto h-9 w-9 text-indigo-600" />
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight">Mathrix for schools</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Teachers and pupils: sign in with the email your school invited. New to Mathrix? Sign your school up for a free 30-day trial.
          </p>
          <button
            type="button"
            onClick={() => setShowAuth(true)}
            className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700"
          >
            Sign in
          </button>
          <Link href="/schools" className="mt-2 block w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50">
            Sign up your school
          </Link>
          <Link href="/" className="mt-4 inline-block text-sm font-semibold text-slate-500 hover:text-slate-800">
            Back to Mathrix
          </Link>
        </div>
        {showAuth && <AuthModal initialTab="signin" route onClose={() => setShowAuth(false)} onAuthenticated={() => void afterSignIn()} />}
      </div>
    );
  }

  return (
    <TeacherShell
      title={school?.name ?? "Your school"}
      back={data?.siteAdmin ? { href: "/admin/dashboard", label: "Admin dashboard" } : { href: "/", label: "Mathrix" }}
      state={state}
      wide
      actions={<AdminLink />}
      setupText="Schools need one script run first: scripts/sql/schools.sql, in the Supabase SQL editor."
    >
      {!school && (
        <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <School className="mx-auto h-8 w-8 text-indigo-600" />
          <p className="mt-3 text-lg font-bold">You are not in a school yet</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Teachers join when their school&apos;s admin invites them by email, and pupils when their teacher does. Open the link in your
            invitation email to join.
          </p>
          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
            <Link href="/schools" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
              Sign up a school
            </Link>

          </div>
        </div>
      )}

      {school && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{school.name}</h1>
              <p className="mt-1 text-sm text-slate-600">
                {data?.siteAdmin
                  ? "You are looking at this school as Mathrix's admin: you can see and change everything here."
                  : isAdmin
                  ? "You are this school's super admin: you see every teacher's classes, and invite the teachers."
                  : isStaff
                    ? "You are a teacher at this school."
                    : "You are a pupil at this school."}
              </p>
            </div>
            <span className={`rounded-full px-3 py-1 text-sm font-bold ${badge[school.status]}`}>{school.label}</span>
          </div>

          {school.status === "pending" && (
            <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
              Thanks for signing up. We are checking your school&apos;s details and will email you when it is approved, usually the
              same day. Then you can invite your teachers.
            </p>
          )}
          {(school.status === "suspended" || school.status === "declined" || (!school.access && school.status !== "pending")) && (
            <p className="mt-4 rounded-2xl border border-slate-200 bg-slate-100 p-4 text-sm leading-relaxed text-slate-800">
              Your school&apos;s access has ended. Email <a className="font-semibold underline" href="mailto:admin@mathrix.co.uk">admin@mathrix.co.uk</a> to carry on.
            </p>
          )}

          {school.access && (
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {school.stage === "ks2" ? (
                <Link href="/ks2" className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-5 text-white shadow-sm hover:shadow-md">
                  <GraduationCap className="h-8 w-8 shrink-0" />
                  <span>
                    <span className="block text-lg font-extrabold">KS2</span>
                    <span className="text-sm text-indigo-100">The KS2 syllabus: lessons, practice, SATs and 11+</span>
                  </span>
                </Link>
              ) : (
                <Link href="/gcse" className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 p-5 text-white shadow-sm hover:shadow-md">
                  <GraduationCap className="h-8 w-8 shrink-0" />
                  <span>
                    <span className="block text-lg font-extrabold">GCSE maths</span>
                    <span className="text-sm text-indigo-100">Topic tests, past papers and revision for every board</span>
                  </span>
                </Link>
              )}
              {!isStaff ? (
                <Link href="/homework" className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 hover:border-indigo-300">
                  <ClipboardList className="h-7 w-7 shrink-0 text-indigo-600" />
                  <span>
                    <span className="block text-lg font-extrabold">My homework</span>
                    <span className="text-sm text-slate-600">What your teachers have set</span>
                  </span>
                </Link>
              ) : (
                <Link href={school.stage === "ks2" ? "/ks2/curriculum" : "/syllabus"} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 hover:border-indigo-300">
                  <BookOpen className="h-7 w-7 shrink-0 text-indigo-600" />
                  <span>
                    <span className="block text-lg font-extrabold">{school.stage === "ks2" ? "KS2 curriculum" : "GCSE syllabus"}</span>
                    <span className="text-sm text-slate-600">{school.stage === "ks2" ? "Every subject, year by year" : "Every board's topics, by tier"}</span>
                  </span>
                </Link>
              )}
            </div>
          )}

          {isStaff && (
            <>
              <div className={`mt-6 grid grid-cols-2 gap-3 ${isAdmin ? "sm:grid-cols-6" : "sm:grid-cols-5"}`}>
                {(isAdmin
                  ? [
                      { label: "Teachers", value: String(data?.teachers?.filter((t) => t.inSchool).length ?? 0) },
                      { label: "Pupils", value: String(data?.pupils ?? 0) },
                      { label: "Classes", value: String(data?.classes?.length ?? 0) },
                      { label: "Homework set", value: String(totals?.homeworkSet ?? 0) },
                      { label: "Handed in", value: pct(totals?.completion ?? null) },
                      { label: "Average mark", value: pct(totals?.average ?? null) },
                    ]
                  : [
                      { label: "Your classes", value: String(data?.classes?.length ?? 0) },
                      { label: "Pupils", value: String(totals?.pupils ?? 0) },
                      { label: "Homework set", value: String(totals?.homeworkSet ?? 0) },
                      { label: "Handed in", value: pct(totals?.completion ?? null) },
                      { label: "Average mark", value: pct(totals?.average ?? null) },
                    ]
                ).map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-2xl font-extrabold">{stat.value}</p>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{stat.label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href={school.stage === "ks2" ? "/teacher/teach" : "/teacher"}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50"
                >
                  <Presentation size={15} /> Teach a lesson
                </Link>
                <Link href={`/teacher/classes${asSchool}`} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50">
                  <UserPlus size={15} /> {data?.siteAdmin ? "Classes and pupils" : "Add a class or pupils"}
                </Link>
                <Link href={`/teacher/assign${asSchool}`} className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
                  <ClipboardList size={15} /> Set homework
                </Link>
              </div>

              {message && (
                <p className={`mt-4 rounded-xl px-3 py-2 text-sm ${message.good ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{message.text}</p>
              )}

              {!isAdmin && (
                <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold">Your classes</h2>
                    <Link href="/teacher/classes" className="text-sm font-semibold text-indigo-600 hover:underline">
                      Make a class
                    </Link>
                  </div>
                  {(data?.classes ?? []).length === 0 ? (
                    <p className="mt-2 text-sm text-slate-500">No classes yet. Make one from &quot;Add a class or pupils&quot;, then invite your pupils by email.</p>
                  ) : (
                    <ClassTable classes={data!.classes!} />
                  )}
                </section>
              )}

              {isAdmin && (
                <section className="mt-6">
                  <h2 className="text-lg font-bold">Teachers and their classes</h2>
                  <p className="text-sm text-slate-600">How each teacher&apos;s pupils are doing. Press a class to see every pupil&apos;s results.</p>
                  <div className="mt-3 space-y-3">
                    {(data?.teachers ?? []).map((t) => (
                      <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-bold">
                              {t.name || t.email}
                              {t.you && <span className="ml-1 font-normal text-slate-500">(you)</span>}
                              {t.role === "admin" && (
                                <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">
                                  <Shield size={11} /> Super admin
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-slate-500">
                              {t.name ? `${t.email} · ` : ""}
                              {t.classes.length} class{t.classes.length === 1 ? "" : "es"} · {t.totals.pupils} pupil{t.totals.pupils === 1 ? "" : "s"}
                              {t.totals.homeworkSet ? ` · ${pct(t.totals.completion)} handed in · average ${pct(t.totals.average)}` : ""}
                            </p>
                          </div>
                          {!t.you && t.inSchool && (
                            <span className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={!!busy}
                                onClick={async () => (await post({ action: "setRole", userId: t.id, role: t.role === "admin" ? "teacher" : "admin" }, t.id)) && load()}
                                className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold hover:bg-slate-50"
                              >
                                {t.role === "admin" ? "Make teacher" : "Make super admin"}
                              </button>
                              <button
                                type="button"
                                disabled={!!busy}
                                onClick={async () => {
                                  if (!window.confirm(`Remove ${t.name || t.email} from ${school.name}? Their classes leave the school with them.`)) return;
                                  if (await post({ action: "removeMember", userId: t.id }, t.id)) void load();
                                }}
                                className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                aria-label={`Remove ${t.name || t.email}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </span>
                          )}
                        </div>
                        {t.classes.length === 0 ? (
                          <p className="mt-3 text-sm text-slate-500">No classes yet.</p>
                        ) : (
                          <ClassTable classes={t.classes} />
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {isAdmin && school.status !== "pending" && (
                <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="flex items-center gap-2 font-bold">
                    <Mail size={16} className="text-indigo-600" /> Invite teachers
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Type their school email addresses. Each gets an email with a link to join. A teacher sees only their own classes: they can
                    teach, make classes, invite their pupils and set homework.
                  </p>
                  <form onSubmit={invite} className="mt-3 space-y-2">
                    <textarea
                      value={emails}
                      onChange={(e) => setEmails(e.target.value)}
                      rows={3}
                      placeholder={"j.smith@school.org.uk\na.khan@school.org.uk"}
                      aria-label="Teachers' email addresses"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                    />
                    <button
                      type="submit"
                      disabled={busy === "invite" || !emails.trim()}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {busy === "invite" && <Loader2 className="h-4 w-4 animate-spin" />} Send invitations
                    </button>
                  </form>

                  {results.length > 0 && (
                    <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {results.map((r) => (
                        <li key={r.email} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                          <span className="font-medium">{r.email}</span>
                          {r.skipped ? (
                            <span className="text-slate-500">{r.skipped}</span>
                          ) : (
                            <span className="flex items-center gap-2">
                              <span className={r.emailed ? "text-emerald-700" : "text-amber-700"}>{r.emailed ? "Emailed" : "Not emailed: send the link"}</span>
                              <button
                                type="button"
                                onClick={() => r.link && copy(r.link)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold hover:bg-slate-50"
                              >
                                {copied === r.link ? <Check size={12} /> : <Copy size={12} />} {copied === r.link ? "Copied" : "Copy link"}
                              </button>
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}

                  {(data?.invites?.length ?? 0) > 0 && (
                    <div className="mt-5">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Waiting to join</p>
                      <ul className="mt-2 divide-y divide-slate-100">
                        {data!.invites!.map((i) => (
                          <li key={i.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                            <span>
                              {i.email}
                              {i.expired && <span className="ml-2 text-xs font-semibold text-red-600">link ran out</span>}
                            </span>
                            <button
                              type="button"
                              disabled={!!busy}
                              onClick={async () => (await post({ action: "revokeInvite", id: i.id }, i.id)) && load()}
                              className="text-xs font-semibold text-slate-500 hover:text-red-600"
                            >
                              Cancel
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </>
      )}
    </TeacherShell>
  );
}

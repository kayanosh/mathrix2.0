"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Check, ClipboardList, Copy, GraduationCap, Loader2, Mail, Presentation, School, Shield, Trash2, Users } from "lucide-react";
import AuthModal from "@/components/AuthModal";
import TeacherShell, { stateFor, type PageState } from "@/components/homework/TeacherShell";

interface SchoolInfo {
  id: string;
  name: string;
  status: "pending" | "trial" | "active" | "suspended" | "declined";
  stage: "ks2" | "gcse";
  access: boolean;
  label: string;
}

interface Staff {
  id: string;
  role: "admin" | "teacher";
  name: string;
  email: string;
  classes: number;
  you: boolean;
}

interface ClassLine {
  id: string;
  name: string;
  teacher: string;
  pupils: number;
  joinCode: string | null;
  mine: boolean;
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
  staff?: Staff[];
  classes?: ClassLine[];
  invites?: Invite[];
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

/** A school at a glance: its access, its teachers and classes, and inviting more teachers. */
export default function SchoolPage() {
  const [state, setState] = useState<PageState>("loading");
  const [data, setData] = useState<Data | null>(null);
  const [emails, setEmails] = useState("");
  const [inviteRole, setInviteRole] = useState<"teacher" | "admin">("teacher");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ good: boolean; text: string } | null>(null);
  const [results, setResults] = useState<InviteResult[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [showAuth, setShowAuth] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/school", { cache: "no-store" });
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
      body: JSON.stringify(payload),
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
    const body = await post({ action: "invite", emails, role: inviteRole }, "invite");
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
      back={{ href: "/", label: "Mathrix" }}
      state={state}
      wide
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
                {isAdmin ? "You are an admin of this school." : isStaff ? "You are a teacher at this school." : "You are a pupil at this school."}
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
              <div className="mt-6 grid grid-cols-3 gap-3">
                {[
                  { label: "Staff", value: data?.staff?.length ?? 0 },
                  { label: "Pupils", value: data?.pupils ?? 0 },
                  { label: "Classes", value: data?.classes?.length ?? 0 },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-2xl font-extrabold">{stat.value}</p>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{stat.label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/teacher/classes" className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50">
                  <Users size={15} /> My classes
                </Link>
                <Link href="/teacher/assign" className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
                  <ClipboardList size={15} /> Set homework
                </Link>
                <Link
                  href={school.stage === "ks2" ? "/teacher/teach" : "/teacher"}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50"
                >
                  <Presentation size={15} /> Teach a lesson
                </Link>
              </div>

              {message && (
                <p className={`mt-4 rounded-xl px-3 py-2 text-sm ${message.good ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{message.text}</p>
              )}

              {isAdmin && school.status !== "pending" && (
                <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="flex items-center gap-2 font-bold">
                    <Mail size={16} className="text-indigo-600" /> Invite teachers
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Type their school email addresses. Each gets an email with a link to join; you can also copy the link and send it yourself.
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
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={inviteRole}
                        onChange={(e) => setInviteRole(e.target.value as "teacher" | "admin")}
                        aria-label="Role"
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="teacher">As teachers</option>
                        <option value="admin">As admins (can invite and remove staff)</option>
                      </select>
                      <button
                        type="submit"
                        disabled={busy === "invite" || !emails.trim()}
                        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {busy === "invite" && <Loader2 className="h-4 w-4 animate-spin" />} Send invitations
                      </button>
                    </div>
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
                              {i.email} <span className="text-slate-500">({i.role})</span>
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

              <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="font-bold">Staff</h2>
                <ul className="mt-2 divide-y divide-slate-100">
                  {(data?.staff ?? []).map((m) => (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                      <span>
                        <span className="font-semibold">{m.name || m.email}</span>
                        {m.you && <span className="ml-1 text-slate-500">(you)</span>}
                        <span className="ml-2 text-slate-500">{m.name ? m.email : ""}</span>
                        <span className="ml-2 text-slate-500">
                          · {m.classes} class{m.classes === 1 ? "" : "es"}
                        </span>
                      </span>
                      <span className="flex items-center gap-2">
                        {m.role === "admin" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">
                            <Shield size={11} /> Admin
                          </span>
                        )}
                        {isAdmin && !m.you && (
                          <>
                            <button
                              type="button"
                              disabled={!!busy}
                              onClick={async () => (await post({ action: "setRole", userId: m.id, role: m.role === "admin" ? "teacher" : "admin" }, m.id)) && load()}
                              className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold hover:bg-slate-50"
                            >
                              {m.role === "admin" ? "Make teacher" : "Make admin"}
                            </button>
                            <button
                              type="button"
                              disabled={!!busy}
                              onClick={async () => {
                                if (!window.confirm(`Remove ${m.name || m.email} from ${school.name}? Their classes leave the school with them.`)) return;
                                if (await post({ action: "removeMember", userId: m.id }, m.id)) void load();
                              }}
                              className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              aria-label={`Remove ${m.name || m.email}`}
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold">Classes</h2>
                  <Link href="/teacher/classes" className="text-sm font-semibold text-indigo-600 hover:underline">
                    Make a class
                  </Link>
                </div>
                {(data?.classes ?? []).length === 0 ? (
                  <p className="mt-2 text-sm text-slate-500">No classes yet. Each teacher makes their own from &quot;My classes&quot; and invites their pupils there.</p>
                ) : (
                  <table className="mt-3 w-full text-left text-sm">
                    <thead className="text-xs uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="py-1.5 font-semibold">Class</th>
                        <th className="py-1.5 font-semibold">Teacher</th>
                        <th className="py-1.5 font-semibold">Pupils</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data!.classes!.map((c) => (
                        <tr key={c.id}>
                          <td className="py-2 font-semibold">
                            {c.mine ? (
                              <Link href={`/teacher/classes/${c.id}`} className="text-indigo-600 hover:underline">
                                {c.name}
                              </Link>
                            ) : (
                              c.name
                            )}
                          </td>
                          <td className="py-2 text-slate-700">{c.teacher}</td>
                          <td className="py-2 text-slate-700">{c.pupils}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>
            </>
          )}
        </>
      )}
    </TeacherShell>
  );
}

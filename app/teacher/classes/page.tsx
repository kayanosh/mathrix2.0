"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, Check, ClipboardList, Copy, Mail, Pencil, Plus, Trash2, UserPlus, Users } from "lucide-react";
import AdminTeachersLink from "@/components/homework/AdminTeachersLink";
import ActionDialog from "@/components/homework/ActionDialog";
import type { DialogSpec } from "@/lib/homework/dialog";
import TeacherShell, { stateFor, type PageState } from "@/components/homework/TeacherShell";

interface Member {
  id: string;
  name: string;
  hasLogin: boolean;
}

interface ClassRow {
  id: string;
  name: string;
  join_code: string;
  school: string | null;
  members: Member[];
  /** How many pieces of homework are set, and how many hand-ins are still to come. */
  homeworkSet?: number;
  toComeIn?: number;
  /** Pupils invited who have not joined yet. */
  invites?: Array<{ id: string; email: string; name: string; expired: boolean }>;
  /** Whose class it is, when the site's admin is looking at a whole school. */
  teacherName?: string;
}

interface InviteResult {
  email: string;
  name: string;
  link?: string;
  emailed?: boolean;
  skipped?: string;
}

async function post(body: Record<string, unknown>) {
  const res = await fetch("/api/classes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

/** A teacher's classes: make a class, invite its pupils by email, follow their homework. */
export default function TeacherClassesPage() {
  const [state, setState] = useState<PageState>("loading");
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [newName, setNewName] = useState("");
  const [school, setSchool] = useState<{ name: string; stage: string; approved: boolean } | null>(null);
  const [siteAdmin, setSiteAdmin] = useState(false);
  // The site's admin looking at one school's classes: /teacher/classes?schoolId=…
  const [viewingSchool, setViewingSchool] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [names, setNames] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  // What happened to each invitation just sent, by class.
  const [sent, setSent] = useState<Record<string, InviteResult[]>>({});
  const [copied, setCopied] = useState<string | null>(null);
  // The box asking to confirm a change, or to type a name.
  const [dialog, setDialog] = useState<DialogSpec | null>(null);

  async function load() {
    const schoolId = new URLSearchParams(window.location.search).get("schoolId");
    const res = await fetch(`/api/classes${schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : ""}`);
    const data = await res.json().catch(() => null);
    const next = stateFor(res.status, data);
    setState(next);
    if (next === "ready") {
      setClasses(data?.classes ?? []);
      setSchool(data?.school ?? null);
      setSiteAdmin(!!data?.siteAdmin);
      setViewingSchool(data?.viewingSchoolId ?? null);
    }
  }

  useEffect(() => {
    queueMicrotask(() => void load());
  }, []);

  async function createClass(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setMessage("");
    const { ok, data } = await post({ action: "create", name: newName.trim() });
    if (!ok) setMessage(data.error || "Could not create the class.");
    setNewName("");
    setCreating(false);
    void load();
  }

  async function invite(c: ClassRow) {
    const typed = (names[c.id] || "").trim();
    if (!typed) return;
    setAdding(c.id);
    setMessage("");
    const { ok, status, data } = await post({ action: "invitePupils", classId: c.id, pupils: typed });
    setAdding(null);
    if (!ok) {
      if (status === 503 && data.setupNeeded) setState("setup");
      else setMessage(data.error || "Could not send those invitations.");
      return;
    }
    setNames((n) => ({ ...n, [c.id]: "" }));
    setSent((all) => ({ ...all, [c.id]: data.results ?? [] }));
    void load();
  }

  async function copy(link: string) {
    await navigator.clipboard?.writeText(link).catch(() => undefined);
    setCopied(link);
    setTimeout(() => setCopied(null), 1500);
  }

  /** A pupil who used a passcode: invite an email for the same account, so their work is kept. */
  function moveToEmail(c: ClassRow, pupil: Member) {
    setDialog({
      title: `Invite ${pupil.name} by email`,
      body: <p>Passcodes are switched off. Type the pupil&apos;s email, or a parent&apos;s. Opening the invitation sets a password for {pupil.name}&apos;s account, and keeps their homework and stars.</p>,
      input: { label: "Email", placeholder: "parent@example.com", mustChange: true },
      confirmLabel: "Send invitation",
      busyLabel: "Sending…",
      onConfirm: async (email) => {
        const { ok, data } = await post({ action: "invitePupil", classId: c.id, pupilId: pupil.id, email });
        if (!ok) return data.error || "Could not send the invitation.";
        setSent((all) => ({ ...all, [c.id]: data.results ?? [] }));
        await load();
        return null;
      },
    });
  }

  /**
   * Sends a change, then reloads the classes before the box closes, so what
   * the teacher sees afterwards already shows it. Resolves with the error to
   * show in the box, or null.
   */
  async function change(body: Record<string, unknown>, failed: string): Promise<string | null> {
    const { ok, data } = await post(body);
    if (!ok) return data.error || failed;
    await load();
    return null;
  }

  function renamePupil(c: ClassRow, pupil: Member) {
    setDialog({
      title: `Change ${pupil.name}'s name`,
      body: <p>This is the name they pick when they sign in, and the name on your results.</p>,
      input: { label: "Name", initial: pupil.name, mustChange: true },
      confirmLabel: "Change name",
      onConfirm: (name) => change({ action: "renamePupil", classId: c.id, pupilId: pupil.id, name }, "Could not change the name."),
    });
  }

  function renameClass(c: ClassRow) {
    setDialog({
      title: "Rename class",
      body: <p>Pupils see the new name when they sign in. The class code stays the same.</p>,
      input: { label: "Class name", initial: c.name, mustChange: true },
      confirmLabel: "Rename",
      onConfirm: (name) => change({ action: "renameClass", classId: c.id, name }, "Could not rename the class."),
    });
  }

  function deleteClass(c: ClassRow) {
    setDialog({
      title: `Delete ${c.name}?`,
      body: (
        <>
          <p>
            This deletes the class, its homework and every answer to it. Pupils who joined by email keep their own accounts.
          </p>
          <p className="font-semibold text-rose-700">It cannot be undone.</p>
        </>
      ),
      input: { label: `Type the class name, ${c.name}, to confirm`, placeholder: c.name, mustMatch: c.name },
      confirmLabel: "Delete class",
      busyLabel: "Deleting…",
      danger: true,
      onConfirm: (typed) => change({ action: "deleteClass", classId: c.id, confirm: typed }, "Could not delete the class."),
    });
  }

  function removePupil(c: ClassRow, pupil: Member) {
    setDialog({
      title: `Remove ${pupil.name}?`,
      body: (
        <>
          <p>
            {pupil.name} is taken out of {c.name} and stops getting its homework.
          </p>
          <p className="font-semibold text-rose-700">It cannot be undone.</p>
        </>
      ),
      confirmLabel: "Remove pupil",
      busyLabel: "Removing…",
      danger: true,
      onConfirm: () => change({ action: "removePupil", classId: c.id, pupilId: pupil.id }, "Could not remove the pupil."),
    });
  }

  return (
    <TeacherShell title="My classes" back={viewingSchool ? { href: `/school?id=${viewingSchool}`, label: school?.name ?? "School" } : { href: "/school", label: "School" }} state={state}
      actions={
        <>
          <Link href="/school" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-50">
            My school
          </Link>
          <AdminTeachersLink />
        </>
      }
    >
      <h1 className="text-2xl font-bold tracking-tight">{viewingSchool ? `${school?.name ?? "School"}: every class` : "My classes"}</h1>
      <p className="mt-1 text-sm text-slate-600">
        Invite your pupils by email: the pupil&apos;s own, or a parent&apos;s for younger pupils. Each gets a link to set a password, then sees
        the class&apos;s homework{school?.stage === "ks2" ? " and the KS2 pages" : ""}, with a notification each time you set some.
      </p>
      {viewingSchool && (
        <p className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm text-indigo-900">
          You are looking at this school&apos;s classes as Mathrix&apos;s admin. You can invite pupils, rename, remove and delete here.
        </p>
      )}
      {!school?.approved && !siteAdmin && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {school ? `${school.name} is waiting for approval. You can make classes once it is approved.` : "Your account is not in a school yet. Ask your school's Mathrix admin to invite you, or "}
          {!school && (
            <Link href="/schools" className="font-semibold underline">
              sign your school up
            </Link>
          )}
        </p>
      )}

      {message && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">{message}</p>}

      {!viewingSchool && (
      <form onSubmit={createClass} className="mt-5 rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-3 flex items-center gap-2 font-bold">
          <Plus size={16} /> Create a class
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={school?.stage === "ks2" ? "Class name, such as 5 Falcons" : "Class name, such as 10X Maths"}
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
          />
          <button
            type="submit"
            disabled={creating || !newName.trim()}
            className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {creating ? "Creating…" : "Create"}
          </button>
        </div>
      </form>
      )}

      {classes.length === 0 ? (
        <p className="py-10 text-center text-slate-500">No classes yet. Create one above.</p>
      ) : (
        <div className="mt-5 space-y-5">
          {classes.map((c) => (
            <section key={c.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-lg font-bold">
                    <Users size={17} className="text-indigo-600" /> {c.name}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {c.teacherName ? `${c.teacherName} · ` : c.school ? `${c.school} · ` : ""}
                    {c.members.length} {c.members.length === 1 ? "pupil" : "pupils"}
                    {c.homeworkSet ? ` · ${c.homeworkSet} homework set` : ""}
                  </p>
                  {!!c.toComeIn && (
                    <p className="mt-1 inline-block rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                      {c.toComeIn} still to come in
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/teacher/assign?classId=${c.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    <ClipboardList size={14} /> Set homework
                  </Link>
                  <Link
                    href={`/teacher/classes/${c.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <BarChart3 size={14} /> Results
                  </Link>
                </div>
              </div>

              {c.members.length > 0 && (
                <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-100">
                  {c.members.map((m) => (
                    <li key={m.id} className="flex items-center gap-3 px-3 py-2">
                      <Link href={`/teacher/classes/${c.id}/pupil/${m.id}`} className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900 hover:text-indigo-700 hover:underline">
                        {m.name}
                      </Link>
                      {m.hasLogin && <button
                        type="button"
                        onClick={() => renamePupil(c, m)}
                        className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-100 hover:text-slate-700"
                        title="Change this pupil's name"
                        aria-label={`Change ${m.name}'s name`}
                      >
                        <Pencil size={14} />
                      </button>}
                      {m.hasLogin && (
                        <button
                          type="button"
                          onClick={() => moveToEmail(c, m)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                          title="Passcodes are switched off: invite this pupil by email to keep their work"
                        >
                          <Mail size={13} /> Passcode off: invite by email
                        </button>
                      )}
                      <button type="button" onClick={() => removePupil(c, m)} className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600" title="Remove from class" aria-label={`Remove ${m.name} from the class`}>
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {(c.invites?.length ?? 0) > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Invited, not joined yet</p>
                  <ul className="mt-1.5 divide-y divide-slate-100 rounded-xl border border-slate-100">
                    {c.invites!.map((i) => (
                      <li key={i.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                        <span className="min-w-0 flex-1 truncate">
                          {i.name && <span className="font-medium text-slate-900">{i.name} </span>}
                          <span className="text-slate-500">{i.email}</span>
                          {i.expired && <span className="ml-2 text-xs font-semibold text-red-600">link ran out</span>}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            const { ok } = await post({ action: "revokePupilInvite", classId: c.id, id: i.id });
                            if (ok) void load();
                          }}
                          className="text-xs font-semibold text-slate-400 hover:text-rose-600"
                        >
                          Cancel
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-4">
                <label htmlFor={`names-${c.id}`} className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <UserPlus size={15} /> Invite pupils
                </label>
                <p className="mt-0.5 text-xs text-slate-500">
                  One pupil on each line: their name, then the email to invite (the pupil&apos;s own, or a parent&apos;s).
                </p>
                <textarea
                  id={`names-${c.id}`}
                  value={names[c.id] || ""}
                  onChange={(e) => setNames((n) => ({ ...n, [c.id]: e.target.value }))}
                  rows={3}
                  placeholder={"Amara Khan, amara.parent@example.com\nBen Taylor, ben.t@example.com"}
                  className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
                <button
                  type="button"
                  onClick={() => invite(c)}
                  disabled={adding === c.id || !(names[c.id] || "").trim()}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                >
                  <Mail size={14} /> {adding === c.id ? "Sending…" : "Send invitations"}
                </button>
                {(sent[c.id]?.length ?? 0) > 0 && (
                  <ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {sent[c.id].map((r) => (
                      <li key={r.email} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                        <span>
                          {r.name && <span className="font-medium">{r.name} </span>}
                          <span className="text-slate-500">{r.email}</span>
                        </span>
                        {r.skipped ? (
                          <span className="text-xs text-slate-500">{r.skipped}</span>
                        ) : (
                          <span className="flex items-center gap-2">
                            <span className={`text-xs font-semibold ${r.emailed ? "text-emerald-700" : "text-amber-700"}`}>{r.emailed ? "Emailed" : "Not emailed: send the link"}</span>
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
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-1 gap-y-1 border-t border-slate-100 pt-3 text-xs font-semibold text-slate-600">
                <button type="button" onClick={() => renameClass(c)} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 hover:bg-slate-100">
                  <Pencil size={13} /> Rename class
                </button>
                <button type="button" onClick={() => deleteClass(c)} className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                  <Trash2 size={13} /> Delete class
                </button>
              </div>
            </section>
          ))}
        </div>
      )}

      <ActionDialog spec={dialog} onClose={() => setDialog(null)} />
    </TeacherShell>
  );
}

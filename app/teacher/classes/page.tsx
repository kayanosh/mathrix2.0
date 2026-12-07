"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, ClipboardList, Copy, KeyRound, Loader2, Pencil, Plus, Printer, Trash2, UserPlus, Users } from "lucide-react";
import AdminTeachersLink from "@/components/homework/AdminTeachersLink";
import ActionDialog from "@/components/homework/ActionDialog";
import LoginSheet from "@/components/homework/LoginSheet";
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
}

interface Slips {
  className: string;
  joinCode: string;
  pupils: Array<{ id: string; name: string; passcode: string }>;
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

/** A teacher's classes: make a class, add pupils by name, hand out their logins. */
export default function TeacherClassesPage() {
  const [state, setState] = useState<PageState>("loading");
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [newName, setNewName] = useState("");
  const [newSchool, setNewSchool] = useState("");
  const [creating, setCreating] = useState(false);
  const [names, setNames] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [slips, setSlips] = useState<Slips | null>(null);
  // The box asking to confirm a change, or to type a name; and a pupil whose new passcode is being made.
  const [dialog, setDialog] = useState<DialogSpec | null>(null);
  const [busyPupil, setBusyPupil] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/classes");
    const data = await res.json().catch(() => null);
    const next = stateFor(res.status, data);
    setState(next);
    if (next === "ready") setClasses(data?.classes ?? []);
  }

  useEffect(() => {
    queueMicrotask(() => void load());
  }, []);

  async function createClass(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setMessage("");
    const { ok, data } = await post({ action: "create", name: newName.trim(), school: newSchool.trim() });
    if (!ok) setMessage(data.error || "Could not create the class.");
    setNewName("");
    setNewSchool("");
    setCreating(false);
    void load();
  }

  async function addPupils(c: ClassRow) {
    const typed = (names[c.id] || "").trim();
    if (!typed) return;
    setAdding(c.id);
    setMessage("");
    const { ok, status, data } = await post({ action: "addPupils", classId: c.id, names: typed });
    setAdding(null);
    if (!ok) {
      if (status === 503 && data.setupNeeded) setState("setup");
      else setMessage(data.error || "Could not add those pupils.");
      return;
    }
    setNames((n) => ({ ...n, [c.id]: "" }));
    setSlips({ className: c.name, joinCode: data.joinCode, pupils: data.created });
    if (data.notAdded > 0) setMessage(`${data.notAdded} could not be added. Try those again.`);
    void load();
  }

  /** One pupil's new passcode. No box to confirm: the old slip just stops working. */
  async function newPasscode(c: ClassRow, pupil: Member) {
    setBusyPupil(pupil.id);
    setMessage("");
    const { ok, data } = await post({ action: "resetPasscode", classId: c.id, pupilId: pupil.id });
    setBusyPupil(null);
    if (!ok) {
      setMessage(data.error || "Could not make a new passcode.");
      return;
    }
    setSlips({ className: c.name, joinCode: data.joinCode, pupils: [data.pupil] });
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

  function newSlipsForAll(c: ClassRow) {
    setDialog({
      title: `New passcodes for ${c.name}?`,
      body: (
        <p>
          All {c.members.length} {c.members.length === 1 ? "pupil" : "pupils"} get a new passcode, and their old ones stop working. You will get a new set of slips to print.
        </p>
      ),
      confirmLabel: "Make new passcodes",
      busyLabel: "Making passcodes…",
      onConfirm: async () => {
        const { ok, data } = await post({ action: "resetAllPasscodes", classId: c.id });
        if (!ok) return data.error || "Could not make new passcodes.";
        setSlips({ className: c.name, joinCode: data.joinCode, pupils: data.pupils });
        return null;
      },
    });
  }

  function deleteClass(c: ClassRow) {
    setDialog({
      title: `Delete ${c.name}?`,
      body: (
        <>
          <p>
            This deletes the class, its {c.members.length} {c.members.length === 1 ? "pupil's login" : "pupils' logins"}, all their homework answers and their stars.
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
            {pupil.name} is taken out of {c.name}. Their login, their homework answers and their stars are deleted.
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
    <TeacherShell title="My classes" back={{ href: "/teacher", label: "Teacher tools" }} state={state}
      actions={
        <>
          <Link href="/school" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-50">
            My school
          </Link>
          <AdminTeachersLink />
        </>
      }
    >
      <h1 className="text-2xl font-bold tracking-tight">My classes</h1>
      <p className="mt-1 text-sm text-slate-600">
        Add your pupils by name. Each gets a login slip with the class code and a passcode: no email needed. Pupils aged 13
        or over with their own email can instead join at mathrix.co.uk/join with the class code.
      </p>
      <p className="mt-1 text-xs text-slate-500">
        What is kept about a pupil: the name you type, a scrambled passcode, their homework answers and marks, and their stars. Removing a pupil or deleting a class deletes
        all of it.
      </p>

      {message && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">{message}</p>}

      <form onSubmit={createClass} className="mt-5 rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-3 flex items-center gap-2 font-bold">
          <Plus size={16} /> Create a class
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Class name, such as 5 Falcons"
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
          />
          <input
            value={newSchool}
            onChange={(e) => setNewSchool(e.target.value)}
            placeholder="School (optional)"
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
                    {c.school ? `${c.school} · ` : ""}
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
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(c.join_code)}
                    className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-sm font-bold tracking-widest text-slate-800 hover:bg-slate-200"
                    title="Class code. Press to copy."
                  >
                    {c.join_code} <Copy size={13} />
                  </button>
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
                          onClick={() => newPasscode(c, m)}
                          disabled={busyPupil === m.id}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-60"
                          title="For a pupil who has lost their passcode"
                        >
                          {busyPupil === m.id ? <Loader2 size={13} className="animate-spin" /> : <KeyRound size={13} />}
                          {busyPupil === m.id ? "Making…" : "New passcode"}
                        </button>
                      )}
                      <button type="button" onClick={() => removePupil(c, m)} className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600" title="Remove from class" aria-label={`Remove ${m.name} from the class`}>
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-4">
                <label htmlFor={`names-${c.id}`} className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <UserPlus size={15} /> Add pupils
                </label>
                <p className="mt-0.5 text-xs text-slate-500">
                  One name on each line. First name and the first letter of the surname is enough, such as &quot;Amara K&quot;.
                </p>
                <textarea
                  id={`names-${c.id}`}
                  value={names[c.id] || ""}
                  onChange={(e) => setNames((n) => ({ ...n, [c.id]: e.target.value }))}
                  rows={3}
                  placeholder={"Amara K\nBen T\nChloe W"}
                  className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
                <button
                  type="button"
                  onClick={() => addPupils(c)}
                  disabled={adding === c.id || !(names[c.id] || "").trim()}
                  className="mt-2 rounded-xl bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                >
                  {adding === c.id ? "Adding…" : "Add and make login slips"}
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-1 gap-y-1 border-t border-slate-100 pt-3 text-xs font-semibold text-slate-600">
                <button type="button" onClick={() => renameClass(c)} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 hover:bg-slate-100">
                  <Pencil size={13} /> Rename class
                </button>
                {c.members.length > 0 && (
                  <button type="button" onClick={() => newSlipsForAll(c)} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 hover:bg-slate-100">
                    <Printer size={13} /> New slips for everyone
                  </button>
                )}
                <button type="button" onClick={() => deleteClass(c)} className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                  <Trash2 size={13} /> Delete class
                </button>
              </div>
            </section>
          ))}
        </div>
      )}

      {slips && <LoginSheet {...slips} onClose={() => setSlips(null)} />}
      <ActionDialog spec={dialog} onClose={() => setDialog(null)} />
    </TeacherShell>
  );
}

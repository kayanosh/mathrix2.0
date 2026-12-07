"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Loader2, Plus, Presentation, Sparkles, Trash2 } from "lucide-react";
import { listAllKS2Topics } from "@/lib/ks2";
import { KS2_TIERS } from "@/lib/ks2-pathway";
import { GCSE_SYLLABUS, tierLabel, type SyllabusBoard } from "@/lib/syllabus";
import { GCSE_BOARDS, gcseTopicId, resolveHomeworkTopic, type HomeworkStage } from "@/lib/homework/topics";
import { scoreTone } from "@/components/homework/ResultsGrid";
import TeacherShell, { stateFor, type PageState } from "@/components/homework/TeacherShell";

interface ClassRow {
  id: string;
  name: string;
  members: Array<{ id: string; name: string }>;
  /** Whose class it is, when the site's admin is setting homework in a whole school. */
  teacherName?: string;
}

interface Draft {
  id: string;
  question: string;
  answer: string;
  /** Other ways to write the answer, separated by commas. */
  accept: string;
  skill: string;
  /** A second answer that did not match the first. */
  check?: string;
}

interface SetHomework {
  id: string;
  kind?: "questions" | "learn";
  title: string;
  topicName: string;
  dueDate: string | null;
  questionCount: number;
  setFor: number;
  handedIn: number;
  average: number | null;
}

const field = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300";
const COUNTS = [5, 8, 10, 12];

let nextId = 0;
const freshId = () => `new-${Date.now().toString(36)}-${nextId++}`;

/**
 * Setting homework: choose the class and the skills, have the questions
 * written, read them, change what needs changing, then set them.
 *
 * Nothing reaches a pupil until the teacher presses "Set this homework". The
 * questions are fixed from then on, so every pupil answers the same ones.
 */
function AssignInner() {
  const params = useSearchParams();
  const router = useRouter();
  const allTopics = useMemo(() => listAllKS2Topics(), []);

  const [state, setState] = useState<PageState>("loading");
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [classId, setClassId] = useState(params.get("classId") || "");
  const [topicId, setTopicId] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [tier, setTier] = useState<string>("secure");
  // KS2, or GCSE maths on a board's syllabus.
  const [stage, setStage] = useState<HomeworkStage>(params.get("stage") === "gcse" ? "gcse" : "ks2");
  const [board, setBoard] = useState<SyllabusBoard>("AQA");
  // The school's stage, when the teacher belongs to one: then there is no choosing.
  const [schoolStage, setSchoolStage] = useState<HomeworkStage | null>(null);
  const [count, setCount] = useState(8);
  const [dueDate, setDueDate] = useState("");
  const [title, setTitle] = useState("");
  const [everyone, setEveryone] = useState(true);
  const [chosen, setChosen] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [writing, setWriting] = useState(false);
  const [setting, setSetting] = useState(false);
  const [message, setMessage] = useState("");
  const [existing, setExisting] = useState<SetHomework[]>([]);
  // Questions to answer, marked by the site; or a skill to learn, done when its star is earned.
  const [mode, setMode] = useState<"questions" | "learn">("questions");

  const topic = useMemo(() => (topicId ? resolveHomeworkTopic(topicId, tier) : null), [topicId, tier]);
  const current = classes.find((c) => c.id === classId) ?? null;
  const topicsBySubject = useMemo(() => {
    const groups = new Map<string, typeof allTopics>();
    for (const t of allTopics) groups.set(t.subjectName, [...(groups.get(t.subjectName) ?? []), t]);
    return [...groups.entries()];
  }, [allTopics]);

  useEffect(() => {
    let live = true;
    // The site's admin setting homework in any school: /teacher/assign?schoolId=…
    const schoolId = params.get("schoolId");
    fetch(`/api/classes${schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : ""}`)
      .then(async (res) => ({ res, body: await res.json().catch(() => null) }))
      .then(({ res, body }) => {
        if (!live) return;
        const next = stateFor(res.status, body);
        if (next === "ready") {
          const list: ClassRow[] = body?.classes ?? [];
          setClasses(list);
          // A school sets homework on its own stage only.
          if (body?.school?.stage === "ks2" || body?.school?.stage === "gcse") {
            setSchoolStage(body.school.stage);
            setStage(body.school.stage);
            setTier(body.school.stage === "gcse" ? "foundation" : "secure");
          }
          setClassId((id) => (list.some((c) => c.id === id) ? id : (list[0]?.id ?? "")));
        }
        setState(next);
      })
      .catch(() => live && setState("missing"));
    return () => {
      live = false;
    };
  }, [params]);

  useEffect(() => {
    if (!classId) return;
    let live = true;
    fetch(`/api/homework?classId=${encodeURIComponent(classId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => live && setExisting(body?.homework ?? []))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [classId]);

  function chooseTopic(id: string) {
    setTopicId(id);
    setSkills([]);
    setDrafts(null);
    setMessage("");
    const next = resolveHomeworkTopic(id, tier);
    setTitle(next ? (next.tierName ? `${next.name} (${next.tierName})` : next.name) : "");
  }

  function switchStage(next: HomeworkStage) {
    if (next === stage) return;
    setStage(next);
    setTier(next === "gcse" ? "foundation" : "secure");
    // Stars are earned in KS2 lessons, so GCSE homework is always questions.
    if (next === "gcse") setMode("questions");
    setTopicId("");
    setSkills([]);
    setDrafts(null);
    setTitle("");
    setMessage("");
  }

  function chooseClass(id: string) {
    setClassId(id);
    setEveryone(true);
    setChosen([]);
  }

  const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  async function write() {
    if (!topic) return;
    setWriting(true);
    setMessage("");
    const res = await fetch("/api/homework", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "draft", topicId, skills, tier, count }),
    });
    const body = await res.json().catch(() => ({}));
    setWriting(false);
    if (!res.ok) {
      setMessage(body.error || "Could not write the questions. Try again.");
      return;
    }
    setDrafts(
      (body.questions ?? []).map((q: { id: string; question: string; answer: string; accept?: string[]; skill?: string; check?: string }) => ({
        id: q.id,
        question: q.question,
        answer: q.answer,
        accept: (q.accept ?? []).join(", "),
        skill: q.skill ?? "",
        check: q.check,
      })),
    );
  }

  function change(id: string, patch: Partial<Draft>) {
    // Once a teacher has changed a flagged answer, the flag has done its job.
    setDrafts((list) => (list ?? []).map((d) => (d.id === id ? { ...d, ...patch, check: "answer" in patch ? undefined : d.check } : d)));
  }

  const usable = (drafts ?? []).filter((d) => d.question.trim() && d.answer.trim());
  const flagged = (drafts ?? []).filter((d) => d.check).length;
  const noPupils = !current || current.members.length === 0;
  const nobodyChosen = !everyone && chosen.length === 0;

  async function setHomework() {
    if (!topic || usable.length === 0) return;
    setSetting(true);
    setMessage("");
    const res = await fetch("/api/homework", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "set",
        classId,
        topicId,
        title,
        skills,
        tier,
        dueDate,
        pupilIds: everyone ? [] : chosen,
        questions: usable.map((d) => ({
          id: d.id,
          question: d.question.trim(),
          answer: d.answer.trim(),
          accept: d.accept.split(",").map((a) => a.trim()).filter(Boolean),
          skill: d.skill || undefined,
        })),
      }),
    });
    const body = await res.json().catch(() => ({}));
    setSetting(false);
    if (!res.ok) {
      if (res.status === 503 && body.setupNeeded) setState("setup");
      else setMessage(body.error || "Could not set the homework.");
      return;
    }
    router.push(`/teacher/homework/${body.id}?sent=${body.told?.saved ?? 0}&emailed=${body.told?.emailed ?? 0}`);
  }

  async function setLearn() {
    if (!topic || skills.length === 0) return;
    setSetting(true);
    setMessage("");
    const res = await fetch("/api/homework", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "setLearn", classId, topicId, title: learnTitle, skills, tier, dueDate, pupilIds: everyone ? [] : chosen }),
    });
    const body = await res.json().catch(() => ({}));
    setSetting(false);
    if (!res.ok) {
      if (res.status === 503 && body.setupNeeded) setState("setup");
      else setMessage(body.error || "Could not set the homework.");
      return;
    }
    router.push(`/teacher/homework/${body.id}?sent=${body.told?.saved ?? 0}&emailed=${body.told?.emailed ?? 0}`);
  }

  // What pupils see a learn homework called, unless the teacher types their own.
  const learnTitle = title && title !== topic?.name ? title : skills.length === 1 ? `Learn: ${skills[0]}` : topic ? `Learn: ${topic.name}` : "";
  const who = (
    <>
      <fieldset className="text-sm font-medium text-slate-700">
        <legend>Who it is for</legend>
        <div className="mt-2 flex gap-4 font-normal">
          <label className="flex cursor-pointer items-center gap-2">
            <input type="radio" checked={everyone} onChange={() => setEveryone(true)} className="h-4 w-4 text-indigo-600" />
            The whole class
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="radio" checked={!everyone} onChange={() => setEveryone(false)} className="h-4 w-4 text-indigo-600" />
            Chosen pupils
          </label>
        </div>
      </fieldset>
    </>
  );
  const chosenPupils = !everyone && current && (
    <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl border border-slate-200 p-2 sm:grid-cols-3">
      {current.members.map((m) => (
        <label key={m.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50">
          <input type="checkbox" checked={chosen.includes(m.id)} onChange={() => setChosen((list) => toggle(list, m.id))} className="h-4 w-4 rounded border-slate-300 text-indigo-600" />
          <span className="truncate">{m.name}</span>
        </label>
      ))}
    </div>
  );

  return (
    <TeacherShell title="Set homework" back={{ href: "/teacher/classes", label: "My classes" }} state={state}>
      <h1 className="text-2xl font-bold tracking-tight">Set homework</h1>
      <p className="mt-1 text-sm text-slate-600">
        Choose what it is on, read the questions, then set it. Every pupil gets the same questions, and the site marks
        them.
      </p>

      {classes.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Create a class first.{" "}
          <Link href="/teacher/classes" className="font-semibold text-indigo-600 hover:underline">
            Go to my classes
          </Link>
        </p>
      ) : (
        <>
          <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5">
            {!schoolStage && (
            <div className="mb-4 inline-flex rounded-xl bg-slate-100 p-1" role="radiogroup" aria-label="Key stage">
              {(
                [
                  ["ks2", "KS2"],
                  ["gcse", "GCSE maths"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={stage === value}
                  onClick={() => switchStage(value)}
                  className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${stage === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            )}
            {stage === "ks2" && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Kind of homework">
              {(
                [
                  ["questions", "Questions to answer", "A set of questions on the topic. Every pupil gets the same ones, and the site marks them."],
                  ["learn", "A skill to learn", "Pupils work through the lesson and earn the skill's star by passing its Mastery Quiz."],
                ] as const
              ).map(([value, label, blurb]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={mode === value}
                  onClick={() => {
                    setMode(value);
                    setMessage("");
                  }}
                  className={`rounded-xl border-2 px-4 py-3 text-left ${mode === value ? "border-indigo-500 bg-indigo-50" : "border-slate-200 bg-white hover:border-slate-300"}`}
                >
                  <span className="block text-sm font-bold text-slate-900">{label}</span>
                  <span className="mt-0.5 block text-xs leading-snug text-slate-600">{blurb}</span>
                </button>
              ))}
            </div>
            )}
            <p className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-500">1. What it is on</p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">
                Class
                <select value={classId} onChange={(e) => chooseClass(e.target.value)} className={field}>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.members.length}){c.teacherName ? ` · ${c.teacherName}` : ""}
                    </option>
                  ))}
                </select>
              </label>
              {stage === "gcse" && (
                <label className="text-sm font-medium text-slate-700">
                  Exam board
                  <select
                    value={board}
                    onChange={(e) => {
                      setBoard(e.target.value as SyllabusBoard);
                      chooseTopic("");
                    }}
                    className={field}
                  >
                    {GCSE_BOARDS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="text-sm font-medium text-slate-700">
                Topic
                <select value={topicId} onChange={(e) => chooseTopic(e.target.value)} className={field}>
                  <option value="">Choose a topic…</option>
                  {stage === "gcse" && GCSE_SYLLABUS[board].map((t) => (
                    <option key={t.id} value={gcseTopicId(board, t.id)}>
                      {t.name}
                    </option>
                  ))}
                  {stage === "ks2" && topicsBySubject.map(([subject, topics]) => (
                    <optgroup key={subject} label={subject}>
                      {topics.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                          {t.section === "curriculum" ? ` (${t.year})` : t.section === "sats" ? " (SATs)" : " (11+)"}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
            </div>

            {topic && (
              <>
                <fieldset className="mt-4">
                  <legend className="text-sm font-medium text-slate-700">
                    Skills{" "}
                    <span className="font-normal text-slate-500">
                      {mode === "learn" ? "(tick the skill or skills to learn, up to four)" : "(leave all unticked for the whole topic)"}
                    </span>
                  </legend>
                  <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {topic.skills.map((s) => (
                      <label key={s} className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-800 hover:bg-slate-50">
                        <input
                          type="checkbox"
                          checked={skills.includes(s)}
                          onChange={() => setSkills((list) => toggle(list, s))}
                          className="mt-0.5 h-4 w-4 flex-shrink-0 rounded border-slate-300 text-indigo-600"
                        />
                        {s}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="text-sm font-medium text-slate-700">
                    Level
                    <select
                      value={tier}
                      onChange={(e) => {
                        setTier(e.target.value);
                        // A Foundation topic has fewer skills than Higher: keep only those still there.
                        if (topic) {
                          const next = resolveHomeworkTopic(topic.id, e.target.value);
                          setSkills((list) => list.filter((sk) => next?.skills.includes(sk)));
                          if (next?.tierName && title === `${topic.name} (${topic.tierName})`) setTitle(`${next.name} (${next.tierName})`);
                        }
                      }}
                      className={field}
                    >
                      {stage === "gcse"
                        ? (["foundation", "higher"] as const).map((t) => (
                            <option key={t} value={t}>
                              {tierLabel(board, t)}
                            </option>
                          ))
                        : KS2_TIERS.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.standard}
                            </option>
                          ))}
                    </select>
                  </label>
                  {mode === "questions" && (
                    <label className="text-sm font-medium text-slate-700">
                      Questions
                      <select value={count} onChange={(e) => setCount(Number(e.target.value))} className={field}>
                        {COUNTS.map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <label className="text-sm font-medium text-slate-700">
                    Due <span className="font-normal text-slate-500">(optional)</span>
                    <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={field} />
                  </label>
                </div>

                {mode === "questions" && (
                  <button
                    type="button"
                    onClick={write}
                    disabled={writing}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {writing ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                    {writing ? "Writing and checking the questions…" : drafts ? "Write a new set" : "Write the questions"}
                  </button>
                )}
              </>
            )}
          </section>

          {message && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">{message}</p>}

          {mode === "learn" && topic && (
            <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">2. Set it</p>
              <p className="mt-1 text-sm text-slate-600">
                Pupils see it in their homework list. It opens the lesson for the skill, and it is done when they have earned{" "}
                {skills.length > 1 ? "every star" : "the star"}.
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-700">
                  What pupils see it called
                  <input value={learnTitle} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={field} />
                </label>
                {who}
              </div>
              {chosenPupils}
              {skills.length > 4 && <p className="mt-3 text-sm text-amber-800">Up to four skills at a time. Untick {skills.length - 4}.</p>}
              <button
                type="button"
                onClick={setLearn}
                disabled={setting || skills.length === 0 || skills.length > 4 || nobodyChosen}
                className="mt-4 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {setting
                  ? "Setting…"
                  : skills.length === 0
                    ? "Tick a skill above first"
                    : `Set this to learn: ${skills.length} ${skills.length === 1 ? "skill" : "skills"} for ${
                        everyone ? (current?.name ?? "the class") : `${chosen.length} ${chosen.length === 1 ? "pupil" : "pupils"}`
                      }`}
              </button>
            </section>
          )}

          {mode === "questions" && drafts && topic && (
            <>
              <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">2. Read the questions</p>
                <p className="mt-1 text-sm text-slate-600">
                  Change anything you like. The answer is what the site marks against: a number, a word or a short
                  phrase.
                </p>
                {flagged > 0 && (
                  <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
                    <AlertTriangle size={16} className="mt-0.5 flex-shrink-0 text-amber-500" />
                    {flagged === 1 ? "One question needs" : `${flagged} questions need`} a look: when it was answered a second time, the
                    answer came out different.
                  </p>
                )}

                <ol className="mt-4 space-y-3">
                  {drafts.map((d, i) => (
                    <li key={d.id} className={`rounded-xl border p-3 ${d.check ? "border-amber-300 bg-amber-50/50" : "border-slate-200"}`}>
                      <div className="flex items-start gap-2">
                        <span className="mt-2 w-6 flex-shrink-0 text-sm font-bold tabular-nums text-slate-400">{i + 1}</span>
                        <div className="min-w-0 flex-1 space-y-2">
                          <textarea
                            value={d.question}
                            onChange={(e) => change(d.id, { question: e.target.value })}
                            rows={2}
                            aria-label={`Question ${i + 1}`}
                            placeholder="The question"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                          />
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <label className="text-xs font-medium text-slate-600">
                              Answer
                              <input
                                value={d.answer}
                                onChange={(e) => change(d.id, { answer: e.target.value })}
                                className="mt-0.5 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                              />
                            </label>
                            <label className="text-xs font-medium text-slate-600">
                              Also right <span className="font-normal text-slate-400">(commas between)</span>
                              <input
                                value={d.accept}
                                onChange={(e) => change(d.id, { accept: e.target.value })}
                                className="mt-0.5 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                              />
                            </label>
                          </div>
                          {d.check && (
                            <p className="flex flex-wrap items-center gap-2 text-xs text-amber-900">
                              <AlertTriangle size={13} className="text-amber-500" />
                              A second answer came out as <span className="font-bold">{d.check}</span>. Check which is right.
                              <button type="button" onClick={() => change(d.id, { answer: d.check })} className="rounded-md bg-white px-2 py-0.5 font-semibold text-amber-900 ring-1 ring-amber-300 hover:bg-amber-100">
                                Use {d.check}
                              </button>
                              <button type="button" onClick={() => change(d.id, { answer: d.answer })} className="rounded-md bg-white px-2 py-0.5 font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">
                                Keep {d.answer}
                              </button>
                            </p>
                          )}
                          {d.skill && <p className="text-[11px] text-slate-400">{d.skill}</p>}
                        </div>
                        <button
                          type="button"
                          onClick={() => setDrafts((list) => (list ?? []).filter((x) => x.id !== d.id))}
                          className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600"
                          title="Take this question out"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ol>
                {drafts.length < 20 && (
                  <button
                    type="button"
                    onClick={() => setDrafts((list) => [...(list ?? []), { id: freshId(), question: "", answer: "", accept: "", skill: skills[0] ?? "" }])}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
                  >
                    <Plus size={14} /> Add a question of your own
                  </button>
                )}
              </section>

              <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">3. Set it</p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="text-sm font-medium text-slate-700">
                    What pupils see it called
                    <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={field} />
                  </label>
                  {who}
                </div>

                {chosenPupils}

                {noPupils && (
                  <p className="mt-3 text-sm text-amber-800">
                    This class has no pupils yet. You can set the homework now and add them after; they will see it when they
                    sign in.
                  </p>
                )}

                <button
                  type="button"
                  onClick={setHomework}
                  disabled={setting || usable.length === 0 || nobodyChosen}
                  className="mt-4 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {setting
                    ? "Setting…"
                    : `Set this homework: ${usable.length} ${usable.length === 1 ? "question" : "questions"} for ${
                        everyone ? (current?.name ?? "the class") : `${chosen.length} ${chosen.length === 1 ? "pupil" : "pupils"}`
                      }`}
                </button>
                {flagged > 0 && <p className="mt-2 text-xs text-amber-800">You can still set it, but look at the flagged answers first.</p>}
              </section>
            </>
          )}

          <section className="mt-7">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Already set for {current?.name ?? "this class"}</h2>
            {existing.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">Nothing yet.</p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
                {existing.map((hw) => (
                  <li key={hw.id}>
                    <Link href={`/teacher/homework/${hw.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-slate-900">{hw.title}</p>
                        <p className="text-xs text-slate-500">
                          {hw.kind === "learn" ? "a skill to learn" : `${hw.questionCount} questions`}
                          {hw.dueDate ? ` · due ${new Date(`${hw.dueDate}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""}
                        </p>
                      </div>
                      <span className="flex-shrink-0 text-sm tabular-nums text-slate-600">
                        {hw.handedIn} of {hw.setFor} {hw.kind === "learn" ? "done" : "in"}
                      </span>
                      {hw.kind === "learn" ? (
                        <span className="flex-shrink-0 rounded-lg bg-amber-100 px-2 py-1 text-xs font-bold text-amber-800">★ Star</span>
                      ) : (
                        <span className={`flex-shrink-0 rounded-lg px-2 py-1 text-xs font-bold tabular-nums ${scoreTone(hw.average)}`}>
                          {hw.average === null ? "—" : `${hw.average}%`}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {topic && topic.stage === "ks2" && (
              <p className="mt-3 text-sm">
                <Link href={`/teacher/teach/${topic.id}`} className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:underline">
                  <Presentation size={14} /> Teach {topic.name} to the class first
                </Link>
              </p>
            )}
          </section>
        </>
      )}
    </TeacherShell>
  );
}

export default function TeacherAssignPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
        </div>
      }
    >
      <AssignInner />
    </Suspense>
  );
}

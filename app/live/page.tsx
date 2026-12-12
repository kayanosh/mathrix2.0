"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { ArrowLeft, Bell, BookOpen, CalendarPlus, ExternalLink, Loader2, Lock, PlayCircle, Radio, Trash2 } from "lucide-react";
import AuthModal from "@/components/AuthModal";
import PlanCards from "@/components/PlanCards";
import {
  lessonCalendarFile,
  lessonGoogleCalendarUrl,
  streamTimeLabel,
  waitLabel,
  youtubeId,
  youtubeWatchUrl,
  type StreamState,
} from "@/lib/live-stream";
import type { PlanId } from "@/lib/plans";

interface Stream {
  id: string;
  topic: string;
  startsAt: string;
  state: StreamState;
  /** Minutes until it starts (0 once started), as of when it was loaded. */
  startsInMinutes: number;
  /** Only sent to someone who may watch. */
  youtubeId: string | null;
  /** The grade topic to practise afterwards, when one matches. */
  practice: { href: string; name: string; grade: string } | null;
}

interface LiveData {
  canWatch: boolean;
  isAdmin: boolean;
  plan: PlanId;
  setupNeeded: boolean;
  /** The morning email on lesson days. */
  reminders: boolean;
  current: Stream | null;
  recorded: Stream[];
  all: Stream[];
}

type Load = { kind: "loading" } | { kind: "signed-out" } | { kind: "error" } | { kind: "ready"; data: LiveData };

export default function LivePage() {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [showAuth, setShowAuth] = useState(false);
  // A recording picked from the list; otherwise the current stream plays.
  const [picked, setPicked] = useState<Stream | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/live", { cache: "no-store" });
      if (res.status === 401) return setLoad({ kind: "signed-out" });
      if (!res.ok) return setLoad({ kind: "error" });
      setLoad({ kind: "ready", data: (await res.json()) as LiveData });
    } catch {
      setLoad({ kind: "error" });
    }
  }, []);

  // Load now, then once a minute, so "starts in" counts down and a lesson
  // goes live on time.
  useEffect(() => {
    const first = setTimeout(fetchData, 0);
    const tick = setInterval(fetchData, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(tick);
    };
  }, [fetchData]);

  const data = load.kind === "ready" ? load.data : null;
  const playing = picked ?? data?.current ?? null;

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-100 px-4 sm:px-8 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium">
          <ArrowLeft size={16} /> Back to Mathrix
        </Link>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Mathrix" className="h-6 sm:h-8" />
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
        <div className="flex items-center gap-2 text-sm font-semibold text-red-600">
          <Radio size={16} /> Live with Mr Mathrix
        </div>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900">Live lessons</h1>
        <p className="mt-2 text-gray-600 max-w-2xl">
          Every day Mr Mathrix teaches one topic live for an hour. Watch here, ask your questions in the live chat, and
          catch up on any you missed.
        </p>

        {load.kind === "loading" && (
          <div className="mt-10 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
          </div>
        )}

        {load.kind === "error" && (
          <p role="alert" className="mt-8 text-red-600">
            The live lessons didn&apos;t load. Check your connection and{" "}
            <button className="underline" onClick={fetchData}>
              try again
            </button>
            .
          </p>
        )}

        {load.kind === "signed-out" && (
          <div className="mt-8 rounded-2xl border border-gray-200 p-6">
            <p className="text-gray-700">Sign in to see the live lessons.</p>
            <button
              onClick={() => setShowAuth(true)}
              className="mt-4 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700"
            >
              Sign in
            </button>
          </div>
        )}

        {data && (
          <>
            {data.isAdmin && <AdminBox data={data} onChanged={fetchData} />}

            {playing ? (
              <section className="mt-8">
                <div className="flex flex-wrap items-center gap-3">
                  <StateBadge stream={playing} isRecording={!!picked} />
                  <span className="text-sm text-gray-500">{streamTimeLabel(playing.startsAt)}</span>
                </div>
                <h2 className="mt-2 text-xl sm:text-2xl font-bold text-gray-900">{playing.topic}</h2>
                <LessonActions stream={playing} canWatch={data.canWatch} isRecording={!!picked} />

                {data.canWatch && playing.youtubeId ? (
                  <Player stream={playing} isRecording={!!picked} />
                ) : (
                  <Locked plan={data.plan} onChanged={fetchData} />
                )}
                {picked && data.current && (
                  <button onClick={() => setPicked(null)} className="mt-3 text-sm font-semibold text-blue-600 hover:text-blue-700">
                    Back to {data.current.state === "live" ? "the live lesson" : "the next lesson"}
                  </button>
                )}
              </section>
            ) : (
              <section className="mt-8 rounded-2xl border border-gray-200 p-6">
                <p className="font-semibold text-gray-900">The next live lesson will appear here.</p>
                <p className="mt-1 text-sm text-gray-600">Check back later today.</p>
                {!data.canWatch && <Locked plan={data.plan} onChanged={fetchData} />}
              </section>
            )}

            {data.canWatch && <Reminders on={data.reminders} onChanged={fetchData} />}

            {data.canWatch && data.recorded.length > 0 && (
              <section className="mt-10">
                <h2 className="text-lg font-semibold text-gray-900">Missed one? Watch it again</h2>
                <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                  {data.recorded.map((s) => (
                    <li key={s.id}>
                      <button
                        onClick={() => {
                          setPicked(s);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className={`w-full text-left rounded-xl border p-4 flex items-center gap-3 hover:bg-gray-50 ${
                          picked?.id === s.id ? "border-blue-400 bg-blue-50" : "border-gray-200"
                        }`}
                      >
                        <PlayCircle size={22} className="text-blue-600 flex-shrink-0" />
                        <span className="min-w-0">
                          <span className="block font-semibold text-gray-900 truncate">{s.topic}</span>
                          <span className="block text-xs text-gray-500">{streamTimeLabel(s.startsAt)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </main>

      <AnimatePresence>
        {showAuth && (
          <AuthModal
            who="student"
            onClose={() => setShowAuth(false)}
            onAuthenticated={() => {
              setShowAuth(false);
              setLoad({ kind: "loading" });
              fetchData();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function StateBadge({ stream, isRecording }: { stream: Stream; isRecording: boolean }) {
  if (isRecording || stream.state === "recorded") {
    return <span className="rounded-full bg-gray-100 text-gray-700 px-3 py-1 text-xs font-semibold">Recording</span>;
  }
  if (stream.state === "live") {
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-red-600 text-white px-3 py-1 text-xs font-semibold">
        <span className="w-2 h-2 rounded-full bg-white animate-pulse" /> Live now
      </span>
    );
  }
  return (
    <span className="rounded-full bg-blue-50 text-blue-800 px-3 py-1 text-xs font-semibold">
      Starts in {waitLabel(stream.startsInMinutes)}
    </span>
  );
}

/** Download a lesson's .ics file, for Apple Calendar, Outlook and the rest. */
function downloadCalendarFile(stream: Stream) {
  const blob = new Blob([lessonCalendarFile(stream, window.location.origin)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mathrix-live-${stream.topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "lesson"}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const ACTION =
  "inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50";

/**
 * Under the lesson's title: put it in a calendar (before it starts), watch on
 * YouTube itself (members, when the player here won't play or on a phone),
 * and practise the topic.
 */
function LessonActions({ stream, canWatch, isRecording }: { stream: Stream; canWatch: boolean; isRecording: boolean }) {
  const upcoming = !isRecording && stream.state === "upcoming";
  const origin = typeof window === "undefined" ? "https://www.mathrix.co.uk" : window.location.origin;
  const youtube = canWatch && stream.youtubeId ? youtubeWatchUrl(stream.youtubeId) : null;
  if (!upcoming && !youtube && !stream.practice) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {upcoming && (
        <>
          <button onClick={() => downloadCalendarFile(stream)} className={ACTION}>
            <CalendarPlus size={16} className="text-blue-600" /> Add to calendar
          </button>
          <a href={lessonGoogleCalendarUrl(stream, origin)} target="_blank" rel="noopener noreferrer" className={ACTION}>
            <CalendarPlus size={16} className="text-blue-600" /> Google Calendar
          </a>
        </>
      )}
      {youtube && (
        <a href={youtube} target="_blank" rel="noopener noreferrer" className={ACTION}>
          <ExternalLink size={16} className="text-red-600" /> Open in YouTube
        </a>
      )}
      {stream.practice && (
        <Link href={stream.practice.href} className={ACTION}>
          <BookOpen size={16} className="text-green-600" /> Practise {stream.practice.name}
          <span className="font-normal text-gray-500">({stream.practice.grade})</span>
        </Link>
      )}
    </div>
  );
}

/** The morning email on lesson days, on or off. */
function Reminders({ on, onChanged }: { on: boolean; onChanged: () => void }) {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const toggle = async () => {
    setSaving(true);
    setFailed(false);
    try {
      const res = await fetch("/api/live/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ on: !on }),
      });
      if (!res.ok) throw new Error();
      onChanged();
    } catch {
      setFailed(true);
    }
    setSaving(false);
  };
  return (
    <section className="mt-6 rounded-2xl border border-gray-200 p-4 flex flex-wrap items-center gap-3" aria-label="Live lesson reminders">
      <Bell size={18} className="text-blue-600" />
      <p className="flex-1 min-w-[200px] text-sm text-gray-700">
        {on
          ? "We email you on the morning of each live lesson, so you don't miss it."
          : "Reminders are off. Turn them on to get an email on the morning of each live lesson."}
      </p>
      <button
        role="switch"
        aria-checked={on}
        onClick={toggle}
        disabled={saving}
        className={`rounded-xl px-3.5 py-2 text-sm font-semibold disabled:opacity-50 ${
          on ? "border border-gray-300 bg-white text-gray-800 hover:bg-gray-50" : "bg-blue-600 text-white hover:bg-blue-700"
        }`}
      >
        {saving ? "Saving..." : on ? "Turn off reminders" : "Turn on reminders"}
      </button>
      {failed && (
        <p role="alert" className="w-full text-sm text-red-600">
          That didn&apos;t save. Try again.
        </p>
      )}
    </section>
  );
}

function Player({ stream, isRecording }: { stream: Stream; isRecording: boolean }) {
  // Only drawn after the lessons have loaded in the browser, so window is there.
  const host = typeof window === "undefined" ? "" : window.location.hostname;
  const withChat = !isRecording && stream.state !== "recorded" && !!host;
  return (
    <div className={`mt-4 grid gap-4 ${withChat ? "lg:grid-cols-3" : ""}`}>
      <div className={withChat ? "lg:col-span-2" : ""}>
        <div className="relative w-full overflow-hidden rounded-2xl bg-black" style={{ aspectRatio: "16 / 9" }}>
          <iframe
            title={`Live lesson: ${stream.topic}`}
            src={`https://www.youtube-nocookie.com/embed/${stream.youtubeId}?rel=0&modestbranding=1`}
            className="absolute inset-0 w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        {stream.state === "upcoming" && !isRecording && (
          <p className="mt-2 text-sm text-gray-500">The video starts here when Mr Mathrix goes live. Keep this page open.</p>
        )}
      </div>
      {withChat && (
        <div className="flex flex-col">
          <iframe
            title="Live chat"
            src={`https://www.youtube.com/live_chat?v=${stream.youtubeId}&embed_domain=${host}`}
            className="w-full rounded-2xl border border-gray-200 min-h-[420px] flex-1"
          />
          <p className="mt-2 text-xs text-gray-500">Ask Mr Mathrix in the chat. You need to be signed in to YouTube to type.</p>
        </div>
      )}
    </div>
  );
}

function Locked({ plan, onChanged }: { plan: PlanId; onChanged: () => void }) {
  return (
    <div className="mt-5 rounded-2xl border border-gray-200 p-6">
      <div className="flex items-center gap-2 font-semibold text-gray-900">
        <Lock size={16} /> Live lessons are part of Unlimited
      </div>
      <p className="mt-1 text-sm text-gray-600">
        Unlimited gives you every question you want, everything in Mathrix, and a live lesson with Mr Mathrix every day.
      </p>
      <div className="mt-5 max-w-sm">
        <PlanCards currentPlan={plan} isLoggedIn onNeedAccount={() => {}} onSwitched={onChanged} show={["unlimited"]} />
      </div>
    </div>
  );
}

/** Today at 6pm, as a date-time box wants it. */
function todayAtSix(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T18:00`;
}

function AdminBox({ data, onChanged }: { data: LiveData; onChanged: () => void }) {
  const [link, setLink] = useState("");
  const [topic, setTopic] = useState("");
  const [when, setWhen] = useState(todayAtSix);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  const linkOk = !!youtubeId(link);
  const canSave = linkOk && topic.trim().length > 0 && !!when && !saving;

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ link, topic, startsAt: new Date(when).toISOString() }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Could not save it. Try again.");
      setLink("");
      setTopic("");
      setMessage({
        ok: true,
        text: "Saved. Unlimited members can see it now. They get a reminder email early on the morning of the lesson (add it the day before to be sure they get one).",
      });
      onChanged();
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message });
    }
    setSaving(false);
  };

  const remove = async (id: string) => {
    setRemoving(id);
    try {
      const res = await fetch(`/api/live?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setConfirming(null);
      onChanged();
    } catch {
      setMessage({ ok: false, text: "Could not remove it. Try again." });
    }
    setRemoving(null);
  };

  return (
    <section className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5" aria-label="Add a live lesson">
      <h2 className="font-semibold text-amber-900">Add a live lesson (admins only)</h2>
      {data.setupNeeded ? (
        <p className="mt-2 text-sm text-amber-800">
          Run <code>scripts/sql/live-streams.sql</code> in the Supabase SQL editor first.
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-amber-800">
            On YouTube, schedule the stream as <strong>Unlisted</strong>, copy its link and paste it here. Only Unlimited
            members will see it.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-gray-800 sm:col-span-2">
              YouTube link
              <input
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://youtube.com/live/..."
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
              />
              {link && !linkOk && <span className="mt-1 block text-xs text-red-600">That isn&apos;t a YouTube video link.</span>}
            </label>
            <label className="text-sm font-medium text-gray-800">
              Topic
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                maxLength={120}
                placeholder="e.g. Simultaneous equations"
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm font-medium text-gray-800">
              Starts (UK time)
              <input
                type="datetime-local"
                value={when}
                onChange={(e) => setWhen(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
              />
            </label>
          </div>
          <button
            onClick={save}
            disabled={!canSave}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700 disabled:opacity-50"
          >
            {saving && <Loader2 size={16} className="animate-spin" />} Save live lesson
          </button>
          {message && (
            <p role={message.ok ? "status" : "alert"} className={`mt-2 text-sm ${message.ok ? "text-green-700" : "text-red-600"}`}>
              {message.text}
            </p>
          )}

          {data.all.length > 0 && (
            <ul className="mt-5 divide-y divide-amber-200 border-t border-amber-200">
              {data.all.map((s) => (
                <li key={s.id} className="py-2.5 flex flex-wrap items-center gap-2 text-sm">
                  <span className="flex-1 min-w-0">
                    <span className="font-medium text-gray-900">{s.topic}</span>
                    <span className="text-gray-600"> · {streamTimeLabel(s.startsAt)}</span>
                  </span>
                  {confirming === s.id ? (
                    <span className="flex items-center gap-2">
                      <span className="text-gray-700">Remove it?</span>
                      <button
                        onClick={() => remove(s.id)}
                        disabled={removing === s.id}
                        className="px-3 py-1 rounded-lg bg-red-600 text-white font-semibold disabled:opacity-50"
                      >
                        {removing === s.id ? "Removing..." : "Remove"}
                      </button>
                      <button onClick={() => setConfirming(null)} className="px-3 py-1 rounded-lg border border-gray-300 bg-white">
                        Keep
                      </button>
                    </span>
                  ) : (
                    <button
                      onClick={() => setConfirming(s.id)}
                      aria-label={`Remove ${s.topic}`}
                      className="inline-flex items-center gap-1 text-gray-600 hover:text-red-600"
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

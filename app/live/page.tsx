"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { ArrowLeft, Loader2, MessageCircle, PlayCircle, Radio, Lock, RotateCcw } from "lucide-react";
import WhiteboardTutor from "@/components/WhiteboardTutor";
import AuthModal from "@/components/AuthModal";
import PlanCards from "@/components/PlanCards";
import { LIVE_PART_MINUTES, liveStateAt, ukClock, waitLabel, type LiveState } from "@/lib/live-lesson";
import type { PlanId } from "@/lib/plans";
import type { WhiteboardResponse } from "@/types/whiteboard";

interface LivePart {
  title: string;
  startsAt: string;
  open: boolean;
  ready: boolean;
  lesson: WhiteboardResponse | null;
}

interface LiveDay {
  date: string;
  topic: string;
  state: LiveState;
  canWatch: boolean;
  isAdmin: boolean;
  plan: PlanId;
  parts: LivePart[];
}

type Load = { kind: "loading" } | { kind: "signed-out" } | { kind: "error" } | { kind: "ready"; day: LiveDay };

/** Opens the chat in a new tab with a question ready to send, so the lesson keeps its place. */
function askInChat(question: string) {
  window.open(`/?q=${encodeURIComponent(question)}`, "_blank", "noopener");
}

export default function LivePage() {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  // The clock on this page, so the countdown moves without asking the server.
  const [state, setState] = useState<LiveState>(() => liveStateAt(ukClock(new Date()).minute));
  const [watching, setWatching] = useState<number | null>(null);
  const [preparing, setPreparing] = useState<Record<number, "busy" | "failed">>({});
  const [showAuth, setShowAuth] = useState(false);
  const lastKey = useRef("");

  const fetchDay = useCallback(async () => {
    try {
      const res = await fetch("/api/live", { cache: "no-store" });
      if (res.status === 401) return setLoad({ kind: "signed-out" });
      if (!res.ok) return setLoad({ kind: "error" });
      const day = (await res.json()) as LiveDay;
      setLoad({ kind: "ready", day });
      setState(day.state);
    } catch {
      setLoad({ kind: "error" });
    }
  }, []);

  useEffect(() => {
    fetchDay();
  }, [fetchDay]);

  // Every 20 seconds: move the clock on, and ask again when a new part starts.
  useEffect(() => {
    const tick = setInterval(() => {
      const next = liveStateAt(ukClock(new Date()).minute);
      setState(next);
      const key = `${ukClock(new Date()).date}:${next.kind}:${next.kind === "live" ? next.part : ""}`;
      if (lastKey.current && key !== lastKey.current) fetchDay();
      lastKey.current = key;
    }, 20_000);
    return () => clearInterval(tick);
  }, [fetchDay]);

  const prepare = async (part: number) => {
    setPreparing((p) => ({ ...p, [part]: "busy" }));
    try {
      const res = await fetch("/api/live/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ part }),
      });
      if (!res.ok) throw new Error();
      await fetchDay();
      setPreparing((p) => {
        const rest = { ...p };
        delete rest[part];
        return rest;
      });
    } catch {
      setPreparing((p) => ({ ...p, [part]: "failed" }));
    }
  };

  const day = load.kind === "ready" ? load.day : null;
  const watchingPart = day && watching !== null ? day.parts[watching] : null;

  // A part that has started but is not ready yet: get it ready now.
  useEffect(() => {
    if (!day?.canWatch) return;
    day.parts.forEach((part, i) => {
      if (part.open && !part.ready && !preparing[i]) prepare(i);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day]);

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-100 px-4 sm:px-8 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium">
          <ArrowLeft size={16} /> Back to Mathrix
        </Link>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Mathrix" className="h-6 sm:h-8" />
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 sm:py-12">
        <div className="flex items-center gap-2 text-sm font-semibold text-red-600">
          <Radio size={16} /> Live with Mr Mathrix
        </div>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900">
          {day ? day.topic : "Today's live lesson"}
        </h1>
        <p className="mt-2 text-gray-600">
          Every day from 6pm to 7pm (UK time), Mr Mathrix teaches one topic for an hour: four parts of {LIVE_PART_MINUTES}{" "}
          minutes, each a full lesson with questions to try. Missed it? Watch it again until midnight.
        </p>

        <StatusBanner state={state} />

        {load.kind === "loading" && (
          <div className="mt-10 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
          </div>
        )}

        {load.kind === "error" && (
          <p role="alert" className="mt-8 text-red-600">
            The live lesson didn&apos;t load. Check your connection and{" "}
            <button className="underline" onClick={fetchDay}>
              try again
            </button>
            .
          </p>
        )}

        {load.kind === "signed-out" && (
          <div className="mt-8 rounded-2xl border border-gray-200 p-6">
            <p className="text-gray-700">Sign in to see today&apos;s live lesson.</p>
            <button
              onClick={() => setShowAuth(true)}
              className="mt-4 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700"
            >
              Sign in
            </button>
          </div>
        )}

        {day && (
          <>
            {day.isAdmin && day.plan !== "unlimited" && (
              <p className="mt-6 text-sm rounded-lg bg-amber-50 border border-amber-200 text-amber-800 px-4 py-2">
                Admin view: you can open every part at any time, to check it before it goes out.
              </p>
            )}

            <ol className="mt-8 space-y-3">
              {day.parts.map((part, i) => {
                const onNow = state.kind === "live" && state.part === i;
                const busy = preparing[i] === "busy";
                const failed = preparing[i] === "failed";
                return (
                  <li
                    key={part.title + i}
                    data-part={i}
                    className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center gap-3 ${
                      onNow ? "border-red-300 bg-red-50" : "border-gray-200"
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Part {i + 1} · {part.startsAt}
                        {onNow && <span className="ml-2 text-red-600">On now</span>}
                      </p>
                      <p className="mt-0.5 text-lg font-semibold text-gray-900">{part.title}</p>
                    </div>
                    {day.canWatch &&
                      (part.lesson ? (
                        <button
                          onClick={() => setWatching(i)}
                          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-white ${
                            onNow ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"
                          }`}
                        >
                          {onNow ? <Radio size={16} /> : state.kind === "replay" ? <RotateCcw size={16} /> : <PlayCircle size={16} />}
                          {onNow ? "Join live" : state.kind === "replay" ? "Watch again" : "Watch"}
                        </button>
                      ) : part.open ? (
                        failed ? (
                          <button
                            onClick={() => prepare(i)}
                            className="px-4 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                          >
                            Not ready. Try again
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-2 text-sm text-gray-600">
                            <Loader2 size={16} className={busy ? "animate-spin" : ""} /> Mr Mathrix is getting this part ready
                          </span>
                        )
                      ) : (
                        <span className="text-sm text-gray-500">Starts at {part.startsAt}</span>
                      ))}
                  </li>
                );
              })}
            </ol>

            {day.canWatch ? (
              <div className="mt-8 rounded-2xl bg-gray-50 p-5">
                <p className="font-semibold text-gray-900">Got a question during the lesson?</p>
                <p className="mt-1 text-sm text-gray-600">
                  Ask Mr Mathrix. It opens in a new tab, so the lesson keeps its place.
                </p>
                <button
                  onClick={() => askInChat(`In today's live lesson on ${day.topic}, I didn't understand: `)}
                  className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-white"
                >
                  <MessageCircle size={16} /> Ask Mr Mathrix
                </button>
              </div>
            ) : (
              <div className="mt-8 rounded-2xl border border-gray-200 p-6">
                <div className="flex items-center gap-2 font-semibold text-gray-900">
                  <Lock size={16} /> The live lesson is part of Unlimited
                </div>
                <p className="mt-1 text-sm text-gray-600">
                  Unlimited gives you every question you want, everything in Mathrix, and this lesson every day.
                </p>
                <div className="mt-5">
                  <PlanCards
                    currentPlan={day.plan}
                    isLoggedIn
                    onNeedAccount={() => setShowAuth(true)}
                    onSwitched={fetchDay}
                    show={["unlimited"]}
                  />
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <AnimatePresence>
        {watchingPart?.lesson && (
          <WhiteboardTutor
            key={`${day?.date}:${watching}`}
            data={watchingPart.lesson}
            onClose={() => setWatching(null)}
            onTryAnother={(topic) => askInChat(`Give me a practice question on: ${topic}`)}
            onAskAbout={(step) =>
              askInChat(
                step
                  ? `I didn't understand the step "${step.replace(/\$/g, "")}". Can you explain it another way?`
                  : `In today's live lesson on ${watchingPart.title}, I didn't understand part of it. Can you explain it another way?`,
              )
            }
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showAuth && (
          <AuthModal
            onClose={() => setShowAuth(false)}
            onAuthenticated={() => {
              setShowAuth(false);
              setLoad({ kind: "loading" });
              fetchDay();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function StatusBanner({ state }: { state: LiveState }) {
  if (state.kind === "soon") {
    return (
      <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-blue-50 text-blue-800 px-4 py-1.5 text-sm font-semibold">
        Starts at 6pm, in {waitLabel(state.startsInMinutes)}
      </p>
    );
  }
  if (state.kind === "live") {
    return (
      <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-red-600 text-white px-4 py-1.5 text-sm font-semibold">
        <span className="w-2 h-2 rounded-full bg-white animate-pulse" /> Live now: part {state.part + 1} of 4
        {state.nextPartInMinutes !== null && <span className="font-normal">· next part in {waitLabel(state.nextPartInMinutes)}</span>}
      </p>
    );
  }
  return (
    <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-gray-100 text-gray-700 px-4 py-1.5 text-sm font-semibold">
      Today&apos;s lesson has finished. Watch it again until midnight; the next one is tomorrow at 6pm.
    </p>
  );
}

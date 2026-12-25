"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { X, Loader2, MonitorPlay } from "lucide-react";
import type { WhiteboardResponse } from "@/types/whiteboard";
import WhiteboardRenderer from "./whiteboard/WhiteboardRenderer";
import WhiteboardTutor from "./WhiteboardTutor";
import TeacherPointer from "./whiteboard/tutor/TeacherPointer";
import AuthModal from "./AuthModal";
import { TEACHER_NAME } from "@/lib/answer-view";

/** Why Mr Mathrix could not answer: the day's questions are used up, the pupil must sign in, or something else. */
type Problem = { kind: "limit" | "signin" | "other"; message: string };

/** The chat's error codes, in words a pupil understands. */
function problemFor(code: string, plan?: string): Problem {
  if (code === "limit_reached") {
    return {
      kind: "limit",
      message:
        plan === "unlimited"
          ? "You've reached today's fair-use limit. You can ask Mr Mathrix again tomorrow."
          : "You've used today's questions with Mr Mathrix. They come back tomorrow, or choose a plan for more.",
    };
  }
  if (code === "anon_limit_reached" || code === "auth_required") {
    return { kind: "signin", message: "Sign in (it's free) to keep learning with Mr Mathrix." };
  }
  return { kind: "other", message: code || "Something went wrong" };
}

interface Props {
  /** The question to solve, or in "teach" mode the topic to teach. */
  question: string;
  onClose: () => void;
  /**
   * "solve" (the default): a worked solution, with a button to watch it taught.
   * "teach": a full whiteboard lesson on the topic, which opens from a
   * "Start the lesson" button (the tap lets the browser play Mr Mathrix's voice).
   * "hint": one nudge towards the method, with the full working a tap away.
   */
  mode?: "solve" | "teach" | "hint";
  /** Student level for the tutor prompt (e.g. "GCSE", "KS2"). Defaults to "GCSE". */
  level?: string;
  /** Difficulty tier. Defaults to the saved GCSE tier (or "higher"). */
  tier?: string;
  topic?: string;
  subtopics?: string[];
  subject?: string;
  /**
   * The bank question this is about ("alevel:<id>"): its hand-checked answer is
   * what Mr Mathrix's answer is checked against (lib/alevel/answer-key.ts).
   */
  answerRef?: string;
  /** What the student typed for that question, when it was marked wrong: Mr Mathrix starts from the slip in it. */
  studentAnswer?: string;
  /** The student's exam board, by name ("Edexcel"). */
  board?: string;
}

function buildQuestionWithContext(
  question: string,
  opts: { level?: string; subject?: string; topic?: string; subtopics?: string[] }
): string {
  const { level, subject, topic, subtopics } = opts;
  if (!level || level === "GCSE") return question;
  const parts = [level, subject, topic, ...(subtopics?.length ? [subtopics.join("; ")] : [])].filter(Boolean);
  return `[${parts.join(" — ")}]\n\n${question}`;
}

function primeSpeech() {
  try {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const _u = new SpeechSynthesisUtterance("");
      window.speechSynthesis.speak(_u);
      window.speechSynthesis.cancel();
    }
  } catch {
    /* ignore */
  }
}

export default function PracticeWhiteboardModal({
  question,
  onClose,
  mode = "solve",
  level = "GCSE",
  tier: tierProp,
  topic,
  subtopics,
  subject,
  answerRef,
  studentAnswer,
  board,
}: Props) {
  const [whiteboardData, setWhiteboardData] = useState<WhiteboardResponse | null>(null);
  const [playbackData, setPlaybackData] = useState<WhiteboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const error = problem?.message ?? null;
  const teach = mode === "teach";
  // A hint gives way to the full working when the student asks for it.
  const [wantsAll, setWantsAll] = useState(false);
  const hint = mode === "hint" && !wantsAll;
  const [watchMode, setWatchMode] = useState(false);
  // As on the homepage: the answer is shown as soon as it is written, and
  // marked as still being checked until the second opinion is in.
  const [checking, setChecking] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const isKS2 = level === "KS2";

  const fetchSolution = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setProblem(null);
    setWhiteboardData(null);
    setPlaybackData(null);
    setWatchMode(false);
    setChecking(false);

    try {
      const tier =
        tierProp ??
        (typeof window !== "undefined"
          ? level === "KS2"
            ? localStorage.getItem("ks2_tier") || "secure"
            : localStorage.getItem("mathrix_gcse_tier") || "higher"
          : level === "KS2"
            ? "secure"
            : "higher");

      const messageContent = teach
        ? `Teach me: ${question}`
        : buildQuestionWithContext(question, { level, subject, topic, subtopics });

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", content: messageContent }],
          level,
          tier,
          subject: subject || (level === "KS2" ? "Mathematics" : undefined),
          topic: teach ? topic ?? question : topic,
          subtopics,
          lessonMode: teach || undefined,
          answerRef: teach ? undefined : answerRef,
          hintMode: hint || undefined,
          studentAnswer: teach ? undefined : studentAnswer,
          studentBoard: board,
        }),
        signal: controller.signal,
      });

      if (!res.body) throw new Error("No response body");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let latestBoard: WhiteboardResponse | null = null;
      let verifiedBoard: WhiteboardResponse | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";

        for (const part of parts) {
          let eventName = "message";
          let eventData = "";
          for (const line of part.split("\n")) {
            if (line.startsWith("event: ")) eventName = line.slice(7);
            else if (line.startsWith("data: ")) eventData = line.slice(6);
          }
          if (!eventData) continue;

          const parsed = JSON.parse(eventData);

          if (eventName === "error") {
            setProblem(problemFor(String(parsed.error ?? ""), parsed.plan));
            return;
          }

          if (eventName === "solver_done" && parsed.whiteboard) {
            latestBoard = parsed.whiteboard as WhiteboardResponse;
            setWhiteboardData(latestBoard);
            // KS2 and a taught lesson wait for the verification pass so
            // playback opens once, with a stable, checked board.
            if (!isKS2 && !teach) {
              setLoading(false);
              setChecking(!hint);
            }
          }

          if (eventName === "verification_done") setChecking(false);
          if (eventName === "verification_done" && parsed.whiteboard) {
            verifiedBoard = parsed.whiteboard as WhiteboardResponse;
            latestBoard = verifiedBoard;
            setWhiteboardData(verifiedBoard);
            if (isKS2) {
              setPlaybackData(verifiedBoard);
              primeSpeech();
              setWatchMode(true);
              setLoading(false);
            } else if (teach) {
              setLoading(false);
            }
          }
        }
      }

      // Deterministic rescue responses can finish without a separate verifier.
      // They are already server-built, so use that final immutable snapshot.
      if (isKS2 && latestBoard && !verifiedBoard) {
        setPlaybackData(latestBoard);
        primeSpeech();
        setWatchMode(true);
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setProblem({ kind: "other", message: err instanceof Error ? err.message : "Something went wrong" });
    } finally {
      // Only the request still in use may end the loading state: a cancelled
      // one (a restart, or React's double start in development) used to switch
      // it off while its replacement was still running, leaving a blank screen.
      if (abortRef.current === controller) {
        setLoading(false);
        setChecking(false);
      }
    }
  }, [question, level, tierProp, topic, subtopics, subject, isKS2, teach, answerRef, hint, studentAnswer, board]);

  useEffect(() => {
    fetchSolution();
    return () => abortRef.current?.abort();
  }, [fetchSolution]);

  // KS2 or a taught lesson: once ready, teach with WhiteboardTutor (same as the main site chat)
  if ((isKS2 || teach) && watchMode && playbackData) {
    return (
      <WhiteboardTutor
        data={playbackData}
        onClose={onClose}
      />
    );
  }

  // What a pupil does about a problem: sign in, see the plans, or try again.
  const problemActions = problem && (
    <div className="flex flex-wrap items-center justify-center gap-3">
      {problem.kind === "signin" && (
        <button
          onClick={() => setSigningIn(true)}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Sign in
        </button>
      )}
      {problem.kind === "limit" && (
        <Link href="/account" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
          See the plans
        </Link>
      )}
      {problem.kind === "other" && (
        <button onClick={fetchSolution} className="text-sm font-semibold text-indigo-600 hover:underline">
          Try again
        </button>
      )}
    </div>
  );
  const signIn = signingIn && (
    <AuthModal
      who="student"
      onClose={() => setSigningIn(false)}
      onAuthenticated={() => {
        setSigningIn(false);
        fetchSolution();
      }}
    />
  );

  // KS2, or a taught lesson: a loading shell, then the narrated whiteboard
  if (isKS2 || teach) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-[#f4f6fa] flex flex-col items-center justify-center p-6"
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:bg-white hover:text-slate-700"
        >
          <X size={16} />
        </button>
        {loading && (
          <div className="flex flex-col items-center gap-3">
            <Loader2 size={28} className="animate-spin text-blue-600" />
            <p className="text-sm font-medium text-slate-600">
              {teach ? `Mr Mathrix is getting your lesson on ${question} ready…` : "Getting your teacher ready…"}
            </p>
            <p className="text-[12px] text-slate-400 text-center max-w-xs">
              {teach
                ? "A full whiteboard lesson, step by step. It can take up to a minute the first time."
                : "Same whiteboard lesson as the rest of Mathrix — step by step."}
            </p>
          </div>
        )}
        {error && (
          <div role="alert" className="flex flex-col items-center gap-3 text-center max-w-sm">
            <p className={`text-sm ${problem?.kind === "other" ? "text-red-500" : "text-slate-700"}`}>{error}</p>
            {problemActions}
          </div>
        )}
        {signIn}
        {!loading && !error && whiteboardData && !watchMode && (
          <button
            onClick={() => {
              primeSpeech();
              setPlaybackData(whiteboardData);
              setWatchMode(true);
            }}
            className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-200"
          >
            <MonitorPlay size={16} /> {teach ? "Start the lesson" : "Watch the teacher"}
          </button>
        )}
      </motion.div>
    );
  }

  // GCSE / other: modal with optional watch mode
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {watchMode && playbackData ? (
        <WhiteboardTutor data={playbackData} onClose={() => setWatchMode(false)} />
      ) : (
      <motion.div
        initial={{ y: 40, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 40, opacity: 0, scale: 0.97 }}
        transition={{ type: "spring", stiffness: 300, damping: 28 }}
        className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 flex-shrink-0">
          <h3 className="font-semibold text-gray-500 text-xs">{TEACHER_NAME}</h3>
          <button
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading && (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Loader2 size={28} className="animate-spin text-indigo-500" />
              <p className="text-sm text-gray-500">{hint ? "Thinking of a hint…" : studentAnswer ? "Looking at your answer…" : "Solving step by step…"}</p>
            </div>
          )}

          {error && (
            <div role="alert" className="flex flex-col items-center justify-center py-20 gap-3 px-6 text-center">
              <p className={`text-sm ${problem?.kind === "other" ? "text-red-500" : "text-gray-700"}`}>{error}</p>
              {problemActions}
            </div>
          )}
          {signIn}

          {whiteboardData && (
            // The answer exactly as the homepage shows it: written out on paper,
            // answer first, "checking" until the second opinion is in, and the
            // offer to watch Mr Mathrix teach it straight underneath.
            <div className="p-3 sm:p-4">
              <WhiteboardRenderer
                data={whiteboardData}
                kind={hint ? "hint" : "solve"}
                answerFirst={!hint}
                checking={checking}
                onWatch={
                  hint
                    ? undefined
                    : () => {
                        primeSpeech();
                        setPlaybackData(whiteboardData);
                        setWatchMode(true);
                      }
                }
                paper
                write
                offerPractice={false}
              />
              {hint && (
                <div className="mt-3 text-center">
                  <button
                    type="button"
                    onClick={() => setWantsAll(true)}
                    className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    Show me the full working
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
      )}
      {/* The pen that writes the answer out on the paper, as on the homepage. */}
      {!watchMode && <TeacherPointer x={0} y={0} visible={false} mode="write" writeOnly />}
    </motion.div>
  );
}

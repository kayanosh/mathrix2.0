"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { X, Loader2, Check, RotateCcw, Star, Eye, ArrowRight } from "lucide-react";
import InlineMath from "@/components/InlineMath";
import { recordCorrect, recordIncorrect, markTopicMastered, type SkillMeta } from "@/lib/skills";
import { recordAnswerForRecord } from "@/lib/learning-client";
import { ks2SkillKey } from "@/lib/ks2";
import { MASTERY_QUIZ_SIZE, tierMeta, type KS2Target, type KS2Tier } from "@/lib/ks2-pathway";
import { playKS2Sound } from "@/lib/ks2-sounds";
import StarBurst from "@/components/ks2/StarBurst";

interface Props {
  subjectId: string;
  subjectName: string;
  /** For the learning record (ks2:<id>). Without it, answers still count for the star. */
  topicId?: string;
  topicName: string;
  subtopics: string[];
  meta: SkillMeta;
  target: KS2Target;
  tier: KS2Tier;
  onClose: () => void;
  onPassed: () => void;
}

/** What the server says about one answer. */
interface Verdict {
  /** Marked by the server. When false the pupil compares their answer with the model one. */
  judged: boolean;
  correct: boolean | null;
  answer: string;
}

interface Outcome {
  score: number;
  total: number;
  passed: boolean;
}

/**
 * The mastery quiz: four questions, three right for the star.
 *
 * The page is sent the questions and a sealed envelope, never the answers.
 * Each answer goes to the server to be marked, and the server decides the
 * score and gives the star (lib/ks2-quiz-session.ts). The page used to hold
 * the answers and award the star itself.
 */
export default function MasteryQuiz({ subjectId, subjectName, topicId, topicName, subtopics, meta, target, tier, onClose, onPassed }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Array<{ question: string }>>([]);
  const [token, setToken] = useState<string | null>(null);
  const [idx, setIdx] = useState(0);
  const [response, setResponse] = useState("");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [done, setDone] = useState(false);

  const isMaths = subjectId === "maths" || /math/i.test(subjectName);
  const skillName = subtopics[0] || "Mastery quiz";
  const topicKey = ks2SkillKey(topicName, skillName);

  /** A new quiz: new questions every time, so "Try again" is a fresh go. */
  const start = useCallback(async () => {
    setLoading(true);
    setError(null);
    setIdx(0);
    setResponse("");
    setVerdict(null);
    setOutcome(null);
    setDone(false);
    try {
      const res = await fetch("/api/ks2-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: subjectName, topic: topicName, subtopics, target, tier, count: MASTERY_QUIZ_SIZE, session: true, marked: isMaths }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.token || !Array.isArray(body.questions) || body.questions.length === 0) throw new Error("quiz failed");
      setQuestions(body.questions);
      setToken(body.token);
    } catch {
      setError("Sorry, the quiz couldn’t load.");
    }
    setLoading(false);
    // The quiz is for the skill it was opened on; it does not follow later changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    queueMicrotask(() => void start());
  }, [start]);

  /** Send an answer, or the pupil's own verdict, to be recorded. */
  async function send(payload: { response: string } | { selfMark: boolean }) {
    if (!token || sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/ks2-quiz/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, index: idx, ...payload }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body) {
        setError(body?.expired ? "This quiz ran out of time." : body?.error || "Sorry, that could not be checked.");
        setSending(false);
        return;
      }
      if (body.token) setToken(body.token);
      setVerdict({ judged: body.judged, correct: body.correct, answer: body.answer });
      if (body.correct !== null) {
        // Counted towards the pupil's record for this skill, right or wrong.
        const forRecord: SkillMeta = { ...meta, target, tier };
        if (body.correct) {
          recordCorrect(topicKey, forRecord);
          playKS2Sound("correct");
        } else recordIncorrect(topicKey, forRecord);
        if (topicId) recordAnswerForRecord({ topicKey: `ks2:${topicId}`, source: "ks2_quiz", correct: body.correct });
      }
      if (body.done) setOutcome({ score: body.score, total: body.total, passed: body.passed });
    } catch {
      setError("Sorry, that could not be checked.");
    }
    setSending(false);
  }

  function next() {
    if (outcome) {
      if (outcome.passed) {
        // The server has written the star for a signed-in pupil; this shows it here at once.
        markTopicMastered(topicKey);
        playKS2Sound("fanfare");
        onPassed();
      }
      setDone(true);
      return;
    }
    setIdx((i) => i + 1);
    setResponse("");
    setVerdict(null);
  }

  const current = questions[idx];
  const waitingForPupil = verdict !== null && !verdict.judged && verdict.correct === null;
  const needed = Math.max(1, Math.ceil((outcome?.total ?? questions.length) * 0.75));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 28 }}
        className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mastery-quiz-title"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 id="mastery-quiz-title" className="font-extrabold text-lg text-gray-900">
              Mastery Quiz ⭐
            </h2>
            <p className="text-sm text-gray-500">
              {topicName} · {tierMeta(tier).label}
            </p>
          </div>
          <button aria-label="Close mastery quiz" onClick={onClose} className="w-11 h-11 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
              <p className="text-gray-600 text-base">Making your quiz…</p>
            </div>
          ) : error ? (
            <div className="text-center py-10" role="alert">
              <p className="text-lg text-gray-700 mb-5">{error}</p>
              <div className="flex items-center justify-center gap-3">
                <button onClick={() => void start()} className="flex min-h-[48px] items-center gap-2 px-5 rounded-xl bg-indigo-600 text-white text-base font-bold hover:bg-indigo-700">
                  <RotateCcw size={18} /> Start again
                </button>
                <button onClick={onClose} className="min-h-[48px] px-5 rounded-xl bg-gray-100 text-gray-700 text-base font-bold hover:bg-gray-200">
                  Close
                </button>
              </div>
            </div>
          ) : done && outcome ? (
            <div className="relative text-center py-8">
              {outcome.passed && <StarBurst />}
              {outcome.passed ? (
                <motion.div initial={{ scale: 0, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 220, damping: 14 }} className="mx-auto mb-3 w-28">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/mascot.png" alt="Matty the maths owl celebrates with you" className="w-full" />
                </motion.div>
              ) : (
                <div className="text-5xl mb-3">💪</div>
              )}
              <h3 className="text-2xl font-extrabold text-gray-900 mb-1">{outcome.passed ? "Mastered!" : "Keep going!"}</h3>
              <p className="text-lg text-gray-600 mb-1">
                You got {outcome.score} out of {outcome.total} right.
              </p>
              <p className="text-base text-gray-500 mb-6">
                {outcome.passed ? `You reached the ${tierMeta(tier).standard} standard.` : `You need ${needed} to earn your star. Try again with new questions!`}
              </p>
              <div className="flex items-center justify-center gap-3">
                <button onClick={() => void start()} className="flex min-h-[48px] items-center gap-2 px-5 rounded-xl bg-gray-100 text-gray-700 text-base font-bold hover:bg-gray-200">
                  <RotateCcw size={18} /> {outcome.passed ? "New quiz" : "Try again"}
                </button>
                <button onClick={onClose} className="flex min-h-[48px] items-center gap-2 px-5 rounded-xl bg-indigo-600 text-white text-base font-bold hover:bg-indigo-700">
                  {outcome.passed && <Star size={18} className="fill-white" />} Done
                </button>
              </div>
            </div>
          ) : current ? (
            <div>
              <div className="flex items-center gap-1.5 mb-4" aria-hidden>
                {questions.map((_, i) => (
                  <span key={i} className={`h-2.5 flex-1 rounded-full ${i < idx ? "bg-emerald-400" : i === idx ? "bg-indigo-400" : "bg-gray-200"}`} />
                ))}
              </div>

              <p className="text-base font-bold text-indigo-600 mb-1">
                Question {idx + 1} of {questions.length}
              </p>
              <p className="text-xl text-gray-900 font-semibold leading-snug mb-5 whitespace-pre-line">
                <InlineMath text={current.question} />
              </p>

              {!verdict ? (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (response.trim()) void send({ response });
                  }}
                >
                  <label className="block text-base font-bold text-gray-700" htmlFor="mastery-response">
                    Your answer
                  </label>
                  <textarea
                    id="mastery-response"
                    value={response}
                    onChange={(event) => setResponse(event.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && isMaths) {
                        e.preventDefault();
                        if (response.trim()) void send({ response });
                      }
                    }}
                    rows={isMaths ? 2 : 4}
                    autoComplete="off"
                    className="w-full rounded-xl border-2 border-gray-300 bg-white px-3 py-2.5 text-xl text-gray-900 focus:border-indigo-500 focus:outline-none"
                    placeholder={isMaths ? "Type your answer" : "Write your answer before checking"}
                  />
                  <button
                    type="submit"
                    disabled={!response.trim() || sending}
                    className="w-full min-h-[52px] flex items-center justify-center gap-2 rounded-xl bg-indigo-600 text-white text-lg font-bold hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Eye size={18} /> {sending ? "Checking…" : "Check answer"}
                  </button>
                </form>
              ) : (
                <>
                  <p className="text-base font-bold text-gray-700">You wrote</p>
                  <p className="mb-3 text-lg text-gray-900 whitespace-pre-line">{response}</p>
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 mb-4">
                    <p className="text-sm font-bold text-emerald-700 mb-1">Answer</p>
                    <p className="text-lg text-emerald-900 whitespace-pre-line">
                      <InlineMath text={verdict.answer || "Check with your teacher."} />
                    </p>
                  </div>

                  {waitingForPupil ? (
                    <>
                      <p className="text-center text-base font-semibold text-gray-700 mb-3">
                        {isMaths ? "Check your answer against this one. Did you get it?" : "Use the model answer to check your work. Did you get it?"}
                      </p>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => void send({ selfMark: false })}
                          disabled={sending}
                          className="flex-1 min-h-[52px] rounded-xl bg-rose-50 text-rose-700 text-lg font-bold hover:bg-rose-100 disabled:opacity-50"
                        >
                          Not yet
                        </button>
                        <button
                          onClick={() => void send({ selfMark: true })}
                          disabled={sending}
                          className="flex-1 min-h-[52px] flex items-center justify-center gap-2 rounded-xl bg-emerald-500 text-white text-lg font-bold hover:bg-emerald-600 disabled:opacity-50"
                        >
                          <Check size={18} /> I got it!
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p role="status" className={`text-center text-lg font-bold mb-3 ${verdict.correct ? "text-emerald-700" : "text-rose-700"}`}>
                        {verdict.correct ? "Correct. Well done!" : verdict.judged ? "Not this time. Look at the answer above." : "Keep that one in mind for next time."}
                      </p>
                      <button onClick={next} autoFocus className="w-full min-h-[52px] flex items-center justify-center gap-2 rounded-xl bg-indigo-600 text-white text-lg font-bold hover:bg-indigo-700">
                        {outcome ? "See my score" : "Next question"} <ArrowRight size={18} />
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          ) : null}
        </div>
      </motion.div>
    </motion.div>
  );
}

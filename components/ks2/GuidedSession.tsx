"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, ChevronDown, Lightbulb, RotateCcw, Sparkles, X } from "lucide-react";
import InlineMath from "@/components/InlineMath";
import BlockRenderer from "@/components/whiteboard/BlockRenderer";
import { GUIDED_TRIES, guidedSummary, pictureFor, type GuidedItem, type GuidedOutcome, type GuidedVerdict } from "@/lib/ks2-guided";
import type { VisualBlock } from "@/types/whiteboard";

interface Props {
  intro?: string;
  /** Up to three things to remember, shown before the first question. */
  reminders: string[];
  items: GuidedItem[];
  /** The worked example, for "See one done first". */
  workedExample?: React.ReactNode;
  /** The graph, table or shape from the worked example, for questions that point at it. */
  picture: VisualBlock[];
  /** Marks one try on the server. Rejects when the lesson cannot be checked. */
  onCheck: (item: GuidedItem, response: string, tries: number) => Promise<GuidedVerdict>;
  /** Called once for each question, with how the pupil did. */
  onOutcome?: (item: GuidedItem, outcome: GuidedOutcome) => void;
  /** Opens a step-by-step explanation of one question. */
  onExplain?: (question: string) => void;
  /** "Practise on my own", at the end. */
  onFinished?: () => void;
}

type Feedback =
  | { kind: "right"; answer?: string }
  | { kind: "retry" }
  | { kind: "shown"; answer?: string }
  | { kind: "self"; answer?: string }
  | { kind: "unchecked" };

const big = "rounded-2xl px-5 py-3.5 text-lg font-bold min-h-[52px] transition-colors";

/**
 * Guided practice: one question on the screen at a time.
 *
 * The pupil types an answer and presses Check. A hint is there when they want
 * one; a wrong answer gets the next hint and a second go; after that the
 * answer is shown and they can ask for it to be explained. The first question
 * starts with its hint already open, and the last has none: the help is taken
 * away as they go.
 */
export default function GuidedSession({ intro, reminders, items, workedExample, picture, onCheck, onOutcome, onExplain, onFinished }: Props) {
  const [stage, setStage] = useState<"start" | "question" | "done">("start");
  const [showExample, setShowExample] = useState(false);
  const [index, setIndex] = useState(0);
  const [response, setResponse] = useState("");
  const [tries, setTries] = useState(0);
  const [hintsOpen, setHintsOpen] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [checking, setChecking] = useState(false);
  const [outcomes, setOutcomes] = useState<GuidedOutcome[]>([]);
  const input = useRef<HTMLInputElement>(null);

  const item = items[index];
  const last = index === items.length - 1;
  // Done with this question: right, shown the answer, or not checkable.
  const settled = feedback !== null && feedback.kind !== "retry" && feedback.kind !== "self";
  const summary = useMemo(() => guidedSummary(outcomes), [outcomes]);

  // The first question opens with its first hint showing.
  function begin(at = 0) {
    setIndex(at);
    setResponse("");
    setTries(0);
    setHintsOpen(at === 0 && items[at]?.hints.length ? 1 : 0);
    setFeedback(null);
    setStage("question");
  }

  function restart() {
    setOutcomes([]);
    begin(0);
  }

  useEffect(() => {
    if (stage === "question" && !settled) input.current?.focus({ preventScroll: true });
  }, [stage, index, settled, feedback]);

  // A new screen starts at its top: after "Start" or "Next question" the
  // pupil should see the question, not the middle of the page they left.
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = top.current;
    if (!el || stage === "start") return;
    const { top: y } = el.getBoundingClientRect();
    // Brought to the top of the screen, which on a phone is what leaves room
    // for the question, its picture and the answer box together.
    if (y < 0 || y > 96) el.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [stage, index]);

  function settle(result: GuidedOutcome["result"], next: Feedback) {
    const outcome = { result, hintsUsed: hintsOpen };
    setOutcomes((list) => [...list, outcome]);
    onOutcome?.(item, outcome);
    setFeedback(next);
  }

  async function check() {
    if (!item || checking || !response.trim()) return;
    const attempt = tries + 1;
    setChecking(true);
    try {
      const verdict = await onCheck(item, response, attempt);
      setTries(attempt);
      if (!verdict.judged) {
        // Not one a computer can mark: the pupil compares and says how they
        // did. With no answer to compare with, it is not counted either way.
        setFeedback(verdict.answer ? { kind: "self", answer: verdict.answer } : { kind: "unchecked" });
      } else if (verdict.correct) {
        settle(attempt === 1 ? "first" : "later", { kind: "right", answer: verdict.answer });
      } else if (attempt >= GUIDED_TRIES) {
        settle("shown", { kind: "shown", answer: verdict.answer });
      } else {
        // A wrong first go earns the next hint, without being asked.
        setHintsOpen((n) => Math.min(item.hints.length, Math.max(n + 1, 1)));
        setFeedback({ kind: "retry" });
      }
    } catch {
      setTries(attempt);
      setFeedback({ kind: "unchecked" });
    }
    setChecking(false);
  }

  function next() {
    if (last) setStage("done");
    else begin(index + 1);
  }

  if (items.length === 0) {
    return <p className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-slate-600">There are no questions for this skill yet. Try Practise instead.</p>;
  }

  if (stage === "start") {
    return (
      <div className="space-y-4">
        <div className="rounded-3xl bg-gradient-to-br from-indigo-50 to-violet-50 p-5 sm:p-6">
          <p className="text-2xl font-extrabold text-slate-900">Let&rsquo;s do some together</p>
          {intro && (
            <p className="mt-1.5 text-lg leading-snug text-slate-700">
              <InlineMath text={intro} />
            </p>
          )}
          <p className="mt-3 text-base text-slate-600">
            {items.length} questions. Stuck? Ask for a hint. Get one wrong? You get another go.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={() => begin(0)} className={`${big} inline-flex items-center gap-2 bg-indigo-600 text-white shadow-md hover:bg-indigo-700`}>
              Start <ArrowRight size={20} />
            </button>
            {workedExample && (
              <button
                type="button"
                onClick={() => setShowExample((open) => !open)}
                aria-expanded={showExample}
                className={`${big} inline-flex items-center gap-2 border-2 border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50`}
              >
                See one done first <ChevronDown size={20} className={`transition-transform ${showExample ? "rotate-180" : ""}`} />
              </button>
            )}
          </div>
        </div>

        {reminders.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5">
            <p className="flex items-center gap-2 text-base font-bold text-amber-800">
              <Lightbulb size={18} /> Remember
            </p>
            <ul className="mt-1.5 space-y-1.5">
              {reminders.slice(0, 3).map((point, i) => (
                <li key={i} className="flex gap-2 text-base leading-snug text-slate-800">
                  <span aria-hidden>⭐</span>
                  <span>
                    <InlineMath text={point} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {showExample && workedExample}
      </div>
    );
  }

  if (stage === "done") {
    return (
      <div ref={top} className="scroll-mt-4 rounded-3xl bg-gradient-to-br from-indigo-500 to-violet-600 px-6 py-8 text-center text-white">
        <p className="text-5xl" aria-hidden>
          {summary.ready ? "🎉" : "💪"}
        </p>
        <p className="mt-2 text-3xl font-extrabold">
          {summary.right} out of {summary.total}
        </p>
        <p className="mt-1 text-lg font-semibold text-white/90">
          {summary.firstTime} right first time
          {summary.hints > 0 ? ` · ${summary.hints} ${summary.hints === 1 ? "hint" : "hints"} used` : " · no hints needed"}
        </p>
        <p className="mx-auto mt-3 max-w-sm text-lg">{summary.message}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={restart} className={`${big} inline-flex items-center gap-2 border-2 border-white/60 text-white hover:bg-white/10`}>
            <RotateCcw size={19} /> Go again
          </button>
          {onFinished && (
            <button type="button" onClick={onFinished} className={`${big} inline-flex items-center gap-2 bg-white text-indigo-700 hover:bg-indigo-50`}>
              Practise on my own <ArrowRight size={20} />
            </button>
          )}
        </div>
      </div>
    );
  }

  const hints = item.hints.slice(0, hintsOpen);
  const moreHints = hintsOpen < item.hints.length;
  const shownPicture = pictureFor(item.question, picture);

  return (
    <div ref={top} className="scroll-mt-4">
      {/* Where you are */}
      <div className="flex items-center gap-2" aria-hidden>
        {items.map((_, i) => (
          <span key={i} className={`h-3 flex-1 rounded-full ${i < index ? "bg-emerald-400" : i === index ? "bg-indigo-500" : "bg-slate-200"}`} />
        ))}
      </div>
      <p className="mt-3 text-base font-bold text-indigo-600">
        Question {index + 1} of {items.length}
        {item.from === "try" && <span className="ml-2 rounded-full bg-violet-100 px-2.5 py-0.5 text-sm text-violet-700">On your own</span>}
      </p>

      <AnimatePresence mode="wait">
        <motion.div key={index} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }}>
          <p className="mt-2 text-xl font-semibold leading-snug text-slate-900 sm:text-2xl">
            <InlineMath text={item.question} />
          </p>

          {shownPicture.length > 0 && (
            <div className="mt-3 space-y-3">
              {shownPicture.map((block, bi) => (
                <BlockRenderer key={bi} block={block} index={bi} baseDelay={0} />
              ))}
            </div>
          )}

          {hints.length > 0 && (
            <ul className="mt-4 space-y-2">
              {hints.map((hint, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-lg leading-snug text-slate-800"
                >
                  <Lightbulb size={20} className="mt-0.5 flex-shrink-0 text-amber-500" />
                  <span>
                    <span className="font-bold text-amber-800">{i === 0 ? "Hint: " : "Another hint: "}</span>
                    <InlineMath text={hint} />
                  </span>
                </motion.li>
              ))}
            </ul>
          )}

          {!settled && feedback?.kind !== "self" && (
            <form
              className="mt-4"
              onSubmit={(e) => {
                e.preventDefault();
                void check();
              }}
            >
              <label htmlFor="guided-answer" className="block text-base font-bold text-slate-700">
                Your answer
              </label>
              <input
                id="guided-answer"
                ref={input}
                value={response}
                onChange={(e) => setResponse(e.target.value)}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Type it here"
                className={`mt-1.5 w-full rounded-2xl border-2 px-4 py-3.5 text-2xl text-slate-900 placeholder:text-slate-300 focus:outline-none ${
                  feedback?.kind === "retry" ? "border-amber-400 bg-amber-50/50" : "border-slate-300 focus:border-indigo-500"
                }`}
              />
              {feedback?.kind === "retry" && (
                <p role="status" className="mt-2 text-lg font-bold text-amber-700">
                  Not quite. {hints.length > 0 ? "Read the hint and have another go." : "Have another go."}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-3">
                <button type="submit" disabled={checking || !response.trim()} className={`${big} flex-1 bg-indigo-600 text-white shadow-md hover:bg-indigo-700 disabled:opacity-40`}>
                  {checking ? "Checking…" : "Check"}
                </button>
                {moreHints && (
                  <button
                    type="button"
                    onClick={() => setHintsOpen((n) => n + 1)}
                    className={`${big} inline-flex items-center gap-2 border-2 border-amber-300 bg-white text-amber-800 hover:bg-amber-50`}
                  >
                    <Lightbulb size={20} /> {hintsOpen === 0 ? "Give me a hint" : "Another hint"}
                  </button>
                )}
              </div>
            </form>
          )}

          {feedback?.kind === "self" && (
            <div className="mt-4 rounded-2xl border-2 border-indigo-200 bg-indigo-50 px-4 py-4">
              <p className="text-base font-bold text-indigo-800">You wrote</p>
              <p className="text-lg text-slate-900">{response}</p>
              <p className="mt-3 text-base font-bold text-indigo-800">A good answer</p>
              <p className="text-lg text-slate-900">
                <InlineMath text={feedback.answer ?? ""} />
              </p>
              <p className="mt-3 text-lg font-semibold text-slate-800">Does yours say the same thing?</p>
              <div className="mt-2 flex flex-wrap gap-3">
                <button type="button" onClick={() => settle(tries <= 1 ? "self_right" : "later", { kind: "right" })} className={`${big} inline-flex flex-1 items-center justify-center gap-2 bg-emerald-600 text-white hover:bg-emerald-700`}>
                  <Check size={20} strokeWidth={3} /> Yes
                </button>
                <button type="button" onClick={() => settle("self_wrong", { kind: "shown" })} className={`${big} flex-1 border-2 border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}>
                  Not yet
                </button>
              </div>
            </div>
          )}

          {settled && feedback && (
            <div
              role="status"
              className={`mt-4 rounded-2xl border-2 px-4 py-4 ${
                feedback.kind === "right" ? "border-emerald-300 bg-emerald-50" : feedback.kind === "shown" ? "border-rose-200 bg-rose-50" : "border-slate-200 bg-slate-50"
              }`}
            >
              {feedback.kind === "right" && (
                <p className="flex items-center gap-2 text-xl font-extrabold text-emerald-700">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-white">
                    <Check size={20} strokeWidth={3} />
                  </span>
                  {tries <= 1 ? "Yes! Well done." : "That's it. Good fix."}
                </p>
              )}
              {feedback.kind === "shown" && (
                <>
                  <p className="flex items-center gap-2 text-xl font-extrabold text-rose-700">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-500 text-white">
                      <X size={20} strokeWidth={3} />
                    </span>
                    Not this time.
                  </p>
                  {feedback.answer && (
                    <p className="mt-2 text-lg text-slate-800">
                      The answer is{" "}
                      <span className="font-bold text-emerald-700">
                        <InlineMath text={feedback.answer} />
                      </span>
                    </p>
                  )}
                </>
              )}
              {feedback.kind === "unchecked" && <p className="text-lg font-semibold text-slate-800">I could not check that one. Ask Mr Mathrix to go through it with you.</p>}

              <div className="mt-3 flex flex-wrap gap-3">
                {onExplain && feedback.kind !== "right" && (
                  <button type="button" onClick={() => onExplain(item.question)} className={`${big} inline-flex items-center gap-2 border-2 border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50`}>
                    <Sparkles size={19} /> Show me how
                  </button>
                )}
                <button type="button" onClick={next} autoFocus className={`${big} inline-flex flex-1 items-center justify-center gap-2 bg-indigo-600 text-white shadow-md hover:bg-indigo-700`}>
                  {last ? "Finish" : "Next question"} <ArrowRight size={20} />
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

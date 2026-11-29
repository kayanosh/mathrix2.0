"use client";

import { useMemo, useEffect, useRef, type ReactNode } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Sparkles, AlertTriangle, Loader2 } from "lucide-react";
import type { WhiteboardResponse, EquationStep, VisualBlock } from "@/types/whiteboard";
import BlockRenderer from "./BlockRenderer";
import InlineMath from "@/components/InlineMath";
import MathRenderer from "@/components/MathRenderer";
import HandwrittenInline from "./HandwrittenInline";
import MathWriteIn from "./MathWriteIn";
import TeacherMarkOverlay from "./TeacherMarkOverlay";
import TeachCard from "./TeachCard";
import WhyExpander from "./blocks/WhyExpander";
import TextRenderer from "./blocks/TextRenderer";
import { estimateMathWriteMs } from "@/lib/handwriting";
import { getVerificationBadge, type VerificationBadge } from "@/lib/verification-badge";
import { useLessonProgress } from "@/lib/hooks/useLessonProgress";
import { lessonPresentation } from "@/lib/lesson-presentation";
import { boardReady } from "@/lib/board-ready";
import { answerView, numberSteps, pictureName, stepsToTeach, type AnswerKind } from "@/lib/answer-view";

// ── Card types ────────────────────────────────────────────────────────────────

type Card =
  | { kind: "intro"; intro: string; topic?: string; subject?: string; image?: string }
  | {
      kind: "step";
      step: EquationStep;
      /** Null for the line that only writes down what we start with. */
      number: number | null;
      count: number;
      isFinal: boolean;
    }
  | { kind: "visual"; block: VisualBlock; blockIndex: number }
  | { kind: "answer"; conclusion: string; badge: VerificationBadge | null }
  | { kind: "insight"; hint?: string | null; keyTakeaway?: string; examTip?: string };

type CardOf<K extends Card["kind"]> = Extract<Card, { kind: K }>;

interface Board {
  intro: CardOf<"intro">;
  /** The working and the pictures, in the order they were written. */
  body: Array<CardOf<"step"> | CardOf<"visual">>;
  /** Null when the lesson failed to generate: a failure has no answer. */
  answer: CardOf<"answer"> | null;
  insight: CardOf<"insight"> | null;
}

function buildBoard(data: WhiteboardResponse): Board {
  const body: Board["body"] = [];

  let blockIndex = 0;
  for (const block of data.blocks || []) {
    if (block.type === "equation_steps") {
      const steps = Array.isArray(block.steps) ? block.steps : [];
      const numbers = numberSteps(steps);
      steps.forEach((step, i) => {
        body.push({
          kind: "step",
          step,
          number: numbers[i].number,
          count: numbers[i].count,
          isFinal: i === steps.length - 1 && numbers[i].number !== null,
        });
      });
    } else {
      body.push({ kind: "visual", block, blockIndex });
    }
    blockIndex++;
  }

  // A failed generation has no answer to show. Giving it an "answer" card put the
  // apology inside the green tick card.
  const hasAnswer = lessonPresentation(data).showAnswerCard && !!data.conclusion?.trim();

  return {
    intro: {
      kind: "intro",
      intro: data.intro,
      topic: data.topic,
      subject: data.subject,
      image: data.questionImageUrl,
    },
    body,
    answer: hasAnswer
      ? { kind: "answer", conclusion: data.conclusion, badge: getVerificationBadge(data) }
      : null,
    insight:
      data.hint || data.keyTakeaway || data.examTip
        ? { kind: "insight", hint: data.hint, keyTakeaway: data.keyTakeaway, examTip: data.examTip }
        : null,
  };
}

// ── Main renderer ─────────────────────────────────────────────────────────────

interface Props {
  data: WhiteboardResponse;
  /** What the pupil asked for. Decides what the closing line is called. */
  kind?: AnswerKind;
  /**
   * The chat layout: the answer first, then the offer to be taught, then the
   * working. Without it the board reads top to bottom with the answer last, as
   * it does on a printed worked example.
   */
  answerFirst?: boolean;
  /** The answer is still being checked, and may yet be corrected. */
  checking?: boolean;
  /** Opens the spoken whiteboard lesson. Without it no offer is shown. */
  onWatch?: () => void;
  /** When true, record for signed-in users that this was worked through. */
  persist?: boolean;
  /** Progress kind label ('solve' | 'lesson' | 'teacher'). */
  persistKind?: string;
  /** When true, maths and text write in letter by letter as each card appears. */
  writeIn?: boolean;
}

export default function WhiteboardRenderer({
  data: given,
  kind = "solve",
  answerFirst = false,
  checking = false,
  onWatch,
  persist = false,
  persistKind = "solve",
  writeIn = false,
}: Props) {
  // An answer saved before a board fix existed is put right here.
  const data = useMemo(() => boardReady(given), [given]);
  const board = useMemo(() => buildBoard(data), [data]);
  const presentation = lessonPresentation(data);
  const view = answerView(kind);

  // The whole answer is on the page at once, so there is no place to come back
  // to: it is saved once, as worked through. Never for a failed generation, or
  // "continue where you left off" resumes an apology. Not until the check has
  // finished either, because the board can still be corrected.
  const persistEnabled = persist && presentation.persistProgress;
  const totalCards = 1 + board.body.length + (board.answer ? 1 : 0) + (board.insight ? 1 : 0);
  const { save, contentKey } = useLessonProgress({
    enabled: persistEnabled,
    data,
    totalSteps: totalCards,
    kind: persistKind,
    title: data.topic || data.intro?.slice(0, 80) || null,
  });
  const savedKey = useRef<string | null>(null);
  useEffect(() => {
    if (!persistEnabled || checking || !contentKey || savedKey.current === contentKey) return;
    savedKey.current = contentKey;
    save(totalCards, true);
  }, [persistEnabled, checking, contentKey, save, totalCards]);

  const answerOnTop = answerFirst && view.answerOnTop && !!board.answer;
  const canWatch = !!onWatch && presentation.showWatchWhiteboard && view.offerWatch;
  const showTeachCard = answerFirst && canWatch && view.teachCard;

  return (
    <div className={`w-full max-w-2xl ${answerFirst ? "" : "mx-auto"}`}>
      <div className="flex flex-col gap-3">
        {/* A solved question: the answer, then the offer to be taught, and only
            then the working, which opens with the line that introduces it. */}
        {answerOnTop && board.answer && (
          <Appear>
            <AnswerCard card={board.answer} writeIn={writeIn} checking={checking} />
          </Appear>
        )}

        {!answerOnTop && (
          <Appear>
            <IntroCard card={board.intro} writeIn={writeIn} />
          </Appear>
        )}

        {showTeachCard && onWatch && (
          <TeachCard
            onWatch={onWatch}
            title={view.watchTitle}
            line={view.watchLine}
            steps={kind === "solve" ? stepsToTeach(data) : null}
          />
        )}

        {answerOnTop && (
          <>
            {view.workingHeading && (
              <h3 className="mt-3 px-1 text-xs font-semibold uppercase tracking-wider text-gray-500">
                {view.workingHeading}
              </h3>
            )}
            <Appear delay={0.1}>
              <IntroCard card={board.intro} writeIn={writeIn} />
            </Appear>
          </>
        )}

        {board.body.map((card, i) => (
          <Appear key={`${card.kind}-${i}`} delay={answerFirst ? 0 : Math.min(i, 6) * 0.05}>
            {card.kind === "step" ? (
              <StepCard card={card} writeIn={writeIn} />
            ) : (
              <VisualCard card={card} writeIn={writeIn} />
            )}
          </Appear>
        ))}

        {/* The closing line, when it has not already gone above the working. */}
        {board.answer && !answerOnTop && (
          <Appear>
            {kind === "solve" ? (
              <AnswerCard card={board.answer} writeIn={writeIn} checking={checking} />
            ) : (
              <ClosingCard label={view.closingLabel} text={board.answer.conclusion} writeIn={writeIn} />
            )}
          </Appear>
        )}

        {board.insight && (
          <Appear>
            <InsightCard card={board.insight} writeIn={writeIn} />
          </Appear>
        )}
      </div>

      {/* ── What next ──────────────────────────────────────────────── */}
      {answerFirst && (canWatch || view.offerPractice) && !data.generationFailed && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {canWatch && onWatch && <TeachCard compact onWatch={onWatch} title={view.watchTitle} />}
          {view.offerPractice && (
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent("mathrix:practice", { detail: { topic: data.topic } }),
                )
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
            >
              <Sparkles size={14} />
              Try a similar problem
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Each card eases in once. Nothing waits on a press. */
function Appear({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

// ── Card: Intro / Problem ─────────────────────────────────────────────────────

function IntroCard({
  card,
  writeIn,
}: {
  card: Extract<Card, { kind: "intro" }>;
  writeIn: boolean;
}) {
  return (
    <div className="wb-board rounded-2xl px-6 py-5 relative overflow-hidden">
      <div className="wb-rules pointer-events-none absolute inset-0" />

      {card.topic && (
        <span className="inline-block mb-3 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-100 text-indigo-700 border border-indigo-200">
          {card.subject && <><InlineMath text={card.subject} /> — </>}
          <InlineMath text={card.topic} />
        </span>
      )}

      <p className="wb-intro font-[family-name:var(--font-caveat)] text-2xl leading-snug">
        {writeIn ? (
          <HandwrittenInline text={card.intro} />
        ) : (
          <InlineMath text={card.intro} />
        )}
      </p>

      {card.image && (
        <div className="mt-4 rounded-xl overflow-hidden border border-gray-200 bg-white inline-block max-w-xs sm:max-w-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={card.image} alt="Question" className="w-full h-auto" />
          <p className="text-[11px] text-gray-400 px-3 py-1.5 text-center">📎 Your question</p>
        </div>
      )}
    </div>
  );
}

// ── Card: Equation Step ───────────────────────────────────────────────────────

function StepCard({
  card,
  writeIn,
}: {
  card: Extract<Card, { kind: "step" }>;
  writeIn: boolean;
}) {
  const { step, number, count, isFinal } = card;
  // The line that only writes down what we start with. It has no method to name.
  const isStart = number === null;
  const stockLine = /^this is what we start with\.?$/i.test((step.explanation || "").trim());
  const mathsRef = useRef<HTMLDivElement>(null);
  // Pen marks draw after the equation has been written.
  const markDelay = writeIn
    ? estimateMathWriteMs(step.latexAfter || "") / 1000 + 0.2
    : 0.35;

  return (
    <div className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
      {/* Step header */}
      <div className="flex items-center justify-between px-5 pt-4 pb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-indigo-500 tabular-nums">
            {isStart ? "Start with" : count > 1 ? `Step ${number} of ${count}` : "Working"}
          </span>
          {!isStart && step.operationLabel && (
            <span className="font-[family-name:var(--font-caveat)] text-xl leading-tight text-gray-800">
              <InlineMath text={step.operationLabel} />
            </span>
          )}
          {step.rule && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-50 text-indigo-600 border border-indigo-200">
              {step.rule}
            </span>
          )}
        </div>
        {isFinal && (
          <span className="text-emerald-500 text-xs font-medium">Final step</span>
        )}
      </div>

      {/* The maths — this is the star of the show */}
      <div
        ref={mathsRef}
        className={`px-5 py-4 flex flex-col items-center relative ${
          isFinal ? "bg-emerald-50" : "bg-gray-50/60"
        }`}
      >
        {/* Flow arrow between before/after */}
        {!isStart && step.latexBefore && step.latexBefore !== step.latexAfter && (
          <>
            <div className="opacity-40 text-center mb-1">
              <MathRenderer latex={step.latexBefore} display />
            </div>
            <div className="text-gray-300 text-lg my-1 select-none">↓</div>
          </>
        )}

        {/* The result — shown prominently */}
        <div
          className={`text-center ${
            isFinal ? "scale-110 origin-center" : ""
          }`}
        >
          {writeIn ? (
            <MathWriteIn latex={step.latexAfter} display />
          ) : (
            <MathRenderer latex={step.latexAfter} display />
          )}
        </div>

        {isFinal && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.15, type: "spring", stiffness: 300 }}
            className="mt-2 text-emerald-500 text-xl"
          >
            ✓
          </motion.span>
        )}

        {/* Teacher pen marks — circle/underline/box on the key term */}
        {step.marks?.map((mark, mi) => (
          <TeacherMarkOverlay
            key={mark.targetId || mi}
            containerRef={mathsRef}
            mark={mark}
            delay={markDelay + mi * 0.4}
          />
        ))}
      </div>

      {/* Explanation — typed text below the maths */}
      {step.explanation && !(isStart && stockLine) && (
        <div className="px-5 pt-3 pb-1 text-[15px] text-gray-700 leading-relaxed">
          {writeIn ? (
            <HandwrittenInline text={step.explanation} startDelay={250} />
          ) : (
            <InlineMath text={step.explanation} />
          )}
        </div>
      )}

      {/* Balance notation — what was done to both sides */}
      {step.balanceNotation && !isStart && (
        <div className="px-5 pb-2 text-[13px] text-gray-500">
          Done to both sides: <MathRenderer latex={step.balanceNotation} />
        </div>
      )}

      {/* Why expander */}
      {step.why && !isStart && (
        <div className="px-4 pb-3">
          <WhyExpander text={step.why} />
        </div>
      )}

      {/* Self-check */}
      {step.selfCheck && (
        <div className="mx-5 mb-4 mt-1 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          <InlineMath text={step.selfCheck} />
        </div>
      )}
    </div>
  );
}

// ── Card: Visual block (graph, shape, table, chart, etc.) ─────────────────────

function VisualCard({
  card,
  writeIn,
}: {
  card: Extract<Card, { kind: "visual" }>;
  writeIn: boolean;
}) {
  const label = pictureName(card.block.type);

  // Text blocks (including lesson-section headers) render their own styling —
  // no need for the generic "text" type label above them.
  if (card.block.type === "text") {
    return (
      <div className="rounded-2xl overflow-hidden">
        <TextRenderer block={card.block} writeIn={writeIn} />
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
      <div className="px-5 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
        {label}
      </div>
      <div className="px-4 pb-4">
        <BlockRenderer block={card.block} index={card.blockIndex} baseDelay={0} />
      </div>
    </div>
  );
}

// ── Card: Answer (celebration) ────────────────────────────────────────────────

function AnswerCard({
  card,
  writeIn,
  checking = false,
}: {
  card: Extract<Card, { kind: "answer" }>;
  writeIn: boolean;
  /** The second check has not come back yet, and the answer may still be corrected. */
  checking?: boolean;
}) {
  return (
    <motion.div
      className="rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 shadow-lg shadow-emerald-100 overflow-hidden"
      initial={{ scale: 0.95 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 280, damping: 22 }}
    >
      <div className="px-5 py-5 sm:px-6 text-white">
        {/* Header */}
        <div className="flex items-center gap-2 mb-3">
          <motion.div
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.12, type: "spring", stiffness: 300 }}
            className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white font-bold"
          >
            ✓
          </motion.div>
          <span className="font-semibold text-sm opacity-90">Answer</span>
        </div>

        {/* Conclusion — large, handwritten feel */}
        <div className="font-[family-name:var(--font-caveat)] text-3xl sm:text-4xl leading-tight text-white">
          {writeIn ? (
            <HandwrittenInline text={card.conclusion} startDelay={200} />
          ) : (
            <InlineMath text={card.conclusion} />
          )}
        </div>

        {/* Verification — honest gating. While the check is running, say so. */}
        {checking ? (
          <div className="mt-4 flex items-center gap-1.5 text-xs text-white/85">
            <Loader2 size={13} className="animate-spin" />
            Double-checking this answer…
          </div>
        ) : (
          card.badge && <VerificationLine badge={card.badge} onDark />
        )}
      </div>
    </motion.div>
  );
}

// ── Card: closing line of a reply that is not an answer ───────────────────────

/** A hint, a lesson or a follow-up ends with a line too. It is not an answer, so it gets no tick. */
function ClosingCard({
  label,
  text,
  writeIn,
}: {
  label: string | null;
  text: string;
  writeIn: boolean;
}) {
  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4">
      {label && (
        <p className="text-[11px] font-semibold text-emerald-700 mb-1 uppercase tracking-wide">{label}</p>
      )}
      <p className="font-[family-name:var(--font-caveat)] text-2xl leading-snug text-emerald-950">
        {writeIn ? <HandwrittenInline text={text} startDelay={200} /> : <InlineMath text={text} />}
      </p>
    </div>
  );
}

// ── Verification badge line ───────────────────────────────────────────────────

function VerificationLine({
  badge,
  onDark = false,
}: {
  badge: VerificationBadge;
  onDark?: boolean;
}) {
  const positive = badge.level === "verified" || badge.level === "checked";

  if (onDark) {
    // Rendered on the emerald answer card — keep it subtle/white.
    return (
      <div className="mt-4 flex items-start gap-1.5 text-xs text-white/85">
        <span className="mt-px flex-shrink-0">
          {positive ? <ShieldCheck size={13} /> : <AlertTriangle size={13} />}
        </span>
        <span>
          <InlineMath text={badge.label} />
          {badge.detail && <> · <InlineMath text={badge.detail} /></>}
        </span>
      </div>
    );
  }

  const cls =
    badge.level === "verified"
      ? "text-emerald-700 bg-emerald-50 border-emerald-200"
      : badge.level === "checked"
      ? "text-emerald-700 bg-emerald-50 border-emerald-200"
      : badge.level === "caution"
      ? "text-amber-700 bg-amber-50 border-amber-200"
      : "text-rose-700 bg-rose-50 border-rose-200";

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${cls}`}
    >
      {positive ? <ShieldCheck size={13} /> : <AlertTriangle size={13} />}
      <InlineMath text={badge.label} />
      {badge.detail && <span className="opacity-70">· <InlineMath text={badge.detail} /></span>}
    </div>
  );
}

// ── Card: Insight (hint + key takeaway + exam tip) ────────────────────────────

function InsightCard({
  card,
  writeIn,
}: {
  card: Extract<Card, { kind: "insight" }>;
  writeIn: boolean;
}) {
  const renderText = (text: string, delay = 0) =>
    writeIn ? (
      <HandwrittenInline text={text} startDelay={delay} />
    ) : (
      <InlineMath text={text} />
    );

  return (
    <div className="flex flex-col gap-3">
      {card.keyTakeaway && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
          <p className="text-[11px] font-medium text-amber-600 mb-1 uppercase tracking-wide">
            Key idea
          </p>
          <p className="font-[family-name:var(--font-caveat)] text-xl leading-snug text-amber-900">
            {renderText(card.keyTakeaway)}
          </p>
        </div>
      )}

      {card.hint && (
        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-4">
          <p className="text-[11px] font-medium text-gray-400 mb-1 uppercase tracking-wide">
            Watch out
          </p>
          <p className="font-[family-name:var(--font-caveat)] text-xl leading-snug text-gray-700">
            💡 {renderText(card.hint, 300)}
          </p>
        </div>
      )}

      {card.examTip && (
        <div className="rounded-2xl border border-sky-200 bg-sky-50 px-5 py-4">
          <p className="text-[11px] font-medium text-sky-600 mb-1 uppercase tracking-wide">
            Exam tip
          </p>
          <p className="font-[family-name:var(--font-caveat)] text-xl leading-snug text-sky-900">
            {renderText(card.examTip, 600)}
          </p>
        </div>
      )}
    </div>
  );
}

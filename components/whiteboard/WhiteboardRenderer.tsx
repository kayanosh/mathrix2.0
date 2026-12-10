"use client";

import { useMemo, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Lightbulb,
  Loader2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { WhiteboardResponse, EquationStep, VisualBlock } from "@/types/whiteboard";
import BlockRenderer from "./BlockRenderer";
import InlineMath from "@/components/InlineMath";
import MathRenderer from "@/components/MathRenderer";
import { bothSidesOperation } from "@/lib/both-sides";
import HandwrittenInline from "./HandwrittenInline";
import MathWriteIn from "./MathWriteIn";
import TeacherMarkOverlay from "./TeacherMarkOverlay";
import TeachCard from "./TeachCard";
import PaperBoard from "./PaperBoard";
import WhyExpander from "./blocks/WhyExpander";
import TextRenderer from "./blocks/TextRenderer";
import { estimateMathWriteMs } from "@/lib/handwriting";
import { getVerificationBadge, type VerificationBadge } from "@/lib/verification-badge";
import { useLessonProgress } from "@/lib/hooks/useLessonProgress";
import { lessonPresentation } from "@/lib/lesson-presentation";
import { boardReady } from "@/lib/board-ready";
import { answerView, numberSteps, pictureName, stepsToTeach, type AnswerKind } from "@/lib/answer-view";

// ── Card types ────────────────────────────────────────────────────────────────

export type Card =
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

export interface Board {
  intro: CardOf<"intro">;
  /** The working and the pictures, in the order they were written. */
  body: Array<CardOf<"step"> | CardOf<"visual">>;
  /** Null when the lesson failed to generate: a failure has no answer. */
  answer: CardOf<"answer"> | null;
  insight: CardOf<"insight"> | null;
}

export function buildBoard(data: WhiteboardResponse): Board {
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

/** The site's ordinary type, as app/globals.css sets it on the page. */
const PLAIN_TYPE = 'var(--font-brand), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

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
  /** After a hint: asks the same question again for the full worked solution. */
  onShowWorking?: () => void;
  /** When true, record for signed-in users that this was worked through. */
  persist?: boolean;
  /** Progress kind label ('solve' | 'lesson' | 'teacher'). */
  persistKind?: string;
  /** When true, maths and text write in letter by letter as each card appears. */
  writeIn?: boolean;
  /**
   * The chat's answer: the working on a sheet of paper in the teacher's hand
   * (PaperBoard), written out part by part when `write` is set.
   */
  paper?: boolean;
  /** With `paper`: write it out now, with the pen. False: show it already written. */
  write?: boolean;
  /**
   * Offer "Try a similar problem". Only the homepage chat can answer it (it
   * fills the question box); a pop-up over a practice page leaves it out, as
   * the pupil already has the next question in front of them.
   */
  offerPractice?: boolean;
}

export default function WhiteboardRenderer({
  data: given,
  kind = "solve",
  answerFirst = false,
  checking = false,
  onWatch,
  onShowWorking,
  persist = false,
  persistKind = "solve",
  writeIn = false,
  paper = false,
  write = false,
  offerPractice = true,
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
    // Tables, charts and diagrams are shared with the whiteboard lesson and ask
    // for the handwriting font by its variable. Inside a written answer that
    // variable is the ordinary type, so they match the text around them. The
    // lesson is drawn elsewhere and keeps its handwriting.
    <div
      // The paper takes the whole width of the chat: a page of working needs the room.
      className={`w-full ${paper ? "" : "max-w-2xl"} ${answerFirst ? "" : "mx-auto"}`}
      // On paper the whole answer is handwriting, so the variable is left alone.
      style={paper ? undefined : ({ "--font-hand": PLAIN_TYPE } as CSSProperties)}
    >
      {paper ? (
        <>
        <PaperBoard
          board={board}
          answerOnTop={answerOnTop}
          workingHeading={view.workingHeading}
          closingLabel={view.closingLabel}
          solves={kind === "solve"}
          checking={checking}
          write={write}
        />
        {/* The paper has the working; the explaining is the teacher's, offered right under it. */}
        {showTeachCard && onWatch && (
          <div className="mt-4">
            <TeachCard
              onWatch={onWatch}
              title={view.watchTitle}
              line={view.watchLine}
              steps={kind === "solve" ? stepsToTeach(data) : null}
            />
          </div>
        )}
        </>
      ) : (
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
              <h3 className="mt-4 px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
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
      )}

      {/* ── What next ──────────────────────────────────────────────── */}
      {answerFirst && (canWatch || view.offerPractice || onShowWorking) && !data.generationFailed && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {/* A pupil still stuck after a hint had to switch mode and type the
              question out again. */}
          {onShowWorking && (
            <button
              type="button"
              onClick={onShowWorking}
              className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300 active:scale-[0.98]"
            >
              Still stuck? Show me the full working
              <ArrowRight size={15} aria-hidden />
            </button>
          )}
          {canWatch && onWatch && !(paper && showTeachCard) && <TeachCard compact onWatch={onWatch} title={view.watchTitle} />}
          {view.offerPractice && offerPractice && (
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

/** The opening line. Plain text, like the first thing a teacher says, not a card of its own. */
function IntroCard({
  card,
  writeIn,
}: {
  card: Extract<Card, { kind: "intro" }>;
  writeIn: boolean;
}) {
  return (
    <div className="px-1">
      {card.topic && (
        <span className="mb-2 inline-block rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium leading-none text-slate-600">
          {card.subject && <><InlineMath text={card.subject} /> · </>}
          <InlineMath text={card.topic.replace(/\s+—\s+/g, " · ")} />
        </span>
      )}

      <p className="text-[17px] leading-relaxed text-slate-800">
        {writeIn ? (
          <HandwrittenInline text={card.intro} />
        ) : (
          <InlineMath text={card.intro} />
        )}
      </p>

      {card.image && (
        <div className="mt-4 rounded-xl overflow-hidden border border-slate-200 bg-white inline-block max-w-xs sm:max-w-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={card.image} alt="Question" className="w-full h-auto" />
          <p className="text-[11px] text-slate-400 px-3 py-1.5 text-center">Your question</p>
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
  const { step, number, isFinal } = card;
  // The line that only writes down what we start with. It has no method to name.
  const isStart = number === null;
  const stockLine = /^this is what we start with\.?$/i.test((step.explanation || "").trim());
  const mathsRef = useRef<HTMLDivElement>(null);
  // Pen marks draw after the equation has been written.
  const markDelay = writeIn
    ? estimateMathWriteMs(step.latexAfter || "") / 1000 + 0.2
    : 0.35;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {/* Step header: a number, and what the step does */}
      <div className="flex items-start gap-3 px-4 pt-4 pb-3 sm:px-5">
        {isStart ? (
          <span className="pt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Start with
          </span>
        ) : (
          <>
            <span
              className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-[13px] font-semibold tabular-nums text-white ${
                isFinal ? "bg-emerald-600" : "bg-slate-900"
              }`}
            >
              {number}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-base font-bold leading-snug text-slate-900">
                {step.operationLabel ? <InlineMath text={step.operationLabel} /> : `Step ${number}`}
              </p>
              {step.rule && (
                <p className="mt-0.5 text-xs font-medium text-slate-500">{step.rule}</p>
              )}
            </div>
            {isFinal && (
              <span className="flex-shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-emerald-700">
                Final step
              </span>
            )}
          </>
        )}
      </div>

      {/* The maths */}
      <div
        ref={mathsRef}
        className={`relative flex flex-col items-center border-y px-4 py-5 sm:px-5 ${
          isFinal ? "border-emerald-100 bg-emerald-50/70" : "border-slate-100 bg-slate-50"
        }`}
      >
        {/* Flow arrow between before/after */}
        {!isStart && step.latexBefore && step.latexBefore !== step.latexAfter && (
          <>
            <div className="mb-1 text-center opacity-45">
              <MathRenderer latex={step.latexBefore} display />
            </div>
            <ArrowDown size={16} className="my-1 text-slate-300" aria-hidden />
          </>
        )}

        {/* The result — shown prominently */}
        <div className="max-w-full text-center text-lg">
          {writeIn ? (
            <MathWriteIn latex={step.latexAfter} display />
          ) : (
            <MathRenderer latex={step.latexAfter} display />
          )}
        </div>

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

      <div className="px-4 py-3 sm:px-5 empty:hidden">
        {/* Explanation */}
        {step.explanation && !(isStart && stockLine) && (
          <p className="text-[15px] leading-relaxed text-slate-600">
            {writeIn ? (
              <HandwrittenInline text={step.explanation} startDelay={250} />
            ) : (
              <InlineMath text={step.explanation} />
            )}
          </p>
        )}

        {/* Balance notation — what was done to both sides */}
        {bothSidesOperation(step) && !isStart && (
          <p className="mt-1.5 text-sm text-slate-500">
            Done to both sides: <MathRenderer latex={bothSidesOperation(step)!} />
          </p>
        )}

        {/* Why expander */}
        {step.why && !isStart && (
          <div className="-ml-1 mt-1">
            <WhyExpander text={step.why} />
          </div>
        )}

        {/* Self-check */}
        {step.selfCheck && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm leading-relaxed text-emerald-900">
            <InlineMath text={step.selfCheck} />
          </div>
        )}
      </div>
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
    // A block that cannot be drawn renders nothing (a histogram with one bar,
    // for one). The card around it then hides, rather than sit there as an
    // empty box headed "Chart".
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white [&:has(>div:last-child:empty)]:hidden">
      <div className="px-4 pt-3.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:px-5">
        {label}
      </div>
      <div className="px-3 pb-4 sm:px-4">
        <BlockRenderer block={card.block} index={card.blockIndex} baseDelay={0} />
      </div>
    </div>
  );
}

// ── Card: Answer ──────────────────────────────────────────────────────────────

/**
 * The answer. Large plain type on a light card.
 *
 * It was a solid green block with the sentence in a handwriting font and the
 * maths in dark print inside it: two typefaces and two colours in one line.
 */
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
  // A tick beside an answer the checks did not agree on says two things at once.
  const agreed = !card.badge || card.badge.level === "verified" || card.badge.level === "checked";

  return (
    <div className="rounded-2xl border border-emerald-200 bg-gradient-to-b from-emerald-50 to-white px-5 py-5 shadow-sm shadow-emerald-100/60 sm:px-6">
      <div className="flex items-center gap-2 text-emerald-700">
        {agreed && !checking && <CheckCircle2 size={18} aria-hidden />}
        <span className="text-xs font-bold uppercase tracking-wider">Answer</span>
      </div>

      <div className="mt-2.5 text-2xl font-bold leading-snug tracking-tight text-slate-900 sm:text-[28px]">
        {writeIn ? (
          <HandwrittenInline text={card.conclusion} startDelay={200} />
        ) : (
          <InlineMath text={card.conclusion} />
        )}
      </div>

      {/* Verification — honest gating. While the check is running, say so. */}
      <div className="mt-4">
        {checking ? (
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Loader2 size={13} className="animate-spin" />
            Double-checking this answer…
          </div>
        ) : (
          card.badge && <VerificationLine badge={card.badge} />
        )}
      </div>
    </div>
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
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-4">
      {label && (
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">{label}</p>
      )}
      <p className="text-[17px] font-medium leading-relaxed text-slate-900">
        {writeIn ? <HandwrittenInline text={text} startDelay={200} /> : <InlineMath text={text} />}
      </p>
    </div>
  );
}

// ── Verification badge line ───────────────────────────────────────────────────

export function VerificationLine({ badge }: { badge: VerificationBadge }) {
  const positive = badge.level === "verified" || badge.level === "checked";

  const cls = positive
    ? "text-emerald-700 bg-white border-emerald-200"
    : badge.level === "caution"
      ? "text-amber-700 bg-amber-50 border-amber-200"
      : "text-rose-700 bg-rose-50 border-rose-200";

  return (
    <div
      className={`inline-flex items-start gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium leading-snug ${cls}`}
    >
      <span className="mt-px flex-shrink-0">
        {positive ? <ShieldCheck size={13} /> : <AlertTriangle size={13} />}
      </span>
      <span>
        <InlineMath text={badge.label} />
        {badge.detail && <span className="opacity-70"> · <InlineMath text={badge.detail} /></span>}
      </span>
    </div>
  );
}

// ── Card: Insight (key idea + watch out + exam tip) ───────────────────────────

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

  const notes = [
    card.keyTakeaway && {
      label: "Key idea",
      text: card.keyTakeaway,
      icon: <Lightbulb size={16} aria-hidden />,
      tone: "border-amber-200 bg-amber-50/70",
      ink: "text-amber-700",
      delay: 0,
    },
    card.hint && {
      label: "Watch out",
      text: card.hint,
      icon: <AlertTriangle size={16} aria-hidden />,
      tone: "border-rose-200 bg-rose-50/60",
      ink: "text-rose-700",
      delay: 300,
    },
    card.examTip && {
      label: "Exam tip",
      text: card.examTip,
      icon: <GraduationCap size={16} aria-hidden />,
      tone: "border-sky-200 bg-sky-50/70",
      ink: "text-sky-700",
      delay: 600,
    },
  ].filter(Boolean) as Array<{
    label: string;
    text: string;
    icon: ReactNode;
    tone: string;
    ink: string;
    delay: number;
  }>;

  return (
    <div className="flex flex-col gap-3">
      {notes.map((note) => (
        <div key={note.label} className={`flex gap-3 rounded-2xl border px-4 py-3.5 sm:px-5 ${note.tone}`}>
          <span className={`mt-0.5 flex-shrink-0 ${note.ink}`}>{note.icon}</span>
          <div className="min-w-0">
            <p className={`text-[11px] font-semibold uppercase tracking-wider ${note.ink}`}>{note.label}</p>
            <p className="mt-1 text-[15px] leading-relaxed text-slate-700">
              {renderText(note.text, note.delay)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

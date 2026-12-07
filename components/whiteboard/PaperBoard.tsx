"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowDown, FastForward, Loader2 } from "lucide-react";
import type { Board, Card } from "./WhiteboardRenderer";
import { VerificationLine } from "./WhiteboardRenderer";
import BlockRenderer from "./BlockRenderer";
import HandwrittenInline from "./HandwrittenInline";
import InlineMath from "@/components/InlineMath";
import MathRenderer from "@/components/MathRenderer";
import MathWriteIn from "./MathWriteIn";
import TeacherMarkOverlay from "./TeacherMarkOverlay";
import TextRenderer from "./blocks/TextRenderer";
import WhyExpander from "./blocks/WhyExpander";
import { estimateMathWriteMs, inlineWriteMs, prefersReducedMotion } from "@/lib/handwriting";
import { pictureName } from "@/lib/answer-view";

/**
 * A worked answer written out on a sheet of paper, in the teacher's hand.
 *
 * Each part is written in turn, the way it would be on paper: the answer, the
 * line that introduces the working, then each step (what it does, its maths,
 * then the explanation), then the notes at the end. The pen rides the ink as
 * it goes (lib/ink-pen.ts; the chat draws the pen). An answer that is not new
 * is shown written already.
 */

/** A letter every this many ms: brisker than the whiteboard lesson, which waits on a voice. */
const PAPER_CHAR_MS = 20;
/** The pause between finishing one part and starting the next. */
const PART_GAP_MS = 320;

/** Narrow-ruled paper with a margin line. */
const PAPER: CSSProperties = {
  backgroundColor: "#ffffff",
  backgroundImage: [
    "linear-gradient(90deg, transparent 39px, rgba(248,113,113,0.5) 39px, rgba(248,113,113,0.5) 40.5px, transparent 40.5px)",
    "repeating-linear-gradient(180deg, transparent 0px, transparent 33px, rgba(96,165,250,0.2) 33px, rgba(96,165,250,0.2) 34px)",
  ].join(", "),
  backgroundPosition: "0 18px",
  fontFamily: "var(--font-caveat), 'Segoe Print', 'Bradley Hand', cursive",
  color: "#1e2a5a",
};

type Part =
  | { kind: "answer"; card: Extract<Card, { kind: "answer" }> }
  | { kind: "closing"; card: Extract<Card, { kind: "answer" }>; label: string | null }
  | { kind: "heading"; text: string }
  | { kind: "intro"; card: Extract<Card, { kind: "intro" }> }
  | { kind: "step"; card: Extract<Card, { kind: "step" }> }
  | { kind: "visual"; card: Extract<Card, { kind: "visual" }> }
  | { kind: "insight"; card: Extract<Card, { kind: "insight" }> };

/** How long each piece of a step takes, and when each starts. */
function stepTimes(card: Extract<Card, { kind: "step" }>) {
  const label = card.number === null ? 0 : inlineWriteMs(card.step.operationLabel || `Step ${card.number}`, PAPER_CHAR_MS);
  const maths = card.step.latexAfter ? estimateMathWriteMs(card.step.latexAfter) : 0;
  const explanation = card.step.explanation ? inlineWriteMs(card.step.explanation, PAPER_CHAR_MS) : 0;
  return { mathsAt: label + 150, explanationAt: label + 150 + maths + 150, total: label + maths + explanation + 300 };
}

function insightNotes(card: Extract<Card, { kind: "insight" }>) {
  return [
    card.keyTakeaway && { label: "Key idea", text: card.keyTakeaway, ink: "#b45309" },
    card.hint && { label: "Watch out", text: card.hint, ink: "#be123c" },
    card.examTip && { label: "Exam tip", text: card.examTip, ink: "#0369a1" },
  ].filter(Boolean) as Array<{ label: string; text: string; ink: string }>;
}

/** How long writing a part takes. */
function partMs(part: Part): number {
  switch (part.kind) {
    case "answer":
    case "closing":
      return inlineWriteMs(part.card.conclusion, PAPER_CHAR_MS) + 250;
    case "heading":
      return inlineWriteMs(part.text, PAPER_CHAR_MS);
    case "intro":
      return inlineWriteMs(part.card.intro, PAPER_CHAR_MS);
    case "step":
      return stepTimes(part.card).total;
    case "visual":
      return 900;
    case "insight":
      return insightNotes(part.card).reduce((ms, note) => ms + inlineWriteMs(`${note.label}: ${note.text}`, PAPER_CHAR_MS) + 200, 0);
  }
}

interface Props {
  board: Board;
  /** A solved question: the answer goes at the top, then the working. */
  answerOnTop: boolean;
  /** What the working is headed, when the answer is on top. */
  workingHeading?: string | null;
  /** The closing line's label, for a reply that is not an answer. */
  closingLabel: string | null;
  /** Whether the reply solves a question (and so has an answer, not a closing line). */
  solves: boolean;
  /** The answer is still being checked. */
  checking: boolean;
  /** Write it out now. False: it is already written. */
  write: boolean;
}

export default function PaperBoard({ board, answerOnTop, workingHeading, closingLabel, solves, checking, write }: Props) {
  const parts = useMemo<Part[]>(() => {
    const out: Part[] = [];
    const closing = (card: Extract<Card, { kind: "answer" }>): Part =>
      solves ? { kind: "answer", card } : { kind: "closing", card, label: closingLabel };
    if (answerOnTop && board.answer) out.push(closing(board.answer));
    if (answerOnTop && workingHeading) out.push({ kind: "heading", text: workingHeading });
    out.push({ kind: "intro", card: board.intro });
    for (const card of board.body) out.push(card.kind === "step" ? { kind: "step", card } : { kind: "visual", card });
    if (!answerOnTop && board.answer) out.push(closing(board.answer));
    if (board.insight) out.push({ kind: "insight", card: board.insight });
    return out;
  }, [board, answerOnTop, workingHeading, closingLabel, solves]);

  // Writing it out: how many parts are on the page so far.
  const [animating, setAnimating] = useState(() => write && !prefersReducedMotion());
  const [shown, setShown] = useState(() => (write && !prefersReducedMotion() ? 1 : Number.POSITIVE_INFINITY));
  const partsRef = useRef(parts);
  useEffect(() => {
    partsRef.current = parts;
  }, [parts]);

  useEffect(() => {
    if (!animating) return;
    if (shown >= parts.length) {
      const done = setTimeout(() => setAnimating(false), partMs(parts[parts.length - 1]) + PART_GAP_MS);
      return () => clearTimeout(done);
    }
    const next = setTimeout(() => setShown((n) => n + 1), partMs(partsRef.current[shown - 1]) + PART_GAP_MS);
    return () => clearTimeout(next);
  }, [animating, shown, parts]);

  const showAll = () => {
    setAnimating(false);
    setShown(Number.POSITIVE_INFINITY);
  };

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.05),0_14px_34px_-18px_rgba(15,23,42,0.25)]" style={PAPER}>
      {animating && (
        <button
          type="button"
          onClick={showAll}
          className="absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/90 px-2.5 py-1 font-sans text-xs font-semibold text-slate-600 shadow-sm hover:bg-white"
        >
          <FastForward size={12} aria-hidden /> Show it all
        </button>
      )}
      <div className="flex flex-col gap-5 py-6 pl-14 pr-5 sm:pl-16 sm:pr-8">
        {parts.slice(0, Math.min(shown, parts.length)).map((part, i) => (
          <motion.div key={`${part.kind}-${i}`} initial={{ opacity: animating ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
            <PaperPart part={part} animate={animating} checking={checking} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function Hand({ text, animate, startDelay = 0, className }: { text: string; animate: boolean; startDelay?: number; className?: string }) {
  return animate ? (
    <HandwrittenInline text={text} startDelay={startDelay} charMs={PAPER_CHAR_MS} className={className} />
  ) : (
    <span className={className}>
      <InlineMath text={text} />
    </span>
  );
}

function PaperPart({ part, animate, checking }: { part: Part; animate: boolean; checking: boolean }) {
  switch (part.kind) {
    case "answer":
      return <PaperAnswer card={part.card} animate={animate} checking={checking} />;
    case "closing":
      return (
        <div>
          {part.label && <p className="text-xl font-bold text-emerald-700">{part.label}</p>}
          <p className="text-[26px] leading-snug">
            <Hand text={part.card.conclusion} animate={animate} />
          </p>
        </div>
      );
    case "heading":
      return (
        <p className="text-[22px] font-bold text-slate-500">
          <span className="border-b-2 border-slate-300 pb-0.5 [box-decoration-break:clone]">
            <Hand text={part.text} animate={animate} />
          </span>
        </p>
      );
    case "intro":
      return (
        <div>
          {part.card.topic && (
            <span className="mb-2 inline-block rounded-full bg-slate-100 px-2.5 py-1 font-sans text-[11px] font-medium leading-none text-slate-600">
              {part.card.subject && (
                <>
                  <InlineMath text={part.card.subject} /> ·{" "}
                </>
              )}
              <InlineMath text={part.card.topic.replace(/\s+—\s+/g, " · ")} />
            </span>
          )}
          <p className="text-[23px] leading-[34px]">
            <Hand text={part.card.intro} animate={animate} />
          </p>
          {part.card.image && (
            <div className="mt-3 inline-block max-w-xs overflow-hidden rounded-lg border border-slate-200 bg-white sm:max-w-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={part.card.image} alt="Question" className="h-auto w-full" />
            </div>
          )}
        </div>
      );
    case "step":
      return <PaperStep card={part.card} animate={animate} />;
    case "visual":
      return <PaperVisual card={part.card} animate={animate} />;
    case "insight":
      return <PaperInsight card={part.card} animate={animate} />;
  }
}

function PaperAnswer({ card, animate, checking }: { card: Extract<Card, { kind: "answer" }>; animate: boolean; checking: boolean }) {
  return (
    <div>
      <p className="text-xl font-bold text-emerald-700">Answer</p>
      <p className="text-[30px] font-bold leading-[1.6] sm:text-[34px]">
        <span className="border-b-[3px] border-emerald-500/70 pb-1 [box-decoration-break:clone]">
          <Hand text={card.conclusion} animate={animate} />
        </span>
      </p>
      <div className="mt-3 font-sans">
        {checking ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Loader2 size={13} className="animate-spin" /> Double-checking this answer…
          </span>
        ) : (
          card.badge && <VerificationLine badge={card.badge} />
        )}
      </div>
    </div>
  );
}

function PaperStep({ card, animate }: { card: Extract<Card, { kind: "step" }>; animate: boolean }) {
  const { step, number, isFinal } = card;
  const isStart = number === null;
  const stockLine = /^this is what we start with\.?$/i.test((step.explanation || "").trim());
  const mathsRef = useRef<HTMLDivElement>(null);
  const times = stepTimes(card);
  const markDelay = animate ? (times.mathsAt + estimateMathWriteMs(step.latexAfter || "")) / 1000 + 0.2 : 0.35;

  return (
    <div>
      <div className="flex items-baseline gap-3">
        {isStart ? (
          <p className="text-[22px] font-bold text-slate-500">Start with</p>
        ) : (
          <>
            <span
              className={`inline-flex h-8 w-8 flex-shrink-0 translate-y-1 items-center justify-center rounded-full border-2 text-xl font-bold ${
                isFinal ? "border-emerald-600 text-emerald-700" : "border-[#1e2a5a]"
              }`}
            >
              {number}
            </span>
            <p className="text-[25px] font-bold leading-tight">
              <Hand text={step.operationLabel || `Step ${number}`} animate={animate} />
              {step.rule && <span className="ml-2 align-middle font-sans text-xs font-medium text-slate-400">{step.rule}</span>}
            </p>
          </>
        )}
      </div>

      {/* A table of working is wider than a line of it: a size smaller, so it fits a phone. */}
      <div
        ref={mathsRef}
        className={`relative my-2 flex flex-col items-center py-1 ${/\\begin\{array\}/.test(step.latexAfter || "") ? "text-base" : "text-lg"}`}
      >
        {!isStart && step.latexBefore && step.latexBefore !== step.latexAfter && (
          <>
            <div className="text-center opacity-45">
              <MathRenderer latex={step.latexBefore} display />
            </div>
            <ArrowDown size={16} className="my-0.5 text-slate-300" aria-hidden />
          </>
        )}
        {/* Full width: sized to its content, a table's rule poked past its own box and showed a scrollbar. */}
        <div className="w-full max-w-full text-center">
          {animate ? (
            <MathWriteIn latex={step.latexAfter} display startDelay={isStart ? 0 : times.mathsAt} />
          ) : (
            <MathRenderer latex={step.latexAfter} display />
          )}
        </div>
        {step.marks?.map((mark, mi) => (
          <TeacherMarkOverlay key={mark.targetId || mi} containerRef={mathsRef} mark={mark} delay={markDelay + mi * 0.4} />
        ))}
      </div>

      {step.explanation && !(isStart && stockLine) && (
        <p className="text-[22px] leading-[34px]">
          <Hand text={step.explanation} animate={animate} startDelay={isStart ? estimateMathWriteMs(step.latexAfter || "") + 150 : times.explanationAt} />
        </p>
      )}
      {step.balanceNotation && !isStart && (
        <p className="mt-1 font-sans text-sm text-slate-500">
          Done to both sides: <MathRenderer latex={step.balanceNotation} />
        </p>
      )}
      {step.why && !isStart && (
        <div className="-ml-1 mt-1 font-sans">
          <WhyExpander text={step.why} />
        </div>
      )}
      {step.selfCheck && (
        <p className="mt-2 text-[21px] leading-[30px] text-emerald-700">
          <InlineMath text={step.selfCheck} />
        </p>
      )}
    </div>
  );
}

function PaperVisual({ card, animate }: { card: Extract<Card, { kind: "visual" }>; animate: boolean }) {
  if (card.block.type === "text") {
    return <TextRenderer block={card.block} writeIn={animate} />;
  }
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white/80 font-sans [&:has(>div:last-child:empty)]:hidden">
      <div className="px-4 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{pictureName(card.block.type)}</div>
      <div className="px-3 pb-4">
        <BlockRenderer block={card.block} index={card.blockIndex} baseDelay={0} />
      </div>
    </div>
  );
}

function PaperInsight({ card, animate }: { card: Extract<Card, { kind: "insight" }>; animate: boolean }) {
  // Each note starts when the one before it is written.
  const notes = insightNotes(card).reduce<Array<{ label: string; text: string; ink: string; at: number }>>((out, note) => {
    const last = out[out.length - 1];
    const at = last ? last.at + inlineWriteMs(`${last.label}: ${last.text}`, PAPER_CHAR_MS) + 200 : 0;
    return [...out, { ...note, at }];
  }, []);
  return (
    <div className="flex flex-col gap-3">
      {notes.map((note): ReactNode => (
        <p key={note.label} className="text-[22px] leading-[34px]">
          <span className="font-bold" style={{ color: note.ink }}>
            <Hand text={`${note.label}:`} animate={animate} startDelay={note.at} />
          </span>{" "}
          <Hand text={note.text} animate={animate} startDelay={note.at + inlineWriteMs(`${note.label}:`, PAPER_CHAR_MS)} />
        </p>
      ))}
    </div>
  );
}

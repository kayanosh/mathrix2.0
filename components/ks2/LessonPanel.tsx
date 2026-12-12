"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Loader2, RotateCcw, Lightbulb, CheckCircle2, Eye, Printer, MonitorPlay } from "lucide-react";
import InlineMath from "@/components/InlineMath";
import BlockRenderer from "@/components/whiteboard/BlockRenderer";
import WhiteboardTutor from "@/components/WhiteboardTutor";
import StepController from "@/components/ks2/StepController";
import GuidedSession from "@/components/ks2/GuidedSession";
import KS2ExplainModal from "@/components/ks2/KS2ExplainModal";
import PracticeWhiteboardModal from "@/components/PracticeWhiteboardModal";
import { guidedItems } from "@/lib/ks2-guided";
import { recordCorrect, recordIncorrect } from "@/lib/skills";
import { recordAnswerForRecord } from "@/lib/learning-client";
import { linesToShow } from "@/lib/worked-example-reveal";
import {
  classifyLessonFailure,
  type LessonFailure,
} from "@/lib/ks2-lesson-failure";
import { getTopicVisual } from "@/lib/ks2-visuals";
import { ks2SkillKey, type KS2SubjectId } from "@/lib/ks2";
import { targetMeta, tierMeta, type KS2Target, type KS2Tier } from "@/lib/ks2-pathway";
import { applyMethodBuilderToWorkedExample } from "@/lib/methods/apply-builder";
import type { TeachingStep } from "@/lib/methods/types";
import type { VisualBlock, WhiteboardResponse } from "@/types/whiteboard";
import type {
  KS2CommonMistake,
  KS2PracticeItem,
  KS2TeachingBlock,
} from "@/types/ks2-lesson";

export interface LessonSection {
  heading: string;
  body: string;
  emoji?: string;
}
export interface WorkedExampleWhiteboard {
  intro: string;
  blocks: VisualBlock[];
  conclusion: string;
}
export interface WorkedExample {
  question: string;
  steps: string[];
  answer: string;
  emoji?: string;
  whiteboard?: WorkedExampleWhiteboard;
  /** Builder teaching script — title + explanation + why for each step */
  teachingSteps?: TeachingStep[];
}
export interface KS2Lesson {
  intro: string;
  heroEmoji?: string;
  sections: LessonSection[];
  workedExample: WorkedExample;
  keyPoints: string[];
  tryThis?: { question: string; answer: string };
  schemaVersion?: 2;
  learningObjective?: string;
  prerequisiteKnowledge?: string[];
  teachingBlocks?: KS2TeachingBlock[];
  commonMistakes?: KS2CommonMistake[];
  guidedPractice?: KS2PracticeItem[];
  independentPractice?: KS2PracticeItem[];
  quickCheck?: KS2PracticeItem;
  recap?: string;
  yearGroup?: string;
  strand?: string;
  skill?: string;
  method?: string;
}

interface Props {
  subjectId: KS2SubjectId;
  subjectName: string;
  topicId: string;
  topicName: string;
  skillName: string;
  subtopics: string[];
  target: KS2Target;
  tier: KS2Tier;
  kind: "lesson" | "guided";
  accentHex: string;
  /** Guided practice only: "Practise on my own", at the end of a session. */
  onGuidedDone?: () => void;
  /** Learn only: on to guided practice, from the last part of the lesson. */
  onLessonDone?: () => void;
}

const CACHE_PREFIX = "mathrix_ks2_lesson_v27_";
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
const lessonRequests = new Map<
  string,
  Promise<{
    lesson: KS2Lesson;
    cached?: boolean;
    cacheable?: boolean;
    qualityWarnings?: string[];
  }>
>();

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map((x) => String(x)) : [];
}

function asTeachingSteps(value: unknown): TeachingStep[] {
  return Array.isArray(value) ? (value as TeachingStep[]) : [];
}

/**
 * The staff flag is part of the key because the two audiences now receive
 * DIFFERENT lessons — a pupil's copy has the answer keys removed server-side.
 * Classroom devices are shared, so without this a teacher viewing a lesson would
 * leave their full copy in localStorage for the next pupil to load, defeating the
 * server-side strip entirely.
 */
function cacheKey(p: Props, staff: boolean): string {
  return `${CACHE_PREFIX}${staff ? "staff|" : ""}${p.topicId}|${p.skillName}|${p.target}|${p.tier}|${p.kind}`;
}

function readCache(key: string): KS2Lesson | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const entry = JSON.parse(raw) as { data: KS2Lesson; ts: number };
    if (Date.now() - entry.ts > CACHE_TTL) {
      localStorage.removeItem(key);
      return null;
    }
    return entry.data;
  } catch {
    return null;
  }
}

function writeCache(key: string, data: KS2Lesson): void {
  try {
    localStorage.setItem(key, JSON.stringify({ data, ts: Date.now() }));
  } catch {
    /* ignore */
  }
}

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

export default function LessonPanel(props: Props) {
  const { subjectId, subjectName, topicId, topicName, skillName, subtopics, target, tier, kind, accentHex, onGuidedDone, onLessonDone } = props;
  const [lesson, setLesson] = useState<KS2Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<LessonFailure | null>(null);
  const [showTryAnswer, setShowTryAnswer] = useState(false);
  const [includeTryAnswer, setIncludeTryAnswer] = useState(true);
  const [fromLibrary, setFromLibrary] = useState(false);
  const [watchMode, setWatchMode] = useState(false);
  const [tryWatchMode, setTryWatchMode] = useState(false);
  const [staffMode, setStaffMode] = useState(false);
  // Presentation only. The server withholds answer keys from non-staff
  // regardless (lib/ks2-staff-content.ts), so this hides a control that would
  // reveal nothing rather than being the thing that protects the answers.
  const [isStaff, setIsStaff] = useState(false);
  // A lesson is read a part at a time. Staff can put it all on one page.
  const [part, setPart] = useState(1);
  const [onePage, setOnePage] = useState(false);
  const lessonTop = useRef<HTMLDivElement>(null);
  // Guided practice: staff may open the lesson behind it; a question being explained.
  const [fullLesson, setFullLesson] = useState(false);
  const [explainQuestion, setExplainQuestion] = useState<string | null>(null);
  // How far through the worked example's steps the pupil has pressed.
  const [workedProgress, setWorkedProgress] = useState<{ shown: number; total: number; all: boolean } | null>(null);
  const onWorkedProgress = useCallback((shown: number, total: number, all: boolean) => {
    setWorkedProgress((was) => (was && was.shown === shown && was.total === total && was.all === all ? was : { shown, total, all }));
  }, []);
  const [qualityWarnings, setQualityWarnings] = useState<string[]>([]);

  const { Icon, accent } = getTopicVisual(topicId, topicName, subjectId);

  async function load(force = false, attempt = 0) {
    const key = cacheKey(props, isStaff);
    if (!force) {
      const cached = readCache(key);
      if (cached) {
        setLesson(cached);
        setLoading(false);
        return;
      }
    }
    setLoading(true);
    setFailure(null);
    setShowTryAnswer(false);
    setFromLibrary(false);
    setQualityWarnings([]);
    try {
      const requestKey = `${key}|force:${force}`;
      let request = lessonRequests.get(requestKey);
      if (!request) {
        request = fetch("/api/ks2-lesson", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topicId,
            subject: subjectName,
            topic: topicName,
            skill: skillName,
            subtopics,
            target,
            tier,
            kind,
            force,
          }),
        }).then(async (res) => {
          if (!res.ok) {
            // Keep the status AND body: the 422 carries the validator's issue
            // codes, which is the only thing that can tell a teacher whether
            // retrying is worth it.
            const body = await res.json().catch(() => null);
            throw classifyLessonFailure(res.status, body);
          }
          return (await res.json()) as {
            lesson: KS2Lesson;
            cached?: boolean;
            cacheable?: boolean;
            qualityWarnings?: string[];
          };
        });
        lessonRequests.set(requestKey, request);
        void request.then(
          () => lessonRequests.delete(requestKey),
          () => lessonRequests.delete(requestKey),
        );
      }
      const data = await request;
      setLesson(data.lesson);
      setFromLibrary(data.cached === true);
      setQualityWarnings(data.qualityWarnings || []);
      if (data.cacheable !== false) writeCache(key, data.lesson);
    } catch (err) {
      const info: LessonFailure =
        err && typeof err === "object" && "kind" in err
          ? (err as LessonFailure)
          : classifyLessonFailure(null, null);
      // A teacher in front of a class must not have to press "Try again" for a
      // transient failure — but only retry when a retry could plausibly help.
      // This used to fire for every failure, including a 429, where retrying is
      // precisely what caused the problem.
      if (attempt === 0 && info.retryable) {
        setTimeout(() => {
          void load(true, 1);
        }, 1500);
        return; // keep the loading state during the automatic retry
      }
      setFailure(info);
      setLoading(false);
      return;
    }
    setLoading(false);
  }

  // Resolve the caller's role BEFORE loading. Loading first would cache the
  // lesson under the wrong audience's key and then need a second fetch to
  // correct it.
  const [roleResolved, setRoleResolved] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active) return;
        setIsStaff(!!d?.isStaff);
      })
      .catch(() => {
        /* treat an unknown role as a pupil — least privilege */
      })
      .finally(() => {
        if (active) setRoleResolved(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!roleResolved) return;
    setShowTryAnswer(false);
    setTryWatchMode(false);
    setStaffMode(false);
    setFullLesson(false);
    setExplainQuestion(null);
    setPart(1);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicName, skillName, target, tier, kind, roleResolved, isStaff]);

  const displayExample = useMemo(() => {
    if (!lesson?.workedExample?.question) return lesson?.workedExample;
    // Deterministic builders only for maths Learn/Guided worksheets.
    if (subjectId !== "maths") return lesson.workedExample;
    return applyMethodBuilderToWorkedExample(
      lesson.workedExample,
      topicName,
      subtopics,
    );
  }, [lesson?.workedExample, topicName, subtopics, subjectId]);

  const workedWhiteboard: WhiteboardResponse | null =
    displayExample?.whiteboard &&
    Array.isArray(displayExample.whiteboard.blocks) &&
    displayExample.whiteboard.blocks.length > 0
      ? {
          intro: displayExample.whiteboard.intro || displayExample.question,
          blocks: displayExample.whiteboard.blocks,
          teachingSteps: displayExample.teachingSteps,
          conclusion:
            displayExample.whiteboard.conclusion || displayExample.answer,
          subject: subjectName,
          topic: topicName,
        }
      : null;

  /** Full solution for "Now you try" — builder board + steps when maths parses. */
  const trySolution = useMemo((): WorkedExample | null => {
    if (!lesson?.tryThis?.question) return null;
    if (subjectId !== "maths") {
      return {
        question: lesson.tryThis.question,
        steps: [],
        answer: lesson.tryThis.answer || "",
      };
    }
    return applyMethodBuilderToWorkedExample(
      {
        question: lesson.tryThis.question,
        steps: [],
        answer: lesson.tryThis.answer || "",
      },
      topicName,
      subtopics,
    );
  }, [lesson?.tryThis, topicName, subtopics, subjectId]);

  const tryWhiteboard: WhiteboardResponse | null =
    trySolution?.whiteboard &&
    Array.isArray(trySolution.whiteboard.blocks) &&
    trySolution.whiteboard.blocks.length > 0
      ? {
          intro: trySolution.whiteboard.intro || trySolution.question,
          blocks: trySolution.whiteboard.blocks,
          teachingSteps: trySolution.teachingSteps,
          conclusion:
            trySolution.whiteboard.conclusion ||
            trySolution.answer ||
            lesson?.tryThis?.answer ||
            "",
          subject: subjectName,
          topic: topicName,
        }
      : null;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
        <p className="text-sm text-gray-500">{kind === "guided" ? "Preparing your guided practice…" : "Preparing your lesson…"}</p>
      </div>
    );
  }

  if (failure || !lesson) {
    const info = failure ?? classifyLessonFailure(null, null);
    return (
      <div className="text-center py-10" role="alert">
        <p className="text-gray-800 font-medium mb-1">{info.message}</p>
        <p className="text-sm text-gray-500 mb-4">{info.action}</p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            onClick={() => load(true)}
            className="inline-flex items-center gap-2 text-indigo-600 font-medium"
          >
            <RotateCcw size={15} /> Try again
          </button>
          <a
            href={`mailto:support@mathrix.co.uk?subject=${encodeURIComponent(
              `Lesson failed: ${topicName} — ${skillName}`,
            )}&body=${encodeURIComponent(
              [
                `Topic: ${topicName} (${topicId})`,
                `Skill: ${skillName}`,
                `Target/tier/kind: ${target} / ${tier} / ${kind}`,
                `Problem: ${info.kind} — ${info.message}`,
                info.issues?.length ? `Checks: ${info.issues.join(", ")}` : "",
              ]
                .filter(Boolean)
                .join("\n"),
            )}`}
            className="text-sm text-gray-500 underline hover:text-gray-700"
          >
            Report this
          </a>
        </div>
        {/* Issue codes are diagnostic, not pupil-facing. */}
        {isStaff && info.issues?.length ? (
          <p className="mt-4 text-sm text-gray-500">
            Failed checks: {info.issues.join(", ")}
          </p>
        ) : null}
      </div>
    );
  }

  // The worked example, shown in the lesson and behind "See one done first"
  // in guided practice.
  const workedExampleCard =
    displayExample && displayExample.question ? (
        <motion.div variants={fadeUp} className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <p className="text-sm font-bold uppercase tracking-wide text-indigo-500">
              {displayExample.emoji ? `${displayExample.emoji} ` : ""}Worked example
            </p>
            {workedWhiteboard && (
              <button
                type="button"
                onClick={() => setWatchMode(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-100 px-4 py-2.5 min-h-[44px] text-[15px] font-semibold text-indigo-700 hover:bg-indigo-200"
              >
                <MonitorPlay size={14} /> Watch me solve it
              </button>
            )}
          </div>
          <p className="text-lg font-semibold text-gray-900 mb-3">{<InlineMath text={displayExample.question} />}</p>

          {workedWhiteboard && (
            <div className="mb-4 space-y-3 rounded-xl bg-white/80 p-3 border border-indigo-100">
              {workedWhiteboard.intro && (
                <p className="text-base text-gray-700">{<InlineMath text={workedWhiteboard.intro} />}</p>
              )}
              {(workedWhiteboard.blocks || []).map((block, bi) => (
                <BlockRenderer
                  key={bi}
                  block={block}
                  index={bi}
                  baseDelay={0.1 + bi * 0.2}
                  // Written working grows as the pupil presses "Next step", so
                  // the answer is not on show before they reach it.
                  showFirst={
                    // Only when there are steps to press through; a lesson
                    // without them shows its working whole, as before.
                    block.type === "equation_steps" && workedProgress && asTeachingSteps(displayExample.teachingSteps).length > 0
                      ? linesToShow(block.steps?.length ?? 0, workedProgress.shown, workedProgress.total, workedProgress.all)
                      : undefined
                  }
                />
              ))}
            </div>
          )}

          {asTeachingSteps(displayExample.teachingSteps).length > 0 ? (
            <StepController
              steps={asTeachingSteps(displayExample.teachingSteps)}
              answer={displayExample.answer}
              onProgress={onWorkedProgress}
            />
          ) : (
            <>
              <ol className="space-y-2.5">
                {asStringArray(displayExample.steps).map((step, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 + i * 0.12 }}
                    className="flex gap-2 text-gray-700"
                  >
                    <span className="font-bold text-indigo-500 shrink-0">{i + 1}.</span>
                    <p>
                      <InlineMath text={step} />
                    </p>
                  </motion.li>
                ))}
              </ol>
              {displayExample.answer && (
                <p className="mt-3 flex items-center gap-2 font-semibold text-emerald-700">
                  <CheckCircle2 size={16} /> <InlineMath text={displayExample.answer} />
                </p>
              )}
            </>
          )}
        </motion.div>
      
    ) : null;

  // Guided practice is a run of questions, not a second lesson. Staff can
  // still open the lesson it is drawn from, which is what they print.
  if (kind === "guided" && !fullLesson) {
    // A graph, table or shape from the worked example, for questions that point at it.
    // Without the marks that pick out the worked example's own answer: on a
    // practice question they would point at the wrong thing.
    const picture = (workedWhiteboard?.blocks ?? [])
      .filter((b) => ["chart", "coordinate_graph", "labeled_shape", "table", "number_line"].includes(b.type))
      .map((b) => (b.type === "chart" ? ({ ...b, highlightPoints: undefined, highlight: undefined } as VisualBlock) : b));
    return (
      <>
        {watchMode && workedWhiteboard && <WhiteboardTutor data={workedWhiteboard} onClose={() => setWatchMode(false)} />}
        {isStaff && (
          <div className="mb-3 flex justify-end">
            <button
              type="button"
              onClick={() => setFullLesson(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 min-h-[44px] text-[15px] font-semibold text-gray-700 ring-1 ring-gray-200"
            >
              <Eye size={14} /> Staff: see it as a lesson
            </button>
          </div>
        )}
        <motion.div initial="hidden" animate="show" variants={{ show: {} }}>
          <GuidedSession
            key={`${topicId}|${skillName}|${target}|${tier}`}
            intro={lesson.intro}
            reminders={asStringArray(lesson.keyPoints)}
            items={guidedItems(lesson)}
            workedExample={workedExampleCard}
            picture={picture}
            onCheck={async (item, response, tries) => {
              const res = await fetch("/api/ks2-guided", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ topicId, target, tier, skill: skillName, subject: subjectName, from: item.from, index: item.index, response, tries }),
              });
              if (!res.ok) throw new Error("could not check");
              return res.json();
            }}
            onOutcome={(_item, outcome) => {
              // Counted like the quiz: right first time, or not.
              const key = ks2SkillKey(topicName, skillName);
              const meta = { subject: subjectName, target, tier };
              const right = outcome.result === "first" || outcome.result === "self_right";
              if (right) recordCorrect(key, meta);
              else recordIncorrect(key, meta);
              recordAnswerForRecord({ topicKey: `ks2:${topicId}`, source: "ks2_guided", correct: right });
            }}
            onExplain={setExplainQuestion}
            onFinished={onGuidedDone}
          />
        </motion.div>
        <AnimatePresence>
          {explainQuestion &&
            (subjectId === "maths" ? (
              <PracticeWhiteboardModal
                question={explainQuestion}
                onClose={() => setExplainQuestion(null)}
                level="KS2"
                tier={tier}
                subject={subjectName}
                topic={topicName}
                subtopics={subtopics}
              />
            ) : (
              <KS2ExplainModal subjectName={subjectName} topicName={topicName} subtopics={subtopics} question={explainQuestion} onClose={() => setExplainQuestion(null)} />
            ))}
        </AnimatePresence>
      </>
    );
  }

  // The lesson was one long scroll of thirteen boxes, 500 to 600 words: too
  // much at once for a nine-year-old. It is read in up to four parts, each
  // about a screen, with Next and Back. The practice boxes that used to pad it
  // out (guided practice, independent practice, quick check) are left to the
  // stages made for them, and to staff.
  const hasMistakes = Array.isArray(lesson.commonMistakes) && lesson.commonMistakes.length > 0;
  const parts = [
    { id: 1, label: "The idea" },
    ...(workedExampleCard ? [{ id: 2, label: "See it done" }] : []),
    ...(hasMistakes || asStringArray(lesson.keyPoints).length > 0 || lesson.recap ? [{ id: 3, label: "Remember" }] : []),
    ...(lesson.tryThis ? [{ id: 4, label: "Your turn" }] : []),
  ];
  const allOnOnePage = onePage && isStaff;
  const at = Math.max(0, parts.findIndex((p) => p.id === part));
  const show = (id: number) => allOnOnePage || parts[at]?.id === id;
  const goTo = (index: number) => {
    setPart(parts[Math.min(parts.length - 1, Math.max(0, index))].id);
    // The new part starts at its top, not where the last one was left.
    requestAnimationFrame(() => {
      const el = lessonTop.current;
      if (el && (el.getBoundingClientRect().top < 0 || el.getBoundingClientRect().top > 96)) el.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  };

  return (
    <>
      {watchMode && workedWhiteboard && (
        <WhiteboardTutor data={workedWhiteboard} onClose={() => setWatchMode(false)} />
      )}
      {tryWatchMode && tryWhiteboard && (
        <WhiteboardTutor data={tryWhiteboard} onClose={() => setTryWatchMode(false)} />
      )}
    <motion.div
      // Started again for each part: the cards fade in from their parent, and
      // a card that appears after the parent's fade has run never got the
      // signal, so every part after the first (the worked example included)
      // stayed invisible.
      key={allOnOnePage ? "all" : `part-${at}`}
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.08 } } }}
      className="space-y-5 text-[17px] leading-relaxed"
    >
      {/* Printing, answers and where the lesson came from are a teacher's
          business. A pupil is shown the lesson. */}
      {isStaff && (
      <div className="flex flex-wrap items-center gap-3 justify-end">
        <button
          type="button"
          onClick={() => setOnePage((v) => !v)}
          aria-pressed={onePage}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 min-h-[44px] text-[15px] font-semibold text-gray-700 ring-1 ring-gray-200"
        >
          {onePage ? "Show in parts, as pupils see it" : "Show on one page"}
        </button>
        {fromLibrary && (
          <p className="text-sm font-medium text-indigo-600 mr-auto">Loaded from saved lesson library</p>
        )}
        {qualityWarnings.length > 0 && staffMode && (
          <p className="text-sm font-medium text-amber-700 mr-auto">
            Live lesson — review before reusing
          </p>
        )}
          {lesson.tryThis && (
            <label className="inline-flex items-center gap-1.5 text-[15px] font-medium text-gray-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeTryAnswer}
                onChange={(e) => setIncludeTryAnswer(e.target.checked)}
                className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              Include try-this answer
            </label>
          )}
          {isStaff && (
          <button
            type="button"
            onClick={() => setStaffMode((shown) => !shown)}
            aria-pressed={staffMode}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 min-h-[44px] text-[15px] font-semibold ${
              staffMode
                ? "bg-amber-100 text-amber-900 ring-1 ring-amber-300"
                : "bg-white text-gray-700 ring-1 ring-gray-200"
            }`}
          >
            <Eye size={14} /> {staffMode ? "Hide staff guide" : "Staff guide"}
          </button>
          )}
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2.5 min-h-[44px] text-[15px] font-semibold text-white hover:bg-gray-800"
          >
            <Printer size={14} /> Print
          </button>
      </div>
      )}

      {/* Where you are in the lesson */}
      {!allOnOnePage && parts.length > 1 && (
        <div ref={lessonTop} className="scroll-mt-4">
          <div className="flex items-center gap-2" aria-hidden>
            {parts.map((p, i) => (
              <span key={p.id} className={`h-3 flex-1 rounded-full ${i < at ? "bg-emerald-400" : i === at ? "bg-indigo-500" : "bg-slate-200"}`} />
            ))}
          </div>
          <p className="mt-2 text-base font-bold text-indigo-600">
            Part {at + 1} of {parts.length}: {parts[at].label}
          </p>
        </div>
      )}

      {/* Hero badge + intro */}
      {show(1) && (
      <motion.div variants={fadeUp} className="flex items-center gap-3">
        <motion.div
          initial={{ scale: 0, rotate: -12 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 16 }}
          className={`relative w-14 h-14 rounded-2xl bg-gradient-to-br ${accent.gradient} flex items-center justify-center shrink-0 shadow-sm`}
        >
          {lesson.heroEmoji ? (
            <span className="text-3xl">{lesson.heroEmoji}</span>
          ) : (
            <Icon size={26} className="text-white" strokeWidth={2.2} />
          )}
        </motion.div>
        {lesson.intro && (
          <p className="text-xl text-gray-800 leading-snug">
            <InlineMath text={lesson.intro} />
          </p>
        )}
      </motion.div>
      )}

      {/* Teaching engine: objective + prior knowledge */}
      {show(1) && lesson.learningObjective && (
        <motion.div
          variants={fadeUp}
          className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4"
        >
          <p className="text-sm font-bold uppercase tracking-wide text-sky-600 mb-1">
            Learning objective
          </p>
          <p className="text-gray-900 font-medium">
            <InlineMath text={lesson.learningObjective} />
          </p>
          {lesson.method && (
            <p className="mt-1 text-[15px] text-sky-800">Method: {lesson.method}</p>
          )}
        </motion.div>
      )}
      {show(1) && Array.isArray(lesson.prerequisiteKnowledge) &&
        lesson.prerequisiteKnowledge.length > 0 && (
          <motion.div variants={fadeUp} className="rounded-2xl bg-gray-50 border border-gray-200 p-4">
            <p className="text-sm font-bold uppercase tracking-wide text-gray-500 mb-2">
              You should already know
            </p>
            <ul className="space-y-1">
              {lesson.prerequisiteKnowledge.map((p, i) => (
                <li key={i} className="text-gray-700 flex gap-2">
                  <span className="text-gray-500">•</span>
                  <InlineMath text={p} />
                </li>
              ))}
            </ul>
          </motion.div>
        )}

      {show(1) && staffMode && (
        <motion.aside
          variants={fadeUp}
          className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4"
          aria-label="Cover staff guide"
        >
          <p className="text-sm font-bold uppercase tracking-wide text-amber-800 mb-2">
            Cover staff guide
          </p>
          <ol className="space-y-2 text-amber-950">
            <li><strong>Say:</strong> Read the core idea aloud, then open the worked example.</li>
            <li><strong>Ask:</strong> “Which part of the question tells us which method to use?”</li>
            <li><strong>Check:</strong> Ask the pupil to explain one step in their own words before showing the answer.</li>
          </ol>
        </motion.aside>
      )}

      {/* Sections */}
      {show(1) && (Array.isArray(lesson.sections) ? lesson.sections : []).map((s, i) => (
        <motion.div key={i} variants={fadeUp} className="flex gap-3">
          {s.emoji && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.1 }}
              className="text-2xl leading-none mt-0.5 shrink-0"
              aria-hidden
            >
              {s.emoji}
            </motion.span>
          )}
          <div>
            {s.heading && <h4 className="text-lg font-bold text-gray-900 mb-1">{<InlineMath text={s.heading} />}</h4>}
            <p className="text-gray-700 leading-relaxed">{<InlineMath text={s.body} />}</p>
          </div>
        </motion.div>
      ))}

      {/* Extra teaching blocks (tips, definitions) */}
      {show(1) && (lesson.teachingBlocks || [])
        .filter((b) =>
          ["definition", "teacherExplanation", "teacherTip", "conceptExplanation"].includes(
            b.type,
          ),
        )
        .map((b, i) => (
          <motion.div
            key={`tb-${i}`}
            variants={fadeUp}
            className="rounded-xl border border-gray-100 bg-white p-3"
          >
            {b.title && (
              <p className="text-sm font-bold uppercase tracking-wide text-gray-500 mb-1">
                <InlineMath text={b.title} />
              </p>
            )}
            <p className="text-gray-800">
              <InlineMath text={b.body} />
            </p>
            {b.visual && (
              <div className="mt-2">
                <BlockRenderer block={b.visual} index={i} baseDelay={0.05} />
              </div>
            )}
          </motion.div>
        ))}

      {/* Worked example */}
      {show(2) && workedExampleCard}

      {/* Common mistakes */}
      {show(3) && Array.isArray(lesson.commonMistakes) && lesson.commonMistakes.length > 0 && (
        <motion.div variants={fadeUp} className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
          <p className="text-sm font-bold uppercase tracking-wide text-rose-600 mb-2">
            Common mistake
          </p>
          <ul className="space-y-3">
            {lesson.commonMistakes.map((m, i) => (
              <li key={i} className="space-y-1">
                <p className="text-rose-900">
                  <span className="font-semibold">Watch out: </span>
                  <InlineMath text={m.mistake} />
                </p>
                <p className="text-emerald-800">
                  <span className="font-semibold">Instead: </span>
                  <InlineMath text={m.correction} />
                </p>
              </li>
            ))}
          </ul>
        </motion.div>
      )}

      {/* Key points */}
      {show(3) && asStringArray(lesson.keyPoints).length > 0 && (
        <motion.div variants={fadeUp} className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
          <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-amber-600 mb-2">
            <Lightbulb size={14} /> Remember
          </p>
          <ul className="space-y-1">
            {asStringArray(lesson.keyPoints).map((k, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 280, damping: 18, delay: 0.1 + i * 0.1 }}
                className="flex gap-2 text-amber-900"
              >
                <span className="shrink-0">⭐</span>
                <span>{<InlineMath text={k} />}</span>
              </motion.li>
            ))}
          </ul>
        </motion.div>
      )}

      {show(3) && lesson.recap && (
        <motion.div variants={fadeUp} className="rounded-2xl border border-violet-200 bg-violet-50/60 p-4">
          <p className="text-sm font-bold uppercase tracking-wide text-violet-600 mb-1">
            Recap
          </p>
          <p className="text-gray-800">
            <InlineMath text={lesson.recap} />
          </p>
        </motion.div>
      )}

      {/* Guided practice */}
      {allOnOnePage && Array.isArray(lesson.guidedPractice) && lesson.guidedPractice.length > 0 && (
        <motion.div variants={fadeUp} className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4">
          <p className="text-sm font-bold uppercase tracking-wide text-teal-700 mb-2">
            Guided practice
          </p>
          <ul className="space-y-3">
            {lesson.guidedPractice.map((item, i) => (
              <li key={i} className="space-y-1">
                <p className="font-medium text-gray-900">
                  <InlineMath text={item.question} />
                </p>
                {item.hint && (
                  <p className="text-[15px] text-teal-800">
                    <span className="font-semibold">Hint: </span>
                    <InlineMath text={item.hint} />
                  </p>
                )}
                {staffMode && item.answer && (
                  <p className="text-[15px] text-emerald-800">
                    <span className="font-semibold">Answer: </span>
                    <InlineMath text={item.answer} />
                  </p>
                )}
              </li>
            ))}
          </ul>
        </motion.div>
      )}

      {/* Independent / quick check */}
      {allOnOnePage && Array.isArray(lesson.independentPractice) &&
        lesson.independentPractice.length > 0 && (
          <motion.div variants={fadeUp} className="rounded-2xl border border-gray-200 bg-white p-4">
            <p className="text-sm font-bold uppercase tracking-wide text-gray-500 mb-2">
              Independent practice
            </p>
            <ul className="space-y-2">
              {lesson.independentPractice.map((item, i) => (
                <li key={i} className="text-gray-800 space-y-1">
                  <p><InlineMath text={item.question} /></p>
                  {staffMode && item.answer && (
                    <p className="text-[15px] text-emerald-800">
                      <span className="font-semibold">Answer: </span>
                      <InlineMath text={item.answer} />
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      {allOnOnePage && lesson.quickCheck?.question && (
        <motion.div variants={fadeUp} className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
          <p className="text-sm font-bold uppercase tracking-wide text-indigo-600 mb-1">
            Quick check
          </p>
          <p className="font-medium text-gray-900">
            <InlineMath text={lesson.quickCheck.question} />
          </p>
          {staffMode && lesson.quickCheck.answer && (
            <p className="mt-1 text-[15px] text-emerald-800">
              <span className="font-semibold">Answer: </span>
              <InlineMath text={lesson.quickCheck.answer} />
            </p>
          )}
        </motion.div>
      )}

      {/* Try this */}
      {show(4) && lesson.tryThis && (
        <motion.div variants={fadeUp} className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/60 p-4">
          <p className="text-sm font-bold uppercase tracking-wide text-emerald-600 mb-1">Now you try</p>
          <p className="text-lg font-semibold text-gray-900 mb-3">{<InlineMath text={lesson.tryThis.question} />}</p>
          {showTryAnswer ? (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold uppercase tracking-wide text-emerald-700">
                  Full solution
                </p>
                {tryWhiteboard && (
                  <button
                    type="button"
                    onClick={() => setTryWatchMode(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-100 px-4 py-2.5 min-h-[44px] text-[15px] font-semibold text-emerald-800 hover:bg-emerald-200"
                  >
                    <MonitorPlay size={14} /> Watch me solve it
                  </button>
                )}
              </div>

              {trySolution?.whiteboard &&
                Array.isArray(trySolution.whiteboard.blocks) &&
                trySolution.whiteboard.blocks.length > 0 && (
                <div className="space-y-3 rounded-xl bg-white/90 p-3 border border-emerald-100">
                  {trySolution.whiteboard.intro && (
                    <p className="text-sm text-gray-600">
                      <InlineMath text={trySolution.whiteboard.intro} />
                    </p>
                  )}
                  {trySolution.whiteboard.blocks.map((block, bi) => (
                    <BlockRenderer
                      key={bi}
                      block={block}
                      index={bi}
                      baseDelay={0.05 + bi * 0.15}
                    />
                  ))}
                </div>
              )}

              {(asTeachingSteps(trySolution?.teachingSteps).length ||
                asStringArray(trySolution?.steps).length) ? (
                <ol className="space-y-2.5">
                  {(asTeachingSteps(trySolution?.teachingSteps).length > 0
                    ? asTeachingSteps(trySolution?.teachingSteps)
                    : asStringArray(trySolution?.steps).map(
                        (step): TeachingStep => ({
                          title: "",
                          explanation: step,
                          narration: step,
                          cellKeys: [],
                          carryKeys: [],
                          noteKeys: [],
                        }),
                      )
                  ).map((step, i) => (
                    <li key={i} className="flex gap-2 text-gray-700">
                      <span className="font-bold text-emerald-600 shrink-0">{i + 1}.</span>
                      <div className="min-w-0 space-y-0.5">
                        {step.title ? (
                          <p className="font-semibold text-gray-900 text-[15px]">
                            <InlineMath text={step.title} />
                          </p>
                        ) : null}
                        <p className="text-gray-700">
                          <InlineMath text={step.explanation} />
                        </p>
                        {step.why ? (
                          <p className="text-[15px] text-amber-800/90 bg-amber-50 border border-amber-100 rounded-lg px-2 py-1">
                            <span className="font-semibold text-amber-700">Why: </span>
                            <InlineMath text={step.why} />
                          </p>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ol>
              ) : null}

              <p className="flex items-center gap-2 font-semibold text-emerald-700">
                <CheckCircle2 size={16} />{" "}
                <InlineMath
                  text={
                    trySolution?.answer ||
                    lesson.tryThis.answer ||
                    "Check with your teacher."
                  }
                />
              </p>
            </motion.div>
          ) : (
            <button
              onClick={() => setShowTryAnswer(true)}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-base font-bold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
            >
              <Eye size={15} /> Show answer
            </button>
          )}
        </motion.div>
      )}

      {/* Back and Next */}
      {!allOnOnePage && parts.length > 1 && (
        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => goTo(at - 1)}
            disabled={at === 0}
            className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-5 py-3 text-lg font-bold text-slate-700 disabled:opacity-0"
          >
            <ArrowLeft size={20} /> Back
          </button>
          {at < parts.length - 1 ? (
            <button
              type="button"
              onClick={() => goTo(at + 1)}
              className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-lg font-bold text-white shadow-md hover:bg-indigo-700"
            >
              Next: {parts[at + 1].label} <ArrowRight size={20} />
            </button>
          ) : (
            onLessonDone && (
              <button
                type="button"
                onClick={onLessonDone}
                className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3 text-lg font-bold text-white shadow-md hover:bg-emerald-700"
              >
                Now try some with hints <ArrowRight size={20} />
              </button>
            )
          )}
        </div>
      )}

      {/* Staff only, here and on the server: it replaces the lesson saved for everyone. */}
      {isStaff && (
        <div className="flex justify-end">
          <button onClick={() => load(true)} className="inline-flex items-center gap-1.5 text-[15px] text-gray-500 hover:text-gray-600">
            <RotateCcw size={13} /> Regenerate
          </button>
        </div>
      )}

      {/* Print-only lesson (hidden on screen) */}
      <div className="ks2-print-root">
        <div style={{ borderBottom: "2px solid #000", paddingBottom: "8px", marginBottom: "16px" }}>
          <div style={{ fontSize: "20px", fontWeight: 700 }}>
            {subjectName}: {topicName}
          </div>
          <div style={{ fontSize: "12px", marginTop: "2px" }}>
            {kind === "guided" ? "Guided practice" : "Learn lesson"} · {targetMeta(target).label} ·{" "}
            {tierMeta(tier).label} ({tierMeta(tier).standard})
          </div>
        </div>

        {lesson.intro && (
          <p style={{ fontSize: "14px", lineHeight: 1.55, marginBottom: "16px" }}>
            <InlineMath text={lesson.intro} />
          </p>
        )}

        {(Array.isArray(lesson.sections) ? lesson.sections : []).map((s, i) => (
          <div key={i} className="ks2-print-question" style={{ marginBottom: "14px", fontSize: "14px", lineHeight: 1.5 }}>
            {s.heading && (
              <div style={{ fontWeight: 700, marginBottom: "4px" }}>
                {s.emoji ? `${s.emoji} ` : ""}
                <InlineMath text={s.heading} />
              </div>
            )}
            <p style={{ margin: 0 }}>
              <InlineMath text={s.body} />
            </p>
          </div>
        ))}

        {displayExample?.question && (
          <div className="ks2-print-question" style={{ marginBottom: "16px", fontSize: "14px", lineHeight: 1.5 }}>
            <div style={{ fontWeight: 700, marginBottom: "6px" }}>
              {displayExample.emoji ? `${displayExample.emoji} ` : ""}Worked example
            </div>
            <p style={{ fontWeight: 600, margin: "0 0 8px" }}>
              <InlineMath text={displayExample.question} />
            </p>
            <ol style={{ margin: 0, paddingLeft: "20px" }}>
              {asStringArray(displayExample.steps).map((step, i) => (
                <li key={i} style={{ marginBottom: "4px" }}>
                  <InlineMath text={step} />
                </li>
              ))}
            </ol>
            {displayExample.answer && (
              <p style={{ margin: "8px 0 0", fontWeight: 600 }}>
                Answer: <InlineMath text={displayExample.answer} />
              </p>
            )}
          </div>
        )}

        {asStringArray(lesson.keyPoints).length > 0 && (
          <div className="ks2-print-question" style={{ marginBottom: "16px", fontSize: "14px", lineHeight: 1.5 }}>
            <div style={{ fontWeight: 700, marginBottom: "6px" }}>Remember</div>
            <ul style={{ margin: 0, paddingLeft: "20px" }}>
              {asStringArray(lesson.keyPoints).map((k, i) => (
                <li key={i} style={{ marginBottom: "4px" }}>
                  <InlineMath text={k} />
                </li>
              ))}
            </ul>
          </div>
        )}

        {lesson.tryThis && (
          <div className="ks2-print-question" style={{ fontSize: "14px", lineHeight: 1.5 }}>
            <div style={{ fontWeight: 700, marginBottom: "6px" }}>Now you try</div>
            <p style={{ margin: "0 0 8px" }}>
              <InlineMath text={lesson.tryThis.question} />
            </p>
            {includeTryAnswer && (
              <>
                {(asTeachingSteps(trySolution?.teachingSteps).length ||
                  asStringArray(trySolution?.steps).length) ? (
                  <ol style={{ margin: "0 0 8px", paddingLeft: "20px" }}>
                    {(asTeachingSteps(trySolution?.teachingSteps).length > 0
                      ? asTeachingSteps(trySolution?.teachingSteps).map((s) => s.explanation)
                      : asStringArray(trySolution?.steps)
                    ).map((step, i) => (
                      <li key={i} style={{ marginBottom: "4px" }}>
                        <InlineMath text={step} />
                      </li>
                    ))}
                  </ol>
                ) : null}
                {(trySolution?.answer || lesson.tryThis.answer) && (
                  <p style={{ margin: 0, fontWeight: 600 }}>
                    Answer:{" "}
                    <InlineMath
                      text={trySolution?.answer || lesson.tryThis.answer}
                    />
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Accent underline */}
      <div className="h-1 w-16 rounded-full" style={{ background: accentHex }} />
    </motion.div>
    </>
  );
}

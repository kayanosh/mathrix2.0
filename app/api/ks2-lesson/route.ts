import { createHash } from "crypto";
import * as Sentry from "@sentry/nextjs";
import { getOpenAI } from "@/lib/openai";
import { LUNA_MODEL } from "@/lib/ai-models";
import { KS2_PROMPT_VERSION } from "@/lib/ks2-lesson-version";
import { BLOCKING_LESSON_ISSUES } from "@/lib/ks2-lesson-issues";
import { getCallerProfile } from "@/lib/centre";
import { isStaffRole, lessonForRole } from "@/lib/ks2-staff-content";
import { simplifyLanguage } from "@/lib/plain-language";
import { NextRequest, NextResponse } from "next/server";
import { englishExplainExtra, englishLessonExtra } from "@/lib/ks2-english";
import { scienceLessonExtra } from "@/lib/ks2-science";
import { computingLessonExtra } from "@/lib/ks2-computing";
import { arabicLessonExtra } from "@/lib/ks2-arabic";
import {
  ks2LessonCacheKey,
  lookupKS2LessonCache,
  writeKS2LessonCache,
  type CachedKS2Lesson,
  type CachedKS2WorkedExampleWhiteboard,
} from "@/lib/ks2-lesson-cache";
import {
  KS2_LESSON_VISUAL_SCHEMA,
  ks2LessonVisualsPrompt,
} from "@/lib/ks2-required-visuals";
import {
  detectSkillVisualFamily,
  KS2_SKILL_VISUALS,
  repairRoundingExplanation,
  repairGeometryVisuals,
  repairOrderingVisuals,
  repairRoundingVisuals,
  repairVolumeVisuals,
  repairWordProblemVisuals,
} from "@/lib/ks2-skill-visuals";
import { applyMethodBuilderToWorkedExample } from "@/lib/methods/apply-builder";
import { hasMisplacedPlaceValueChart } from "@/lib/methods/place-value-chart";
import { GUIDED_PRACTICE_RULES } from "@/lib/ks2-guided";
import {
  parseRomanNumeralQuestion,
  parseRomanToNumberQuestion,
} from "@/lib/methods/roman-numerals";
import {
  filterFitBlocks,
  normalizeEquationStepsDialect,
  normalizeShapeDialect,
} from "@/lib/ks2-visual-fitness";
import { deepRepairStrings } from "@/lib/validate";
import { detectPromptInjection, INJECTION_GUARD } from "@/lib/input-safety";
import type { VisualBlock } from "@/types/whiteboard";
import { resolveKS2Taxonomy } from "@/lib/ks2-taxonomy";
import {
  normalizeToTeachingLesson,
  validateKS2TeachingLesson,
} from "@/lib/ks2-lesson-validator";
import {
  coerceCanonicalLessonKeys,
  microStepsToTeachingSteps,
  type KS2MicroStep,
} from "@/lib/ks2-lesson-zod";
import {
  KS2_TEACHING_JSON_SHAPE,
  ks2TeachingEnginePrompt,
} from "@/lib/ks2-teaching-prompt";
import type { KS2TeachingLesson } from "@/types/ks2-lesson";
import {
  defaultPrerequisites,
  usesTeachingEngine,
} from "@/lib/ks2-subject-pedagogy/shared";
import { getKS2TopicById } from "@/lib/ks2";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import { withOpenAIModelFallback } from "@/lib/openai-retry";
import { ensureRelevantSubjectVisuals } from "@/lib/ks2-subject-visuals";
import { parseMultiplesQuestion } from "@/lib/methods/multiples-factors";
import {
  answerAlreadySays,
  deterministicMathsAnswer,
  hardenKS2MathsPracticeAnswers,
  mathsAnswersEquivalent,
  withAngleClass,
} from "@/lib/ks2-maths-accuracy";
import { withUsage } from "@/lib/usage-context";
import { applyAnswerChecks, checkLessonAnswers, lessonAnswers } from "@/lib/ks2-answer-check";
import { isKS2LessonBatch } from "@/lib/ks2-lesson-batch";
import { ks2Refusal } from "@/lib/schools";

/** A lesson as the caller's role may see it, with its wording made plain. */
function plainLesson<T extends Record<string, unknown>>(
  lesson: T,
  role: Parameters<typeof lessonForRole>[1],
) {
  return simplifyLanguage(lessonForRole(lesson, role));
}

const LESSON_MODEL = process.env.OPENAI_KS2_LESSON_MODEL || "gpt-5.6-terra";
const FAST_MODEL = process.env.OPENAI_KS2_FAST_MODEL || LUNA_MODEL;
const LESSON_FALLBACK_MODEL =
  process.env.OPENAI_KS2_LESSON_FALLBACK_MODEL || "gpt-5.5";
const FAST_FALLBACK_MODEL =
  process.env.OPENAI_KS2_FAST_FALLBACK_MODEL || "gpt-5.4-mini";

// Single source of truth, shared with scripts/audit-ks2-cache-health.ts so a
// health report can never disagree with the serving path.

interface LessonSection {
  heading: string;
  body: string;
  emoji?: string;
}
interface WorkedExample {
  question: string;
  steps: string[];
  answer: string;
  emoji?: string;
  whiteboard?: CachedKS2WorkedExampleWhiteboard;
  teachingSteps?: CachedKS2Lesson["workedExample"]["teachingSteps"];
}
type KS2Lesson = CachedKS2Lesson;

interface ExplainStep {
  text: string;
  why?: string;
  check?: string;
  emoji?: string;
}
interface ExplainTable {
  headers: string[];
  rows: string[][];
  caption?: string;
}
interface KS2Explanation {
  intro: string;
  steps: ExplainStep[];
  table?: ExplainTable;
  conclusion: string;
  answer: string;
}

function targetPhrase(target: string): string {
  return target === "eleven_plus"
    ? "11+ entrance-exam"
    : target === "sats"
      ? "KS2 SATs"
      : "KS2 curriculum";
}

function tierPhrase(tier: string): string {
  return tier === "developing"
    ? "Working Towards (easier, friendly numbers, single-step)"
    : tier === "greater_depth"
      ? "Greater Depth (challenging, multi-step reasoning, the highest standard)"
      : "Expected Standard (typical year-group difficulty)";
}

/**
 * Backfills objective / prerequisites / commonMistakes / recap from the taxonomy
 * and pads a thin worked example up to three teaching steps.
 *
 * Exported for the cache-health audit, which must run the SAME code the serve
 * path runs — otherwise it reports issues that production never sees. This
 * matters concretely: because enrich pads steps, `few_steps` and
 * `answer_before_reasoning` looked far more common than they are.
 * (Next.js ignores non-handler exports from a route module.)
 */
export function enrichTeachingFields(
  lesson: KS2Lesson,
  topic: string,
  subtopics: string[],
  topicId: string,
  subjectId = "maths",
): KS2Lesson {
  const taxonomy = topicId
    ? resolveKS2Taxonomy(topicId, subtopics[0])
    : null;
  const sid = taxonomy?.subjectId || subjectId;
  const normalized = normalizeToTeachingLesson(
    lesson as unknown as Record<string, unknown>,
    {
      topic,
      yearGroup: taxonomy?.yearGroup,
      strand: taxonomy?.strand,
      skill: taxonomy?.skill || subtopics[0],
      method: taxonomy?.method,
    },
  );

  if (!normalized.commonMistakes || normalized.commonMistakes.length === 0) {
    const watch = (normalized.workedExample.teachingSteps || []).find((s) =>
      /watch out|mistake|do not/i.test(`${s.title} ${s.explanation}`),
    );
    if (watch) {
      normalized.commonMistakes = [
        {
          mistake: watch.explanation,
          correction:
            watch.why || "Use the method shown in the worked example.",
        },
      ];
    } else if (taxonomy?.commonMistakes?.length) {
      normalized.commonMistakes = taxonomy.commonMistakes.slice(0, 2);
    } else {
      normalized.commonMistakes = [
        {
          mistake: "Rushing to an answer without showing the method.",
          correction: `Use ${taxonomy?.method || "the steps shown"} and check carefully.`,
        },
      ];
    }
  }

  if (!normalized.learningObjective) {
    normalized.learningObjective = taxonomy
      ? `Learn to ${taxonomy.skill.toLowerCase()} using ${taxonomy.method.toLowerCase()}.`
      : `Learn ${topic}.`;
  }
  if (!normalized.prerequisiteKnowledge?.length) {
    normalized.prerequisiteKnowledge =
      taxonomy?.prerequisites?.length
        ? taxonomy.prerequisites
        : defaultPrerequisites(sid);
  }
  if (!normalized.recap) {
    normalized.recap = taxonomy
      ? `Remember: for ${taxonomy.skill}, use ${taxonomy.method}. Check each step carefully.`
      : `Remember the method for ${topic} and check each step carefully.`;
  }

  const originalSteps = lesson.workedExample?.steps || [];
  let teachingSteps = lesson.workedExample?.teachingSteps;
  const firstStepWhy =
    taxonomy?.pedagogyId === "volume"
      ? "Volume counts the equal unit cubes that fill every layer of the solid."
      : "This identifies the maths idea before we apply its method.";
  if (originalSteps.length > 0 && !teachingSteps?.length) {
    teachingSteps = originalSteps.map((explanation, index) => ({
      title: `Step ${index + 1}`,
      explanation,
      why:
        index === 0
          ? firstStepWhy
          : undefined,
      narration: explanation,
      cellKeys: [],
      carryKeys: [],
      noteKeys: [],
    }));
  } else if (teachingSteps?.length && !teachingSteps.some((step) => step.why)) {
    teachingSteps = teachingSteps.map((step, index) =>
      index === 0
        ? {
            ...step,
            why: firstStepWhy,
          }
        : step,
    );
  }
  if (teachingSteps?.length && teachingSteps.length < 3) {
    const setup = {
      title: "Understand the question",
      explanation: `Identify what the question is asking about ${taxonomy?.skill || topic}.`,
      why: "This makes sure we use the right information and method.",
      narration: "First, identify what the question is asking.",
      cellKeys: [] as string[],
      carryKeys: [] as string[],
      noteKeys: [] as string[],
    };
    const check = {
      title: "Check",
      explanation: "Check each step against the question and state the answer with the correct unit or label.",
      why: "A final check catches missing units, labels, or reversed operations.",
      narration: "Finally, check the method and the answer.",
      cellKeys: [] as string[],
      carryKeys: [] as string[],
      noteKeys: [] as string[],
    };
    teachingSteps =
      teachingSteps.length === 1
        ? [setup, ...teachingSteps, check]
        : [setup, ...teachingSteps];
  }

  // UK KS2: never leave GCD wording in child-facing copy
  const scrubGcd = (s: string) =>
    s
      .replace(/\bGCD\b/g, "HCF")
      .replace(/\bgreatest common divisor\b/gi, "highest common factor")
      .replace(/\bgreatest common denominator\b/gi, "highest common factor");

  if (sid === "maths") {
    normalized.recap = scrubGcd(normalized.recap);
    if (normalized.learningObjective) {
      normalized.learningObjective = scrubGcd(normalized.learningObjective);
    }
    if (Array.isArray(normalized.commonMistakes)) {
      normalized.commonMistakes = normalized.commonMistakes.map((m) => ({
        mistake: scrubGcd(m.mistake),
        correction: scrubGcd(m.correction),
      }));
    }
  }

  // Prefer taxonomy skill-matched mistakes when LLM mistakes look off-topic for simplify
  if (
    sid === "maths" &&
    taxonomy?.pedagogyId === "fraction_simplify" &&
    taxonomy.commonMistakes?.length
  ) {
    const blob = (normalized.commonMistakes || [])
      .map((m) => `${m.mistake} ${m.correction}`)
      .join(" ")
      .toLowerCase();
    if (/add(?:ing)? fractions|common denominator|compare/.test(blob) || !blob) {
      normalized.commonMistakes = taxonomy.commonMistakes.slice(0, 2);
    }
  }

  const multiplesProblem =
    sid === "maths" && lesson.workedExample?.question
      ? parseMultiplesQuestion(lesson.workedExample.question)
      : null;
  const commonMultiples =
    multiplesProblem?.kind === "common_multiples" ? multiplesProblem : null;
  const usesOrderedMultiplesTable =
    !!commonMultiples &&
    lesson.workedExample?.whiteboard?.blocks?.some(
      (block) => block.type === "table",
    );
  const alignedSections = Array.isArray(lesson.sections)
    ? lesson.sections.map((section) => {
        if (!usesOrderedMultiplesTable || !commonMultiples) return section;
        const mentionsWrongVisual = /number line|equal jumps?|landing point/i.test(
          `${section.heading} ${section.body}`,
        );
        if (!mentionsWrongVisual) return section;
        return {
          ...section,
          heading: "Use ordered multiple lists",
          body: `Start the ${commonMultiples.a} list at ${commonMultiples.a} and the ${commonMultiples.b} list at ${commonMultiples.b}. Add the same group size each time, then compare the lists.`,
        };
      })
    : lesson.sections;

  return {
    ...lesson,
    schemaVersion: 2,
    learningObjective: normalized.learningObjective,
    prerequisiteKnowledge: normalized.prerequisiteKnowledge,
    teachingBlocks: normalized.teachingBlocks,
    commonMistakes: normalized.commonMistakes,
    guidedPractice: normalized.guidedPractice,
    independentPractice: normalized.independentPractice,
    quickCheck: normalized.quickCheck,
    recap: normalized.recap,
    yearGroup: normalized.yearGroup,
    strand: normalized.strand,
    skill: normalized.skill,
    method: normalized.method,
    tryThis: lesson.tryThis || normalized.tryThis,
    intro: lesson.intro ? scrubGcd(String(lesson.intro)) : lesson.intro,
    sections: Array.isArray(alignedSections)
      ? alignedSections.map((s) => ({
          ...s,
          heading: scrubGcd(String(s.heading || "")),
          body: scrubGcd(String(s.body || "")),
        }))
      : lesson.sections,
    workedExample: lesson.workedExample
      ? {
          ...lesson.workedExample,
          question: scrubGcd(String(lesson.workedExample.question || "")),
          steps: (lesson.workedExample.steps || []).map((st) => scrubGcd(String(st))),
          answer: scrubGcd(String(lesson.workedExample.answer || "")),
          teachingSteps,
        }
      : lesson.workedExample,
  };
}

/**
 * Diagnostic for the intermittent `missing_visual` 422s. A whiteboard can go
 * missing either because the model never emitted one, or because every block
 * it emitted was dropped by normalisation/fitness below — the 422 response
 * looks identical in both cases, which makes the failure impossible to
 * attribute from the outside. Set KS2_DEBUG_VISUAL=1 to log which it was.
 * Off by default; logs shapes and counts only, never pupil content.
 */
const DEBUG_VISUAL = process.env.KS2_DEBUG_VISUAL === "1";

/**
 * Exported for direct unit testing (see __tests__/lib/coordinate-graph-ranges.test.ts).
 * Next.js ignores non-handler exports from a route module.
 */
export function parseWorkedExampleWhiteboard(
  raw: unknown,
  question = "",
): CachedKS2WorkedExampleWhiteboard | undefined {
  if (!raw || typeof raw !== "object") {
    if (DEBUG_VISUAL) {
      console.warn("[visual-debug] whiteboard absent from model output:", typeof raw);
    }
    return undefined;
  }
  const wb = raw as Record<string, unknown>;
  if (!Array.isArray(wb.blocks) || wb.blocks.length === 0) {
    if (DEBUG_VISUAL) {
      console.warn("[visual-debug] whiteboard present but blocks empty/not-array:", {
        isArray: Array.isArray(wb.blocks),
        length: Array.isArray(wb.blocks) ? wb.blocks.length : undefined,
        keys: Object.keys(wb),
      });
    }
    return undefined;
  }
  if (DEBUG_VISUAL) {
    console.warn(
      "[visual-debug] model emitted blocks:",
      (wb.blocks as { type?: unknown }[]).map((b) => String(b?.type)),
    );
  }
  const repaired = deepRepairStrings({
    intro: (wb.intro || "").toString(),
    blocks: wb.blocks as VisualBlock[],
    conclusion: (wb.conclusion || "").toString(),
  });
  // Normalise column_method digit rows (strip spaces between digits)
  // and tolerate incomplete LLM table / number_line sketches.
  const normalised: VisualBlock[] = [];
  for (const block of repaired.blocks) {
    if (block.type === "column_method") {
      const rows = Array.isArray(block.rows) ? block.rows : [];
      normalised.push({
        ...block,
        rows: rows.map((row) => {
          const op = row.match(/^[+\-×x]/)?.[0] ?? "";
          const digits = row.replace(/^[+\-×x]\s*/, "").replace(/\s+/g, "");
          return op ? `${op}${digits}` : digits;
        }),
      });
      continue;
    }
    if (block.type === "table") {
      normalised.push({
        ...block,
        headers: Array.isArray(block.headers) ? block.headers.map(String) : [],
        rows: Array.isArray(block.rows)
          ? block.rows.map((row) => (Array.isArray(row) ? row.map(String) : []))
          : [],
        highlightCells: Array.isArray(block.highlightCells)
          ? block.highlightCells.filter(
              (c): c is [number, number] =>
                Array.isArray(c) &&
                c.length >= 2 &&
                Number.isFinite(Number(c[0])) &&
                Number.isFinite(Number(c[1])),
            )
          : undefined,
      });
      continue;
    }
    if (block.type === "number_line") {
      // Never invent a [0,10] placeholder — drop unfit lines via filterFitBlocks.
      if (!Array.isArray(block.range) || block.range.length < 2) continue;
      const min = Number(block.range[0]);
      const max = Number(block.range[1]);
      if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) continue;
      normalised.push({
        ...block,
        range: [min, max],
        tickInterval:
          typeof block.tickInterval === "number" && block.tickInterval > 0
            ? block.tickInterval
            : 1,
        markers: Array.isArray(block.markers) ? block.markers : [],
      });
      continue;
    }
    if (block.type === "coordinate_graph") {
      // Geometry is extracted BEFORE axis ranges are validated, because a
      // missing range can be derived from the points/segments but not the
      // other way round.
      const plots = Array.isArray(block.plots)
        ? block.plots.filter(
            (plot) =>
              plot &&
              typeof plot === "object" &&
              typeof plot.fn === "string" &&
              plot.fn.trim() &&
              typeof plot.equation === "string" &&
              plot.equation.trim(),
          )
        : [];
      const points = (Array.isArray(block.points) ? block.points : []).flatMap(
        (rawPoint) => {
          const candidate = rawPoint as unknown as {
            point?: { x?: unknown; y?: unknown };
            x?: unknown;
            y?: unknown;
            label?: unknown;
          };
          const x = Number(candidate.point?.x ?? candidate.x);
          const y = Number(candidate.point?.y ?? candidate.y);
          if (!Number.isFinite(x) || !Number.isFinite(y)) return [];
          return [{
            point: { x, y },
            label: String(candidate.label || `(${x},${y})`),
          }];
        },
      );
      const segments = (Array.isArray(block.segments) ? block.segments : []).filter(
        (segment) =>
          Number.isFinite(Number(segment?.from?.x)) &&
          Number.isFinite(Number(segment?.from?.y)) &&
          Number.isFinite(Number(segment?.to?.x)) &&
          Number.isFinite(Number(segment?.to?.y)),
      );
      if (plots.length === 0 && points.length === 0 && segments.length === 0) {
        if (DEBUG_VISUAL) {
          console.warn("[visual-debug] DROPPED coordinate_graph: no usable plots/points/segments", {
            rawPointCount: Array.isArray(block.points) ? block.points.length : 0,
            rawPointShapes: Array.isArray(block.points)
              ? (block.points as unknown as Record<string, unknown>[]).map((p) =>
                  Object.keys(p || {}),
                )
              : [],
          });
        }
        continue;
      }

      const validRange = (range: number[]) =>
        range.length >= 2 &&
        range.every(Number.isFinite) &&
        range[1] > range[0];

      let xRange = Array.isArray(block.xRange)
        ? [Number(block.xRange[0]), Number(block.xRange[1])]
        : [];
      let yRange = Array.isArray(block.yRange)
        ? [Number(block.yRange[0]), Number(block.yRange[1])]
        : [];

      // The model reliably draws the right points but omits xRange/yRange on
      // most attempts for "read the coordinates"-style questions (measured
      // live: ~3 of 4 generations). Dropping the block for that alone threw
      // away a correct diagram and produced a pupil-facing "lesson couldn't
      // load" 422, so derive the axes from the geometry we already have —
      // matching coordinateGraph()'s convention in lib/methods/
      // ks2-topic-builders.ts (pad by 1, always include the origin so the
      // axes stay visible). Model-supplied ranges are never overridden.
      if (!validRange(xRange) || !validRange(yRange)) {
        const xs: number[] = [];
        const ys: number[] = [];
        for (const p of points) {
          xs.push(p.point.x);
          ys.push(p.point.y);
        }
        for (const s of segments) {
          xs.push(Number(s.from.x), Number(s.to.x));
          ys.push(Number(s.from.y), Number(s.to.y));
        }
        // Function plots have no intrinsic extent to measure, so a graph with
        // only plots and no usable ranges still can't be drawn honestly.
        if (xs.length === 0 || ys.length === 0) {
          if (DEBUG_VISUAL) {
            console.warn(
              "[visual-debug] DROPPED coordinate_graph: no ranges and no geometry to derive them from",
            );
          }
          continue;
        }
        const padding = 1;
        if (!validRange(xRange)) {
          xRange = [Math.min(0, ...xs) - padding, Math.max(0, ...xs) + padding];
        }
        if (!validRange(yRange)) {
          yRange = [Math.min(0, ...ys) - padding, Math.max(0, ...ys) + padding];
        }
        if (DEBUG_VISUAL) {
          console.warn("[visual-debug] DERIVED missing coordinate_graph axis ranges:", {
            xRange,
            yRange,
          });
        }
      }

      normalised.push({
        ...block,
        xRange: xRange as [number, number],
        yRange: yRange as [number, number],
        plots,
        points,
        segments,
      });
      continue;
    }
    if (block.type === "equation_steps") {
      const steps = Array.isArray(block.steps)
        ? block.steps.filter(
            (step) =>
              step &&
              typeof step === "object" &&
              (String(step.latexBefore || "").trim() ||
                String(step.latexAfter || "").trim()),
          )
        : [];
      // LLMs sometimes append empty equation rows below a correct deterministic
      // board. They render as stray brackets/blank lines and carry no teaching.
      if (steps.length === 0) continue;
      normalised.push({
        ...block,
        steps,
      });
      continue;
    }
    normalised.push(block);
  }

  const fit = filterFitBlocks(normalised, question);
  if (DEBUG_VISUAL) {
    console.warn("[visual-debug] after normalise/fitness:", {
      normalised: normalised.map((b) => b.type),
      survivedFitness: fit.map((b) => b.type),
    });
  }
  if (fit.length === 0) return undefined;
  return {
    intro: repaired.intro,
    blocks: fit,
    conclusion: repaired.conclusion,
  };
}

function hardenWorkedExample(example: WorkedExample, topic: string, subtopics: string[]): WorkedExample {
  let next = example;
  if (subtopics.some((skill) => /roman numerals?\s+to\s+1000/i.test(skill))) {
    const romanValue =
      parseRomanNumeralQuestion(next.question) ??
      parseRomanToNumberQuestion(next.question)?.value ??
      null;
    if (romanValue != null && romanValue > 1000) {
      next = {
        ...next,
        question: "How do we write 944 in Roman numerals?",
        steps: [],
        answer: "",
        teachingSteps: undefined,
        whiteboard: undefined,
      };
    }
  }
  if (next.whiteboard) {
    next = {
      ...next,
      whiteboard:
        parseWorkedExampleWhiteboard(next.whiteboard, next.question) || undefined,
    };
  }
  next = applyMethodBuilderToWorkedExample(next, topic, subtopics);
  // Single source of truth: the validator checks the worked answer with
  // deterministicMathsAnswer(question). If that solver can solve the
  // question, its answer IS the answer — replace whatever the model wrote.
  // Without this, a question the builder parses only via question-text
  // routing (not topic routing) keeps the model's answer and the validator
  // rejects the whole lesson with math_answer_mismatch (422 in class).
  if (next.question) {
    const solved = deterministicMathsAnswer(String(next.question));
    if (solved && !mathsAnswersEquivalent(String(next.answer || ""), solved.answer) && !answerAlreadySays(String(next.answer || ""), solved.answer)) {
      next = { ...next, answer: solved.answer };
    }
    next = { ...next, answer: withAngleClass(String(next.question), String(next.answer || "")) };
  }
  // Word problems whose only visual is a written calculation method (for
  // example column_method) miss the "find the key information" teaching
  // moment and fail the strict word_problems visual contract; rounding
  // lessons like "Round to check answers" similarly arrive without the
  // required number line, table, or deciding-digit explanation
  // (visual_mismatch / rounding_not_explained → 422 in class). Repair
  // deterministically from the question's own numbers — repair rather than
  // reject, because a teacher cannot retry mid-lesson.
  // Normalize model shape dialects ("L-shaped rectilinear polygon", x/y
  // vertices, sideLabels) onto supported shapes BEFORE fitness runs, so
  // shape lessons keep a correct visual instead of 422-ing in class.
  if (next.whiteboard?.blocks?.length) {
    next = {
      ...next,
      whiteboard: {
        ...next.whiteboard,
        // Equation-step dialects too: a model that writes {expression: "7 x 6 =
        // 42"} instead of {latexBefore, latexAfter} was having the whole block
        // rejected and the lesson regenerated on every request over a key name.
        // Measured on 35 cached lessons, 48 of 49 failing blocks contained real
        // teaching. Runs before fitness, like the shape dialect above.
        blocks: normalizeEquationStepsDialect(
          normalizeShapeDialect(next.whiteboard.blocks),
        ),
      },
    };
  }
  if (next.question) {
    next = {
      ...next,
      whiteboard: {
        ...(next.whiteboard || { intro: "", blocks: [], conclusion: "" }),
        blocks: repairGeometryVisuals(
          repairRoundingVisuals(
            repairOrderingVisuals(
              repairVolumeVisuals(
                repairWordProblemVisuals(
                  next.whiteboard?.blocks || [],
                  String(next.question),
                  topic,
                  subtopics.join(" "),
                ),
                String(next.question),
                topic,
                subtopics.join(" "),
              ),
              String(next.question),
              topic,
              subtopics.join(" "),
            ),
            String(next.question),
            topic,
            subtopics.join(" "),
          ),
          String(next.question),
          topic,
          subtopics.join(" "),
          String(next.answer || ""),
        ),
      },
    };
  }
  if (next.question) {
    const steps = repairRoundingExplanation(
      next.teachingSteps,
      String(next.question),
      topic,
      subtopics.join(" "),
    );
    if (steps !== next.teachingSteps) {
      next = { ...next, teachingSteps: steps };
    }
  }
  if (next.whiteboard?.blocks) {
    const fit = filterFitBlocks(next.whiteboard.blocks, next.question);
    next = {
      ...next,
      whiteboard:
        fit.length > 0
          ? { ...next.whiteboard, blocks: fit }
          : undefined,
    };
  }
  return next;
}

function hardenSubjectWorkedExample(
  example: WorkedExample,
  subjectId: string,
  topic: string,
  skill: string,
): WorkedExample {
  const parsed = example.whiteboard
    ? parseWorkedExampleWhiteboard(example.whiteboard, example.question)
    : undefined;
  const context = {
    subject: subjectId,
    topic,
    skill,
    question: example.question,
    answer: example.answer,
  };
  const blocks = ensureRelevantSubjectVisuals(parsed?.blocks || [], context);
  return {
    ...example,
    whiteboard:
      blocks.length > 0
        ? {
            intro:
              parsed?.intro ||
              (blocks[0]?.type === "force_diagram"
                ? "Follow the force arrows acting on the object."
                : "Use this visual to examine the example."),
            blocks,
            conclusion:
              parsed?.conclusion || example.answer || "Use the visual evidence to explain the answer.",
          }
        : undefined,
  };
}

function addNegativeNumberVisual(
  lesson: KS2Lesson,
  skill: string,
): KS2Lesson {
  if (
    !/negative number|below zero|temperature/i.test(skill) ||
    lesson.workedExample?.whiteboard?.blocks?.length
  ) {
    return lesson;
  }
  const values = String(lesson.workedExample?.answer || "").match(/-?\d+(?:\.\d+)?/g);
  const value = values?.length ? Number(values[values.length - 1]) : NaN;
  if (!Number.isFinite(value)) return lesson;
  const lo = Math.min(-5, Math.floor(value) - 2);
  const hi = Math.max(5, Math.ceil(value) + 2);
  const markers = [
    { value, label: String(value), style: "filled" as const },
    ...(value === 0
      ? []
      : [{ value: 0, label: "0", style: "open" as const }]),
  ];
  return {
    ...lesson,
    workedExample: {
      ...lesson.workedExample,
      whiteboard: {
        intro: "Use zero as the reference point on the number line.",
        blocks: [
          {
            type: "number_line",
            range: [lo, hi],
            tickInterval: 1,
            markers,
          },
        ],
        conclusion: `The marked value is ${value}.`,
      },
    },
  };
}

/**
 * POST /api/ks2-lesson
 * Body: { subject, topic, subtopics?, target, tier, kind: "lesson"|"guided"|"explain", question? }
 *
 * Produces a kid-friendly (Year 5/6) lesson laid out for the topic page, or a
 * single step-by-step explanation for one question (kind: "explain"). Works for
 * every subject; maths content uses inline $...$ for any symbols/numbers.
 */
async function handlePOST(req: NextRequest) {
  try {
    // KS2 is for KS2 schools on Mathrix. (A batch writing lessons ahead of
    // class runs this code in its own process, where there is no school and no
    // visitor: lib/ks2-lesson-batch.ts.)
    if (!isKS2LessonBatch()) {
      const refused = await ks2Refusal();
      if (refused) return refused;
      if (!allowRequest(`ks2-lesson:${requestClientKey(req.headers)}`, 120, 600_000)) {
        return NextResponse.json({ error: "Too many lesson requests" }, { status: 429 });
      }
    }
    // This route has no authentication of its own, so resolve the caller purely
    // to decide whether answer keys may be included. getCallerProfile() returns
    // null when nobody is signed in and defaults an unreadable profile to
    // "student", so the failure mode is least-privilege.
    const callerRole = (await getCallerProfile().catch(() => null))?.role ?? null;
    const callerIsStaff = isStaffRole(callerRole);

    const body = await req.json().catch(() => ({}));
    const subject: string = String(body.subject || "Mathematics").slice(0, 80);
    const topic: string = String(body.topic || "general").slice(0, 160);
    const subtopics: string[] = Array.isArray(body.subtopics)
      ? body.subtopics.slice(0, 20).map((value: unknown) => String(value).slice(0, 160))
      : [];
    const target: string = ["curriculum", "sats", "eleven_plus"].includes(body.target)
      ? body.target
      : "curriculum";
    const tier: string = ["developing", "secure", "greater_depth"].includes(body.tier)
      ? body.tier
      : "secure";
    const kind: string = ["lesson", "guided", "explain"].includes(body.kind) ? body.kind : "lesson";
    const topicId: string = (body.topicId || "").toString();
    // Regenerating replaces the saved lesson every pupil is served and sends it
    // back to "unreviewed". That is a teacher's decision, so the flag is only
    // honoured for staff. From anyone else it is ignored: they get the saved
    // lesson, or a new one only when none is saved.
    // A batch run (scripts/write-ks2-lessons.ts --force) is staff at work too.
    const force: boolean = body.force === true && (callerIsStaff || isKS2LessonBatch());

    const isMaths = /math/i.test(subject);
    const topicCtx = topicId ? getKS2TopicById(topicId) : null;
    const subjectId =
      topicCtx?.subject.id ||
      (/math/i.test(subject)
        ? "maths"
        : /english/i.test(subject)
          ? "english"
          : /science/i.test(subject)
            ? "science"
            : /comput/i.test(subject)
              ? "computing"
              : /arabic/i.test(subject)
                ? "arabic"
                : "english");
    const teachingSubject = usesTeachingEngine(subjectId);
    const mathsRule = isMaths
      ? `Wrap every number, calculation, fraction, or symbol in $...$ so it renders nicely. In JSON every LaTeX backslash MUST be doubled: write "$12 \\\\times 4$" and "$\\\\frac{3}{4}$". A single backslash before t becomes a tab and shows as the broken word "imes" — never do that.`
      : "Do not use LaTeX or $ symbols.";

    // ── Single-question explanation (structured, step-by-step) ───────────────
    if (kind === "explain") {
      const question: string = (body.question || "").toString().slice(0, 800);
      if (!question.trim()) {
        return NextResponse.json({ error: "Missing question" }, { status: 400 });
      }
      const sys = `You are a kind, encouraging UK primary school teacher helping a Year 5/6 pupil with ${subject}.
Explain how to answer the question below in clear, friendly steps a 9-11 year old understands. Be warm and encouraging. ${mathsRule}
Break the explanation into short, logical steps. Give each step a fitting emoji.
Teach, do not merely state the answer. Each step must tell the pupil what to notice or do, explain why it helps, and end with a tiny check where useful.
Keep each field to one short sentence in Year 5 language. Use concrete words and connect every step to the question.
If a small comparison or list of facts would help (for example word classes, science facts, vocabulary), include an optional "table".
Return ONLY valid JSON in exactly this shape (no markdown fences):
{
  "intro": "1 friendly sentence introducing how we'll work it out",
  "steps": [{
    "text": "what to notice or do in this step",
    "why": "why this step helps or works",
    "check": "a quick question or fact the pupil can use to check understanding",
    "emoji": "a single emoji"
  }],
  "table": { "headers": ["..."], "rows": [["..."]], "caption": "short caption" },
  "conclusion": "1 sentence wrapping up",
  "answer": "the final answer"
}
Use 3-6 meaningful steps. Do not repeat the same idea in different words. Omit "table" entirely if it would not help.
${englishExplainExtra(subject, topic, subtopics)}${detectPromptInjection(question) ? "\n\n" + INJECTION_GUARD : ""}`;
      const completion = await withOpenAIModelFallback(
        FAST_MODEL,
        FAST_FALLBACK_MODEL,
        (model) => getOpenAI().chat.completions.create({
          model,
          reasoning_effort: "none",
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: sys },
            { role: "user", content: `Topic: ${topic}. Question: ${question}` },
          ],
          max_completion_tokens: 1300,
          temperature: 0.6,
        }),
      );
      const raw = completion.choices[0]?.message?.content || "{}";
      let explanation: KS2Explanation | null = null;
      try {
        const parsed = JSON.parse(raw);
        const steps: ExplainStep[] = Array.isArray(parsed.steps)
          ? parsed.steps
              .filter((s: unknown): s is ExplainStep => !!s && typeof (s as ExplainStep).text === "string")
              .map((s: ExplainStep) => ({
                text: s.text.toString(),
                why: s.why ? s.why.toString() : undefined,
                check: s.check ? s.check.toString() : undefined,
                emoji: s.emoji ? s.emoji.toString() : undefined,
              }))
          : [];
        let table: ExplainTable | undefined;
        if (
          parsed.table &&
          Array.isArray(parsed.table.headers) &&
          Array.isArray(parsed.table.rows) &&
          parsed.table.headers.length > 0
        ) {
          table = {
            headers: parsed.table.headers.map((x: unknown) => String(x)),
            rows: parsed.table.rows
              .filter((r: unknown) => Array.isArray(r))
              .map((r: unknown[]) => r.map((c) => String(c))),
            caption: parsed.table.caption ? String(parsed.table.caption) : undefined,
          };
        }
        explanation = {
          intro: (parsed.intro || "").toString(),
          steps,
          table,
          conclusion: (parsed.conclusion || "").toString(),
          answer: (parsed.answer || "").toString(),
        };
      } catch {
        /* ignore */
      }
      if (!explanation || explanation.steps.length === 0) {
        return NextResponse.json({ error: "Could not generate explanation" }, { status: 502 });
      }
      return NextResponse.json({
        explanation: simplifyLanguage(explanation, { alsoProse: ["text"] }),
      });
    }

    // ── Full lesson / guided lesson ──────────────────────────────────────────
    if (topicId && !force) {
      const requestedSkill = String(body.skill || subtopics[0] || topic || "").slice(0, 160);
      const key = ks2LessonCacheKey(topicId, target, tier, kind, requestedSkill);
      let cached = await lookupKS2LessonCache(key);
      // DEF-003 review gate: a lesson an admin has rejected during review
      // must not keep being served. Treat it as a cache miss so a fresh
      // lesson is generated below (which re-enters the review queue as
      // "unreviewed", not silently re-served as the same rejected content).
      if (cached?.reviewStatus === "rejected") {
        console.warn("[ks2-lesson] cached lesson was rejected on review, regenerating:", key);
        cached = null;
      }
      // A saved lesson whose worked example was replaced by a place-value
      // chart it has no use for (a line-graph question taught as "write each
      // digit of 20 in its column") is written again, and the new one saved
      // over it.
      if (cached && hasMisplacedPlaceValueChart(cached.workedExample, `${topic} ${requestedSkill}`)) {
        console.warn("[ks2-lesson] cached lesson has a misplaced place-value chart, regenerating:", key);
        cached = null;
      }
      if (cached) {
        // Repair mangled LaTeX escapes in stored content.
        //
        // A model emitting JSON sometimes single-escapes its LaTeX, so "\frac"
        // arrives as a form feed followed by "rac" and "\times" as a tab
        // followed by "imes" — the pupil would read "rac{9}{4}" and
        // "3456 imes 7". repairMangledBackslashes already handles this, but it
        // only ever ran on FRESH model output, so 8 of 440 cached lessons (29
        // corrupted strings) stayed broken on every read. Repairing here makes
        // them self-heal on serve, exactly as the maths harden below does.
        cached = deepRepairStrings(cached);
        if (isMaths && cached.workedExample?.question) {
          cached.workedExample = hardenWorkedExample(
            cached.workedExample,
            topic,
            subtopics,
          );
          Object.assign(cached, hardenKS2MathsPracticeAnswers(cached));
        } else if (cached.workedExample) {
          cached.workedExample = hardenSubjectWorkedExample(
            cached.workedExample,
            subjectId,
            topic,
            requestedSkill,
          );
        }
        if (teachingSubject) {
          const enriched = enrichTeachingFields(
            cached,
            topic,
            subtopics,
            topicId,
            subjectId,
          );
          const cachedTaxonomy = resolveKS2Taxonomy(
            topicId,
            requestedSkill || undefined,
          );
          const cachedValidation = validateKS2TeachingLesson(
            normalizeToTeachingLesson(
              enriched as unknown as Record<string, unknown>,
              {
                topic,
                skill: requestedSkill || cachedTaxonomy?.skill,
                yearGroup: cachedTaxonomy?.yearGroup,
                strand: cachedTaxonomy?.strand,
                method: cachedTaxonomy?.method,
              },
            ),
            { subject: subjectId, requireVisual: isMaths },
          );
          // Discard only what is genuinely unfit to teach.
          //
          // This used to gate on `cachedValidation.ok`, and that returns
          // `issues.length === 0` — ANY issue, including cosmetic ones like
          // `sentence_too_long` or `missing_recap`. So a single stylistic
          // shortfall threw away a good lesson, spent up to three fresh LLM
          // calls regenerating it, and then — because a soft failure sets
          // `cacheable = false` below — never wrote the result back. That
          // combination was permanently cold: every request paid full
          // generation, which in a classroom is a 30-90s stall in front of
          // thirty children, repeatedly. Measured across the live cache, this
          // was discarding 33% of all lessons and 46% of maths.
          //
          // Non-blocking issues now ride along in `qualityWarnings`, which the
          // staff view already surfaces, so quality stays visible and fixable
          // without costing the pupil the lesson.
          const cachedCodes = cachedValidation.issues.map((issue) => issue.code);
          const cachedBlockers = cachedCodes.filter((code) =>
            BLOCKING_LESSON_ISSUES.has(code),
          );
          if (cachedBlockers.length === 0) {
            return NextResponse.json({
              lesson: plainLesson(
                enriched as unknown as Record<string, unknown>,
                callerRole,
              ),
              cached: true,
              isStaff: callerIsStaff,
              qualityWarnings: cachedCodes,
            });
          }
          console.warn(
            "[ks2-lesson] ignoring cached lesson with blocking issues:",
            cachedBlockers.join(", "),
          );
        } else {
          // vr/nvr sit outside the teaching engine, so this branch used to
          // return cached content with NO validation whatsoever — the one path
          // where a stored lesson reached a child completely unchecked. The
          // full teaching-engine ruleset does not apply (there is no method or
          // required visual for a non-verbal reasoning puzzle), but the
          // structural checks do, so run those and treat a blocking failure the
          // same way every other subject does.
          const reasoningValidation = validateKS2TeachingLesson(
            normalizeToTeachingLesson(
              cached as unknown as Record<string, unknown>,
              { topic, skill: requestedSkill || undefined },
            ),
            { subject: subjectId, requireVisual: false },
          );
          const reasoningCodes = reasoningValidation.issues.map((i) => i.code);
          const reasoningBlockers = reasoningCodes.filter((code) =>
            BLOCKING_LESSON_ISSUES.has(code),
          );
          if (reasoningBlockers.length === 0) {
            return NextResponse.json({
              lesson: plainLesson(
                cached as unknown as Record<string, unknown>,
                callerRole,
              ),
              cached: true,
              isStaff: callerIsStaff,
              qualityWarnings: reasoningCodes,
            });
          }
          console.warn(
            "[ks2-lesson] ignoring cached reasoning lesson with blocking issues:",
            reasoningBlockers.join(", "),
          );
        }
      }
    }

    const requestedSkill = String(body.skill || subtopics[0] || topic || "").slice(0, 160);
    const focusSkill =
      subtopics.length === 0 || subtopics.includes(requestedSkill)
        ? requestedSkill
        : subtopics[0];
    const subtopicLine = focusSkill
      ? `Teach ONLY this one skill: "${focusSkill}". Do not mix nearby skills or cover the whole topic list.`
      : "";

    const guidedExtra =
      kind === "guided"
        ? GUIDED_PRACTICE_RULES
        : `This is a LEARN lesson: teach THIS one skill clearly from the start ("I do"), then name each step.`;

    const taxonomy = topicId
      ? resolveKS2Taxonomy(topicId, focusSkill || undefined)
      : null;

    // The validator enforces a per-skill visual family (ks2-skill-visuals).
    // Tell the generator EXACTLY which block types will be required, so the
    // first attempt already complies instead of being rejected after the fact.
    const visualFamily = isMaths
      ? detectSkillVisualFamily("", topic, focusSkill || "")
      : null;
    const visualContract = visualFamily
      ? KS2_SKILL_VISUALS[visualFamily]
      : null;
    const visualContractPrompt = visualContract
      ? `SKILL VISUAL CONTRACT (mandatory): this skill's visual family is "${visualFamily}". The workedExample.whiteboard.blocks MUST include at least one of these block types: ${visualContract.requiredAnyOf.join(", ")}. ${visualContract.guidance}\n`
      : "";

    const teachingEngineExtra = teachingSubject
      ? `
${isMaths ? `MATHEMATICS — WHITEBOARD DIAGRAM REQUIRED:\n${visualContractPrompt}${ks2LessonVisualsPrompt(topic, [focusSkill].filter(Boolean))}\n${KS2_LESSON_VISUAL_SCHEMA}\n` : ""}
${ks2TeachingEnginePrompt(taxonomy, kind, subject)}
${KS2_TEACHING_JSON_SHAPE}
`
      : "";

    const workedExampleShape = isMaths
      ? `"workedExample": {
    "question": "an example for THIS skill only",
    "method": "the method for this skill",
    "steps": [
      { "stepNumber": 1, "title": "...", "teacherText": "small teaching step" },
      { "stepNumber": 2, "title": "...", "teacherText": "..." },
      { "stepNumber": 3, "title": "...", "teacherText": "..." },
      { "stepNumber": 4, "title": "...", "teacherText": "..." }
    ],
    "finalAnswer": "the final answer",
    "check": "how we know it is right",
    "emoji": "a single emoji",
    "whiteboard": {
      "intro": "one sentence before the diagram",
      "blocks": [{ "type": "number_line", "...": "..." }],
      "conclusion": "one sentence with the answer"
    }
  }`
      : teachingSubject
        ? `"workedExample": {
    "question": "an example question for THIS skill",
    "steps": ["micro-step 1", "micro-step 2", "micro-step 3", "micro-step 4"],
    "answer": "the final answer",
    "emoji": "a single emoji",
    "whiteboard": {
      "intro": "optional — one sentence before a helpful table or key_info card",
      "blocks": [{ "type": "table", "headers": ["..."], "rows": [["..."]] }],
      "conclusion": "one sentence wrapping up"
    }
  }`
        : `"workedExample": { "question": "an example question", "steps": ["step 1", "step 2"], "answer": "the final answer", "emoji": "a single emoji" }`;

    const teachingFieldsShape = teachingSubject
      ? `,
  "skill": "${focusSkill.replace(/"/g, "")}",
  "learningObjective": "one clear sentence for this skill only",
  "priorKnowledge": ["short prior skill"],
  "coreExplanation": "what this skill means and why the method works",
  "commonMistake": { "mistake": "...", "correction": "..." },
  "guidedPractice": [{ "question": "...", "hint": "...", "hints": ["a nudge", "the first step, with its numbers"], "answer": "...", "accept": ["another right way to write it"] }],
  "independentPractice": [{ "question": "...", "answer": "..." }],
  "quickCheck": { "question": "...", "answer": "..." },
  "recap": "2-3 sentences naming THIS skill and method"
`
      : "";

    const subjectExtras = [
      englishLessonExtra(subject, topic, [focusSkill].filter(Boolean)),
      scienceLessonExtra(subject, topic, [focusSkill].filter(Boolean)),
      computingLessonExtra(subject, topic, [focusSkill].filter(Boolean)),
      arabicLessonExtra(subject, topic, [focusSkill].filter(Boolean)),
    ]
      .filter(Boolean)
      .join("\n");
    const lessonInputGuard = detectPromptInjection(
      [subject, topic, focusSkill].join(" "),
    )
      ? INJECTION_GUARD
      : "";

    // The topic's own year: a Year 5 lesson is not pitched at Year 6.
    const yearLabel =
      taxonomy?.yearGroup ||
      (topicCtx?.year && /^Year\s*\d/i.test(topicCtx.year) ? topicCtx.year : "Year 5 and Year 6");
    const sys = isMaths
      ? `You are a UK ${yearLabel} maths teacher creating a ${targetPhrase(target)} lesson.
Subject: ${subject}. Topic: "${topic}". ${subtopicLine}
Difficulty: ${tierPhrase(tier)}.
${guidedExtra}
Return valid JSON only. Teach one skill only. Do not mix nearby topics.
${mathsRule}
${teachingEngineExtra}
${subjectExtras}
${lessonInputGuard}
Return ONLY valid JSON in exactly this shape (no markdown fences):
{
  "intro": "1-2 friendly sentences introducing THIS skill",
  "heroEmoji": "a single emoji",
  "sections": [{ "heading": "Core idea", "body": "core explanation for this skill", "emoji": "a single emoji" }],
  ${workedExampleShape},
  "keyPoints": ["short thing to remember", "another"],
  "tryThis": { "question": "a question for the pupil to try", "answer": "the answer" }${teachingFieldsShape}
}
Use 3-5 sections, 3-6 meaningful worked-example micro-steps, and 2-4 key points. Do not pad the method with repeated steps.`
      : `You are a warm, encouraging UK primary school teacher creating a ${targetPhrase(target)} lesson for a ${yearLabel} pupil.
Subject: ${subject}. Topic: "${topic}". ${subtopicLine}
Difficulty: ${tierPhrase(tier)}.
${guidedExtra}
Write in simple, friendly language for a 9-11 year old. Be concrete and use everyday examples. ${mathsRule}
Keep sentences short (aim for 18 words or fewer) and define each new subject word immediately.
Make it playful and visual: pick a "heroEmoji" that represents the whole topic, and give every section a fitting "emoji".
Never use GCSE language — this is Key Stage 2 only.
${teachingEngineExtra}
${subjectExtras}
${lessonInputGuard}
Return ONLY valid JSON in exactly this shape (no markdown fences):
{
  "intro": "1-2 friendly sentences introducing the topic",
  "heroEmoji": "a single emoji for the topic",
  "sections": [{ "heading": "short heading", "body": "1-3 short sentences", "emoji": "a single emoji" }],
  ${workedExampleShape},
  "keyPoints": ["short thing to remember", "another"],
  "tryThis": { "question": "a question for the pupil to try", "answer": "the answer" }${teachingFieldsShape}
}
Use 3-5 sections, ${teachingSubject ? "3-6" : "2-4"} meaningful worked-example steps, and 2-4 key points.`;

    let lastUsedModel: string | undefined;
    /** One lesson from the writer. `fix` says what was wrong with the last one, so it is not repeated. */
    async function generateOnce(fix?: string): Promise<KS2Lesson | null> {
      const completion = await withOpenAIModelFallback(
        LESSON_MODEL,
        LESSON_FALLBACK_MODEL,
        (model) => getOpenAI().chat.completions.create({
          model,
          reasoning_effort: "none",
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: sys },
            {
              role: "user",
              content: fix
                ? `Create the ${kind} lesson now. A checker rejected the last one: ${fix}\nMake every answer complete and correct: answer every part the question asks for.`
                : `Create the ${kind} lesson now.`,
            },
          ],
          max_completion_tokens: isMaths ? 2600 : teachingSubject ? 2000 : 1400,
          temperature: 0.7,
        }),
      );
      // DEF-003: record which model actually served this generation (may be
      // the fallback, not LESSON_MODEL) for the lesson's modelVersion field.
      lastUsedModel = completion.model;

      const raw = completion.choices[0]?.message?.content || "{}";
      if (DEBUG_VISUAL) {
        // finish_reason === "length" means the model hit max_completion_tokens
        // and the JSON was cut off mid-object — the prime suspect for a
        // whiteboard (which the schema places late in the object) going missing.
        console.warn("[visual-debug] completion:", {
          finishReason: completion.choices[0]?.finish_reason,
          rawChars: raw.length,
          completionTokens: completion.usage?.completion_tokens,
          maxAllowed: isMaths ? 2600 : teachingSubject ? 2000 : 1400,
          parsesAsJson: (() => {
            try {
              JSON.parse(raw);
              return true;
            } catch {
              return false;
            }
          })(),
        });
      }
      try {
        const parsed = coerceCanonicalLessonKeys(
          deepRepairStrings(JSON.parse(raw)) as Record<string, unknown>,
        );
        const weRaw = parsed.workedExample as Record<string, unknown> | undefined;
        const built: KS2Lesson = {
          intro: (parsed.intro || "").toString(),
          heroEmoji: parsed.heroEmoji ? parsed.heroEmoji.toString() : undefined,
          sections: Array.isArray(parsed.sections)
            ? parsed.sections
                .filter(
                  (s: unknown): s is LessonSection =>
                    !!s && typeof (s as LessonSection).body === "string",
                )
                .map((s: LessonSection) => ({
                  heading: (s.heading || "").toString(),
                  body: s.body.toString(),
                  emoji: s.emoji ? s.emoji.toString() : undefined,
                }))
            : parsed.conceptExplanation || parsed.coreExplanation
              ? [
                  {
                    heading: "Core idea",
                    body: String(
                      parsed.conceptExplanation || parsed.coreExplanation,
                    ),
                  },
                ]
              : [],
          workedExample:
            weRaw && typeof weRaw === "object"
              ? {
                  question: (weRaw.question || "").toString(),
                  steps: Array.isArray(weRaw.steps)
                    ? weRaw.steps.map((x: unknown) => String(x))
                    : [],
                  answer: (
                    weRaw.answer ||
                    weRaw.finalAnswer ||
                    ""
                  ).toString(),
                  emoji: weRaw.emoji ? weRaw.emoji.toString() : undefined,
                  whiteboard: parseWorkedExampleWhiteboard(
                    weRaw.whiteboard,
                    (weRaw.question || "").toString(),
                  ),
                  teachingSteps: Array.isArray(weRaw.microSteps)
                    ? microStepsToTeachingSteps(
                        weRaw.microSteps as KS2MicroStep[],
                      )
                    : Array.isArray(weRaw.teachingSteps)
                      ? (weRaw.teachingSteps as WorkedExample["teachingSteps"])
                      : undefined,
                }
              : { question: "", steps: [], answer: "" },
          keyPoints: Array.isArray(parsed.keyPoints)
            ? parsed.keyPoints.map((x: unknown) => String(x))
            : [],
          tryThis:
            parsed.tryThis &&
            typeof parsed.tryThis === "object" &&
            (parsed.tryThis as { question?: string }).question
              ? {
                  question: String(
                    (parsed.tryThis as { question: string }).question,
                  ),
                  answer: String(
                    (parsed.tryThis as { answer?: string }).answer || "",
                  ),
                }
              : undefined,
          learningObjective: parsed.learningObjective
            ? String(parsed.learningObjective)
            : undefined,
          prerequisiteKnowledge: Array.isArray(parsed.prerequisiteKnowledge)
            ? parsed.prerequisiteKnowledge.map(String)
            : Array.isArray(parsed.priorKnowledge)
              ? parsed.priorKnowledge.map(String)
              : undefined,
          commonMistakes: Array.isArray(parsed.commonMistakes)
            ? parsed.commonMistakes
            : parsed.commonMistake
              ? [parsed.commonMistake]
              : undefined,
          guidedPractice: Array.isArray(parsed.guidedPractice)
            ? parsed.guidedPractice
            : undefined,
          independentPractice: Array.isArray(parsed.independentPractice)
            ? parsed.independentPractice
            : undefined,
          quickCheck: parsed.quickCheck as KS2Lesson["quickCheck"],
          recap: parsed.recap ? String(parsed.recap) : undefined,
          teachingBlocks: Array.isArray(parsed.teachingBlocks)
            ? parsed.teachingBlocks
            : undefined,
          skill: parsed.skill ? String(parsed.skill) : focusSkill || undefined,
          method: parsed.method ? String(parsed.method) : undefined,
        };
        return built;
      } catch {
        return null;
      }
    }

    let lesson = await generateOnce();

    if (!lesson || (!lesson.intro && lesson.sections.length === 0)) {
      return NextResponse.json({ error: "Could not generate lesson" }, { status: 502 });
    }

    // Prefer deterministic method builders (maths) + enrich teaching fields.
    const skillSubs = [focusSkill].filter(Boolean);
    if (isMaths && lesson.workedExample?.question) {
      lesson.workedExample = hardenWorkedExample(
        lesson.workedExample,
        topic,
        skillSubs,
      );
      lesson = hardenKS2MathsPracticeAnswers(lesson);
    } else if (lesson.workedExample) {
      lesson.workedExample = hardenSubjectWorkedExample(
        lesson.workedExample,
        subjectId,
        topic,
        focusSkill,
      );
    }

    // Everything that reaches this point is fit to teach: a lesson with
    // blocking issues has already returned 422 above. So it gets cached, and
    // any remaining non-blocking issues are recorded on the row rather than
    // being used as a reason to throw the work away.
    let qualityWarnings: string[] = [];

    if (teachingSubject) {
      lesson = enrichTeachingFields(
        lesson,
        topic,
        skillSubs,
        topicId,
        subjectId,
      );
      if (isMaths) {
        lesson = addNegativeNumberVisual(lesson, focusSkill);
      }

      const taxMeta = topicId
        ? resolveKS2Taxonomy(topicId, focusSkill || undefined)
        : null;
      const teaching = normalizeToTeachingLesson(
        lesson as unknown as Record<string, unknown>,
        {
          topic,
          skill: focusSkill || taxMeta?.skill,
          yearGroup: taxMeta?.yearGroup,
          strand: taxMeta?.strand,
          method: taxMeta?.method,
        },
      ) as KS2TeachingLesson;
      let validation = validateKS2TeachingLesson(teaching, {
        subject: subjectId,
        requireVisual: isMaths,
      });
      if (!validation.ok) {
        let blocking = validation.issues.filter((issue) =>
          BLOCKING_LESSON_ISSUES.has(issue.code),
        );

        // Each full lesson generation is expensive, so retries are capped and
        // only happen when the result has a safety/content mismatch that
        // cannot be served. DEF-013: some skills (e.g. "Volume of cuboids")
        // omit a required visual block often enough that a single retry
        // still leaves a real chunk of requests 422-ing — two retries
        // (three attempts total) trades a modest cost increase for meaningfully
        // fewer pupil-facing failures, without loosening what's required.
        const MAX_QUALITY_RETRIES = 2;
        for (
          let attempt = 0;
          attempt < MAX_QUALITY_RETRIES && blocking.length > 0;
          attempt++
        ) {
          const retry = await generateOnce(blocking.map((issue) => issue.message).join(" ").slice(0, 600));
          if (!retry) break;
          if (isMaths && retry.workedExample?.question) {
            retry.workedExample = hardenWorkedExample(
              retry.workedExample,
              topic,
              skillSubs,
            );
            Object.assign(retry, hardenKS2MathsPracticeAnswers(retry));
          } else if (retry.workedExample) {
            retry.workedExample = hardenSubjectWorkedExample(
              retry.workedExample,
              subjectId,
              topic,
              focusSkill,
            );
          }
          lesson = enrichTeachingFields(
            retry,
            topic,
            skillSubs,
            topicId,
            subjectId,
          );
          validation = validateKS2TeachingLesson(
            normalizeToTeachingLesson(
              lesson as unknown as Record<string, unknown>,
              { topic, skill: focusSkill },
            ),
            { subject: subjectId, requireVisual: isMaths },
          );
          blocking = validation.issues.filter((issue) =>
            BLOCKING_LESSON_ISSUES.has(issue.code),
          );
        }
        if (!validation.ok) {
          qualityWarnings = validation.issues.map((issue) => issue.code);
          if (blocking.length > 0) {
            console.error(
              "[ks2-lesson] rejected unsafe lesson after quality retry:",
              {
                issues: qualityWarnings,
                skill: focusSkill,
                question: lesson.workedExample?.question,
                visualTypes:
                  lesson.workedExample?.whiteboard?.blocks?.map(
                    (block) => block.type,
                  ) || [],
              },
            );
            return NextResponse.json(
              {
                error: "The generated lesson contained unsafe or mismatched teaching content.",
                issues: qualityWarnings,
                // Diagnostic metadata for the audit tooling (safe to expose:
                // block type names only, no content).
                visualTypes:
                  lesson.workedExample?.whiteboard?.blocks?.map(
                    (block) => block.type,
                  ) || [],
                debugFamily: detectSkillVisualFamily(
                  lesson.workedExample?.question ?? "",
                  topic,
                  focusSkill,
                ),
                debugQuestion: lesson.workedExample?.question ?? null,
              },
              { status: 422 },
            );
          }
          // Cache it anyway. Refusing to cache a lesson whose only faults are
          // cosmetic is what made those combinations permanently cold — every
          // request regenerating from scratch, forever, because the good-enough
          // result was thrown away each time. The issue list is stored with the
          // row so /admin/lesson-review can prioritise real repairs instead of
          // facing an undifferentiated backlog.
          console.warn(
            "[ks2-lesson] caching lesson with non-blocking quality issues:",
            qualityWarnings.join(", "),
          );
        }
      }
    }

    // A second opinion on every answer before the lesson is saved and taught
    // (lib/ks2-answer-check.ts). Builders only correct the questions they can
    // work out; this covers the rest. A wrong practice question is taken out;
    // a wrong worked example or quick check means the lesson is written once
    // more, and refused if that is wrong too, rather than taught.
    if (isMaths) {
      const firstAnswers = lessonAnswers(lesson);
      const firstCheck = await checkLessonAnswers(firstAnswers);
      const firstPassed = firstCheck.passed;
      let verdict = applyAnswerChecks(lesson, firstAnswers, firstPassed);
      let refusedFor = [...firstCheck.why].map(([id, why]) => `${firstAnswers.find((a) => a.id === id)?.where ?? id}: ${why}`);
      if (verdict.workedWrong || verdict.quickWrong) {
        // Written again, told what the checker found wrong.
        const again = await generateOnce(refusedFor.filter((r) => /^(?:worked|quick)/.test(r)).join(" ").slice(0, 600) || undefined);
        if (again?.workedExample?.question) {
          again.workedExample = hardenWorkedExample(again.workedExample, topic, skillSubs);
          Object.assign(again, hardenKS2MathsPracticeAnswers(again));
          const prepared = teachingSubject ? enrichTeachingFields(again, topic, skillSubs, topicId, subjectId) : again;
          const againIssues = teachingSubject
            ? validateKS2TeachingLesson(
                normalizeToTeachingLesson(prepared as unknown as Record<string, unknown>, { topic, skill: focusSkill }),
                { subject: subjectId, requireVisual: isMaths },
              ).issues
            : [];
          if (!againIssues.some((issue) => BLOCKING_LESSON_ISSUES.has(issue.code))) {
            const againAnswers = lessonAnswers(prepared);
            const againCheck = await checkLessonAnswers(againAnswers);
            const againVerdict = applyAnswerChecks(prepared, againAnswers, againCheck.passed);
            refusedFor = [...againCheck.why].map(([id, why]) => `${againAnswers.find((a) => a.id === id)?.where ?? id}: ${why}`);
            if (!againVerdict.workedWrong && !againVerdict.quickWrong) {
              verdict = againVerdict;
              qualityWarnings = againIssues.map((issue) => issue.code);
            }
          }
        }
      }
      if (verdict.workedWrong || verdict.quickWrong) {
        console.error("[ks2-lesson] refused a lesson whose worked example or quick check failed the answer check:", {
          skill: focusSkill,
          question: lesson.workedExample?.question,
          answer: lesson.workedExample?.answer,
          why: refusedFor,
        });
        return NextResponse.json(
          { error: "The lesson's worked example did not pass the answer check.", issues: ["answer_check_failed"] },
          { status: 422 },
        );
      }
      lesson = verdict.lesson;
      if (verdict.removed.length > 0) qualityWarnings = [...qualityWarnings, "practice_answer_removed"];
      if (firstPassed === null) qualityWarnings = [...qualityWarnings, "answers_unchecked"];
    }

    // DEF-003: descriptive versioning/provenance metadata only — nothing
    // downstream reads or gates on these fields yet (see
    // types/ks2-lesson.ts for why). Stamped here so it's captured once and
    // persists through the cache rather than being recomputed per serve.
    (lesson as CachedKS2Lesson).lessonId = createHash("sha256")
      .update(`${topicId}|${target}|${tier}|${kind}|${(focusSkill || "").trim().toLowerCase()}`)
      .digest("hex")
      .slice(0, 16);
    (lesson as CachedKS2Lesson).contentVersion = createHash("sha256")
      .update(JSON.stringify(lesson))
      .digest("hex")
      .slice(0, 16);
    (lesson as CachedKS2Lesson).modelVersion = lastUsedModel;
    (lesson as CachedKS2Lesson).promptVersion = KS2_PROMPT_VERSION;
    (lesson as CachedKS2Lesson).reviewStatus = "unreviewed";
    (lesson as CachedKS2Lesson).qualityIssues = qualityWarnings;

    if (topicId) {
      await writeKS2LessonCache({
        cacheKey: ks2LessonCacheKey(topicId, target, tier, kind, focusSkill),
        topicId,
        subject,
        topicName: topic,
        target,
        tier,
        kind,
        lesson: lesson as CachedKS2Lesson,
      });
    }

    return NextResponse.json({
      lesson: plainLesson(lesson as unknown as Record<string, unknown>, callerRole),
      cached: false,
      isStaff: callerIsStaff,
      // Retained for the client cache contract (LessonPanel skips storing when
      // false). Nothing sets it false now that non-blocking issues are cached.
      cacheable: true,
      qualityWarnings,
    });
  } catch (err) {
    console.error("ks2-lesson error:", err);
    // Tags only — no request body (topic/skill text is fine, but a pupil's
    // in-progress answer could be present elsewhere in the payload shape,
    // and this route is reused for several kinds of requests).
    Sentry.captureException(err, { tags: { route: "api/ks2-lesson" } });
    return NextResponse.json({ error: "Failed to generate lesson" }, { status: 500 });
  }
}

/** Every AI call made for this request is logged against "ks2-lesson" (lib/ai-call-log.ts). */
export function POST(req: NextRequest) {
  return withUsage({ feature: "ks2-lesson" }, () => handlePOST(req));
}

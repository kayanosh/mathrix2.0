/**
 * A full "teach me a topic" lesson: from the cache when a good one is saved,
 * otherwise written, checked against the lesson contract and the GCSE quality
 * rules, retried once with the problems listed, and saved when it passes.
 *
 * Used by the chat ("Teach me"). Moved here unchanged from app/api/chat/route.ts.
 */
import { LUNA_MODEL, SOL_MODEL, askOpenAI } from "@/lib/ai-models";
import { questionDifficulty } from "@/lib/question-difficulty";
import { getTeacherRequiredVisuals, buildLessonPrompt } from "@/lib/prompts/teacher";
import { validateLessonContract, buildLessonRetryMessage } from "@/lib/lesson-contract";
import { normalizeLessonForDisplay, validateGcseLessonQuality } from "@/lib/gcse-lesson-quality";
import { hashLessonKey, lookupLessonCache, writeLessonCache } from "@/lib/lesson-cache";
import { alevelLessonVersion, isALevel } from "@/lib/alevel/tutor";
import { planVersionFor } from "@/lib/topic-plans";
import { validateResponse } from "@/lib/validate";
import type { WhiteboardResponse } from "@/types/whiteboard";

export interface BuiltLesson {
  /** The lesson, or a card saying it could not be built. */
  lesson: WhiteboardResponse;
  /** Whether the lesson passed its checks (false: `lesson` is the failure card). */
  ok: boolean;
  /** Whether it came from the cache. */
  cached: boolean;
  warnings: string[];
}

const EMPTY: WhiteboardResponse = { intro: "", blocks: [], conclusion: "" };

/** The card shown in place of a lesson that did not pass its checks. */
export const FAILED_LESSON: WhiteboardResponse = {
  generationFailed: true,
  // Pupil-facing copy. The conclusion is not shown for a failed generation, so
  // the text block carries the whole message, including what to do next.
  intro: "Sorry — I could not put this lesson together properly.",
  blocks: [
    {
      type: "text",
      heading: "Let us try that again",
      content:
        "I check every lesson before teaching it, and this one did not pass, so I have not shown it — I would rather give you nothing than teach you something wrong. Ask for the same topic again and I will build it from scratch.",
    },
  ],
  conclusion: "",
};

/**
 * An A-level lesson's saved copy has a key of its own, without the GCSE tier
 * and plan: lessons saved before that were written at GCSE level.
 */
const lessonKey = (topic: string, level: string, tier?: string) =>
  isALevel(level) ? hashLessonKey(topic, level, null, alevelLessonVersion(topic)) : hashLessonKey(topic, level, tier, planVersionFor(topic));

/** The drawings a lesson must have. They are chosen by GCSE topic name, so an A-level lesson, whose brief says what to teach, chooses its own. */
const visualsFor = (topic: string, level: string) => (isALevel(level) ? { blocks: [], hint: "" } : getTeacherRequiredVisuals(topic));

/** A saved lesson for the topic that still passes every check, or null. */
export async function savedTopicLesson(topic: string, level = "GCSE", tier?: string): Promise<WhiteboardResponse | null> {
  const visuals = visualsFor(topic, level);
  const cachedLesson = await lookupLessonCache(lessonKey(topic, level, tier));
  if (!cachedLesson) return null;
  const cachedValidation = validateResponse(JSON.stringify(cachedLesson.response_json), visuals.blocks, {
    requireAlgebraArrows: false,
  });
  const cachedData = cachedValidation.data ? normalizeLessonForDisplay(cachedValidation.data) : null;
  if (!cachedValidation.ok || !cachedData) return null;
  if (!validateLessonContract(cachedData).teachable) return null;
  if (!validateGcseLessonQuality(cachedData, topic).ok) return null;
  return cachedData;
}

export async function buildTopicLesson(options: {
  topic: string;
  level?: string;
  tier?: string;
  /** Added to the system prompt when the request looked like an injection attempt. */
  guard?: string;
}): Promise<BuiltLesson> {
  const { topic: lessonTopic, tier, guard = "" } = options;
  const level = options.level || "GCSE";
  const lessonHash = lessonKey(lessonTopic, level, tier);

  // Topic-aware visual requirements are part of validation, including cache hits.
  const visuals = visualsFor(lessonTopic, level);

  // ── Cache lookup: replay a previously generated lesson ──────────────
  const cachedLesson = await lookupLessonCache(lessonHash);
  if (cachedLesson) {
    const cachedValidation = validateResponse(JSON.stringify(cachedLesson.response_json), visuals.blocks, {
      requireAlgebraArrows: false,
    });
    const cachedData = cachedValidation.data ? normalizeLessonForDisplay(cachedValidation.data) : null;
    const cachedContract = cachedData ? validateLessonContract(cachedData) : null;
    const cachedQuality = cachedData ? validateGcseLessonQuality(cachedData, lessonTopic) : null;
    if (cachedValidation.ok && cachedData && cachedContract?.teachable && cachedQuality?.ok) {
      console.log(`[LessonMode] Valid cache HIT for "${lessonTopic}"`);
      return { lesson: cachedData, ok: true, cached: true, warnings: cachedValidation.errors || [] };
    }
    console.warn(`[LessonMode] Ignoring stale or invalid cache entry for "${lessonTopic}"`);
  }

  const lessonSystemPrompt = buildLessonPrompt(lessonTopic, level, tier, visuals) + guard;
  const lessonUserMsg = `Teach me a full lesson on: "${lessonTopic}". Follow the lesson contract exactly.`;

  // Luna writes the lesson, Sol for a hard topic (lib/question-difficulty.ts).
  // A lesson that fails its checks is rewritten by Sol.
  const firstModel = questionDifficulty({ question: lessonTopic, level }).hard ? SOL_MODEL : LUNA_MODEL;
  async function runLesson(sys: string, convo: { role: "user" | "assistant"; content: string }[], model: string) {
    const reply = await askOpenAI({ model, system: sys, messages: convo, json: true, maxTokens: 16000 });
    return reply.content;
  }

  let lessonRaw = await runLesson(lessonSystemPrompt, [{ role: "user", content: lessonUserMsg }], firstModel);
  let lessonResult = validateResponse(lessonRaw, visuals.blocks, { requireAlgebraArrows: false });
  let lessonData = lessonResult.data ? normalizeLessonForDisplay(lessonResult.data) : null;
  let contract = validateLessonContract(lessonData ?? EMPTY);
  let quality = validateGcseLessonQuality(lessonData ?? EMPTY, lessonTopic);

  const initialIssues = [...(lessonResult.errors || []), ...contract.errors, ...quality.errors];
  const needsRetry = !lessonResult.ok || !lessonData || !contract.ok || !quality.ok;

  // Retry malformed JSON, schema failures, missing stages and inaccurate diagrams.
  if (needsRetry) {
    console.log(`[LessonMode] Retrying lesson — ${initialIssues.join(" | ")}`);
    try {
      const contractRetry = buildLessonRetryMessage(contract.missing);
      const qualityRetry = initialIssues.length
        ? `\n\nFix every validation problem below:\n${initialIssues.map((issue) => `• ${issue}`).join("\n")}`
        : "";
      const retryRaw = await runLesson(lessonSystemPrompt, [
        { role: "user", content: lessonUserMsg },
        { role: "assistant", content: lessonRaw },
        { role: "user", content: `${contractRetry}${qualityRetry}\n\nReturn the full corrected lesson as JSON only.` },
      ], SOL_MODEL);
      const retryResult = validateResponse(retryRaw, visuals.blocks, { requireAlgebraArrows: false });
      if (retryResult.data) {
        const retryData = normalizeLessonForDisplay(retryResult.data);
        const retryContract = validateLessonContract(retryData);
        const retryQuality = validateGcseLessonQuality(retryData, lessonTopic);
        if (retryResult.ok && retryContract.teachable && retryQuality.ok) {
          lessonRaw = retryRaw;
          lessonResult = retryResult;
          lessonData = retryData;
          contract = retryContract;
          quality = retryQuality;
        }
      }
    } catch {
      // The safe failure card below handles an unavailable retry.
    }
  }

  // Show the lesson when it is TEACHABLE, not only when it is perfect. The full
  // contract is still demanded of the model and still retried above, but a
  // lesson whose only flaw is an untagged "vocabulary" heading is still shown;
  // any missing supporting section is reported through the warnings instead.
  const lessonIsSafe = !!lessonData && lessonResult.ok && contract.teachable && quality.ok;

  const warnings = [
    ...(lessonResult.errors || []),
    ...(contract.missing.length > 0 ? [`Lesson missing sections: ${contract.missing.join(", ")}`] : []),
    ...(contract.missingCore.length > 0 ? [`Lesson missing core teaching sections: ${contract.missingCore.join(", ")}`] : []),
    ...contract.errors,
    ...contract.warnings,
    ...quality.errors,
  ];

  // ── Persist the lesson — only cache complete, structurally-valid lessons ──
  if (lessonIsSafe && lessonData) {
    await writeLessonCache({
      lessonHash,
      topic: lessonTopic,
      level,
      tier: isALevel(level) ? null : tier || null,
      responseJson: lessonData,
      contractJson: contract,
    }).catch((err) => {
      console.warn("[LessonCache] Write failed:", (err as Error).message);
    });
  }

  return {
    lesson: lessonIsSafe && lessonData ? lessonData : FAILED_LESSON,
    ok: lessonIsSafe,
    cached: false,
    warnings,
  };
}

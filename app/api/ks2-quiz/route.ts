import { getOpenAI } from "@/lib/openai";
import { LUNA_MODEL } from "@/lib/ai-models";
import { NextRequest, NextResponse } from "next/server";
import { englishQuizExtra } from "@/lib/ks2-english";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import { withOpenAIModelFallback } from "@/lib/openai-retry";
import { MARKED_QUIZ_RULES } from "@/lib/ks2-quiz-marking";
import { newQuiz, questionsForPupil, sealQuiz } from "@/lib/ks2-quiz-session";
import { createClient } from "@/lib/supabase/server";
import { withUsage } from "@/lib/usage-context";
import { ks2Refusal } from "@/lib/schools";

const QUIZ_MODEL = process.env.OPENAI_KS2_QUIZ_MODEL || LUNA_MODEL;
const QUIZ_FALLBACK_MODEL =
  process.env.OPENAI_KS2_QUIZ_FALLBACK_MODEL || "gpt-5.4-mini";

interface QuizQuestion {
  question: string;
  answer: string;
  /** Other ways of writing the right answer. Only asked for in a marked quiz. */
  accept?: string[];
}

/**
 * POST /api/ks2-quiz
 * Body: { subject, topic, subtopics?, target, tier, count?, marked?, session? }
 * Returns: { questions: { question, answer, accept? }[] }
 *      or, with `session`: { session: true, token, questions: { question }[] }
 *
 * \`session\` is sent by the mastery quiz. The answers are then kept out of the
 * reply altogether and each one is marked by /api/ks2-quiz/answer.
 *
 * \`marked\` is sent by the mastery quiz for maths, where the pupil types an
 * answer and the page marks it: every question then has one short answer.
 *
 * Used by the KS2 mastery quiz. Questions come back with a model answer / mark
 * scheme so the pupil can self-mark (works for all subjects, including English
 * and Arabic where free-text auto-grading is unreliable).
 */
async function handlePOST(req: NextRequest) {
  try {
    // KS2 is for KS2 schools on Mathrix.
    const refused = await ks2Refusal();
    if (refused) return refused;
    if (!allowRequest(`ks2-quiz:${requestClientKey(req.headers)}`, 180, 600_000)) {
      return NextResponse.json({ error: "Too many quiz requests" }, { status: 429 });
    }
    const body = await req.json().catch(() => ({}));
    const subject: string = String(body.subject || "Mathematics").slice(0, 80);
    const topic: string = String(body.topic || "general").slice(0, 160);
    const subtopics: string[] = Array.isArray(body.subtopics)
      ? body.subtopics.slice(0, 20).map((value: unknown) => String(value).slice(0, 160))
      : [];
    const target: string = body.target || "curriculum";
    const tier: string = body.tier || "secure";
    const count: number = Math.min(Math.max(Number(body.count) || 4, 1), 8);
    const marked = body.marked === true;
    // A mastery quiz: the answers are sealed and marked here, never sent.
    const session = body.session === true;

    const targetPhrase =
      target === "eleven_plus"
        ? "11+ entrance-exam"
        : target === "sats"
          ? "KS2 SATs"
          : "KS2 curriculum";

    const tierPhrase =
      tier === "developing"
        ? "Working Towards (easier, friendly numbers, single-step)"
        : tier === "greater_depth"
          ? "Greater Depth (challenging, multi-step reasoning, the highest standard)"
          : "Expected Standard (typical year-group difficulty)";

    const subtopicLine = subtopics.length
      ? `Focus on these objectives: ${subtopics.join("; ")}.`
      : "";

    const systemPrompt = `You are a UK primary school teacher writing a short ${targetPhrase} quiz for a Year 5/6 pupil.
Subject: ${subject}. Topic: "${topic}". ${subtopicLine}
Difficulty: ${tierPhrase}.
Write exactly ${count} questions appropriate for a 9-11 year old, in clear, child-friendly language.
${
  marked
    ? `${MARKED_QUIZ_RULES}
Return ONLY valid JSON: {"questions":[{"question":"...","answer":"...","accept":["..."]}]}. No markdown, no extra text.`
    : `For each question provide a concise correct answer or mark scheme (for writing tasks, give 2-3 key success criteria).
Return ONLY valid JSON: {"questions":[{"question":"...","answer":"..."}]}. No markdown, no extra text.`
}
${englishQuizExtra(subject, topic, subtopics)}`;

    const completion = await withOpenAIModelFallback(
      QUIZ_MODEL,
      QUIZ_FALLBACK_MODEL,
      (model) => getOpenAI().chat.completions.create({
        model,
        reasoning_effort: "none",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Create the ${count}-question quiz now.` },
        ],
        max_completion_tokens: 900,
        temperature: 0.8,
      }),
    );

    const raw = completion.choices[0]?.message?.content || "{}";
    let questions: QuizQuestion[] = [];
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.questions)) {
        questions = parsed.questions
          .filter((q: unknown): q is QuizQuestion =>
            !!q && typeof (q as QuizQuestion).question === "string"
          )
          .map((q: QuizQuestion) => {
            const accept = Array.isArray(q.accept)
              ? q.accept.map((a) => String(a ?? "").trim().slice(0, 80)).filter(Boolean).slice(0, 6)
              : [];
            return { question: q.question, answer: String(q.answer ?? ""), ...(accept.length ? { accept } : {}) };
          });
      }
    } catch {
      /* fall through to empty */
    }

    if (questions.length === 0) {
      return NextResponse.json({ error: "Could not generate quiz" }, { status: 502 });
    }

    if (session) {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const state = newQuiz({
        uid: user?.id ?? null,
        topicName: topic,
        skill: subtopics[0] || "Mastery quiz",
        subject,
        target,
        tier,
        autoMark: marked,
        questions: questions.filter((q) => q.answer.trim() !== ""),
      });
      if (state.questions.length === 0) return NextResponse.json({ error: "Could not generate quiz" }, { status: 502 });
      return NextResponse.json(
        { session: true, token: sealQuiz(state), questions: questionsForPupil(state) },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    return NextResponse.json({ questions });
  } catch (err) {
    console.error("ks2-quiz error:", err);
    return NextResponse.json({ error: "Failed to generate quiz" }, { status: 500 });
  }
}

/** Every AI call made for this request is logged against "ks2-quiz" (lib/ai-call-log.ts). */
export function POST(req: NextRequest) {
  return withUsage({ feature: "ks2-quiz" }, () => handlePOST(req));
}

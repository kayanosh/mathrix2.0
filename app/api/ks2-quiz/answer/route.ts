import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import { ks2SkillKey } from "@/lib/ks2";
import { answerQuiz, openQuiz, quizOutcome, sealQuiz, selfMarkQuiz } from "@/lib/ks2-quiz-session";
import { ks2Refusal } from "@/lib/schools";

/**
 * POST /api/ks2-quiz/answer
 * Body: { token, index, response }            the pupil's answer to the next question
 *       { token, index, selfMark: boolean }   their verdict on one the server could not judge
 * Returns: { token, judged, correct, answer, done, score, total, passed, starSaved }
 *
 * Marks one answer of a mastery quiz and, when the last one is in, says how
 * the pupil did. If they passed and are signed in, the star is written here.
 * See lib/ks2-quiz-session.ts.
 */
export async function POST(req: NextRequest) {
  // KS2 is for KS2 schools on Mathrix.
  const refused = await ks2Refusal();
  if (refused) return refused;
  if (!allowRequest(`ks2-quiz-answer:${requestClientKey(req.headers)}`, 400, 600_000)) {
    return NextResponse.json({ error: "Slow down a little, then try again." }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const state = openQuiz(body.token);
  if (!state) return NextResponse.json({ error: "This quiz has run out. Start it again.", expired: true }, { status: 410 });

  const index = Number.isInteger(body.index) ? Number(body.index) : -1;
  const step = typeof body.selfMark === "boolean" ? selfMarkQuiz(state, index, body.selfMark) : answerQuiz(state, index, String(body.response ?? ""));
  if (!step.ok) {
    const message = step.reason === "empty" ? "Type an answer first." : "That question has already been answered.";
    return NextResponse.json({ error: message, reason: step.reason }, { status: 409 });
  }

  const outcome = quizOutcome(step.state);
  let starSaved = false;
  if (outcome.done) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    // The quiz belongs to whoever started it. Someone else's envelope earns nothing.
    if (user && (!step.state.uid || step.state.uid === user.id)) {
      const skillKey = ks2SkillKey(step.state.topicName, step.state.skill);
      if (outcome.passed) {
        const { error } = await supabaseAdmin.rpc("record_skill_attempt", {
          p_user_id: user.id,
          p_skill_key: skillKey,
          p_correct_delta: 0,
          p_section: step.state.target,
          p_subject: step.state.subject,
          p_year: null,
          p_target: step.state.target,
          p_tier: step.state.tier,
          p_mastered: true,
        });
        if (error) console.error("ks2-quiz: could not save the star:", error.message);
        starSaved = !error;
      }
      // The mark itself, for the teacher's report. The table is optional
      // (scripts/sql/ks2-school.sql); without it the star is still saved.
      await supabaseAdmin
        .from("ks2_quiz_results")
        .insert({
          user_id: user.id,
          skill_key: skillKey,
          topic_name: step.state.topicName,
          skill: step.state.skill,
          subject: step.state.subject,
          target: step.state.target,
          tier: step.state.tier,
          score: outcome.score,
          total: outcome.total,
          passed: outcome.passed,
        })
        .then(
          () => undefined,
          () => undefined,
        );
    }
  }

  return NextResponse.json(
    { token: outcome.done ? null : sealQuiz(step.state), judged: step.judged, correct: step.correct, answer: step.answer, ...outcome, starSaved },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

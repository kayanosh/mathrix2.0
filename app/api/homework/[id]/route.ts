import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowRequest } from "@/lib/rate-limit";
import { forPupil, markAttempt, type MarkedAnswer } from "@/lib/homework/marking";
import {
  attemptsFor,
  classOwnedBy,
  classVisibleTo,
  classesOfPupil,
  getCaller,
  homeworkById,
  notFound,
  pupilsOfClass,
  starsOf,
  unauthorised,
} from "@/lib/homework/store";
import { asLearn, learnResults, learnRow } from "@/lib/homework/learn";
import { homeworkResults } from "@/lib/homework/summary";

const noStore = { headers: { "Cache-Control": "private, no-store" } };
/** Goes at a homework are for learning from, but not without end. */
const MAX_ATTEMPTS = 10;

/** The homework, if this pupil's class was set it and they were among those it was set for. */
async function homeworkForPupil(id: string, pupilId: string) {
  const homework = await homeworkById(id);
  if (!homework) return null;
  if (!(await classesOfPupil(pupilId)).includes(homework.classId)) return null;
  if (homework.pupilIds && !homework.pupilIds.includes(pupilId)) return null;
  return homework;
}

/**
 * GET /api/homework/[id]
 *   a teacher   the results: every pupil against every question
 *   a pupil     the questions, without the answers, and how they have done so far
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const caller = await getCaller();
  if (!caller) return unauthorised();
  const { id } = await params;

  if (caller.isStaff) {
    const homework = await homeworkById(id);
    // Its teacher, or the school's super admin (to look at only).
    const cls = homework ? await classVisibleTo(caller, homework.classId) : null;
    if (!homework || !cls) return notFound("Homework not found");
    const pupils = await pupilsOfClass(cls.id);
    const about = {
      id: homework.id,
      kind: homework.kind,
      title: homework.title,
      topicId: homework.topicId,
      topicName: homework.topicName,
      subject: homework.subject,
      tier: homework.tier,
      skills: homework.skills,
      dueDate: homework.dueDate,
      createdAt: homework.createdAt,
      wholeClass: !homework.pupilIds,
    };
    if (homework.kind === "learn") {
      // A skill to learn: who has the star, and for which of its skills.
      const stars = await starsOf(pupils.map((p) => p.id));
      return NextResponse.json({ homework: about, class: { id: cls.id, name: cls.name, canEdit: cls.canEdit }, learn: learnResults(asLearn(homework), pupils, stars) }, noStore);
    }
    const attempts = await attemptsFor([homework.id]);
    return NextResponse.json({ homework: about, class: { id: cls.id, name: cls.name, canEdit: cls.canEdit }, results: homeworkResults(homework, pupils, attempts) }, noStore);
  }

  const homework = await homeworkForPupil(id, caller.id);
  if (!homework) return notFound("Homework not found");
  if (homework.kind === "learn") {
    const row = learnRow(asLearn(homework), { id: caller.id, name: "" }, await starsOf([caller.id]));
    return NextResponse.json(
      {
        homework: { id: homework.id, kind: "learn", title: homework.title, topicId: homework.topicId, topicName: homework.topicName, tier: homework.tier, dueDate: homework.dueDate },
        learn: { done: row.status !== "not_started", starred: row.starred, total: row.total, skills: row.skills.map((s) => ({ skill: s.skill, starred: !!s.starredAt })) },
      },
      noStore,
    );
  }
  const mine = (await attemptsFor([homework.id], caller.id)).sort((a, b) => a.attemptNo - b.attemptNo);
  const best = mine.reduce<(typeof mine)[number] | null>((top, a) => (!top || a.score > top.score ? a : top), null);
  // Once it has been handed in the answers are no secret from this pupil, so
  // they can look back over their last go: what they wrote and what was right.
  const last = mine[mine.length - 1];
  const given = new Map((last?.answers ?? []).map((a) => [a.id, a]));
  const review = last
    ? {
        attemptNo: last.attemptNo,
        score: last.score,
        total: last.total,
        submittedAt: last.submittedAt,
        results: homework.questions.map((q) => ({
          id: q.id,
          question: q.question,
          response: given.get(q.id)?.response ?? "",
          correct: given.get(q.id)?.correct ?? false,
          answer: q.answer,
        })),
      }
    : null;
  return NextResponse.json(
    {
      homework: { id: homework.id, kind: "questions", title: homework.title, topicName: homework.topicName, dueDate: homework.dueDate },
      questions: forPupil(homework.questions),
      attempts: mine.length,
      best: best ? { score: best.score, total: best.total } : null,
      first: mine[0] ? { score: mine[0].score, total: mine[0].total } : null,
      review,
      canTryAgain: mine.length < MAX_ATTEMPTS,
    },
    noStore,
  );
}

/**
 * POST /api/homework/[id]
 *   a pupil     { answers: [{ id, response }] }   hands in, and is told what was right
 *   a teacher   { action: "override", attemptId, questionId, correct }   changes one mark
 *               { action: "dueDate", dueDate }                           changes or clears the date
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const caller = await getCaller();
  if (!caller) return unauthorised();
  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  if (caller.isStaff) {
    const homework = await homeworkById(id);
    const cls = homework ? await classOwnedBy(caller.id, homework.classId) : null;
    if (!homework || !cls) return notFound("Homework not found");

    if (body.action === "dueDate") {
      // Give the class longer, or take the date off.
      const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.dueDate || "")) ? String(body.dueDate) : null;
      const { error } = await supabaseAdmin.from("assignments").update({ due_date: dueDate }).eq("id", homework.id).eq("teacher_id", caller.id);
      if (error) return NextResponse.json({ error: "Could not change the date." }, { status: 500 });
      return NextResponse.json({ ok: true, dueDate });
    }
    if (body.action !== "override") return NextResponse.json({ error: "Unknown action" }, { status: 400 });

    const { data: attempt } = await supabaseAdmin
      .from("homework_attempts")
      .select("id, assignment_id, answers")
      .eq("id", String(body.attemptId || ""))
      .maybeSingle();
    if (!attempt || attempt.assignment_id !== homework.id) return notFound("Attempt not found");

    // The marker cannot always tell. A teacher's mark stands over it.
    const answers = (Array.isArray(attempt.answers) ? attempt.answers : []) as MarkedAnswer[];
    const next = answers.map((a) =>
      a.id === String(body.questionId) ? { ...a, correct: body.correct === true, overridden: true } : a,
    );
    const { error } = await supabaseAdmin
      .from("homework_attempts")
      .update({ answers: next, score: next.filter((a) => a.correct).length })
      .eq("id", attempt.id);
    if (error) return NextResponse.json({ error: "Could not change the mark." }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (!allowRequest(`homework-submit:${caller.id}`, 30, 600_000)) {
    return NextResponse.json({ error: "Slow down a little, then try again." }, { status: 429 });
  }
  const homework = await homeworkForPupil(id, caller.id);
  if (!homework) return notFound("Homework not found");
  if (homework.kind === "learn") return NextResponse.json({ error: "This homework is a skill to learn. Earn its star to finish it." }, { status: 400 });
  if (homework.questions.length === 0) return NextResponse.json({ error: "This homework has no questions." }, { status: 400 });

  const earlier = await attemptsFor([homework.id], caller.id);
  if (earlier.length >= MAX_ATTEMPTS) {
    return NextResponse.json({ error: "You have had all your goes at this one." }, { status: 400 });
  }

  // Anything that is not a set of answers is turned away, not kept as a go
  // with every question blank. The test run found one made that way.
  if (!Array.isArray(body.answers)) {
    return NextResponse.json({ error: "Could not hand in your homework. Try again." }, { status: 400 });
  }
  const responses = body.answers.map((a: { id?: unknown; response?: unknown }) => ({
    id: String(a?.id ?? ""),
    response: String(a?.response ?? ""),
  }));
  // Marked here, against answers the pupil's browser has never been sent.
  const marked = markAttempt(homework.questions, responses);

  const { error } = await supabaseAdmin.from("homework_attempts").insert({
    assignment_id: homework.id,
    pupil_id: caller.id,
    attempt_no: earlier.reduce((top, a) => Math.max(top, a.attemptNo), 0) + 1,
    answers: marked.answers,
    score: marked.score,
    total: marked.total,
  });
  if (error) {
    console.error("homework submit error:", error.message);
    return NextResponse.json({ error: "Could not hand in your homework. Try again." }, { status: 500 });
  }

  // Now that it is handed in, the answers can be shown.
  const answerOf = new Map(homework.questions.map((q) => [q.id, q.answer]));
  return NextResponse.json(
    {
      score: marked.score,
      total: marked.total,
      results: marked.answers.map((a) => ({ id: a.id, response: a.response, correct: a.correct, answer: answerOf.get(a.id) ?? "" })),
      canTryAgain: earlier.length + 1 < MAX_ATTEMPTS,
    },
    noStore,
  );
}

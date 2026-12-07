import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowRequest } from "@/lib/rate-limit";
import { resolveHomeworkTopic } from "@/lib/homework/topics";
import { tellPupilsAboutHomework } from "@/lib/homework/alerts";
import { membershipOf, STAGE_NAMES, stageOfClass } from "@/lib/schools";

/** Homework on a class follows its school's stage. Null when it fits (or the class is in no school). */
async function stageMismatch(classId: string, stage: "ks2" | "gcse"): Promise<NextResponse | null> {
  const classStage = await stageOfClass(classId);
  if (!classStage || classStage === stage) return null;
  return NextResponse.json({ error: `This class is in a ${STAGE_NAMES[classStage]} school: choose a ${STAGE_NAMES[classStage]} topic.` }, { status: 400 });
}
import { draftHomework } from "@/lib/homework/generate";
import { cleanQuestions } from "@/lib/homework/marking";
import {
  attemptsFor,
  classEditableBy,
  classVisibleTo,
  classesOfPupil,
  forbidden,
  getCaller,
  homeworkForClasses,
  isSetupMissing,
  notFound,
  pupilsOfClass,
  setupNeeded,
  starsOf,
  unauthorised,
  type StoredHomework,
} from "@/lib/homework/store";
import { homeworkResults, pupilHomeworkList, type Attempt, type Pupil } from "@/lib/homework/summary";
import { asLearn, learnResults, learnRow, type Stars } from "@/lib/homework/learn";
import { withUsage } from "@/lib/usage-context";

const noStore = { headers: { "Cache-Control": "private, no-store" } };

/**
 * GET /api/homework
 *   a teacher, ?classId=   the homework set for that class, with how many have handed in
 *   a pupil                their own homework: what is still to do, and their scores
 */
export async function GET(req: NextRequest) {
  const caller = await getCaller();
  if (!caller) return unauthorised();

  if (caller.isStaff) {
    const cls = await classVisibleTo(caller, req.nextUrl.searchParams.get("classId") || "");
    if (!cls) return notFound("Class not found");
    const { homework, error } = await homeworkForClasses([cls.id]);
    if (isSetupMissing(error)) return setupNeeded();
    const pupils = await pupilsOfClass(cls.id);
    const attempts = await attemptsFor(homework.map((h) => h.id));
    const stars = homework.some((h) => h.kind === "learn") ? await starsOf(pupils.map((p) => p.id)) : {};
    return NextResponse.json({ homework: homework.map((hw) => homeworkLine(hw, pupils, attempts, stars)) }, noStore);
  }

  const classIds = await classesOfPupil(caller.id);
  const { homework, error } = await homeworkForClasses(classIds);
  if (isSetupMissing(error)) return NextResponse.json({ homework: [] }, noStore);
  const attempts = await attemptsFor(homework.map((h) => h.id), caller.id);
  const marked = homework.filter((h) => h.kind !== "learn");
  const toLearn = homework.filter((h) => h.kind === "learn" && (!h.pupilIds || h.pupilIds.includes(caller.id)));
  const stars = toLearn.length ? await starsOf([caller.id]) : {};
  const me = { id: caller.id, name: "" };
  const stage = new Map(homework.map((h) => [h.id, h.stage]));
  return NextResponse.json(
    {
      // The questions and their answers stay on the server.
      homework: [
        ...pupilHomeworkList(
          caller.id,
          marked.map(({ questions, ...hw }) => ({ ...hw, questionCount: questions.length })),
          attempts,
        ).map((item) => ({ ...item, kind: "questions" as const, stage: stage.get(item.id) ?? "ks2" })),
        // A skill to learn: done when the star is earned, and it opens the lesson.
        ...toLearn.map((hw) => {
          const row = learnRow(asLearn(hw), me, stars);
          return {
            id: hw.id,
            kind: "learn" as const,
            stage: hw.stage,
            title: hw.title,
            topicName: hw.topicName,
            topicId: hw.topicId,
            tier: hw.tier,
            skills: row.skills.map((s) => ({ skill: s.skill, starred: !!s.starredAt })),
            dueDate: hw.dueDate,
            questionCount: 0,
            done: row.status !== "not_started",
            best: null,
            starred: row.starred,
            total: row.total,
          };
        }),
      ].sort((a, b) => Number(a.done) - Number(b.done) || (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999")),
    },
    noStore,
  );
}

/** One line of a teacher's list of homework: what it is and how many have done it. */
function homeworkLine(hw: StoredHomework, pupils: Pupil[], attempts: Attempt[], stars: Stars) {
  const common = { id: hw.id, kind: hw.kind, title: hw.title, topicName: hw.topicName, topicId: hw.topicId, dueDate: hw.dueDate, createdAt: hw.createdAt };
  if (hw.kind === "learn") {
    const results = learnResults(asLearn(hw), pupils, stars);
    return { ...common, skills: hw.skills, questionCount: 0, setFor: results.setFor, handedIn: results.done, average: null };
  }
  const results = homeworkResults(hw, pupils, attempts);
  return { ...common, questionCount: hw.questions.length, setFor: results.setFor, handedIn: results.handedIn, average: results.average };
}

/**
 * POST /api/homework   (teachers)
 *   { action: "draft", topicId, skills, tier, count }          writes questions to look over
 *   { action: "set", classId, topicId, title, skills, tier, dueDate, pupilIds, questions }
 *   { action: "setLearn", classId, topicId, title, skills, tier, dueDate, pupilIds }   a skill to earn the star for
 *   { action: "delete", id }
 */
async function handlePOST(req: NextRequest) {
  const caller = await getCaller();
  if (!caller) return unauthorised();
  if (!caller.isStaff) return forbidden();

  const body = await req.json().catch(() => ({}));

  if (body.action === "delete") {
    // The questions and every attempt go with it.
    // Its class's teacher, or the site's admins.
    const { data: row } = await supabaseAdmin.from("assignments").select("id, class_id").eq("id", String(body.id || "")).maybeSingle();
    const owner = row ? await classEditableBy(caller, row.class_id as string) : null;
    if (!row || !owner) return notFound("Homework not found");
    const { error } = await supabaseAdmin.from("assignments").delete().eq("id", row.id).eq("class_id", owner.id);
    if (error) return NextResponse.json({ error: "Could not delete it." }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  const topic = resolveHomeworkTopic(String(body.topicId || ""), body.tier);
  if (!topic) return NextResponse.json({ error: "Choose a topic." }, { status: 400 });
  // A teacher sets homework on their school's stage: KS2 or GCSE. The site's
  // own admins, who belong to no school, may set either.
  const membership = await membershipOf(caller.id);
  if (!membership && caller.role !== "admin") {
    return NextResponse.json({ error: "Your account needs to belong to a school to set homework." }, { status: 403 });
  }
  if (membership && membership.school.stage !== topic.stage) {
    return NextResponse.json({ error: `${membership.school.name} is a ${STAGE_NAMES[membership.school.stage]} school: choose a ${STAGE_NAMES[membership.school.stage]} topic.` }, { status: 400 });
  }
  const chosen: string[] = Array.isArray(body.skills)
    ? body.skills.map((s: unknown) => String(s)).filter((s: string) => topic.skills.includes(s))
    : [];
  const skills = chosen.length ? chosen : topic.skills;
  const { tier, subject } = topic;

  if (body.action === "draft") {
    // Each draft is two paid calls. Twenty an hour is more than a teacher needs.
    if (!allowRequest(`homework-draft:${caller.id}`, 20, 3_600_000)) {
      return NextResponse.json({ error: "That is a lot of homework for one hour. Try again later." }, { status: 429 });
    }
    const count = Math.min(Math.max(Number(body.count) || 8, 3), 12);
    try {
      const questions = await draftHomework({
        subject,
        topic: topic.name,
        year: topic.year,
        skills,
        tier,
        count,
        stage: topic.stage,
        board: topic.board,
      });
      return NextResponse.json({ questions }, noStore);
    } catch (err) {
      console.error("homework draft error:", (err as Error).message);
      return NextResponse.json({ error: "Could not write the questions. Try again." }, { status: 502 });
    }
  }

  if (body.action === "setLearn") {
    // A skill to learn: no questions. It is done when the pupil has the star
    // for every skill named, which the mastery quiz gives.
    const cls = await classEditableBy(caller, String(body.classId || ""));
    if (!cls) return notFound("Class not found");
    const wrongStage = await stageMismatch(cls.id, topic.stage);
    if (wrongStage) return wrongStage;
    // Stars are earned in the KS2 mastery quizzes, so only KS2 skills can be set to learn.
    if (topic.stage !== "ks2") return NextResponse.json({ error: "Skills to learn are for KS2 topics. Set questions instead." }, { status: 400 });
    if (chosen.length === 0) return NextResponse.json({ error: "Choose at least one skill to learn." }, { status: 400 });
    if (chosen.length > 4) return NextResponse.json({ error: "Set up to four skills at a time." }, { status: 400 });

    const classPupils = new Set((await pupilsOfClass(cls.id)).map((p) => p.id));
    const pupilIds: string[] = Array.isArray(body.pupilIds)
      ? body.pupilIds.map((id: unknown) => String(id)).filter((id: string) => classPupils.has(id))
      : [];
    const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.dueDate || "")) ? String(body.dueDate) : null;
    const fallbackTitle = chosen.length === 1 ? `Learn: ${chosen[0]}` : `Learn: ${topic.name}`;
    const { data: row, error } = await supabaseAdmin
      .from("assignments")
      .insert({
        // The class's teacher owns it, even when the site's admin sets it.
        teacher_id: cls.teacher_id,
        class_id: cls.id,
        kind: "learn",
        title: String(body.title || "").trim().slice(0, 120) || fallbackTitle.slice(0, 120),
        topic_id: topic.id,
        topic_name: topic.name,
        subject,
        target: topic.target,
        tier,
        skills: chosen,
        pupil_ids: pupilIds.length > 0 && pupilIds.length < classPupils.size ? pupilIds : null,
        due_date: dueDate,
      })
      .select("id")
      .single();
    if (isSetupMissing(error)) return setupNeeded();
    if (error || !row) {
      console.error("homework setLearn error:", error?.message);
      return NextResponse.json({ error: "Could not set the homework." }, { status: 500 });
    }
    const told = await tellPupilsAboutHomework({
      homeworkId: row.id as string,
      title: String(body.title || "").trim().slice(0, 120) || fallbackTitle.slice(0, 120),
      className: cls.name,
      dueDate,
      pupilIds: pupilIds.length > 0 && pupilIds.length < classPupils.size ? pupilIds : [...classPupils],
      origin: req.nextUrl.origin,
    });
    return NextResponse.json({ id: row.id, told });
  }

  if (body.action === "set") {
    const cls = await classEditableBy(caller, String(body.classId || ""));
    if (!cls) return notFound("Class not found");
    const wrongStage = await stageMismatch(cls.id, topic.stage);
    if (wrongStage) return wrongStage;
    const questions = cleanQuestions(body.questions, 20);
    if (questions.length === 0) return NextResponse.json({ error: "The homework has no questions." }, { status: 400 });

    const classPupils = new Set((await pupilsOfClass(cls.id)).map((p) => p.id));
    const pupilIds: string[] = Array.isArray(body.pupilIds)
      ? body.pupilIds.map((id: unknown) => String(id)).filter((id: string) => classPupils.has(id))
      : [];
    const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.dueDate || "")) ? String(body.dueDate) : null;

    const { data: row, error } = await supabaseAdmin
      .from("assignments")
      .insert({
        teacher_id: cls.teacher_id,
        class_id: cls.id,
        kind: "questions",
        title: String(body.title || "").trim().slice(0, 120) || (topic.tierName ? `${topic.name} (${topic.tierName})` : topic.name),
        topic_id: topic.id,
        topic_name: topic.name,
        subject,
        target: topic.target,
        tier,
        skills,
        // Empty means everyone; the column holds null for that.
        pupil_ids: pupilIds.length > 0 && pupilIds.length < classPupils.size ? pupilIds : null,
        due_date: dueDate,
      })
      .select("id")
      .single();
    if (isSetupMissing(error)) return setupNeeded();
    if (error || !row) {
      console.error("homework set error:", error?.message);
      return NextResponse.json({ error: "Could not set the homework." }, { status: 500 });
    }

    const { error: setError } = await supabaseAdmin.from("homework_questions").insert({ assignment_id: row.id, questions });
    if (setError) {
      // Homework with no questions would show to pupils as work they cannot do.
      await supabaseAdmin.from("assignments").delete().eq("id", row.id);
      if (isSetupMissing(setError)) return setupNeeded();
      console.error("homework set error (questions):", setError.message);
      return NextResponse.json({ error: "Could not set the homework." }, { status: 500 });
    }
    // Each pupil it is set for sees it in the bell, and gets an email if they have one.
    const told = await tellPupilsAboutHomework({
      homeworkId: row.id as string,
      title: String(body.title || "").trim().slice(0, 120) || topic.name,
      className: cls.name,
      dueDate,
      questionCount: questions.length,
      pupilIds: pupilIds.length > 0 && pupilIds.length < classPupils.size ? pupilIds : [...classPupils],
      origin: req.nextUrl.origin,
    });
    return NextResponse.json({ id: row.id, told });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

/** Every AI call made for this request is logged against "homework" (lib/ai-call-log.ts). */
export function POST(req: NextRequest) {
  return withUsage({ feature: "homework" }, () => handlePOST(req));
}

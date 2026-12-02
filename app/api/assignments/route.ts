import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { topicMastered } from "@/lib/homework/topic-progress";

async function getCaller() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { user: null, role: null as string | null };
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  return { user, role: profile?.role ?? "student" };
}

interface AssignmentRow {
  id: string;
  class_id: string;
  topic_id: string;
  topic_name: string;
  subject: string | null;
  target: string | null;
  tier: string | null;
  due_date: string | null;
  created_at: string;
  kind?: string | null;
}

/**
 * Marked homework is kept in the same table and has its own routes
 * (/api/homework). Here it is left out, read from the row so this still works
 * on a database where the "kind" column has not been added yet.
 */
function topicWorkOnly(rows: AssignmentRow[] | null): AssignmentRow[] {
  return (rows || [])
    .filter((row) => row.kind !== "questions" && row.kind !== "learn")
    .map(({ id, class_id, topic_id, topic_name, subject, target, tier, due_date, created_at }) => ({
      id, class_id, topic_id, topic_name, subject, target, tier, due_date, created_at,
    }));
}

/**
 * GET /api/assignments
 * Teachers: their assignments (optional ?classId=) with completion counts.
 * Students: assignments for the classes they belong to ("assigned to you").
 */
export async function GET(req: NextRequest) {
  const { user, role } = await getCaller();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (role === "teacher" || role === "admin") {
    const classId = req.nextUrl.searchParams.get("classId");
    let q = supabaseAdmin
      .from("assignments")
      .select("*")
      .eq("teacher_id", user.id)
      .order("created_at", { ascending: false });
    if (classId) q = q.eq("class_id", classId);
    const { data: rows, error } = await q;
    const assignments = topicWorkOnly(rows);
    if (error) {
      console.error("assignments GET (teacher) error:", error);
      return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }

    const classIds = Array.from(new Set((assignments || []).map((a) => a.class_id)));
    const { data: members } = classIds.length
      ? await supabaseAdmin.from("class_members").select("class_id, student_id").in("class_id", classIds)
      : { data: [] as { class_id: string; student_id: string }[] };

    const membersByClass = new Map<string, string[]>();
    for (const m of members || []) {
      const list = membersByClass.get(m.class_id) || [];
      list.push(m.student_id);
      membersByClass.set(m.class_id, list);
    }

    const allStudentIds = Array.from(new Set((members || []).map((m) => m.student_id)));
    // A star is saved under "Topic — the skill the quiz was on". This used to
    // look for "Topic — Mastery quiz", a name the quiz only uses for a topic
    // with no skills, so the count stayed at nought whatever pupils did.
    const { data: progress } = allStudentIds.length && (assignments || []).length
      ? await supabaseAdmin
          .from("skill_progress")
          .select("user_id, skill_key, mastered_at")
          .in("user_id", allStudentIds)
          .not("mastered_at", "is", null)
      : { data: [] as { user_id: string; skill_key: string; mastered_at: string | null }[] };

    const masteredBy = new Map<string, string[]>();
    for (const p of progress || []) masteredBy.set(p.user_id, [...(masteredBy.get(p.user_id) || []), p.skill_key]);

    const shaped = (assignments || []).map((a) => {
      const memberIds = membersByClass.get(a.class_id) || [];
      const completed = memberIds.filter((sid) => topicMastered(a.topic_name, masteredBy.get(sid) || [])).length;
      return { ...a, total: memberIds.length, completed };
    });

    return NextResponse.json({ assignments: shaped });
  }

  // Student view: assignments for their classes.
  const { data: myClasses } = await supabaseAdmin
    .from("class_members")
    .select("class_id")
    .eq("student_id", user.id);
  const classIds = (myClasses || []).map((m) => m.class_id);
  if (classIds.length === 0) return NextResponse.json({ assignments: [] });

  const { data: rows } = await supabaseAdmin
    .from("assignments")
    .select("*")
    .in("class_id", classIds)
    .order("created_at", { ascending: false });

  return NextResponse.json({
    assignments: topicWorkOnly(rows).map(({ id, class_id, topic_id, topic_name, subject, target, tier, due_date }) => ({
      id, class_id, topic_id, topic_name, subject, target, tier, due_date,
    })),
  });
}

/**
 * POST /api/assignments  (teacher only)
 * Body: { classId, topicId, topicName, subject?, target?, tier?, dueDate? }
 */
export async function POST(req: NextRequest) {
  const { user, role } = await getCaller();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (role !== "teacher" && role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));

  if (body.action === "delete") {
    if (!body.id) return NextResponse.json({ error: "id required" }, { status: 400 });
    await supabaseAdmin.from("assignments").delete().eq("id", body.id).eq("teacher_id", user.id);
    return NextResponse.json({ ok: true });
  }

  const { classId, topicId, topicName } = body;
  if (!classId || !topicId || !topicName) {
    return NextResponse.json({ error: "classId, topicId and topicName are required" }, { status: 400 });
  }

  // Verify the teacher owns the class.
  const { data: cls } = await supabaseAdmin
    .from("classes")
    .select("id, teacher_id")
    .eq("id", classId)
    .single();
  if (!cls || cls.teacher_id !== user.id) {
    return NextResponse.json({ error: "Class not found" }, { status: 404 });
  }

  const { data, error } = await supabaseAdmin
    .from("assignments")
    .insert({
      teacher_id: user.id,
      class_id: classId,
      topic_id: topicId,
      topic_name: topicName,
      subject: body.subject || null,
      target: body.target || null,
      tier: body.tier || null,
      due_date: body.dueDate || null,
    })
    .select("id, class_id, topic_id, topic_name, subject, target, tier, due_date, created_at")
    .single();

  if (error) {
    console.error("assignments POST error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }

  return NextResponse.json({ assignment: { ...data, total: 0, completed: 0 } });
}

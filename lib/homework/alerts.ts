/**
 * Telling pupils about homework: when it is set, and on the morning it is due
 * if they have not done it yet (app/api/cron/homework-reminders, daily).
 */
import { supabaseAdmin } from "@/lib/supabase/admin";
import { notify, type NotifyResult } from "@/lib/notifications";
import { escapeHtml } from "@/lib/schools";
import { attemptsFor, homeworkById, pupilsOfClass, starsOf } from "./store";
import { homeworkResults } from "./summary";
import { asLearn, learnResults } from "./learn";

/** "Friday 12 December" */
export function dueText(dueDate: string): string {
  return new Date(`${dueDate}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/London" });
}

/** Where a pupil does a piece of homework. */
export const homeworkHref = (id: string) => `/homework/${id}`;

export async function tellPupilsAboutHomework(opts: {
  homeworkId: string;
  title: string;
  className: string;
  dueDate: string | null;
  questionCount?: number;
  pupilIds: string[];
  origin?: string;
}): Promise<NotifyResult> {
  const due = opts.dueDate ? ` Due ${dueText(opts.dueDate)}.` : "";
  const what = opts.questionCount ? `${opts.questionCount} questions` : "A skill to learn";
  return notify(
    opts.pupilIds,
    {
      kind: "homework_set",
      title: `New homework: ${opts.title}`,
      body: `${what} for ${opts.className}.${due}`,
      href: homeworkHref(opts.homeworkId),
    },
    {
      subject: `New homework: ${opts.title}`,
      heading: `New homework from ${opts.className}`,
      paragraphs: [
        `<b>${escapeHtml(opts.title)}</b>: ${escapeHtml(what.toLowerCase())}.${escapeHtml(due)}`,
        "Mathrix marks it as soon as you hand it in, and you can see which answers were right.",
      ],
      button: "Start the homework",
      origin: opts.origin,
    },
  );
}

/** The pupils who have not yet done this homework. */
export async function pupilsStillToDo(homeworkId: string): Promise<{ title: string; className: string; pupilIds: string[] } | null> {
  const hw = await homeworkById(homeworkId);
  if (!hw) return null;
  const pupils = await pupilsOfClass(hw.classId);
  const { data: cls } = await supabaseAdmin.from("classes").select("name").eq("id", hw.classId).maybeSingle();
  const rows =
    hw.kind === "learn"
      ? learnResults(asLearn(hw), pupils, await starsOf(pupils.map((p) => p.id))).rows
      : homeworkResults(hw, pupils, await attemptsFor([hw.id])).rows;
  return {
    title: hw.title,
    className: (cls?.name as string) ?? "your class",
    pupilIds: rows.filter((r) => r.status === "not_started").map((r) => r.pupil.id),
  };
}

/** Today's date in the UK, as yyyy-mm-dd. */
export function ukToday(now = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: "Europe/London" });
}

/**
 * Remind each pupil who has not done homework due today. Each homework is
 * reminded once (assignments.reminded_at). Returns what was sent.
 */
export async function sendDueReminders(origin?: string): Promise<{ homework: number; pupils: number; emailed: number }> {
  const today = ukToday();
  const { data: due, error } = await supabaseAdmin
    .from("assignments")
    .select("id")
    .eq("due_date", today)
    .is("reminded_at", null)
    .in("kind", ["questions", "learn"])
    .limit(500);
  if (error || !due) return { homework: 0, pupils: 0, emailed: 0 };

  let pupils = 0;
  let emailed = 0;
  for (const { id } of due) {
    // Marked first, so a slow send is never repeated by the next run.
    await supabaseAdmin.from("assignments").update({ reminded_at: new Date().toISOString() }).eq("id", id);
    const todo = await pupilsStillToDo(id as string);
    if (!todo || todo.pupilIds.length === 0) continue;
    const result = await notify(
      todo.pupilIds,
      {
        kind: "homework_due",
        title: `Due today: ${todo.title}`,
        body: `Your ${todo.className} homework is due today.`,
        href: homeworkHref(id as string),
      },
      {
        subject: `Due today: ${todo.title}`,
        heading: "Your homework is due today",
        paragraphs: [`<b>${escapeHtml(todo.title)}</b> for ${escapeHtml(todo.className)} is due today, and you have not handed it in yet.`],
        button: "Do it now",
        origin,
      },
    );
    pupils += todo.pupilIds.length;
    emailed += result.emailed;
  }
  return { homework: due.length, pupils, emailed };
}

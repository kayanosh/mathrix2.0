/**
 * Live lesson reminders: on the morning of a lesson, everyone who can watch
 * it gets a line in the bell and an email, so nobody misses it.
 *
 * Who: accounts on the Unlimited plan, and admins. School pupils' logins have
 * no inbox (they see the bell only), and the email never holds the YouTube
 * link: its button goes to /live, which checks who may watch.
 *
 * Turning them off: a link in every email, and a switch on /live. The choice
 * is kept in the account's auth metadata (live_reminders: false), so no new
 * table is needed. The link carries an HMAC of the account id, so it can only
 * turn off the reminders of the account it was sent to.
 *
 * Sent once: each lesson's bell lines link to /live?lesson=<id>, and a lesson
 * that already has them is skipped, so a retried run sends nothing twice.
 */
import { createHmac, timingSafeEqual } from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { emailLayout, sendEmails } from "@/lib/email";
import { escapeHtml, isPupilLoginEmail } from "@/lib/schools";
import { LIVE_TIME_ZONE, streamTimeLabel } from "@/lib/live-stream";
import { practiceForLesson } from "@/lib/live-practice";

function secret(): string | null {
  return process.env.LIVE_REMINDER_SECRET || process.env.CRON_SECRET || null;
}

/** The token in an account's "turn off reminders" link. Null when no secret is set. */
export function reminderToken(userId: string): string | null {
  const key = secret();
  if (!key) return null;
  return createHmac("sha256", key).update(`live-reminders:${userId}`).digest("base64url").slice(0, 32);
}

export function reminderTokenValid(userId: string, token: string): boolean {
  const want = reminderToken(userId);
  if (!want || typeof token !== "string" || token.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(want), Buffer.from(token));
}

export function remindersOn(metadata: Record<string, unknown> | null | undefined): boolean {
  return metadata?.live_reminders !== false;
}

export async function setReminders(userId: string, on: boolean): Promise<boolean> {
  const { data, error: readError } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (readError || !data?.user) return false;
  const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
    user_metadata: { ...(data.user.user_metadata ?? {}), live_reminders: on },
  });
  return !error;
}

/** The UK calendar day a time falls on, "2026-12-11". */
export function ukDay(ms: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: LIVE_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
}

interface Lesson {
  id: string;
  topic: string;
  starts_at: string;
}

/** The lessons still to start today, UK time. */
export function lessonsLaterToday<T extends { starts_at: string }>(rows: T[], now: Date): T[] {
  const today = ukDay(now.getTime());
  return rows.filter((r) => {
    const start = Date.parse(r.starts_at);
    return start > now.getTime() && ukDay(start) === today;
  });
}

/** Everyone who can watch and has not turned reminders off: id and email. */
async function recipients(): Promise<Array<{ id: string; email: string | null }>> {
  const { data: profiles, error } = await supabaseAdmin
    .from("profiles")
    .select("id, email, role, subscription_status")
    .or("subscription_status.eq.unlimited,role.eq.admin");
  if (error || !profiles?.length) return [];
  const wanted = new Map(profiles.map((p) => [p.id as string, (p.email as string | null) ?? null]));

  // Who turned reminders off is in the auth metadata.
  const off = new Set<string>();
  for (let page = 1; page <= 50; page++) {
    const { data, error: listError } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 1000 });
    if (listError) break;
    for (const user of data.users) {
      if (wanted.has(user.id) && !remindersOn(user.user_metadata)) off.add(user.id);
    }
    if (data.users.length < 1000) break;
  }
  return [...wanted].filter(([id]) => !off.has(id)).map(([id, email]) => ({ id, email }));
}

function reminderEmail(lesson: Lesson, origin: string, userId: string): string {
  const practice = practiceForLesson(lesson.topic);
  const token = reminderToken(userId);
  const offLink = token ? `${origin}/api/live/reminders?u=${encodeURIComponent(userId)}&t=${encodeURIComponent(token)}` : `${origin}/live`;
  return emailLayout({
    heading: `Live today: ${escapeHtml(lesson.topic)}`,
    paragraphs: [
      `Mr Mathrix is teaching <strong>${escapeHtml(lesson.topic)}</strong> live on ${escapeHtml(streamTimeLabel(lesson.starts_at))} (UK time), for an hour.`,
      "Bring your questions: you can ask them in the live chat. If you can't make it, the recording will be on the same page afterwards.",
      ...(practice
        ? [`Want a head start? Try the <a href="${origin}${practice.href}" style="color:#4f46e5">${escapeHtml(practice.name)}</a> questions first.`]
        : []),
    ],
    button: { label: "Go to the live lesson", href: `${origin}/live` },
    footer: `You get this because you have Mathrix Unlimited. <a href="${offLink}" style="color:#64748b">Stop live lesson reminders</a>.`,
  });
}

/**
 * Remind everyone about today's lessons that haven't started. Returns what
 * was done, for the cron's log.
 */
export async function sendLiveReminders(origin: string, now = new Date()): Promise<{ lessons: number; notified: number; emailed: number; skipped: number }> {
  const { data, error } = await supabaseAdmin
    .from("live_streams")
    .select("id, topic, starts_at")
    .gte("starts_at", now.toISOString())
    .lte("starts_at", new Date(now.getTime() + 36 * 3_600_000).toISOString());
  if (error) {
    console.error("live reminders: could not read the lessons:", error.message);
    return { lessons: 0, notified: 0, emailed: 0, skipped: 0 };
  }
  const lessons = lessonsLaterToday((data ?? []) as Lesson[], now);
  if (lessons.length === 0) return { lessons: 0, notified: 0, emailed: 0, skipped: 0 };

  const people = await recipients();
  let notified = 0;
  let emailed = 0;
  let skipped = 0;
  for (const lesson of lessons) {
    const href = `/live?lesson=${lesson.id}`;
    const { count } = await supabaseAdmin
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("kind", "live_today")
      .eq("href", href);
    if ((count ?? 0) > 0) {
      skipped++;
      continue;
    }
    if (people.length === 0) continue;
    const { error: saveError } = await supabaseAdmin.from("notifications").insert(
      people.map((p) => ({
        user_id: p.id,
        kind: "live_today",
        title: `Live today: ${lesson.topic}`.slice(0, 200),
        body: `${streamTimeLabel(lesson.starts_at)} (UK time)`,
        href,
      })),
    );
    if (saveError) console.error("live reminders: could not save the bell lines:", saveError.message);
    else notified += people.length;

    const subject = `Live today: ${lesson.topic}`;
    const messages = people
      .filter((p) => p.email && p.email.includes("@") && !isPupilLoginEmail(p.email))
      .map((p) => ({ to: p.email as string, subject, html: reminderEmail(lesson, origin, p.id) }));
    emailed += await sendEmails(messages);
  }
  return { lessons: lessons.length, notified, emailed, skipped };
}

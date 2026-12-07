/**
 * Telling people something: a line in the bell at the top of the site
 * (the notifications table, scripts/sql/schools.sql), and an email where the
 * account has a real inbox. Pupils whose teacher made their login have no
 * email, so they see the bell only.
 *
 * Nothing here throws: a notification that cannot be saved or sent must
 * never stop the homework being set.
 */
import { supabaseAdmin } from "@/lib/supabase/admin";
import { emailLayout, sendEmails } from "@/lib/email";
import { escapeHtml, isPupilLoginEmail, siteOrigin } from "@/lib/schools";

export interface Notice {
  kind: "homework_set" | "homework_due" | "school_signup" | "school_approved" | "school_joined";
  title: string;
  body?: string;
  /** A path on the site, such as /homework/abc. */
  href?: string;
}

export interface NotifyResult {
  saved: number;
  emailed: number;
}

/**
 * Save a notification for each of these accounts and, when `email` is set,
 * email those with a real address. The email's button goes to `notice.href`.
 */
export async function notify(
  userIds: string[],
  notice: Notice,
  email?: { subject: string; heading: string; paragraphs: string[]; button: string; origin?: string },
): Promise<NotifyResult> {
  const ids = [...new Set(userIds.filter(Boolean))];
  if (ids.length === 0) return { saved: 0, emailed: 0 };

  let saved = 0;
  try {
    const { error } = await supabaseAdmin.from("notifications").insert(
      ids.map((user_id) => ({
        user_id,
        kind: notice.kind,
        title: notice.title.slice(0, 200),
        body: notice.body?.slice(0, 500) ?? null,
        href: notice.href ?? null,
      })),
    );
    if (!error) saved = ids.length;
    else console.error("notify: could not save:", error.message);
  } catch (err) {
    console.error("notify: could not save:", (err as Error).message);
  }

  let emailed = 0;
  if (email) {
    try {
      const { data: profiles } = await supabaseAdmin.from("profiles").select("id, email").in("id", ids);
      const link = `${siteOrigin(email.origin)}${notice.href ?? "/"}`;
      const html = emailLayout({
        heading: escapeHtml(email.heading),
        paragraphs: email.paragraphs,
        button: { label: escapeHtml(email.button), href: link },
      });
      const messages = (profiles ?? [])
        .map((p) => String(p.email ?? "").trim())
        .filter((address) => address.includes("@") && !isPupilLoginEmail(address))
        .map((to) => ({ to, subject: email.subject, html }));
      emailed = await sendEmails(messages);
    } catch (err) {
      console.error("notify: could not email:", (err as Error).message);
    }
  }
  return { saved, emailed };
}

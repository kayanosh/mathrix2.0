import { COMPANY } from "@/lib/company";

const RESEND_API = "https://api.resend.com/emails";

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      error: "Email is not configured. Add RESEND_API_KEY to your environment.",
    };
  }

  const from = process.env.EMAIL_FROM || `Mathrix <${COMPANY.email}>`;

  const res = await fetch(RESEND_API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [opts.to],
      subject: opts.subject,
      html: opts.html,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error("sendEmail error:", res.status, body);
    return { ok: false, error: "Could not send email. Check your email configuration." };
  }

  return { ok: true };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Send many emails at once (Resend's batch endpoint takes up to 100 a call).
 * Used for homework: one email to each pupil in a class. Returns how many were sent.
 */
export async function sendEmails(messages: Array<{ to: string; subject: string; html: string }>): Promise<number> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || messages.length === 0) return 0;
  const from = process.env.EMAIL_FROM || `Mathrix <${COMPANY.email}>`;
  let sent = 0;
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    const res = await fetch(`${RESEND_API}/batch`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(chunk.map((m) => ({ from, to: [m.to], subject: m.subject, html: m.html }))),
    }).catch(() => null);
    if (res?.ok) sent += chunk.length;
    else console.error("sendEmails error:", res?.status, await res?.text().catch(() => ""));
  }
  return sent;
}

/** A plain email: a heading, a few paragraphs (already escaped HTML) and an optional button. */
export function emailLayout(opts: { heading: string; paragraphs: string[]; button?: { label: string; href: string }; footer?: string }): string {
  const button = opts.button
    ? `<p style="margin:24px 0"><a href="${opts.button.href}" style="background:#4f46e5;color:#fff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:10px;display:inline-block">${opts.button.label}</a></p>`
    : "";
  return `<div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a">
<p style="font-weight:800;font-size:18px;color:#4f46e5;margin:0 0 16px">Mathrix</p>
<h1 style="font-size:20px;margin:0 0 12px">${opts.heading}</h1>
${opts.paragraphs.map((p) => `<p style="font-size:15px;line-height:1.55;margin:0 0 12px">${p}</p>`).join("\n")}
${button}
<p style="font-size:12px;color:#64748b;margin-top:28px">${opts.footer ?? `${COMPANY.name} · ${COMPANY.website.replace(/^https?:\/\//, "")}`}</p>
</div>`;
}

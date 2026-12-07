import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import { emailLayout, isValidEmail, sendEmail } from "@/lib/email";
import { isPupilLoginEmail, siteOrigin } from "@/lib/schools";

/**
 * POST /api/auth/forgot { email }   emails a link to choose a new password.
 *
 * The link is made here and sent through the site's own email service, not
 * Supabase's built-in mailer, which only reaches a project's own team unless
 * it is set up with its own mail server. The link opens
 * /auth/reset-password, which checks it and lets the person set a password.
 *
 * The answer is the same whether or not the email has an account, so the
 * form cannot be used to find out who is signed up.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  if (!isValidEmail(email)) return NextResponse.json({ error: "Type your email address." }, { status: 400 });
  if (!allowRequest(`forgot:${requestClientKey(req.headers)}`, 5, 900_000) || !allowRequest(`forgot-email:${email}`, 3, 3_600_000)) {
    return NextResponse.json({ error: "Too many tries. Wait a few minutes, then try again." }, { status: 429 });
  }
  const sent = NextResponse.json({ ok: true });
  if (isPupilLoginEmail(email)) return sent;

  const { data: profile } = await supabaseAdmin.from("profiles").select("id").eq("email", email).maybeSingle();
  if (!profile) return sent;

  const origin = siteOrigin(req.nextUrl.origin);
  const { data, error } = await supabaseAdmin.auth.admin.generateLink({ type: "recovery", email });
  const hashed = data?.properties?.hashed_token;
  if (error || !hashed) {
    console.error("forgot password: could not make a link:", error?.message);
    return sent;
  }
  const link = `${origin}/auth/reset-password?token_hash=${encodeURIComponent(hashed)}&type=recovery`;
  const result = await sendEmail({
    to: email,
    subject: "Choose a new Mathrix password",
    html: emailLayout({
      heading: "Choose a new password",
      paragraphs: [
        "Someone asked to reset the password for this Mathrix account. If it was you, press the button to choose a new one. The link works once, for one hour.",
        "If it was not you, you can ignore this email: your password stays the same.",
      ],
      button: { label: "Choose a new password", href: link },
    }),
  }).catch(() => ({ ok: false as const }));
  if (!result.ok) console.error("forgot password: email not sent");
  return sent;
}

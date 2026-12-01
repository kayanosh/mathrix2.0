import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import { afterWrongPasscode, isLocked, normaliseClassCode, verifyPasscode } from "@/lib/homework/passcode";
import { isSetupMissing, setupNeeded } from "@/lib/homework/store";

/**
 * POST /api/pupil-login
 *   { action: "roster", code }                    the class's name and its pupils' names
 *   { action: "login", code, pupilId, passcode }  signs the pupil in
 *
 * A pupil signs in with the code for their class, their name picked from the
 * class list, and the passcode their teacher gave them. There is no email and
 * no password to forget.
 *
 * What stands between a stranger and a pupil's account: the class code (six
 * characters, not guessable), a limit on how fast anyone can ask, and a lock
 * on each pupil after five wrong passcodes. The names of a class are shown to
 * whoever has its code, which is everyone the teacher gave it to.
 */
export async function POST(req: NextRequest) {
  const client = requestClientKey(req.headers);
  if (!allowRequest(`pupil-login:${client}`, 40, 600_000)) {
    return NextResponse.json({ error: "Too many tries. Wait a few minutes." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const code = normaliseClassCode(body.code);
  if (code.length < 4) return NextResponse.json({ error: "Type your class code." }, { status: 400 });

  const { data: cls } = await supabaseAdmin.from("classes").select("id, name").eq("join_code", code).maybeSingle();
  // The same answer for a wrong code as for a class with nobody in it.
  if (!cls) return NextResponse.json({ error: "We could not find that class code." }, { status: 404 });

  const { data: logins, error: loginsError } = await supabaseAdmin
    .from("pupil_logins")
    .select("pupil_id, display_name, passcode_hash, failed_attempts, locked_until")
    .eq("class_id", cls.id)
    .order("display_name", { ascending: true });
  if (isSetupMissing(loginsError)) return setupNeeded();

  if (body.action === "roster") {
    return NextResponse.json(
      { className: cls.name, pupils: (logins ?? []).map((l) => ({ id: l.pupil_id, name: l.display_name })) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const login = (logins ?? []).find((l) => l.pupil_id === String(body.pupilId || ""));
  if (!login) return NextResponse.json({ error: "Pick your name from the list." }, { status: 400 });

  if (isLocked(login.locked_until)) {
    return NextResponse.json(
      { error: "Too many wrong tries. Wait ten minutes, or ask your teacher for a new passcode." },
      { status: 423 },
    );
  }

  if (!verifyPasscode(String(body.passcode || ""), login.passcode_hash)) {
    await supabaseAdmin.from("pupil_logins").update(afterWrongPasscode(login.failed_attempts)).eq("pupil_id", login.pupil_id);
    return NextResponse.json({ error: "That passcode is not right. Check it and try again." }, { status: 401 });
  }

  await supabaseAdmin.from("pupil_logins").update({ failed_attempts: 0, locked_until: null }).eq("pupil_id", login.pupil_id);

  // The passcode has been checked here, so the sign-in system is asked for a
  // one-time token for this account and it is spent at once, on this request.
  // Nothing is emailed: the pupil's address is a filing name, not a mailbox.
  const { data: profile } = await supabaseAdmin.from("profiles").select("email").eq("id", login.pupil_id).maybeSingle();
  if (!profile?.email) return NextResponse.json({ error: "This login is not ready. Ask your teacher." }, { status: 500 });

  const { data: link, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
    type: "magiclink",
    email: profile.email,
  });
  const tokenHash = link?.properties?.hashed_token;
  if (linkError || !tokenHash) {
    console.error("pupil-login: could not start a session:", linkError?.message);
    return NextResponse.json({ error: "Could not sign you in. Try again." }, { status: 500 });
  }

  const supabase = await createClient();
  let { error: sessionError } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" });
  if (sessionError) {
    // Newer versions of the sign-in system call the same token "email".
    ({ error: sessionError } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "email" }));
  }
  if (sessionError) {
    console.error("pupil-login: could not finish sign-in:", sessionError.message);
    return NextResponse.json({ error: "Could not sign you in. Try again." }, { status: 500 });
  }

  return NextResponse.json(
    { ok: true, name: login.display_name, className: cls.name },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

import { NextResponse } from "next/server";

/**
 * Pupils used to sign in here with a class code and a passcode. Passcodes are
 * switched off: pupils sign in with the email their teacher invited.
 */
const switchedOff = () =>
  NextResponse.json(
    { error: "Passcodes have been switched off. Ask your teacher for an email invitation.", switchedOff: true },
    { status: 410 },
  );

export const GET = switchedOff;
export const POST = switchedOff;

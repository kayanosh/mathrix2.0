import Link from "next/link";
import { KeyRound } from "lucide-react";

/**
 * Where pupils used to sign in with a class code and passcode. Passcodes are
 * switched off: pupils now sign in with the email their teacher invited.
 */
export default function PupilLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-sky-50 to-white px-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm">
        <KeyRound className="mx-auto h-9 w-9 text-indigo-600" />
        <p className="mt-4 text-xl font-extrabold text-slate-900">Passcodes have been switched off</p>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Pupils now sign in with an email address. Ask your teacher to send you an invitation: it can go to your own email or a
          parent&apos;s. Open the link in it to set your password.
        </p>
        <Link href="/school" className="mt-5 inline-block w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700">
          I have an invitation: sign in
        </Link>
      </div>
    </div>
  );
}

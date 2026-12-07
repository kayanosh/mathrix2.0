import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";

/**
 * Pupils used to join a class here with its code. They now join only by
 * their teacher's email invitation, sent to their own email or a parent's.
 */
export default function JoinPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 to-white px-4 py-6 text-slate-900">
      <div className="mx-auto max-w-md">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600">
          <ArrowLeft size={16} /> Mathrix
        </Link>
        <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <Mail className="mx-auto h-8 w-8 text-indigo-600" />
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight">Joining a class</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Your teacher invites you by email: to your own email, or a parent&apos;s. Open the link in the email to set your password
            and join. Class codes are no longer used.
          </p>
          <Link href="/school" className="mt-5 inline-block w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700">
            I have joined: sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

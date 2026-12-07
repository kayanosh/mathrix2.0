"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Loader2, School } from "lucide-react";
import { MotionConfig } from "framer-motion";

type Access = "checking" | "allowed" | "signed_out" | "not_ks2";

/**
 * KS2 is for KS2 schools: their teachers and pupils, while the school's
 * licence lasts (and the site's admins). Everyone else is told how to get it.
 *
 * This only decides what the page shows. The KS2 lesson, guided practice and
 * quiz routes check the same thing on the server (ks2Refusal in lib/schools.ts).
 */
export default function KS2Layout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [access, setAccess] = useState<Access>("checking");
  // The old passcode sign-in page says it has been switched off, to anyone.
  const open = pathname === "/ks2/login";

  useEffect(() => {
    if (open) return;
    let live = true;
    fetch("/api/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((me) => {
        if (!live) return;
        if (!me?.signedIn) setAccess("signed_out");
        else setAccess(me.ks2 ? "allowed" : "not_ks2");
      })
      .catch(() => live && setAccess("signed_out"));
    return () => {
      live = false;
    };
  }, [open]);

  if (open || access === "allowed") {
    // Honour the OS "reduce motion" setting for every spring/entrance in KS2.
    return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
  }

  if (access === "checking") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-indigo-50/60 to-white">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-indigo-50/60 to-white px-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm">
        <School className="mx-auto h-9 w-9 text-indigo-600" />
        <p className="mt-4 text-xl font-extrabold text-slate-900">KS2 is for schools</p>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {access === "signed_out"
            ? "Sign in with the account your school invited. Pupils get an invitation from their teacher by email."
            : "Your account is not in a KS2 school on Mathrix. Ask your teacher for an invitation, or sign your school up."}
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <Link href="/school" className="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700">
            {access === "signed_out" ? "Sign in" : "Go to my school"}
          </Link>
          <Link href="/schools" className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50">
            Sign up a school
          </Link>
        </div>
      </div>
    </div>
  );
}

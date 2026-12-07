"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { placeAfterSignIn } from "@/lib/after-sign-in";

/**
 * After signing in with Google: the sign-in box sends the person here (through
 * /auth/callback) with what they said they are, and this sends them on to
 * their school's pages, or back to where they started.
 */
function ContinueInner() {
  const params = useSearchParams();
  useEffect(() => {
    const as = params.get("as") === "school" ? "school" : "student";
    const back = params.get("back") || "/";
    void placeAfterSignIn(as).then((place) => {
      window.location.replace(place ?? (back.startsWith("/") && !back.startsWith("//") ? back : "/"));
    });
  }, [params]);
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
    </div>
  );
}

export default function ContinuePage() {
  return (
    <Suspense fallback={null}>
      <ContinueInner />
    </Suspense>
  );
}

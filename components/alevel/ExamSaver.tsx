"use client";

import { useEffect, useSyncExternalStore } from "react";
import { CloudOff, CloudUpload, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { examSaveState, sendUnsentExams, setExamOwner, subscribeExamSaves } from "@/lib/alevel/exam-saver";

/** On every A-level page: sends any finished paper the server hasn't got yet, now and whenever the connection or the student comes back. */
export default function ExamSaver() {
  useEffect(() => {
    const check = async () => {
      try {
        const { data, error } = await createClient().auth.getSession();
        // With no connection an old sign-in can't be renewed, which is not the same as signed out.
        if (!error) setExamOwner(data.session?.user.id ?? null);
      } catch {
        /* sign-in not set up, or can't be read just now: keep what we knew */
      }
      void sendUnsentExams();
    };
    const seen = () => {
      if (document.visibilityState === "visible") void check();
    };
    void check();
    window.addEventListener("online", check);
    document.addEventListener("visibilitychange", seen);
    return () => {
      window.removeEventListener("online", check);
      document.removeEventListener("visibilitychange", seen);
    };
  }, []);
  return null;
}

/** Under a result: whether it has reached the student's account. Nothing when signed out. */
export function ExamSaveNote({ paper }: { paper: string }) {
  const state = useSyncExternalStore(subscribeExamSaves, () => examSaveState(paper), () => null);
  if (!state) return null;
  const waiting = state === "waiting" || state === "signed-out";
  const Icon = state === "saved" ? Check : waiting ? CloudOff : CloudUpload;
  return (
    <p role="status" className={`mt-3 flex items-start gap-2 text-sm ${waiting ? "rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900" : "text-gray-600"}`}>
      <Icon size={16} className="mt-0.5 shrink-0" aria-hidden />
      <span>
        {state === "saved" && "Saved to your account."}
        {state === "saving" && "Saving to your account…"}
        {state === "waiting" && "Not saved to your account yet. It's safe in this browser, and we'll keep trying. You can leave this page: it will save next time you open A-level Maths here."}
        {state === "signed-out" && "Not saved to your account yet. It's safe in this browser. Sign in with the account you sat it on and open A-level Maths here, and it will save."}
      </span>
    </p>
  );
}

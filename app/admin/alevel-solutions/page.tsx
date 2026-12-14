"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, RotateCcw, ShieldAlert } from "lucide-react";
import InlineMath from "@/components/InlineMath";

interface Disputed {
  questionId: string;
  topic: string;
  question: string;
  answer: string;
  finalAnswer: string;
  steps: string[];
  writtenAt: string;
}

type Load = { kind: "loading" } | { kind: "denied" } | { kind: "error" } | { kind: "ready"; items: Disputed[] };

/**
 * A-level worked solutions whose final answer didn't match the hand-written
 * one (lib/alevel/solutions.ts). Students never see these. Look at both: if
 * the hand-written answer is wrong, fix it in lib/alevel/questions; if the
 * solution is wrong, clear it so it is written again next time.
 */
export default function ALevelSolutionsReview() {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [busy, setBusy] = useState<string | null>(null);

  const fetchList = useCallback(async () => {
    try {
      const res = await fetch("/api/alevel/solution?disputed=1", { cache: "no-store" });
      if (res.status === 403 || res.status === 401) return setLoad({ kind: "denied" });
      if (!res.ok) return setLoad({ kind: "error" });
      setLoad({ kind: "ready", items: ((await res.json()).disputed ?? []) as Disputed[] });
    } catch {
      setLoad({ kind: "error" });
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(fetchList, 0);
    return () => clearTimeout(first);
  }, [fetchList]);

  const clear = async (id: string) => {
    setBusy(id);
    await fetch(`/api/alevel/solution?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => null);
    setBusy(null);
    fetchList();
  };

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      <Link href="/admin/dashboard" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900">
        <ArrowLeft size={14} /> Admin
      </Link>
      <h1 className="mt-3 flex items-center gap-2 text-2xl font-bold text-gray-900">
        <ShieldAlert size={22} className="text-amber-600" /> A-level solutions to review
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-gray-600">
        Worked solutions whose final answer didn&apos;t match the question&apos;s hand-written answer. Students never see these: they get the
        whiteboard instead. If the hand-written answer is wrong, fix it in <code>lib/alevel/questions</code>. If the solution is wrong, clear it
        and it will be written again the next time a student asks.
      </p>

      {load.kind === "loading" && <Loader2 className="mt-8 w-6 h-6 animate-spin text-indigo-600" />}
      {load.kind === "denied" && <p className="mt-8 text-gray-700">This page is for admins.</p>}
      {load.kind === "error" && <p className="mt-8 text-red-600">The list didn&apos;t load. Try again.</p>}
      {load.kind === "ready" && load.items.length === 0 && <p className="mt-8 font-medium text-green-700">Nothing to review: every solution so far agrees with its answer.</p>}
      {load.kind === "ready" && load.items.length > 0 && (
        <ul className="mt-6 space-y-4">
          {load.items.map((d) => (
            <li key={d.questionId} className="rounded-2xl border border-gray-200 p-4">
              <p className="text-xs font-semibold text-gray-500">
                {d.questionId} ·{" "}
                <Link href={`/a-level/topics/${d.topic}`} className="text-indigo-600 hover:underline">
                  {d.topic}
                </Link>
              </p>
              <div className="mt-1 text-gray-900">
                <InlineMath text={d.question} />
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 text-sm">
                <div className="rounded-xl bg-gray-50 p-3">
                  <p className="text-xs font-semibold uppercase text-gray-500">Hand-written answer</p>
                  <InlineMath text={d.answer} />
                </div>
                <div className="rounded-xl bg-amber-50 p-3">
                  <p className="text-xs font-semibold uppercase text-amber-700">Mr Mathrix&apos;s answer</p>
                  <InlineMath text={d.finalAnswer} />
                </div>
              </div>
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer text-indigo-600">Mr Mathrix&apos;s working</summary>
                <ol className="mt-2 list-decimal list-inside space-y-1">
                  {d.steps.map((s, i) => (
                    <li key={i}>
                      <InlineMath text={s} />
                    </li>
                  ))}
                </ol>
              </details>
              <button
                onClick={() => clear(d.questionId)}
                disabled={busy === d.questionId}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                <RotateCcw size={14} /> {busy === d.questionId ? "Clearing…" : "Clear and write again next time"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

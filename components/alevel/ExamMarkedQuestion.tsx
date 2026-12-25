"use client";

/** One question of a marked exam: its marks, and opened up, what each was for, the answer and the worked solution. */
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import InlineMath from "@/components/InlineMath";
import ALevelDiagram from "@/components/alevel/ALevelDiagram";
import MarkedWork from "@/components/alevel/MarkedWork";
import { shorten, type ExamAnswer, type QuestionResult } from "@/lib/alevel/exam-marking";

/** A question's worked solution, loaded when the question is opened. */
function Working({ id }: { id: string }) {
  const [steps, setSteps] = useState<string[] | null | "none">(null);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/alevel/solution?id=${encodeURIComponent(id)}`);
        const data = await res.json().catch(() => ({}));
        if (!cancelled) setSteps(res.ok && Array.isArray(data.steps) ? (data.steps as string[]) : "none");
      } catch {
        if (!cancelled) setSteps("none");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);
  if (steps === "none") return null;
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500">Worked solution</h4>
      {steps === null ? (
        <p className="mt-1 text-gray-500">Loading the working…</p>
      ) : (
        <ol className="mt-1 list-inside list-decimal space-y-1 text-gray-800 marker:text-gray-400">
          {steps.map((s, i) => (
            <li key={i}>
              <InlineMath text={s} />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export default function ExamMarkedQuestion({ result: r, number, answer, photos }: { result: QuestionResult; number: number; answer: ExamAnswer | undefined; photos: string[] }) {
  const [open, setOpen] = useState(false);
  const q = r.question;
  const full = r.marks === q.marks;
  return (
    <li className="py-1">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-start gap-3 rounded-lg px-1 py-2 text-left text-sm hover:bg-gray-50">
        <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${full ? "bg-green-600 text-white" : r.marks > 0 ? "bg-amber-100 text-amber-900" : "bg-gray-100 text-gray-600"}`}>{number}</span>
        <span className="min-w-0 flex-1 text-gray-800">{open ? <span className="font-semibold">Question {number}</span> : <InlineMath text={shorten(q.question, 160)} />}</span>
        <span className="shrink-0 text-xs font-semibold text-gray-600">
          {r.marks}/{q.marks}
        </span>
        <ChevronDown size={16} className={`mt-0.5 shrink-0 text-gray-400 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="space-y-4 pb-4 pl-1 pr-1 text-sm sm:pl-10">
          <div className="text-base text-gray-900">
            <InlineMath text={q.question} />
            <ALevelDiagram diagram={q.diagram} />
          </div>
          {r.outcome === "right" && <p className="font-semibold text-green-700">Right answer: full marks.</p>}
          {r.outcome === "blank" && <p className="text-gray-600">Left blank, so no marks. In the real exam, always write something: a correct first step can earn a method mark.</p>}
          {answer?.marked && r.outcome === "marked" && <MarkedWork marked={answer.marked} />}
          <div className="grid items-start gap-2 sm:grid-cols-2 [&>*]:min-w-0">
            <div className="rounded-xl bg-gray-50 p-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500">Your answer</h4>
              <p className="mt-1 whitespace-pre-wrap break-words text-gray-800">{answer?.typed?.trim() || <span className="text-gray-400">Nothing typed</span>}</p>
              {answer?.working?.trim() && <p className="mt-2 whitespace-pre-wrap break-words text-gray-600">{answer.working.trim()}</p>}
              {photos.length > 0 && (
                <div className="mt-2 space-y-2">
                  {photos.map((src, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={src} alt={`Your working, photo ${i + 1}`} className="w-full rounded-lg border border-gray-200" />
                  ))}
                </div>
              )}
            </div>
            <div className="rounded-xl bg-green-50 p-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-green-800">{q.accept.kind === "self" ? "Model answer" : "Correct answer"}</h4>
              <div className="mt-1 text-gray-900">
                <InlineMath text={q.answer} />
              </div>
            </div>
          </div>
          {q.accept.kind !== "self" && !full && <Working id={q.id} />}
        </div>
      )}
    </li>
  );
}

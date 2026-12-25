import { Check, X } from "lucide-react";
import InlineMath from "@/components/InlineMath";
import type { ExaminerMark } from "@/lib/alevel/exam-marking";

/** How Mr Mathrix marked an answer: what each mark was for, and what he says about it. */
export default function MarkedWork({ marked }: { marked: ExaminerMark }) {
  const lines = marked.lines.filter((l) => l.for);
  return (
    <>
      {lines.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500">How it was marked</h4>
          <ul className="mt-1.5 space-y-1.5">
            {lines.map((l, i) => (
              <li key={i} className="flex gap-2">
                <span
                  role="img"
                  aria-label={l.got ? "Mark earned" : "Mark not earned"}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${l.got ? "bg-green-600 text-white" : "bg-rose-100 text-rose-700"}`}
                >
                  {l.got ? <Check size={12} /> : <X size={12} />}
                </span>
                <span className="min-w-0 text-gray-800">
                  <InlineMath text={l.for} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {marked.feedback && (
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 text-indigo-950">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Mr Mathrix says</h4>
          <div className="mt-1">
            <InlineMath text={marked.feedback} />
          </div>
        </div>
      )}
    </>
  );
}

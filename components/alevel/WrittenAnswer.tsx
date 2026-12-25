"use client";

/**
 * Answering a proof or explanation in practice: written here or photographed,
 * and marked by Mr Mathrix against the model answer, as in the exams
 * (app/api/alevel/mark-exam). The student never marks it themselves: if it
 * can't be marked just now, or the photo can't be read, nothing is recorded.
 */
import { useState } from "react";
import { Check, ClipboardCheck } from "lucide-react";
import ExamPhotoPicker from "@/components/alevel/ExamPhotoPicker";
import MarkedWork from "@/components/alevel/MarkedWork";
import { MAX_PHOTOS, type ExaminerMark } from "@/lib/alevel/exam-marking";
import type { ALevelQuestion } from "@/lib/alevel/question";

/** The biggest a photo may be when sent, in characters. */
const PHOTO_CHARS = 330_000;

export default function WrittenAnswer({ q, number, onResult }: { q: ALevelQuestion; number: number; onResult: (right: boolean) => void }) {
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [marked, setMarked] = useState<ExaminerMark | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const got = marked ? Math.min(q.marks, marked.lines.filter((l) => l.got).length) : 0;
  // A changed answer needs marking again.
  const changed = () => {
    setMarked(null);
    setProblem(null);
  };

  const mark = async () => {
    setBusy(true);
    changed();
    try {
      const res = await fetch("/api/alevel/mark-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions: [{ id: q.id, number, typed: text, working: "", photos }] }),
      });
      const data = (await res.json().catch(() => ({}))) as { marks?: Record<string, ExaminerMark>; error?: string };
      const mine = data.marks?.[q.id];
      if (!res.ok || !mine) setProblem(res.status === 429 && data.error ? data.error : "Mr Mathrix couldn't mark it just now. Your answer is still here: try again in a moment.");
      else if (mine.unreadable) setProblem("Mr Mathrix couldn't read your photo. Add a clearer one, flat and in good light, or type your answer.");
      else {
        setMarked(mine);
        onResult(mine.lines.filter((l) => l.got).length >= q.marks);
      }
    } catch {
      setProblem("Couldn't send your answer. Check your connection and try again.");
    }
    setBusy(false);
  };

  return (
    <div className="mt-4">
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          changed();
        }}
        readOnly={busy}
        rows={5}
        placeholder="Write your answer out in full, or write it on paper and add a photo."
        aria-label={`Your answer to question ${number}`}
        className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
      />
      <div className={`mt-2 flex flex-wrap items-start gap-3 ${busy ? "pointer-events-none" : ""}`}>
        <ExamPhotoPicker
          photos={photos}
          onChange={(list) => {
            setPhotos(list);
            changed();
          }}
          max={MAX_PHOTOS}
          maxChars={PHOTO_CHARS}
          label="Add a photo"
        />
        <button
          type="button"
          onClick={() => void mark()}
          disabled={busy || (!text.trim() && photos.length === 0)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
        >
          <ClipboardCheck size={16} /> {busy ? "Marking…" : "Mark my answer"}
        </button>
      </div>
      <div role="status">
        {busy && <p className="mt-2 text-sm text-gray-600">Mr Mathrix is marking it. This takes about 10 to 20 seconds.</p>}
        {problem && <p className="mt-2 text-sm text-amber-800">{problem}</p>}
        {marked && (
          <div className="mt-3 space-y-3 rounded-xl border border-gray-200 p-3 text-sm">
            <p className={`flex items-center gap-1.5 font-semibold ${got === q.marks ? "text-green-700" : "text-gray-900"}`}>
              {got === q.marks && <Check size={16} />}
              {got} out of {q.marks} {got === q.marks ? "· full marks" : "· improve your answer and have it marked again"}
            </p>
            <MarkedWork marked={marked} />
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

/** Add photos (or a scanned PDF) of handwritten working to an online exam, and take them off again. */
import { useId, useState } from "react";
import { Camera, X } from "lucide-react";
import { readPhotos } from "@/lib/alevel/exam-photos";

export default function ExamPhotoPicker({
  photos,
  onChange,
  max,
  maxChars,
  label,
}: {
  photos: string[];
  onChange: (photos: string[]) => void;
  max: number;
  /** The biggest a photo may be once made smaller, in characters. */
  maxChars: number;
  label: string;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const add = async (files: File[]) => {
    if (files.length === 0) return;
    setBusy(true);
    const read = await readPhotos(files, max - photos.length, maxChars);
    setBusy(false);
    setProblem(read.problem);
    if (read.photos.length) onChange([...photos, ...read.photos]);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {photos.map((src, i) => (
          <span key={i} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`Your working, photo ${i + 1}`} className="h-20 w-16 rounded-lg border border-gray-200 object-cover" />
            <button
              type="button"
              onClick={() => onChange(photos.filter((_, j) => j !== i))}
              aria-label={`Remove photo ${i + 1}`}
              className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-gray-900 text-white shadow hover:bg-rose-600"
            >
              <X size={13} />
            </button>
          </span>
        ))}
        {photos.length < max && (
          <label
            htmlFor={id}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 px-4 py-2.5 text-sm font-semibold text-indigo-700 focus-within:ring-2 focus-within:ring-indigo-400 hover:bg-indigo-50 ${busy ? "pointer-events-none opacity-60" : ""}`}
          >
            <Camera size={16} /> {busy ? "Adding…" : photos.length ? "Add another" : label}
            <input
              id={id}
              type="file"
              accept="image/*,application/pdf"
              multiple
              disabled={busy}
              className="sr-only"
              onChange={(e) => {
                const files = [...(e.target.files ?? [])];
                e.target.value = "";
                void add(files);
              }}
            />
          </label>
        )}
      </div>
      {problem && (
        <p role="alert" className="mt-1.5 text-xs text-rose-700">
          {problem}
        </p>
      )}
    </div>
  );
}

"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { canConfirm, type DialogSpec } from "@/lib/homework/dialog";

interface Props {
  /** What to ask. Null: no box is open. */
  spec: DialogSpec | null;
  onClose: () => void;
}

/**
 * A box in the page that asks a teacher to confirm something, or to type a
 * name, then shows that it is saving until the change has been made.
 *
 * It stays open while saving, so a second press cannot send the change twice,
 * and if the change fails the reason is shown in the box rather than lost.
 */
export default function ActionDialog({ spec, onClose }: Props) {
  if (!spec) return null;
  // A new box for each question, so nothing typed in one is left in the next.
  return <Box key={`${spec.title}|${spec.input?.initial ?? ""}`} spec={spec} onClose={onClose} />;
}

function Box({ spec, onClose }: { spec: DialogSpec; onClose: () => void }) {
  const [value, setValue] = useState(spec.input?.initial ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const titleId = useId();
  const bodyId = useId();
  const inputId = useId();
  const field = useRef<HTMLInputElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);

  // Focus where the teacher will act: the box to type in, or Cancel, so that
  // Enter on a delete does not delete.
  useEffect(() => {
    const target = field.current ?? cancel.current;
    target?.focus();
    if (field.current && !spec.input?.mustMatch) field.current.select();
  }, [spec.input?.mustMatch]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const ready = canConfirm(spec, value) && !busy;

  async function confirm() {
    if (!ready) return;
    setBusy(true);
    setError("");
    try {
      const problem = await spec.onConfirm(value.trim());
      if (problem) {
        setError(problem);
        setBusy(false);
        return;
      }
      onClose();
    } catch {
      setError("That did not work. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div
        role={spec.danger ? "alertdialog" : "dialog"}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={spec.body ? bodyId : undefined}
        className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl"
      >
        <h2 id={titleId} className="text-lg font-bold text-slate-900">
          {spec.title}
        </h2>
        {spec.body && (
          <div id={bodyId} className="mt-2 space-y-2 text-sm leading-relaxed text-slate-600">
            {spec.body}
          </div>
        )}

        <form
          className="mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            void confirm();
          }}
        >
          {spec.input && (
            <div className="mb-4">
              <label htmlFor={inputId} className="block text-sm font-semibold text-slate-700">
                {spec.input.label}
              </label>
              <input
                id={inputId}
                ref={field}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setError("");
                }}
                disabled={busy}
                autoComplete="off"
                spellCheck={false}
                placeholder={spec.input.placeholder}
                maxLength={80}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:bg-slate-50"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="mb-4 rounded-xl bg-rose-50 px-3 py-2.5 text-sm font-medium text-rose-700">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              ref={cancel}
              type="button"
              onClick={onClose}
              disabled={busy}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!ready}
              aria-busy={busy}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white disabled:opacity-50 ${
                spec.danger ? "bg-rose-600 hover:bg-rose-700" : "bg-indigo-600 hover:bg-indigo-700"
              }`}
            >
              {busy && <Loader2 size={15} className="animate-spin" />}
              {busy ? (spec.busyLabel ?? "Saving…") : spec.confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

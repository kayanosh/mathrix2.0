/**
 * What a teacher's confirm-or-type box asks for, and when its button may be
 * pressed. The box itself is components/homework/ActionDialog.tsx.
 *
 * These replaced the browser's own pop-ups (window.prompt and confirm), which
 * look like a warning from the browser rather than part of the page, cannot be
 * styled or read by a screen reader as part of the page, and close with no
 * answer when pressed past.
 */
import type { ReactNode } from "react";

export interface DialogSpec {
  title: string;
  /** What will happen, in plain words. */
  body?: ReactNode;
  /** A box to type in: a new name, or the name typed to confirm a delete. */
  input?: {
    label: string;
    initial?: string;
    placeholder?: string;
    /** The button stays off until this is typed (any case, any spacing). For deletes. */
    mustMatch?: string;
    /** The button stays off until the text differs from `initial`. For renames. */
    mustChange?: boolean;
  };
  confirmLabel: string;
  /** Shown on the button while the change is being saved. */
  busyLabel?: string;
  /** A red button, for something that cannot be undone. */
  danger?: boolean;
  /**
   * Makes the change. Resolves with an error message to show in the box, or
   * null when it worked and the box should close.
   */
  onConfirm: (value: string) => Promise<string | null>;
}

const tidy = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();

/** Whether the confirm button may be pressed with this text in the box. */
export function canConfirm(spec: Pick<DialogSpec, "input">, value: string): boolean {
  const input = spec.input;
  if (!input) return true;
  if (input.mustMatch !== undefined) return tidy(value) !== "" && tidy(value) === tidy(input.mustMatch);
  if (!value.trim()) return false;
  if (input.mustChange) return value.trim() !== (input.initial ?? "").trim();
  return true;
}

"use client";

/** Hands the browser a file to save. Used for the marks as a spreadsheet file. */
export function downloadText(filename: string, text: string, type = "text/csv;charset=utf-8"): void {
  // The mark at the front tells a spreadsheet the file is UTF-8, so a name like "Zoë" survives.
  const blob = new Blob(["﻿", text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A name safe to use for a file: letters, digits and dashes. */
export function fileName(...parts: string[]): string {
  return parts
    .join(" ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

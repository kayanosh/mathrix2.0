/**
 * Handwriting timing — pure helpers shared by the write-in components and the
 * tutor's playback loop, so the pause before narration always matches how long
 * the "ink" actually takes to appear on the board.
 *
 * All estimates are millisecond durations derived from how many visible
 * symbols get drawn, clamped so a huge block never stalls playback and a tiny
 * one never feels instant.
 */

/** Per-character pace for plain handwritten text. */
export const HAND_CHAR_MS = 32;
/**
 * Per-symbol pace for KaTeX ink (maths symbols are slower to draw).
 *
 * This was 45, which wrote "3x + 7 = 25" in about a third of a second: fine
 * for a fade, far too quick to watch a pen do it. At 100 a line of working
 * takes around a second — brisk, but visibly written.
 */
export const MATH_CHAR_MS = 100;
/** Pause between finishing a line and starting the note beside it. */
export const NOTE_GAP_MS = 180;
/** Per-cell pace when writing digits into a column-method grid. */
export const CELL_WRITE_MS = 160;

function clamp(ms: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(ms)));
}

/**
 * Roughly how many symbols a LaTeX string draws on the board.
 * Meta arguments (\htmlId ids, \textcolor colours) are invisible, \text{...}
 * counts its content, and every other command counts as one drawn symbol
 * (\frac draws a bar, \sqrt draws a radical, ...).
 */
export function visibleLatexLength(latex: string): number {
  let s = latex;
  s = s.replace(/\\htmlId\{[^}]*\}/g, "");
  s = s.replace(/\\htmlClass\{[^}]*\}/g, "");
  s = s.replace(/\\textcolor\{[^}]*\}/g, "");
  s = s.replace(/\\phantom\{[^}]*\}/g, "");
  s = s.replace(/\\text\{([^}]*)\}/g, "$1");
  s = s.replace(/\\[a-zA-Z]+/g, "#");
  s = s.replace(/[{}\s]/g, "");
  return s.length;
}

/** How long the KaTeX left-to-right ink sweep takes for a LaTeX string. */
export function estimateMathWriteMs(latex: string): number {
  return clamp(visibleLatexLength(latex) * MATH_CHAR_MS, 250, 2500);
}

/**
 * How long a mixed text string (may contain $...$ maths) takes to handwrite.
 */
export function estimateTextWriteMs(text: string): number {
  if (!text) return 300;
  const parts = text.split(/\$([^$]+?)\$/g);
  let ms = 0;
  parts.forEach((part, i) => {
    ms +=
      i % 2 === 0
        ? part.length * HAND_CHAR_MS
        : visibleLatexLength(part) * MATH_CHAR_MS;
  });
  return clamp(ms, 300, 3500);
}

/**
 * How long the teacher's margin note for a line of working adds to the writing:
 * the pause after the line, then the note itself.
 */
export function estimateNoteWriteMs(note: string): number {
  if (!note) return 0;
  return NOTE_GAP_MS + clamp(note.length * HAND_CHAR_MS, 200, 2000);
}

/** Longest a single run of handwritten words may take to write, however long it is. */
export const MAX_TEXT_RUN_MS = 3500;

/** How long one run of plain handwritten text takes at `charMs` a letter. */
export function textRunMs(text: string, charMs: number = HAND_CHAR_MS): number {
  return Math.min(text.length * charMs, MAX_TEXT_RUN_MS);
}

/**
 * How long a sentence with maths in it takes to write, exactly as
 * HandwrittenInline writes it: each run of words, then each piece of maths,
 * one after another.
 */
export function inlineWriteMs(text: string, charMs: number = HAND_CHAR_MS): number {
  if (!text) return 0;
  return text.split(/\$([^$]+?)\$/g).reduce(
    (ms, part, i) => ms + (i % 2 === 0 ? textRunMs(part, charMs) : estimateMathWriteMs(part)),
    0,
  );
}

/**
 * A paragraph as sentences, each to go on its own line. Maths between $…$ is
 * never split ("$3.5$" is one number, not the end of a sentence).
 */
export function sentencesOf(text: string): string[] {
  const held: string[] = [];
  const masked = text.replace(/\$[^$]+\$/g, (m) => {
    held.push(m);
    return `\u0000${held.length - 1}\u0000`;
  });
  return masked
    .split(/(?<=[.!?✓])\s+(?=["'(\u0000A-Z0-9])/)
    .map((part) => part.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => held[Number(i)]).trim())
    .filter(Boolean);
}

/** How long writing `keyCount` grid cells/carries/notes of a column step takes. */
export function estimateColumnStepWriteMs(keyCount: number): number {
  return clamp(250 + keyCount * CELL_WRITE_MS, 400, 2500);
}

/** True when the user asked the OS to minimise motion — skip write-in effects. */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

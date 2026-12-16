import type { CSSProperties } from "react";

/**
 * The sheet Mr Mathrix writes on: white ruled paper with a red margin line,
 * in his hand (Patrick Hand, --font-hand) and dark blue ink. The chat's
 * answers (components/whiteboard/PaperBoard.tsx) and the A-level worked
 * examples share it, so working always looks the same.
 */

/** A line of writing is one ruled line, this many px tall. */
export const PAPER_LINE = 38;
export const PAPER_INK = "#1e2a5a";

export const PAPER_STYLE: CSSProperties = {
  backgroundColor: "#ffffff",
  backgroundImage: [
    "linear-gradient(90deg, transparent 39px, rgba(248,113,113,0.5) 39px, rgba(248,113,113,0.5) 40.5px, transparent 40.5px)",
    `repeating-linear-gradient(180deg, transparent 0px, transparent ${PAPER_LINE - 1}px, rgba(96,165,250,0.18) ${PAPER_LINE - 1}px, rgba(96,165,250,0.18) ${PAPER_LINE}px)`,
  ].join(", "),
  backgroundPosition: "0 20px",
  fontFamily: "var(--font-hand)",
  color: PAPER_INK,
};

/** The sheet's edge and shadow. */
export const PAPER_SHEET = "rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.05),0_14px_34px_-18px_rgba(15,23,42,0.25)]";

/** Lines of handwriting on the rules. */
export const PAPER_PROSE = "text-[20px] leading-[38px] sm:text-[21px]";

/**
 * The student's exam board, chosen on the hub and kept in this browser, so the
 * mocks and past papers can open at their board's papers.
 */
import { BOARD_SLUGS, type BoardSlug } from "@/lib/alevel/boards";

const KEY = "mathrix_alevel_board";
/** Sent on window when the board changes, so every picker on the page agrees. */
export const BOARD_EVENT = "mathrix-alevel-board";

export function isBoardSlug(v: unknown): v is BoardSlug {
  return typeof v === "string" && Object.hasOwn(BOARD_SLUGS, v);
}

export function loadMyBoard(): BoardSlug | null {
  try {
    const v = localStorage.getItem(KEY);
    return isBoardSlug(v) ? v : null;
  } catch {
    return null;
  }
}

/** The board by name ("Edexcel"), for Mr Mathrix; undefined when none is chosen. */
export function myBoardName(): string | undefined {
  const slug = loadMyBoard();
  return slug ? BOARD_SLUGS[slug] : undefined;
}

export function saveMyBoard(board: BoardSlug | null): void {
  try {
    if (board) localStorage.setItem(KEY, board);
    else localStorage.removeItem(KEY);
  } catch {
    /* storage blocked: the choice lasts this visit */
  }
  window.dispatchEvent(new CustomEvent(BOARD_EVENT, { detail: board }));
}

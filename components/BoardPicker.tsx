"use client";

import { useEffect, useState } from "react";
import { GCSE_SYLLABUS, type SyllabusBoard } from "@/lib/syllabus";

/** Every board Mathrix teaches, GCSE and International GCSE. */
export const STUDY_BOARDS = Object.keys(GCSE_SYLLABUS) as SyllabusBoard[];

/** The same key the tutor and the topics page use, so a pupil chooses once. */
const BOARD_KEY = "mathrix_exam_board";

/**
 * Whether a topic is on this board. A topic with no list is on every board;
 * one with a list (set notation, calculus) only on the boards named.
 */
export function onBoard(boards: readonly string[] | undefined, board: string): boolean {
  return !boards || boards.includes(board);
}

/** The pupil's board, read after the first render so it matches the server's page. */
export function useStudyBoard(): [SyllabusBoard, (board: SyllabusBoard) => void] {
  const [board, setBoard] = useState<SyllabusBoard>("AQA");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(BOARD_KEY);
      if (saved && (STUDY_BOARDS as string[]).includes(saved)) queueMicrotask(() => setBoard(saved as SyllabusBoard));
    } catch {
      /* storage blocked: keep AQA */
    }
  }, []);
  const choose = (next: SyllabusBoard) => {
    setBoard(next);
    try {
      localStorage.setItem(BOARD_KEY, next);
    } catch {
      /* storage blocked */
    }
  };
  return [board, choose];
}

/** A row of board buttons. */
export default function BoardPicker({ board, onChange }: { board: SyllabusBoard; onChange: (board: SyllabusBoard) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Exam board">
      {STUDY_BOARDS.map((b) => (
        <button
          key={b}
          type="button"
          onClick={() => onChange(b)}
          aria-pressed={board === b}
          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
            board === b ? "bg-indigo-600 text-white" : "bg-white text-gray-600 hover:text-gray-900 border border-gray-200"
          }`}
        >
          {b}
        </button>
      ))}
    </div>
  );
}

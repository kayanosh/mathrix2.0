"use client";

/**
 * On the mocks page: the student's board's papers first and alone, with the
 * other boards a click away. The board is chosen here or on the hub (lib/alevel/my-board.ts).
 */
import { useEffect, useState, type ReactNode } from "react";
import { BOARD_SLUGS, type BoardSlug } from "@/lib/alevel/boards";
import { BOARD_EVENT, isBoardSlug, loadMyBoard, saveMyBoard } from "@/lib/alevel/my-board";

export default function BoardFilter({ sections, intro }: { sections: Array<{ slug: BoardSlug; node: ReactNode }>; intro?: string }) {
  const [board, setBoard] = useState<BoardSlug | null>(null);
  const [all, setAll] = useState(false);

  useEffect(() => {
    const first = setTimeout(() => {
      // A link to one board (#aqa) opens on it.
      const hash = window.location.hash.slice(1);
      setBoard(isBoardSlug(hash) ? hash : loadMyBoard());
    }, 0);
    const onBoard = (e: Event) => setBoard(isBoardSlug((e as CustomEvent).detail) ? (e as CustomEvent).detail : null);
    window.addEventListener(BOARD_EVENT, onBoard);
    return () => {
      clearTimeout(first);
      window.removeEventListener(BOARD_EVENT, onBoard);
    };
  }, []);

  const shown = board && !all ? sections.filter((s) => s.slug === board) : board ? [...sections].sort((a, b) => Number(b.slug === board) - Number(a.slug === board)) : sections;

  return (
    <div className="mt-6">
      {intro && <p className="mb-3 max-w-2xl text-sm text-gray-600">{intro}</p>}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Your exam board">
        <span className="text-sm font-semibold text-gray-700">Your board:</span>
        {(Object.entries(BOARD_SLUGS) as Array<[BoardSlug, string]>).map(([slug, name]) => (
          <button
            key={slug}
            type="button"
            aria-pressed={board === slug}
            onClick={() => {
              saveMyBoard(slug);
              setAll(false);
            }}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${board === slug ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-gray-700 ring-gray-200 hover:ring-indigo-300"}`}
          >
            {name}
          </button>
        ))}
        {board && (
          <button type="button" onClick={() => setAll((a) => !a)} className="ml-1 text-sm font-semibold text-indigo-600 hover:underline">
            {all ? "Just my board" : "Show every board"}
          </button>
        )}
      </div>
      {shown.map((s) => (
        <div key={s.slug}>{s.node}</div>
      ))}
    </div>
  );
}

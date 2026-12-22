"use client";

/**
 * On the past papers page, opened without a board or a year: go to the
 * student's own board (lib/alevel/my-board.ts) and year (lib/alevel/my-year.ts).
 */
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { loadMyBoard } from "@/lib/alevel/my-board";
import { loadMyYear, type SchoolYear } from "@/lib/alevel/my-year";

export default function MyBoardRedirect({ shown, shownYear }: { shown: string; shownYear?: SchoolYear }) {
  const router = useRouter();
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let changed = false;
    const board = loadMyBoard();
    if (!params.has("board") && board && board !== shown) {
      params.set("board", board);
      changed = true;
    }
    const year = loadMyYear();
    if (shownYear && !params.has("year") && !params.has("level") && year && year !== shownYear) {
      params.set("year", String(year));
      changed = true;
    }
    if (changed) router.replace(`/a-level/past-papers?${params.toString()}`);
  }, [router, shown, shownYear]);
  return null;
}

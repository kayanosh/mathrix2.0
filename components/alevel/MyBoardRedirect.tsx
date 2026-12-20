"use client";

/** On the past papers page, opened without a board: go to the student's own board (lib/alevel/my-board.ts). */
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { loadMyBoard } from "@/lib/alevel/my-board";

export default function MyBoardRedirect({ shown }: { shown: string }) {
  const router = useRouter();
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("board")) return;
    const mine = loadMyBoard();
    if (mine && mine !== shown) {
      params.set("board", mine);
      router.replace(`/a-level/past-papers?${params.toString()}`);
    }
  }, [router, shown]);
  return null;
}

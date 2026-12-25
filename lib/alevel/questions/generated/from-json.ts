import type { ALevelQuestion } from "@/lib/alevel/question";

/**
 * A topic's kept drafts, as read from JSON. JSON has no infinity, so an
 * interval with no end ("x > 5") is stored with null there: put it back.
 */
export function fromJson(raw: unknown): ALevelQuestion[] {
  return (raw as ALevelQuestion[]).map((q) =>
    q.accept.kind === "interval"
      ? { ...q, accept: { ...q.accept, intervals: q.accept.intervals.map(([a, b, c, d]) => [a ?? -Infinity, b ?? Infinity, c, d] as [number, number, boolean, boolean]) } }
      : q,
  );
}

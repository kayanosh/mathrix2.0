import { NextRequest, NextResponse } from "next/server";
import { GRADES, topicsInGrade, type Grade } from "@/lib/grade-topics";
import { lookupGradeSheet } from "@/lib/grade-sheet-writing";
import { buildGradeExam } from "@/lib/grade-exam";
import type { GradeSheet } from "@/lib/grade-sheets";

export const dynamic = "force-dynamic";

/**
 * GET /api/grade-exam?grade=5&board=AQA – the end-of-grade exam: every topic
 * in the grade, from the saved, checked topic sheets (lib/grade-exam.ts).
 * The board only decides whether its own topics (International GCSE) are in.
 */
export async function GET(req: NextRequest) {
  const grade = Number(req.nextUrl.searchParams.get("grade")) as Grade;
  if (!GRADES.includes(grade)) return NextResponse.json({ error: "There is no such grade." }, { status: 400 });
  const board = (req.nextUrl.searchParams.get("board") || "AQA").slice(0, 40);

  // A topic of one board only (International GCSE) is in only for that board.
  const topics = topicsInGrade(grade).filter((t) => !t.boards || t.boards.includes(board));
  const loaded = await Promise.all(topics.map(async (t) => [t.id, await lookupGradeSheet(t)] as const));
  const sheets = new Map(loaded.filter((e): e is readonly [string, GradeSheet] => e[1] !== null));
  const exam = buildGradeExam(grade, topics, sheets);
  if (exam.questions.length === 0) {
    return NextResponse.json({ error: "This grade's questions aren't ready yet. Open one of its topics first, then try again." }, { status: 404 });
  }
  // The sheets change only when a topic is rewritten, so a few minutes' caching is safe.
  return NextResponse.json({ exam }, { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" } });
}

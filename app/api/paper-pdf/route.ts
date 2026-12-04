import { NextRequest, NextResponse } from "next/server";
import { findPaper, isOfficialUrl } from "@/lib/paper-solutions";

export const maxDuration = 60;

/**
 * GET /api/paper-pdf?paper=<id>
 *
 * The exam board's own question paper, for the worked solutions to be written
 * on (components/exam/HandwrittenPaper.tsx). Only a paper on the list, and only
 * from the board's own site: AQA and OCR do not let a browser load their PDFs
 * from another site, so it is passed through here, and Vercel keeps a copy.
 */
export async function GET(req: NextRequest) {
  const paper = findPaper(req.nextUrl.searchParams.get("paper"));
  if (!paper || !isOfficialUrl(paper.board, paper.questionPaper)) {
    return NextResponse.json({ error: "That paper is not on our list." }, { status: 404 });
  }
  const upstream = await fetch(paper.questionPaper, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; Mathrix)" },
    signal: AbortSignal.timeout(40_000),
  }).catch(() => null);
  if (!upstream?.ok || !upstream.body) {
    return NextResponse.json({ error: "The exam board's site did not send the paper. Try again soon." }, { status: 502 });
  }
  // Streamed, so a large paper is not held in memory or cut off at a size limit.
  return new Response(upstream.body, {
    headers: {
      "Content-Type": "application/pdf",
      // A published paper never changes: keep it at the edge for a year.
      "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable",
    },
  });
}

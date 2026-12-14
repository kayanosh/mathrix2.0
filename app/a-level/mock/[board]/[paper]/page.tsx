import { Suspense } from "react";
import { notFound } from "next/navigation";
import PrintPaper from "@/components/alevel/PrintPaper";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { BOARD_SLUGS, MOCK_VERSIONS, mockPaper, year12Mock, type BoardSlug, type Year12Paper } from "@/lib/alevel/exams";

type Params = { params: Promise<{ board: string; paper: string }>; searchParams: Promise<{ v?: string }> };

async function build({ params, searchParams }: Params) {
  const { board, paper } = await params;
  const requested = Number((await searchParams).v ?? 1);
  const version = (MOCK_VERSIONS as readonly number[]).includes(requested) ? requested : 1;
  if (board === "year-12") {
    if (paper !== "pure" && paper !== "applied") return null;
    return { built: year12Mock(paper as Year12Paper, version, ALEVEL_QUESTIONS), board, paper, version };
  }
  if (!(board in BOARD_SLUGS)) return null;
  return { built: mockPaper(board as BoardSlug, paper, version, ALEVEL_QUESTIONS), board, paper, version };
}

export async function generateMetadata(props: Params) {
  const found = await build(props);
  return { title: found?.built ? `${found.built.title} · A-level Maths · Mathrix` : "A-level Maths · Mathrix" };
}

/** A mock paper: /a-level/mock/aqa/1?v=2, or /a-level/mock/year-12/pure. */
export default async function ALevelMockPage(props: Params) {
  const found = await build(props);
  if (!found?.built) notFound();
  const { built, board, paper } = found;
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <Suspense fallback={null}>
        <PrintPaper
          paper={built}
          back={{ href: "/a-level/mocks", label: "All mock papers" }}
          path={`/a-level/mock/${board}/${paper}`}
          documentTitle={`A-level Maths - ${built.title}`}
          instructions={[
            `Allow ${built.minutes === 120 ? "2 hours" : `${built.minutes} minutes`}. You may use a calculator.`,
            "Answer every question, in any order. Show all your working: most of the marks are for the method.",
            "Use g = 9.8 m s⁻² where a value is needed.",
            "When you finish, mark your answers with the answer sheet and add up your score.",
          ]}
        />
      </Suspense>
    </div>
  );
}

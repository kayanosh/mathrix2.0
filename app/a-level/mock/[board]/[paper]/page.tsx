import { Suspense } from "react";
import { notFound } from "next/navigation";
import PrintPaper from "@/components/alevel/PrintPaper";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { buildMock } from "@/lib/alevel/exams";

type Params = { params: Promise<{ board: string; paper: string }>; searchParams: Promise<{ v?: string }> };

async function build({ params, searchParams }: Params) {
  const { board, paper } = await params;
  const found = buildMock(board, paper, Number((await searchParams).v ?? 1), ALEVEL_QUESTIONS);
  return found ? { ...found, board, paper } : null;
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
            "Number every answer. When you finish, open this paper online on Mathrix, choose \"Done it on paper?\" and photograph your pages: Mr Mathrix marks it for you.",
          ]}
        />
      </Suspense>
    </div>
  );
}

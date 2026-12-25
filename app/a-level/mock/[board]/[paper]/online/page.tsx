import { notFound } from "next/navigation";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import OnlineExam from "@/components/alevel/OnlineExam";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { ALEVEL_TOPICS } from "@/lib/alevel/syllabus";
import { BOARD_SLUGS, type BoardSlug } from "@/lib/alevel/boards";
import { EDEXCEL_AS_SLUG, buildMock } from "@/lib/alevel/exams";

type Params = { params: Promise<{ board: string; paper: string }>; searchParams: Promise<{ v?: string }> };

export async function generateMetadata({ params, searchParams }: Params) {
  const { board, paper } = await params;
  const found = buildMock(board, paper, Number((await searchParams).v ?? 1), ALEVEL_QUESTIONS);
  return { title: found?.built ? `${found.built.title} (online) · A-level Maths · Mathrix` : "A-level Maths · Mathrix" };
}

/** A mock paper sat online, timed and marked: /a-level/mock/aqa/1/online?v=2. */
export default async function ALevelOnlineMockPage({ params, searchParams }: Params) {
  const { board, paper } = await params;
  const found = buildMock(board, paper, Number((await searchParams).v ?? 1), ALEVEL_QUESTIONS);
  if (!found?.built) notFound();
  const query = `?v=${found.version}`;
  return (
    <div className="min-h-screen bg-gray-50/60 text-gray-900">
      <ALevelHeader back={{ href: "/a-level/mocks", label: "Mock papers" }} />
      <OnlineExam
        paper={found.built}
        path={`/a-level/mock/${board}/${paper}${query}`}
        kind="mock"
        back={{ href: "/a-level/mocks", label: "All mock papers" }}
        printHref={`/a-level/mock/${board}/${paper}${query}`}
        level={board === "year-12" || board === EDEXCEL_AS_SLUG ? "AS" : "A-level"}
        board={board === EDEXCEL_AS_SLUG ? "Edexcel" : board in BOARD_SLUGS ? BOARD_SLUGS[board as BoardSlug] : null}
        topicNames={Object.fromEntries(ALEVEL_TOPICS.map((t) => [t.id, t.name]))}
      />
    </div>
  );
}

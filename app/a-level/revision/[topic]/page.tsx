import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, ArrowRight, Calculator, ClipboardCheck, Lightbulb, PencilLine } from "lucide-react";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import ALevelDiagram from "@/components/alevel/ALevelDiagram";
import InlineMath from "@/components/InlineMath";
import { ALEVEL_TOPICS, alevelTopicById } from "@/lib/alevel/syllabus";
import { gradeOfTopic } from "@/lib/alevel/grades";
import { revisionExamples, revisionNotes, type WorkedExample } from "@/lib/alevel/revision";
import { PAPER_PROSE, PAPER_SHEET, PAPER_STYLE } from "@/lib/paper-style";

export function generateStaticParams() {
  return ALEVEL_TOPICS.map((t) => ({ topic: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }) {
  const topic = alevelTopicById((await params).topic);
  return topic
    ? { title: `${topic.name} revision · A-level Maths · Mathrix`, description: `${topic.summary} Key ideas and five worked examples with full working.` }
    : { title: "A-level Maths revision · Mathrix" };
}

const SET_LABEL = { "warm-up": "Warm-up", practice: "Practice", exam: "Exam-style" } as const;

/**
 * A worked example written out by hand on ruled paper, the same sheet and hand
 * as Mr Mathrix's answers in the chat: the question, the working a line at a
 * time, and the answer underlined. The working folds away to try it first.
 */
function Example({ example, n }: { example: WorkedExample; n: number }) {
  const { question: q, steps } = example;
  return (
    <li>
      <div className="mb-2 flex flex-wrap items-center gap-2 px-1 text-xs">
        <span className="font-bold text-gray-900">Example {n}</span>
        <span className="rounded-full bg-white px-2 py-0.5 font-medium text-gray-600 ring-1 ring-gray-200">{SET_LABEL[q.set]}</span>
        <span className="text-gray-500">{q.subtopic}</span>
        <span className="ml-auto flex items-center gap-2 text-gray-500">
          {q.calculator ? (
            <span className="inline-flex items-center gap-1">
              <Calculator size={13} /> Calculator
            </span>
          ) : (
            <span>No calculator</span>
          )}
          <span>
            · {q.marks} mark{q.marks === 1 ? "" : "s"}
          </span>
        </span>
      </div>
      <article className={`paper-sheet relative overflow-hidden ${PAPER_SHEET}`} style={PAPER_STYLE} aria-label={`Example ${n}`}>
        <div className="flex flex-col gap-4 py-6 pl-14 pr-5 sm:pl-16 sm:pr-10">
          <div>
            <p className="text-xl leading-[38px] text-slate-500">Question</p>
            <div className={PAPER_PROSE}>
              <InlineMath text={q.question} />
            </div>
            {q.diagram && (
              <div className="mt-2 font-sans">
                <ALevelDiagram diagram={q.diagram} />
              </div>
            )}
          </div>
          <details open className="group">
            <summary className="flex cursor-pointer list-none items-baseline gap-3 select-none">
              <span className="text-xl leading-[38px] text-slate-500">{steps ? "Working" : "Model answer"}</span>
              <span className="font-sans text-xs font-medium text-indigo-600 hover:underline">
                <span className="group-open:hidden">Show</span>
                <span className="hidden group-open:inline">Hide to try it first</span>
              </span>
            </summary>
            {steps ? (
              <>
                <ol>
                  {steps.map((step, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="mt-[5px] inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#1e2a5a] text-lg leading-none">
                        {i + 1}
                      </span>
                      <span className={`min-w-0 ${PAPER_PROSE}`}>
                        <InlineMath text={step} />
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="mt-2">
                  <p className="text-xl leading-[38px] text-emerald-700">Answer</p>
                  <p className="text-[24px] leading-[1.7] sm:text-[26px]">
                    <span className="border-b-[3px] border-emerald-500/70 pb-0.5 [box-decoration-break:clone]">
                      <InlineMath text={q.answer} />
                    </span>
                  </p>
                </div>
              </>
            ) : (
              <div className={PAPER_PROSE}>
                <InlineMath text={q.answer} />
              </div>
            )}
          </details>
        </div>
      </article>
    </li>
  );
}

/** One topic's revision: key ideas, pictures, common mistakes, and five worked examples. */
export default async function ALevelTopicRevisionPage({ params }: { params: Promise<{ topic: string }> }) {
  const topic = alevelTopicById((await params).topic);
  if (!topic) notFound();
  const notes = revisionNotes(topic.id);
  const examples = revisionExamples(topic.id);
  const grade = gradeOfTopic(topic.id);
  const at = ALEVEL_TOPICS.findIndex((t) => t.id === topic.id);
  const prev = ALEVEL_TOPICS[at - 1];
  const next = ALEVEL_TOPICS[at + 1];

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/50 via-white to-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level/revision", label: "Revision" }} />
      <main className="max-w-3xl mx-auto px-4 py-8 sm:py-10">
        <p className="text-sm font-semibold text-indigo-600">
          Year {topic.year} · {topic.strand}
          {grade && <span className="ml-2 rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-700">Grade {grade}</span>}
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-gray-900">{topic.name}</h1>
        <p className="mt-2 text-gray-600">{topic.summary}</p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {topic.subtopics.map((s) => (
            <li key={s} className="rounded-full bg-white px-2.5 py-1 text-xs text-gray-600 ring-1 ring-gray-200">
              {s}
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href={`/a-level/topics/${topic.id}`} className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
            <PencilLine size={16} /> Practise this topic
          </Link>
          <Link
            href={`/a-level/exam/${topic.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:border-indigo-300"
          >
            <ClipboardCheck size={16} /> Topic exam
          </Link>
        </div>

        {notes && (
          <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-5" aria-labelledby="key-ideas">
            <h2 id="key-ideas" className="flex items-center gap-2 text-lg font-bold text-gray-900">
              <Lightbulb size={18} className="text-amber-500" /> Key ideas
            </h2>
            <ul className="mt-3 space-y-2.5">
              {notes.ideas.map((idea, i) => (
                <li key={i} className="flex gap-3 text-gray-800 leading-relaxed">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" aria-hidden />
                  <span className="min-w-0">
                    <InlineMath text={idea} />
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {notes?.pictures?.length ? (
          <section className={`mt-4 grid gap-4 ${notes.pictures.length > 1 ? "sm:grid-cols-2" : ""}`} aria-label="Pictures">
            {notes.pictures.map((p, i) => (
              <figure key={i} className="rounded-2xl border border-gray-200 bg-white p-4">
                <ALevelDiagram diagram={p.picture} />
                <figcaption className="mt-2 text-sm text-gray-600">
                  <InlineMath text={p.caption} />
                </figcaption>
              </figure>
            ))}
          </section>
        ) : null}

        {notes?.mistakes.length ? (
          <section className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-5" aria-labelledby="mistakes">
            <h2 id="mistakes" className="flex items-center gap-2 text-base font-bold text-amber-900">
              <AlertTriangle size={17} /> Common mistakes
            </h2>
            <ul className="mt-2 space-y-1.5 text-sm text-amber-950">
              {notes.mistakes.map((m, i) => (
                <li key={i}>
                  <InlineMath text={m} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="mt-10" aria-labelledby="examples">
          <h2 id="examples" className="text-xl font-bold text-gray-900">
            Worked examples
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            From warm-up to exam-style. Every answer has been checked. Try each one first, then compare your working, step by step.
          </p>
          <ol className="mt-4 space-y-8">
            {examples.map((e, i) => (
              <Example key={e.question.id} example={e} n={i + 1} />
            ))}
          </ol>
        </section>

        <nav className="mt-10 grid gap-3 sm:grid-cols-2" aria-label="Other topics">
          {prev ? (
            <Link href={`/a-level/revision/${prev.id}`} className="rounded-xl border border-gray-200 bg-white p-4 hover:border-indigo-300">
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <ArrowLeft size={13} /> Previous
              </span>
              <span className="mt-0.5 block font-semibold text-gray-900">{prev.name}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={`/a-level/revision/${next.id}`} className="rounded-xl border border-gray-200 bg-white p-4 text-right hover:border-indigo-300">
              <span className="flex items-center justify-end gap-1 text-xs text-gray-500">
                Next <ArrowRight size={13} />
              </span>
              <span className="mt-0.5 block font-semibold text-gray-900">{next.name}</span>
            </Link>
          )}
        </nav>
      </main>
    </div>
  );
}

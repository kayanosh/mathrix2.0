import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, ArrowRight, BookOpen, Calculator, Check, CheckCircle2, ClipboardCheck, Lightbulb, PencilLine } from "lucide-react";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import ALevelDiagram from "@/components/alevel/ALevelDiagram";
import LessonCheck from "@/components/alevel/LessonCheck";
import Prerequisites from "@/components/alevel/Prerequisites";
import InlineMath from "@/components/InlineMath";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { lessonCheck } from "@/lib/alevel/lesson-check";
import { OBJECTIVES } from "@/lib/alevel/objectives";
import { ALEVEL_TOPICS, alevelTopicById } from "@/lib/alevel/syllabus";
import { GRADE_COLOUR, gradeName, gradeOfTopic } from "@/lib/alevel/grades";
import { revisionNotes, revisionSections, subtopicSlug, type RevisionSection, type WorkedExample } from "@/lib/alevel/revision";
import { PAPER_PROSE, PAPER_SHEET, PAPER_STYLE } from "@/lib/paper-style";

export function generateStaticParams() {
  return ALEVEL_TOPICS.map((t) => ({ topic: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }) {
  const topic = alevelTopicById((await params).topic);
  return topic
    ? { title: `${topic.name} revision · A-level Maths · Mathrix`, description: `${topic.summary} A lesson for every subtopic, with worked examples and full working.` }
    : { title: "A-level Maths revision · Mathrix" };
}

/** The lesson's handwriting: a size smaller on a phone, so a line of maths fits the sheet. */
const LESSON_PROSE = "text-[18px] leading-[38px] sm:text-[21px]";

const SET_LABEL = { "warm-up": "Warm-up", practice: "Practice", exam: "Exam-style", challenge: "Challenge" } as const;

/**
 * A worked example written out by hand on ruled paper, the same sheet and hand
 * as Mr Mathrix's answers in the chat: the question, the working a line at a
 * time, and the answer underlined. The working folds away to try it first.
 */
function Example({ example, label, open }: { example: WorkedExample; label: string; open: boolean }) {
  const { question: q, steps } = example;
  return (
    <li>
      <div className="mb-2 flex flex-wrap items-center gap-2 px-1 text-xs">
        <span className="font-bold text-gray-900">{label}</span>
        <span className="rounded-full bg-white px-2 py-0.5 font-medium text-gray-600 ring-1 ring-gray-200">{SET_LABEL[q.set]}</span>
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
      <article className={`paper-sheet relative overflow-hidden ${PAPER_SHEET}`} style={PAPER_STYLE} aria-label={label}>
        <div className="flex flex-col gap-4 overflow-x-auto py-6 pl-12 pr-3 sm:pl-16 sm:pr-10">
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
          <details open={open} className="group">
            <summary className="flex cursor-pointer list-none items-baseline gap-3 select-none">
              <span className="text-xl leading-[38px] text-slate-500">{steps ? "Working" : "Model answer"}</span>
              <span className="font-sans text-xs font-medium text-indigo-600 hover:underline">
                <span className="group-open:hidden">{open ? "Show" : "Try it first, then show"}</span>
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

/** One subtopic's lesson: key points and the watch-out written on paper, then a worked example and one to try. */
function Lesson({ section, n, topicId }: { section: RevisionSection; n: number; topicId: string }) {
  const { subtopic, notes, examples } = section;
  const practise = `/a-level/topics/${topicId}?sub=${encodeURIComponent(subtopic)}`;
  return (
    <section id={subtopicSlug(subtopic)} aria-labelledby={`h-${subtopicSlug(subtopic)}`} className="scroll-mt-24 border-t border-gray-200 pt-8 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">{n}</span>
        <h2 id={`h-${subtopicSlug(subtopic)}`} className="min-w-0 flex-1 text-xl font-bold text-gray-900">
          {subtopic}
        </h2>
        <Link href={practise} className="hidden items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-gray-700 hover:border-indigo-300 sm:inline-flex">
          <PencilLine size={14} /> Practise
        </Link>
      </div>

      {notes && (
        <article className={`paper-sheet relative mt-4 overflow-hidden ${PAPER_SHEET}`} style={PAPER_STYLE} aria-label={`${subtopic}: key points`}>
          <div className="overflow-x-auto py-6 pl-12 pr-3 sm:pl-16 sm:pr-10">
            <p className="text-xl leading-[38px] text-slate-500">Key points</p>
            <ol>
              {notes.points.map((point, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-[15px] h-2 w-2 shrink-0 rounded-full bg-[#1e2a5a]" aria-hidden />
                  <span className={`min-w-0 ${LESSON_PROSE}`}>
                    <InlineMath text={point} />
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-[19px] rounded-lg border-2 border-dashed border-rose-300 bg-rose-50/50 px-4 py-[7px] text-rose-900">
              <p className="text-xl leading-[38px] text-rose-700">Watch out!</p>
              <p className={LESSON_PROSE}>
                <InlineMath text={notes.watchOut} />
              </p>
            </div>
          </div>
        </article>
      )}

      {examples.length > 0 && (
        <ol className="mt-6 space-y-6">
          {examples.map((e, i) => (
            <Example key={e.question.id} example={e} label={i === 0 ? `Example ${n}.1` : `Your turn ${n}.${i + 1}`} open={i === 0} />
          ))}
        </ol>
      )}

      <Link
        href={practise}
        className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 px-4 py-3 text-sm hover:border-indigo-300 hover:bg-indigo-50"
      >
        <span>
          <span className="block font-semibold text-indigo-800">Practise this subtopic</span>
          <span className="block text-indigo-700/80">Marked questions on just this, warm-up to exam-style.</span>
        </span>
        <ArrowRight size={18} className="shrink-0 text-indigo-600" />
      </Link>
    </section>
  );
}

/** One topic's revision: an overview, then a lesson for every subtopic with worked examples. */
export default async function ALevelTopicRevisionPage({ params }: { params: Promise<{ topic: string }> }) {
  const topic = alevelTopicById((await params).topic);
  if (!topic) notFound();
  const notes = revisionNotes(topic.id);
  const sections = revisionSections(topic.id);
  const check = lessonCheck(ALEVEL_QUESTIONS, topic.id, new Set(sections.flatMap((s) => s.examples.map((e) => e.question.id))));
  const objectives = OBJECTIVES[topic.id] ?? [];
  const exampleCount = sections.reduce((n, s) => n + s.examples.length, 0);
  const grade = gradeOfTopic(topic.id);
  const at = ALEVEL_TOPICS.findIndex((t) => t.id === topic.id);
  const prev = ALEVEL_TOPICS[at - 1];
  const next = ALEVEL_TOPICS[at + 1];

  const contents = (
    <ol className="space-y-0.5">
      <li>
        <a href="#overview" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
          <BookOpen size={14} className="shrink-0 text-gray-400" /> Overview
        </a>
      </li>
      {sections.map((s, i) => (
        <li key={s.subtopic}>
          <a href={`#${subtopicSlug(s.subtopic)}`} className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
            <span className="mt-px flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700">{i + 1}</span>
            <span className="min-w-0">{s.subtopic}</span>
          </a>
        </li>
      ))}
      <li>
        <a href="#quick-check" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
          <CheckCircle2 size={14} className="shrink-0 text-gray-400" /> Quick check
        </a>
      </li>
    </ol>
  );

  return (
    <div className="min-h-screen bg-gray-50/60 text-gray-900">
      <ALevelHeader back={{ href: "/a-level/revision", label: "Revision" }} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <Link href="/a-level/revision" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900">
          <ArrowLeft size={14} /> All revision
        </Link>

        <header className="mt-3 rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-600 px-5 py-6 text-white sm:px-8 sm:py-7">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-indigo-100">
            Revision · Year {topic.year} · {topic.strand}
            {grade && <span className={`rounded-md px-1.5 text-xs font-extrabold ${GRADE_COLOUR[grade]}`}>{gradeName(grade, topic.year)}</span>}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{topic.name}</h1>
          <p className="mt-1.5 max-w-2xl text-indigo-50">{topic.summary}</p>
          <p className="mt-2 text-sm text-indigo-100">
            {sections.length} lessons · {exampleCount} worked examples, every answer checked
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Link href={`/a-level/topics/${topic.id}`} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">
              <PencilLine size={15} /> Practise
            </Link>
            <Link
              href={`/a-level/exam/${topic.id}/online`}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
            >
              <ClipboardCheck size={15} /> Topic exam
            </Link>
          </div>
        </header>

        {/* Contents on a phone (the sidebar on a wide screen) */}
        <details className="mt-4 rounded-2xl border border-gray-200 bg-white p-3 lg:hidden">
          <summary className="cursor-pointer select-none px-1 text-sm font-bold text-gray-900">In this topic: {sections.length} lessons</summary>
          <div className="mt-2">{contents}</div>
        </details>

        <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_17rem] [&>*]:min-w-0">
          <div className="space-y-10">
            <section id="overview" aria-labelledby="overview-h" className="scroll-mt-24">
              <h2 id="overview-h" className="text-xl font-bold text-gray-900">
                Overview
              </h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-gray-200 bg-white p-4">
                  <h3 className="text-sm font-bold text-gray-900">By the end you can</h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-gray-700">
                    {objectives.map((o) => (
                      <li key={o} className="flex gap-2">
                        <Check size={15} className="mt-0.5 shrink-0 text-green-600" />
                        <span className="min-w-0">
                          <InlineMath text={o} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Prerequisites topicId={topic.id} />
              </div>
              {notes && (
                <div className="mt-3 rounded-2xl border border-gray-200 bg-white p-5">
                  <h3 className="flex items-center gap-2 font-bold text-gray-900">
                    <Lightbulb size={18} className="text-amber-500" /> Key ideas
                  </h3>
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
                </div>
              )}

              {notes?.pictures?.length ? (
                <div className={`mt-4 grid gap-4 ${notes.pictures.length > 1 ? "sm:grid-cols-2" : ""}`}>
                  {notes.pictures.map((p, i) => (
                    <figure key={i} className="rounded-2xl border border-gray-200 bg-white p-4">
                      <ALevelDiagram diagram={p.picture} />
                      <figcaption className="mt-2 text-sm text-gray-600">
                        <InlineMath text={p.caption} />
                      </figcaption>
                    </figure>
                  ))}
                </div>
              ) : null}

              {notes?.mistakes.length ? (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
                  <h3 className="flex items-center gap-2 font-bold text-amber-900">
                    <AlertTriangle size={17} /> Common mistakes
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-amber-950">
                    {notes.mistakes.map((m, i) => (
                      <li key={i}>
                        <InlineMath text={m} />
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>

            {sections.map((section, i) => (
              <Lesson key={section.subtopic} section={section} n={i + 1} topicId={topic.id} />
            ))}

            {check.length > 0 && <LessonCheck topicId={topic.id} topicName={topic.name} questions={check} />}

            <nav className="grid gap-3 border-t border-gray-200 pt-8 sm:grid-cols-2" aria-label="Other topics">
              {prev ? (
                <Link href={`/a-level/revision/${prev.id}`} className="rounded-xl border border-gray-200 bg-white p-4 hover:border-indigo-300">
                  <span className="flex items-center gap-1 text-xs text-gray-500">
                    <ArrowLeft size={13} /> Previous topic
                  </span>
                  <span className="mt-0.5 block font-semibold text-gray-900">{prev.name}</span>
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link href={`/a-level/revision/${next.id}`} className="rounded-xl border border-gray-200 bg-white p-4 text-right hover:border-indigo-300">
                  <span className="flex items-center justify-end gap-1 text-xs text-gray-500">
                    Next topic <ArrowRight size={13} />
                  </span>
                  <span className="mt-0.5 block font-semibold text-gray-900">{next.name}</span>
                </Link>
              )}
            </nav>
          </div>

          <aside className="hidden lg:sticky lg:top-24 lg:block">
            <nav aria-label="In this topic" className="max-h-[calc(100vh-8rem)] overflow-y-auto rounded-2xl border border-gray-200 bg-white p-3">
              <p className="px-2 pb-1 text-sm font-bold text-gray-900">In this topic</p>
              {contents}
            </nav>
            <Link
              href={`/a-level/topics/${topic.id}`}
              className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <PencilLine size={15} /> Practise the whole topic
            </Link>
          </aside>
        </div>
      </main>
    </div>
  );
}

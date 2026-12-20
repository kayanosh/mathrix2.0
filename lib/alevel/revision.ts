/**
 * An A-level topic's revision page (/a-level/revision/<topic>): its notes
 * (lib/alevel/revision-notes/) and 5 worked examples, easy to hard, with their
 * working.
 *
 * The examples and their working are chosen by scripts/build-alevel-revision.ts
 * from the saved worked solutions, all checked against the hand-written answer
 * (lib/alevel/solutions.ts), and kept in revision-examples.generated.json so the
 * page needs no database. A proof question's working is its model answer.
 */
import EXAMPLES from "@/lib/alevel/revision-examples.generated.json";
import SUBTOPIC_EXAMPLES from "@/lib/alevel/revision-subtopic-examples.generated.json";
import { alevelQuestionById } from "@/lib/alevel/questions";
import { REVISION_NOTES, REVISION_SECTIONS, type SubtopicNotes, type TopicNotes } from "@/lib/alevel/revision-notes";
import { alevelTopicById } from "@/lib/alevel/syllabus";
import type { ALevelQuestion } from "@/lib/alevel/question";

export interface WorkedExample {
  question: ALevelQuestion;
  /** The worked solution's steps, or null when the model answer is the working (a proof). */
  steps: string[] | null;
}

type Saved = Array<{ id: string; steps: string[] | null }>;
const examples = EXAMPLES as Record<string, Saved>;
const subtopicExamples = SUBTOPIC_EXAMPLES as Record<string, Record<string, Saved>>;

function toExamples(saved: Saved | undefined): WorkedExample[] {
  return (saved ?? []).flatMap(({ id, steps }) => {
    const question = alevelQuestionById(id);
    return question ? [{ question, steps }] : [];
  });
}

export function revisionExamples(topicId: string): WorkedExample[] {
  return toExamples(examples[topicId]);
}

/** One subtopic's lesson: its notes and up to 2 worked examples, easiest first. */
export interface RevisionSection {
  subtopic: string;
  notes: SubtopicNotes | null;
  examples: WorkedExample[];
}

/** A topic's lessons, one per subtopic in teaching order. */
export function revisionSections(topicId: string): RevisionSection[] {
  const topic = alevelTopicById(topicId);
  if (!topic) return [];
  return topic.subtopics.map((subtopic) => ({
    subtopic,
    notes: REVISION_SECTIONS[topicId]?.[subtopic] ?? null,
    examples: toExamples(subtopicExamples[topicId]?.[subtopic]),
  }));
}

/** How many worked examples the revision pages show in all (each subtopic's). */
export function revisionExampleCount(): number {
  return Object.values(subtopicExamples).reduce((n, t) => n + Object.values(t).reduce((a, l) => a + l.length, 0), 0);
}

/** A subtopic's id in a page: "Tangents and normals" → "tangents-and-normals". */
export function subtopicSlug(subtopic: string): string {
  return subtopic
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function revisionNotes(topicId: string): TopicNotes | null {
  return REVISION_NOTES[topicId] ?? null;
}

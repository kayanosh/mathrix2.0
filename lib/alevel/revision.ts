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
import { alevelQuestionById } from "@/lib/alevel/questions";
import { REVISION_NOTES, type TopicNotes } from "@/lib/alevel/revision-notes";
import type { ALevelQuestion } from "@/lib/alevel/question";

export interface WorkedExample {
  question: ALevelQuestion;
  /** The worked solution's steps, or null when the model answer is the working (a proof). */
  steps: string[] | null;
}

const examples = EXAMPLES as Record<string, Array<{ id: string; steps: string[] | null }>>;

export function revisionExamples(topicId: string): WorkedExample[] {
  return (examples[topicId] ?? []).flatMap(({ id, steps }) => {
    const question = alevelQuestionById(id);
    return question ? [{ question, steps }] : [];
  });
}

export function revisionNotes(topicId: string): TopicNotes | null {
  return REVISION_NOTES[topicId] ?? null;
}

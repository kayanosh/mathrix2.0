/**
 * Revision notes for an A-level topic, shown on /a-level/revision/<topic> above
 * its worked examples (lib/alevel/revision.ts).
 *
 * Written by hand, like the question bank. Maths is in $…$ (KaTeX, rendered by
 * components/InlineMath.tsx). Pictures are drawn by the site from data
 * (components/alevel/ALevelDiagram.tsx), so every number in one must be right.
 */
import type { AnyPicture } from "@/lib/alevel/diagram";

export interface RevisionPicture {
  picture: AnyPicture;
  /** One or two sentences under the picture saying what it shows and why it matters. */
  caption: string;
}

export interface TopicNotes {
  /** 4 to 6 key ideas: the facts, methods and formulae a student must know, each one or two sentences. */
  ideas: string[];
  /** 1 or 2 pictures that explain the topic, where a picture helps. */
  pictures?: RevisionPicture[];
  /** 2 or 3 common mistakes examiners see, each one sentence. */
  mistakes: string[];
}

/**
 * One subtopic's lesson, shown as its own section of the revision page with
 * worked examples from the bank under it. Like the textbook's sections: what to
 * know and how to do it, then the one thing to watch out for.
 */
export interface SubtopicNotes {
  /** 2 to 4 key points, each one to three sentences, most with a short example in maths. */
  points: string[];
  /** The mistake to watch out for in this subtopic: one or two sentences. */
  watchOut: string;
}

/** A group of topics' subtopic lessons: topic id → subtopic name (exactly as in the syllabus) → notes. */
export type SectionNotes = Record<string, Record<string, SubtopicNotes>>;

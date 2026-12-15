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

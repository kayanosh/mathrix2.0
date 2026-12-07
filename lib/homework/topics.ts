/**
 * What homework can be set on: a KS2 topic, or a topic of a GCSE board's
 * maths syllabus at one tier. One shape for both, so the homework routes and
 * the question writer need not care which it is.
 *
 * A GCSE topic's id is "gcse:<board>:<topic id>", e.g. "gcse:AQA:algebra".
 */
import { getKS2TopicById, KS2_SUBJECT_META } from "@/lib/ks2";
import { GCSE_SYLLABUS, getSubtopicsForTier, qualificationFor, tierLabel, type SyllabusBoard } from "@/lib/syllabus";

export type HomeworkStage = "ks2" | "gcse";

export interface HomeworkTopic {
  stage: HomeworkStage;
  /** The id saved with the homework. */
  id: string;
  name: string;
  subject: string;
  /** Saved as assignments.target: the KS2 section, or "gcse". */
  target: string;
  /** "Year 5", or "GCSE" / "International GCSE". */
  year: string;
  /** Every skill the topic has at this tier. */
  skills: string[];
  /** The tier the homework is at: a KS2 standard, or foundation / higher. */
  tier: string;
  board?: SyllabusBoard;
  /** "AQA Higher", for a GCSE topic. */
  tierName?: string;
}

export const KS2_TIERS = ["developing", "secure", "greater_depth"];
export const GCSE_TIERS = ["foundation", "higher"];
export const GCSE_BOARDS = Object.keys(GCSE_SYLLABUS) as SyllabusBoard[];

export function gcseTopicId(board: string, topicId: string): string {
  return `gcse:${board}:${topicId}`;
}

/** The topic, at the tier asked for (or its usual one). Null when the id is not a topic. */
export function resolveHomeworkTopic(id: string, tier?: unknown): HomeworkTopic | null {
  if (id.startsWith("gcse:")) {
    const rest = id.slice(5);
    const split = rest.lastIndexOf(":");
    if (split < 0) return null;
    const board = rest.slice(0, split) as SyllabusBoard;
    const topic = GCSE_SYLLABUS[board]?.find((t) => t.id === rest.slice(split + 1));
    if (!topic) return null;
    const gcseTier = tier === "higher" ? "higher" : "foundation";
    return {
      stage: "gcse",
      id,
      name: topic.name,
      subject: "Maths",
      target: "gcse",
      year: qualificationFor(board),
      skills: getSubtopicsForTier(topic, gcseTier),
      tier: gcseTier,
      board,
      tierName: `${board} ${tierLabel(board, gcseTier)}`,
    };
  }

  const context = getKS2TopicById(id);
  if (!context) return null;
  return {
    stage: "ks2",
    id: context.topic.id,
    name: context.topic.name,
    subject: KS2_SUBJECT_META[context.subject.id]?.name ?? context.subject.name,
    target: context.section,
    year: context.year,
    skills: context.topic.subtopics,
    tier: typeof tier === "string" && KS2_TIERS.includes(tier) ? tier : "secure",
  };
}

/** Which stage saved homework is for, from its target column. */
export function stageOf(target: string | null | undefined): HomeworkStage {
  return target === "gcse" ? "gcse" : "ks2";
}

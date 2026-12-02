/**
 * A pupil's own view of how they are getting on: their stars by topic, what
 * they have started, and what to do next.
 *
 * It is built from the same record the lessons write to. For a signed-in
 * pupil that record comes from the server, so it is the same on any device;
 * for a visitor it is what this browser has.
 */
import { getKS2TopicById, ks2SkillKey, listAllKS2Topics, type KS2Section, type KS2SubjectId, type KS2Year } from "@/lib/ks2";
import { hasStar, type SkillData } from "@/lib/skills";

export interface SkillLine {
  name: string;
  star: boolean;
  /** Tried, but no star yet. */
  started: boolean;
}

export interface TopicProgress {
  topicId: string;
  topicName: string;
  subjectId: KS2SubjectId;
  subjectName: string;
  section: KS2Section;
  year: KS2Year;
  skills: SkillLine[];
  stars: number;
  total: number;
}

export interface NextStep {
  topicId: string;
  topicName: string;
  skill: string;
}

export interface KS2Progress {
  /** Topics the pupil has done anything in, most stars first. */
  topics: TopicProgress[];
  /** Stars in all. A skill that two year groups share counts once. */
  stars: number;
  /** Skills tried without a star yet. */
  started: number;
  /** Up to three skills to go back to: started, no star, most recent first. */
  next: NextStep[];
}

export function ks2Progress(skills: SkillData): KS2Progress {
  const topics: TopicProgress[] = [];
  const starred = new Set<string>();
  const begun = new Map<string, NextStep & { lastSeen: number }>();

  for (const summary of listAllKS2Topics()) {
    const context = getKS2TopicById(summary.id);
    if (!context) continue;
    const lines: SkillLine[] = context.topic.subtopics.map((name) => {
      const key = ks2SkillKey(summary.name, name);
      const record = skills[key];
      const star = hasStar(record);
      const started = !star && !!record && record.attempts > 0;
      if (star) starred.add(key);
      // The first topic a shared skill appears in is where "go back to it" points.
      if (started && !begun.has(key)) begun.set(key, { topicId: summary.id, topicName: summary.name, skill: name, lastSeen: record.lastSeen });
      return { name, star, started };
    });
    if (!lines.some((l) => l.star || l.started)) continue;
    topics.push({
      topicId: summary.id,
      topicName: summary.name,
      subjectId: summary.subjectId,
      subjectName: summary.subjectName,
      section: summary.section,
      year: summary.year,
      skills: lines,
      stars: lines.filter((l) => l.star).length,
      total: lines.length,
    });
  }

  topics.sort((a, b) => b.stars - a.stars || a.topicName.localeCompare(b.topicName));
  const waiting = [...begun.values()].sort((a, b) => b.lastSeen - a.lastSeen);
  return {
    topics,
    stars: starred.size,
    started: waiting.length,
    next: waiting.slice(0, 3).map(({ topicId, topicName, skill }) => ({ topicId, topicName, skill })),
  };
}

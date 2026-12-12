/**
 * The practice that goes with a live lesson: the grade topic whose name best
 * matches the lesson's topic, so a student can practise straight after
 * watching. Kept out of lib/live-stream.ts, which the page loads, because it
 * reads the whole topic list.
 */
import { GRADE_TOPICS, gradeLabel, type GradeTopic } from "@/lib/grade-topics";

export interface LivePractice {
  href: string;
  name: string;
  grade: string;
}

const STOP = new Set(["and", "the", "of", "a", "an", "to", "in", "on", "with", "for", "using", "how", "gcse", "maths", "lesson", "part", "intro", "introduction"]);

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    // "equations" and "equation", "fractions" and "fraction" are one word here.
    .map((w) => (w.length > 4 ? w.replace(/(?:ies)$/, "y").replace(/(?:es|s)$/, "") : w));
}

/** The grade topic whose name best matches some text (a lesson's or a question bank topic), or null. */
export function matchGradeTopic(text: string): GradeTopic | null {
  const asked = words(text);
  if (asked.length === 0) return null;
  let best: { score: number; topic: GradeTopic } | null = null;
  for (const topic of GRADE_TOPICS) {
    const name = new Set(words(topic.name));
    const covers = new Set(words(topic.covers));
    let score = 0;
    for (const w of asked) {
      if (name.has(w)) score += 3;
      else if (covers.has(w)) score += 1;
    }
    // Every word of the topic's name in the lesson's topic: an exact match.
    if (name.size > 0 && [...name].every((w) => asked.includes(w))) score += 4;
    if (!best || score > best.score) best = { score, topic };
  }
  // At least one word of a topic's name, or several of what it covers.
  if (!best || best.score < 3) return null;
  return best.topic;
}

/** The best-matching grade topic, or null when nothing matches well. */
export function practiceForLesson(lessonTopic: string): LivePractice | null {
  const topic = matchGradeTopic(lessonTopic);
  return topic ? { href: `/grades/${topic.id}`, name: topic.name, grade: gradeLabel(topic.grade) } : null;
}

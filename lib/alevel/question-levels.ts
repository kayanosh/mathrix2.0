/** Every question's level (lib/alevel/bands.ts), by its id. Server side: pages send the browser only what they use. */
import LEVELS from "@/lib/alevel/question-levels.json";
import type { QuestionLevel, TopicLevels } from "@/lib/alevel/bands";
import type { ALevelQuestion } from "@/lib/alevel/question";

const BY_ID = LEVELS as Record<string, QuestionLevel>;

export const levelOf = (questionId: string): QuestionLevel | undefined => BY_ID[questionId];

/** Each topic's question ids by level, for working out a student's bands. Exam-only questions count once they've been met in an exam. */
export function levelsByTopic(questions: ALevelQuestion[]): Record<string, TopicLevels> {
  const out: Record<string, TopicLevels> = {};
  for (const q of questions) if (q.level) (out[q.topic] ??= [[], [], [], []])[q.level - 1].push(q.id);
  return out;
}

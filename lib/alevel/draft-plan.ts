/**
 * What a topic still needs from the question drafter
 * (scripts/draft-alevel-questions.ts): how many more questions in each set,
 * and on which subtopics, so the bank fills evenly.
 *
 * Each topic aims for 10 warm-up, 12 practice and 10 exam-style questions a
 * student can see, every subtopic with at least 3 of them, and 4 more
 * exam-style questions kept for online exams only.
 *
 * Pure: the tests share it.
 */
import type { ALevelQuestion, ALevelSet } from "@/lib/alevel/question";
import type { ALevelTopic } from "@/lib/alevel/syllabus";

/** Challenge questions aren't planned here: they are written to join topics up, not to fill subtopics evenly. */
export const TARGETS: Record<Exclude<ALevelSet, "challenge">, number> = { "warm-up": 10, practice: 12, exam: 10 };
export const EXAM_ONLY = 4;
export const PER_SUBTOPIC = 3;

export interface DraftRequest {
  subtopic: string;
  set: ALevelSet;
  examOnly: boolean;
  count: number;
}

/**
 * The questions still to draft for a topic, given the ones it has. Each set's
 * shortfall goes to the subtopics with fewest questions first, so a thin
 * subtopic fills before a full one gets more.
 */
export function draftRequests(topic: ALevelTopic, questions: ALevelQuestion[]): DraftRequest[] {
  const mine = questions.filter((q) => q.topic === topic.id);
  const visible = mine.filter((q) => !q.examOnly);
  // How many visible questions each subtopic has, as the plan adds to them.
  const bySub = new Map(topic.subtopics.map((s) => [s, visible.filter((q) => q.subtopic === s).length]));
  const out = new Map<string, DraftRequest>();
  const add = (subtopic: string, set: ALevelSet, examOnly: boolean) => {
    const key = `${subtopic}|${set}|${examOnly}`;
    const r = out.get(key) ?? { subtopic, set, examOnly, count: 0 };
    r.count++;
    out.set(key, r);
  };
  // Each set's own spread too, or every warm-up lands on one subtopic and every exam question on another.
  const inSet = new Map(topic.subtopics.map((s) => [s, new Map((["warm-up", "practice", "exam"] as ALevelSet[]).map((set) => [set, visible.filter((q) => q.subtopic === s && q.set === set).length]))]));
  const thinnest = (set: ALevelSet) =>
    [...bySub].sort(
      (a, b) =>
        (inSet.get(a[0])?.get(set) ?? 0) - (inSet.get(b[0])?.get(set) ?? 0) || a[1] - b[1] || topic.subtopics.indexOf(a[0]) - topic.subtopics.indexOf(b[0]),
    )[0][0];
  const count = (sub: string, set: ALevelSet) => {
    bySub.set(sub, (bySub.get(sub) ?? 0) + 1);
    inSet.get(sub)?.set(set, (inSet.get(sub)?.get(set) ?? 0) + 1);
  };

  const order: Exclude<ALevelSet, "challenge">[] = ["warm-up", "practice", "exam"];
  const short = new Map(order.map((s) => [s, Math.max(0, TARGETS[s] - visible.filter((q) => q.set === s).length)]));
  // Round-robin over the sets, so each subtopic gets a spread of easy and hard.
  while ([...short.values()].some((n) => n > 0)) {
    for (const set of order) {
      if ((short.get(set) ?? 0) === 0) continue;
      const sub = thinnest(set);
      add(sub, set, false);
      count(sub, set);
      short.set(set, (short.get(set) ?? 0) - 1);
    }
  }
  // Every subtopic at least PER_SUBTOPIC, beyond the targets if it must: practice questions.
  for (const [sub, n] of bySub) {
    for (let i = n; i < PER_SUBTOPIC; i++) {
      add(sub, "practice", false);
      count(sub, "practice");
    }
  }
  // Exam-only questions, spread over the subtopics.
  const examOnlyHave = mine.filter((q) => q.examOnly).length;
  const subs = [...topic.subtopics];
  for (let i = examOnlyHave; i < EXAM_ONLY; i++) add(subs[i % subs.length], "exam", true);
  return [...out.values()];
}

/** The requests, split into batches of at most `size` questions for one drafting call. */
export function batches(requests: DraftRequest[], size = 8): DraftRequest[][] {
  const out: DraftRequest[][] = [];
  let current: DraftRequest[] = [];
  let n = 0;
  for (const r of requests) {
    let left = r.count;
    while (left > 0) {
      const take = Math.min(left, size - n);
      current.push({ ...r, count: take });
      n += take;
      left -= take;
      if (n === size) {
        out.push(current);
        current = [];
        n = 0;
      }
    }
  }
  if (current.length) out.push(current);
  return out;
}

/**
 * Picks 5 worked examples for every A-level topic's revision page and writes
 * them, with their checked worked solutions, to
 * lib/alevel/revision-examples.generated.json.
 *
 *   npx tsx scripts/build-alevel-revision.ts
 *
 * The working comes from the saved solutions (lib/alevel/solutions.ts), and only
 * ones that agree with the hand-written answer are used. A proof or "explain"
 * question has no written solution: its model answer is the working. Run it again
 * after questions or solutions change. Reads .env.local for the Supabase keys.
 *
 * Examples go from easy to hard: one warm-up, two practice and two exam-style,
 * each on a different subtopic where there are enough, and a question with a
 * picture is preferred when there is a choice.
 *
 * It also picks up to 2 examples for every subtopic, for the subtopic's lesson
 * on the page (revision-subtopic-examples.generated.json): the easiest first,
 * then an exam-style one where there is one.
 */
import fs from "node:fs";

for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split("\n") : []) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}

const OUT = "lib/alevel/revision-examples.generated.json";
const OUT_SUB = "lib/alevel/revision-subtopic-examples.generated.json";
const PLAN = [
  ["warm-up", 1],
  ["practice", 2],
  ["exam", 2],
] as const;

/** Harder examples chosen by hand, where the first exam question misses the lesson's main method or needs a later lesson. */
const HARDER = new Set(["differentiation-y12-e10", "moments-p5"]);

async function main() {
  const { ALEVEL_TOPICS } = await import("../lib/alevel/syllabus");
  const bank = await import("../lib/alevel/questions");
  // Challenge questions are for after the lesson, not worked through in it.
  const practiceQuestions = (topicId: string) => bank.practiceQuestions(topicId).filter((q) => q.set !== "challenge");
  const { canHaveSolution, loadSolution } = await import("../lib/alevel/solutions");
  type Q = ReturnType<typeof practiceQuestions>[number];

  const out: Record<string, Array<{ id: string; steps: string[] | null }>> = {};
  const bySub: Record<string, Record<string, Array<{ id: string; steps: string[] | null }>>> = {};
  const noExample: string[] = [];
  const short: string[] = [];
  for (const topic of ALEVEL_TOPICS) {
    const working = new Map<string, string[] | null>();
    for (const q of practiceQuestions(topic.id)) {
      if (!canHaveSolution(q)) working.set(q.id, null);
      else {
        const s = await loadSolution(q.id);
        if (s?.status === "agrees") working.set(q.id, s.steps);
      }
    }
    const usable = (q: Q) => working.has(q.id);
    const chosen: Q[] = [];
    const used = new Set<string>();
    const pick = (pool: Q[], n: number) => {
      // A new subtopic first, then one with a picture, then in the bank's order.
      const ranked = pool
        .filter((q) => usable(q) && !chosen.includes(q))
        .sort((a, b) => Number(used.has(a.subtopic)) - Number(used.has(b.subtopic)) || Number(!b.diagram) - Number(!a.diagram));
      for (const q of ranked.slice(0, n)) {
        chosen.push(q);
        used.add(q.subtopic);
      }
    };
    const all = practiceQuestions(topic.id);
    for (const [set, n] of PLAN) pick(all.filter((q) => q.set === set), n);
    // Too few in a set: make up the 5 from the others.
    if (chosen.length < 5) pick(all, 5 - chosen.length);
    const order = ["warm-up", "practice", "exam"];
    chosen.sort((a, b) => order.indexOf(a.set) - order.indexOf(b.set) || all.indexOf(a) - all.indexOf(b));
    out[topic.id] = chosen.map((q) => ({ id: q.id, steps: working.get(q.id) ?? null }));
    if (chosen.length < 5) short.push(`${topic.id}: ${chosen.length}`);

    // Each subtopic: the easiest with working, then an exam-style one (a picture preferred).
    bySub[topic.id] = {};
    const rank = (q: Q) => order.indexOf(q.set) * 2 + Number(!q.diagram);
    for (const sub of topic.subtopics) {
      const pool = all.filter((q) => q.subtopic === sub && usable(q)).sort((a, b) => rank(a) - rank(b) || all.indexOf(a) - all.indexOf(b));
      const first = pool[0];
      const second = first && (pool.find((q) => q !== first && HARDER.has(q.id)) ?? pool.find((q) => q !== first && q.set === "exam") ?? pool.find((q) => q !== first && q.set !== first.set) ?? pool[1]);
      const picked = [first, second].filter((q): q is Q => !!q);
      bySub[topic.id][sub] = picked.map((q) => ({ id: q.id, steps: working.get(q.id) ?? null }));
      if (picked.length === 0) noExample.push(`${topic.id} / ${sub}`);
    }
  }
  fs.writeFileSync(OUT_SUB, JSON.stringify(bySub, null, 1) + "\n");
  const m = Object.values(bySub).reduce((s, t) => s + Object.values(t).reduce((a, l) => a + l.length, 0), 0);
  console.log(`Wrote ${m} subtopic examples to ${OUT_SUB}.`);
  if (noExample.length) console.log(`Subtopics with no example (${noExample.length}):\n${noExample.join("\n")}`);
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
  const n = Object.values(out).reduce((s, l) => s + l.length, 0);
  console.log(`Wrote ${n} worked examples for ${Object.keys(out).length} topics to ${OUT}.`);
  if (short.length) console.log(`Fewer than 5:\n${short.join("\n")}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

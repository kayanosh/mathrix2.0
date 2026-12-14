/**
 * Write and check every A-level worked solution ahead of time, so students
 * never wait, and every disagreement with a hand-written answer is found
 * before a student asks (lib/alevel/solutions.ts).
 *
 *   npx tsx scripts/write-alevel-solutions.ts                 # all not yet saved
 *   npx tsx scripts/write-alevel-solutions.ts --topic radians # one topic
 *   npx tsx scripts/write-alevel-solutions.ts --dry-run       # count only
 *
 * Costs an AI call (Sol) per question not yet saved; saved ones are skipped,
 * so it is safe to stop and run again. Disputed ones are listed at the end
 * and on /admin/alevel-solutions. Reads .env.local for the OpenAI and Supabase keys.
 */
import fs from "node:fs";
import { withUsage } from "../lib/usage-context";

for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split("\n") : []) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}

const arg = (name: string) => {
  const at = process.argv.indexOf(`--${name}`);
  return at > 0 ? process.argv[at + 1] : undefined;
};
const AT_ONCE = Number(arg("at-once") ?? 4);

async function main() {
  const { ALEVEL_QUESTIONS } = await import("../lib/alevel/questions");
  const { canHaveSolution, loadSolution, writeSolution } = await import("../lib/alevel/solutions");
  const topic = arg("topic");
  const all = ALEVEL_QUESTIONS.filter((q) => canHaveSolution(q) && (!topic || q.topic === topic));
  const todo = [];
  for (const q of all) if (!(await loadSolution(q.id))) todo.push(q);
  console.log(`${all.length} questions can have a solution; ${all.length - todo.length} saved, ${todo.length} to write.`);
  if (process.argv.includes("--dry-run")) return;

  const disputed: string[] = [];
  let written = 0;
  let failed = 0;
  const queue = [...todo];
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let q = queue.shift(); q; q = queue.shift()) {
        const s = await writeSolution(q).catch(() => null);
        if (!s) failed++;
        else {
          written++;
          if (s.status === "disputed") disputed.push(`${q.id}: answer ${q.answer} — solution says ${s.finalAnswer}`);
        }
        process.stdout.write(`\r${written + failed} of ${todo.length}`);
      }
    }),
  );
  console.log(`\nWritten ${written} (${disputed.length} disputed), ${failed} failed.`);
  if (disputed.length) console.log(`\nDisputed — review on /admin/alevel-solutions:\n${disputed.join("\n")}`);
}

withUsage({ feature: "alevel-solutions" }, main).catch((err) => {
  console.error(err);
  process.exit(1);
});

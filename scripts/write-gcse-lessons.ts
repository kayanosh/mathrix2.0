/**
 * Write every GCSE "Teach me this topic" lesson the syllabus page can ask for
 * (each subtopic name at each tier it is taught at), so no pupil waits up to
 * three minutes for one and a topic whose lesson cannot pass its checks is
 * found here rather than by a pupil. A saved lesson that passes today's checks
 * is kept and costs nothing, so it is safe to stop and run again.
 *
 *   npx tsx scripts/write-gcse-lessons.ts --dry-run       what is missing
 *   npx tsx scripts/write-gcse-lessons.ts                 write every missing lesson
 *   npx tsx scripts/write-gcse-lessons.ts --topic Surds   one topic (both tiers)
 *   npx tsx scripts/write-gcse-lessons.ts --at-once 6
 *
 * Each lesson goes through lib/topic-lesson.ts, the same code /api/chat uses,
 * and is saved only when it passes. Results, with the reasons for any that
 * fail, go to scripts/output/gcse-lessons-report.json. Reads .env.local.
 */
import fs from "node:fs";
import { withUsage } from "../lib/usage-context";

for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split("\n") : []) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

const DRY_RUN = process.argv.includes("--dry-run");
const AT_ONCE = Number(arg("at-once") || 4);
const ONLY = arg("topic");
const REPORT = "scripts/output/gcse-lessons-report.json";

async function main() {
  const { GCSE_SYLLABUS, isHigherOnly } = await import("../lib/syllabus");
  const { buildTopicLesson, savedTopicLesson } = await import("../lib/topic-lesson");

  // Every lesson the syllabus page's "Teach me" asks for: the subtopic's name
  // and the tier chosen, Foundation only where the subtopic is on that paper.
  const wanted = new Map<string, Set<"foundation" | "higher">>();
  for (const topics of Object.values(GCSE_SYLLABUS)) {
    for (const topic of topics) {
      for (const name of topic.subtopics) {
        if (ONLY && name !== ONLY) continue;
        const tiers = wanted.get(name) ?? new Set();
        tiers.add("higher");
        if (!isHigherOnly(topic, name)) tiers.add("foundation");
        wanted.set(name, tiers);
      }
    }
  }
  const all = [...wanted].flatMap(([topic, tiers]) => [...tiers].map((tier) => ({ topic, tier })));
  const saved = await Promise.all(all.map(({ topic, tier }) => savedTopicLesson(topic, "GCSE", tier)));
  const todo = all.filter((_, i) => !saved[i]);
  console.log(`${all.length} lessons, ${all.length - todo.length} saved and passing, ${todo.length} to write.`);
  if (DRY_RUN) return;

  type Result = { topic: string; tier: string; ok: boolean; seconds: number; blocks: number; problems: string[] };
  const report: Result[] = fs.existsSync(REPORT) ? (JSON.parse(fs.readFileSync(REPORT, "utf8")) as Result[]) : [];
  const record = (r: Result) => {
    const i = report.findIndex((x) => x.topic === r.topic && x.tier === r.tier);
    if (i >= 0) report[i] = r;
    else report.push(r);
    fs.mkdirSync("scripts/output", { recursive: true });
    fs.writeFileSync(REPORT, JSON.stringify(report, null, 2));
  };

  const queue = [...todo];
  const failed: string[] = [];
  const worker = async () => {
    for (let item = queue.shift(); item; item = queue.shift()) {
      const start = Date.now();
      const result: Result = { topic: item.topic, tier: item.tier, ok: false, seconds: 0, blocks: 0, problems: [] };
      try {
        const built = await buildTopicLesson({ topic: item.topic, level: "GCSE", tier: item.tier });
        result.ok = built.ok;
        result.blocks = built.lesson?.blocks?.length ?? 0;
        result.problems = built.ok ? [] : (built.warnings ?? []).slice(0, 6);
      } catch (err) {
        result.problems = [(err as Error).message];
      }
      result.seconds = Math.round((Date.now() - start) / 1000);
      if (!result.ok) failed.push(`${item.topic} (${item.tier})`);
      console.log(`${result.ok ? "✓" : "✗"} ${item.topic} (${item.tier}) ${result.seconds}s${result.ok ? "" : `: ${result.problems.slice(0, 2).join(" / ").slice(0, 200)}`}`);
      record(result);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, AT_ONCE) }, worker));

  console.log(`\nReport: ${REPORT}`);
  if (failed.length) {
    console.log(`${failed.length} failed: ${failed.join("; ")}. Run again to retry them.`);
    process.exitCode = 1;
  } else {
    console.log("Every lesson asked for is saved and passing.");
  }
}

// Logged against this feature on the admin dashboard.
withUsage({ feature: "batch: gcse lessons" }, main).catch((err) => {
  console.error(err);
  process.exit(1);
});

/**
 * A fresh second opinion on every answer in the saved KS2 maths lessons that
 * pupils are served, including the ones no built-in method can check (shape,
 * area, statistics, ratio). Each lesson's answers go to the same answer check a
 * lesson passes when it is written (lib/ks2-answer-check.ts), as served: after
 * the built-in methods have put right the answers they can work out.
 *
 *   npx tsx scripts/recheck-ks2-answers.ts
 *
 * Changes nothing. Writes scripts/output/ks2-answer-recheck.json, listing every
 * answer the checker turns down and why. Reads .env.local.
 */
import fs from "node:fs";
import { withUsage } from "../lib/usage-context";

for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split("\n") : []) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}

const OUT = process.argv.includes("--keys") ? "scripts/output/ks2-answer-recheck-again.json" : "scripts/output/ks2-answer-recheck.json";
const AT_ONCE = 6;

async function main() {
  const { supabaseAdmin } = await import("../lib/supabase/admin");
  const { checkLessonAnswers, lessonAnswers } = await import("../lib/ks2-answer-check");
  const { hardenKS2MathsPracticeAnswers } = await import("../lib/ks2-maths-accuracy");

  // The lessons served today: the current key version, maths.
  const rows: Array<{ cache_key: string; subject: string; lesson_json: Record<string, unknown> }> = [];
  for (let from = 0; ; from += 200) {
    const { data, error } = await supabaseAdmin
      .from("ks2_lesson_cache")
      .select("cache_key, subject, lesson_json")
      .like("cache_key", "v19|%")
      .range(from, from + 199);
    if (error) throw new Error(error.message);
    rows.push(...((data ?? []) as typeof rows));
    if (!data || data.length < 200) break;
  }
  // --keys <findings.json>: recheck only the lessons an earlier run flagged.
  const keysAt = process.argv.indexOf("--keys");
  const onlyKeys = keysAt > 0 ? new Set((JSON.parse(fs.readFileSync(process.argv[keysAt + 1], "utf8")) as Array<{ key: string }>).map((f) => f.key)) : null;
  const maths = rows.filter((r) => !onlyKeys || onlyKeys.has(r.cache_key)).filter((r) => /math/i.test(r.subject ?? "") || /\|y[56]m-|\|11-(?:number|geometry|algebra|data|ratio|measure)/.test(r.cache_key));

  type Finding = { key: string; where: string; index: number; question: string; answer: string; problem: string };
  const findings: Finding[] = [];
  let answers = 0;
  let failedChecks = 0;
  const queue = [...maths];
  const worker = async () => {
    for (let row = queue.shift(); row; row = queue.shift()) {
      const served = hardenKS2MathsPracticeAnswers(row.lesson_json as never) as never;
      const items = lessonAnswers(served);
      answers += items.length;
      const result = await checkLessonAnswers(items).catch(() => ({ passed: null, why: new Map<number, string>() }));
      if (!result.passed) {
        failedChecks++;
        continue;
      }
      for (const item of items) {
        if (result.passed.has(item.id)) continue;
        findings.push({ key: row.cache_key, where: item.where, index: item.index, question: item.question, answer: item.answer, problem: result.why.get(item.id) ?? "marked wrong, no reason given" });
      }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));

  fs.mkdirSync("scripts/output", { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(findings, null, 2));
  console.log(`${maths.length} served maths lessons, ${answers} answers. The checker turned down ${findings.length}.${failedChecks ? ` ${failedChecks} lessons could not be checked.` : ""}`);
  console.log(`Details: ${OUT}`);
}

withUsage({ feature: "audit: ks2 answers" }, main).catch((err) => {
  console.error(err);
  process.exit(1);
});

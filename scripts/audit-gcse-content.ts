/**
 * Check every saved GCSE question set for accuracy: topic sheets, end-of-topic
 * exams, revision sets and grade tests.
 *
 *   npx tsx scripts/audit-gcse-content.ts             free checks only
 *   npx tsx scripts/audit-gcse-content.ts --recheck   also a fresh second opinion on every question
 *
 * Free checks (no AI): sets saved unchecked, questions with no answer, and
 * answers an exact solver works out differently (lib/grade-sheet-audit.ts).
 * --recheck sends every set's questions to the answer checker again
 * (lib/sheet-generation.ts), so each answer is worked out afresh by a model
 * that did not write it, and lists every one it disagrees with and why.
 *
 * Changes nothing. Writes scripts/output/gcse-content-audit.json. Reads .env.local.
 */
import fs from "node:fs";
import { withUsage } from "../lib/usage-context";

for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split("\n") : []) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}

const RECHECK = process.argv.includes("--recheck");
const KINDS = ["topic_sheet", "topic_exam", "revision_set", "grade_test"];
const OUT = "scripts/output/gcse-content-audit.json";
const AT_ONCE = 6;

type Q = { id: number; question: string; answer: string };
type Finding = { key: string; kind: string; id?: number; question?: string; answer?: string; problem: string };

async function main() {
  const { supabaseAdmin } = await import("../lib/supabase/admin");
  const { solverDisagreement } = await import("../lib/grade-sheet-audit");
  const { checkSheetQuestionsWithReasons } = await import("../lib/sheet-generation");

  const rows: Array<{ cache_key: string; kind: string; lesson_json: { questions?: Q[]; checked?: boolean } }> = [];
  for (let from = 0; ; from += 200) {
    const { data, error } = await supabaseAdmin
      .from("tutor_lesson_cache")
      .select("cache_key, kind, lesson_json")
      .in("kind", KINDS)
      .range(from, from + 199);
    if (error) throw new Error(error.message);
    rows.push(...((data ?? []) as typeof rows));
    if (!data || data.length < 200) break;
  }

  const findings: Finding[] = [];
  let questions = 0;
  for (const row of rows) {
    const qs = row.lesson_json?.questions ?? [];
    questions += qs.length;
    if (row.lesson_json?.checked === false) findings.push({ key: row.cache_key, kind: row.kind, problem: "saved without being checked" });
    for (const q of qs) {
      if (!String(q.answer ?? "").trim()) findings.push({ key: row.cache_key, kind: row.kind, id: q.id, question: q.question, problem: "no answer" });
      const solver = solverDisagreement(String(q.question ?? ""), String(q.answer ?? ""));
      if (solver) findings.push({ key: row.cache_key, kind: row.kind, id: q.id, question: q.question, answer: q.answer, problem: `exact solver says ${solver}` });
    }
  }
  console.log(`${rows.length} saved sets, ${questions} questions. Free checks: ${findings.length} findings.`);

  if (RECHECK) {
    const queue = rows.filter((r) => (r.lesson_json?.questions ?? []).length > 0);
    let done = 0;
    let disagreed = 0;
    const worker = async () => {
      for (let row = queue.shift(); row; row = queue.shift()) {
        const qs = (row.lesson_json.questions ?? []).map((q) => ({
          id: q.id, question: q.question, answer: q.answer, marks: 1, difficulty: "medium" as const, method: [], markScheme: [],
          ...("diagram" in q ? { diagram: (q as { diagram?: unknown }).diagram } : {}),
        }));
        const check = await checkSheetQuestionsWithReasons(qs as never, "Recheck").catch(() => null);
        done++;
        if (!check) {
          findings.push({ key: row.cache_key, kind: row.kind, problem: "recheck could not be made" });
          continue;
        }
        for (const [id, problem] of check.problems) {
          const q = qs.find((x) => x.id === id);
          disagreed++;
          findings.push({ key: row.cache_key, kind: row.kind, id, question: q?.question, answer: q?.answer, problem: `recheck (${check.by}): ${problem}` });
        }
        if (done % 20 === 0) console.log(`  rechecked ${done}/${rows.length} sets, ${disagreed} disagreements so far`);
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, worker));
    console.log(`Recheck: ${disagreed} answers the checker disagrees with.`);
  }

  fs.mkdirSync("scripts/output", { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(findings, null, 2));
  const byKind: Record<string, number> = {};
  for (const f of findings) byKind[`${f.kind}: ${f.problem.split(":")[0].split(" says")[0]}`] = (byKind[`${f.kind}: ${f.problem.split(":")[0].split(" says")[0]}`] ?? 0) + 1;
  console.log(JSON.stringify(byKind, null, 1));
  console.log(`Details: ${OUT}`);
}

withUsage({ feature: "audit: gcse content" }, main).catch((err) => {
  console.error(err);
  process.exit(1);
});

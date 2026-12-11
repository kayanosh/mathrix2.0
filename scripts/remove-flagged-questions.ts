/**
 * Take out of the saved GCSE question sets every question the answer checker
 * turned down on a recheck (scripts/audit-gcse-content.ts --recheck), the same
 * way a set is trimmed when it is first written: the rest are renumbered and
 * the totals put right. A set that would fall below its minimum is left as it
 * is and listed, to be written again instead.
 *
 *   npx tsx scripts/remove-flagged-questions.ts           what would change
 *   npx tsx scripts/remove-flagged-questions.ts --apply   change it
 *
 * Reads scripts/output/gcse-content-audit.json and .env.local.
 */
import fs from "node:fs";

for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split("\n") : []) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}

const APPLY = process.argv.includes("--apply");
const AUDIT = "scripts/output/gcse-content-audit.json";
/** Fewest questions a set may keep (each kind's own minimum for saving). */
const MIN: Record<string, number> = { topic_sheet: 4, topic_exam: 15, revision_set: 3, grade_test: 20 };
/** Answers an exact solver showed wrong, checked by hand (the solver's other flags were right answers written another way). */
const SOLVER_CONFIRMED = ["5^3 \\times 4^2", "\\frac{1}{2}x + \\frac{1}{3}y = 5", "x^2 + y^2 = 13$ and $x - y = 3"];

type Finding = { key: string; kind: string; id?: number; question?: string; problem: string };
type Q = { id: number; marks?: number; question: string };

async function main() {
  const { supabaseAdmin } = await import("../lib/supabase/admin");
  const findings = JSON.parse(fs.readFileSync(AUDIT, "utf8")) as Finding[];
  const flagged = new Map<string, Set<number>>();
  for (const f of findings) {
    if (f.id === undefined) continue;
    const solverWrong = f.problem.startsWith("exact solver") && SOLVER_CONFIRMED.some((s) => (f.question ?? "").includes(s));
    if (!f.problem.startsWith("recheck") && !solverWrong) continue;
    const ids = flagged.get(f.key) ?? new Set<number>();
    ids.add(f.id);
    flagged.set(f.key, ids);
  }

  let removed = 0;
  let sets = 0;
  const tooFew: string[] = [];
  for (const [key, ids] of flagged) {
    const { data, error } = await supabaseAdmin.from("tutor_lesson_cache").select("kind, lesson_json").eq("cache_key", key).maybeSingle();
    if (error || !data) continue;
    const set = data.lesson_json as { questions: Q[]; totalMarks?: number; minutes?: number; removed?: number };
    const kept = set.questions.filter((q) => !ids.has(q.id));
    if (kept.length < (MIN[data.kind] ?? 1)) {
      tooFew.push(`${key} (${kept.length} would be left)`);
      continue;
    }
    const questions = kept.map((q, i) => ({ ...q, id: i + 1 }));
    const next: Record<string, unknown> = { ...set, questions, removed: (set.removed ?? 0) + (set.questions.length - kept.length) };
    if (typeof set.totalMarks === "number") next.totalMarks = questions.reduce((sum, q) => sum + (q.marks ?? 0), 0);
    // An exam's time is a minute a mark, rounded up to five minutes.
    if (typeof set.minutes === "number") next.minutes = Math.ceil((next.totalMarks as number) / 5) * 5;
    removed += set.questions.length - kept.length;
    sets++;
    console.log(`${APPLY ? "trimmed" : "would trim"} ${key}: ${set.questions.length} → ${kept.length}`);
    if (APPLY) {
      const { error: saveError } = await supabaseAdmin.from("tutor_lesson_cache").update({ lesson_json: next }).eq("cache_key", key);
      if (saveError) console.log(`  save failed: ${saveError.message}`);
    }
  }
  console.log(`\n${APPLY ? "Removed" : "Would remove"} ${removed} questions from ${sets} sets.`);
  if (tooFew.length) console.log(`Left as they are (too few would remain; write these again):\n  ${tooFew.join("\n  ")}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

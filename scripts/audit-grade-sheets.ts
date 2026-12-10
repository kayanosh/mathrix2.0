/**
 * Check every saved "Topics by grade" sheet for ways it fails a pupil, with no
 * AI and no cost (lib/grade-sheet-audit.ts): answers the box will not accept
 * when typed right, sentence answers, empty sets, thin or unchecked sheets,
 * and answers an exact solver works out differently.
 *
 *   npx tsx scripts/audit-grade-sheets.ts                 every grade
 *   npx tsx scripts/audit-grade-sheets.ts --grades 1-7    only these grades
 *
 * Prints a summary and writes every finding to scripts/output/grade-sheets-audit.json.
 * Reads .env.local for the Supabase keys. Reads lesson content only.
 */
import fs from "node:fs";

for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split("\n") : []) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}

const OUT = "scripts/output/grade-sheets-audit.json";

async function main() {
  const { GRADE_TOPICS } = await import("../lib/grade-topics");
  const { lookupGradeSheet } = await import("../lib/grade-sheet-writing");
  const { auditGradeSheet } = await import("../lib/grade-sheet-audit");

  const i = process.argv.indexOf("--grades");
  const [from, to] = i >= 0 ? process.argv[i + 1].split("-").map(Number) : [1, 8];
  const topics = GRADE_TOPICS.filter((t) => t.grade >= from && t.grade <= (to || from));

  const results = [];
  const counts: Record<string, number> = {};
  let missing = 0;
  for (const topic of topics) {
    const sheet = await lookupGradeSheet(topic);
    if (!sheet) {
      missing++;
      results.push({ id: topic.id, grade: topic.grade, saved: false, findings: [] });
      continue;
    }
    const findings = auditGradeSheet(sheet);
    for (const f of findings) counts[f.kind] = (counts[f.kind] ?? 0) + 1;
    results.push({ id: topic.id, grade: topic.grade, saved: true, questions: sheet.questions.length, findings });
    for (const f of findings) {
      const detail =
        "answer" in f
          ? ` Q${f.id}: ${f.answer}${"typed" in f ? ` (typed: ${f.typed})` : ""}${"solver" in f ? ` (solver: ${f.solver})` : ""}`
          : "set" in f
            ? ` ${f.set}`
            : "questions" in f
              ? ` ${f.questions} questions`
              : "";
      console.log(`  ${topic.id} [${f.kind}]${detail}`);
    }
  }
  fs.mkdirSync("scripts/output", { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(results, null, 2));
  const summary = Object.entries(counts).map(([k, n]) => `${n} ${k}`).join(", ") || "no findings";
  console.log(`\n${topics.length} topics, ${missing} not saved. ${summary}. Details: ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

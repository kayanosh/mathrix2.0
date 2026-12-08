/**
 * Check every saved question picture against the site's current checks
 * (lib/question-diagram.ts), and list the saved sets with a picture that fails.
 *
 *   npx tsx scripts/audit-question-diagrams.ts
 *
 * Reads .env.local. Changes nothing.
 */
import fs from "node:fs";

for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split("\n") : []) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}

type Found = { question: string; answer: string; diagram: unknown };

/** Every question with a picture, wherever it sits in a saved set. */
function questionsWithPictures(value: unknown, out: Found[] = []): Found[] {
  if (Array.isArray(value)) value.forEach((v) => questionsWithPictures(v, out));
  else if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    if (o.diagram && typeof o.question === "string") out.push({ question: o.question, answer: String(o.answer ?? ""), diagram: o.diagram });
    Object.values(o).forEach((v) => questionsWithPictures(v, out));
  }
  return out;
}

async function main() {
  const { supabaseAdmin } = await import("../lib/supabase/admin");
  const { diagramProblems, readDiagram, repairDiagram } = await import("../lib/question-diagram");
  let pictures = 0;
  const bad = new Map<string, string[]>();
  for (const kind of ["topic_sheet", "grade_sheet", "topic_exam", "grade_test"]) {
    for (let from = 0; ; from += 200) {
      const { data, error } = await supabaseAdmin.from("tutor_lesson_cache").select("cache_key, lesson_json").eq("kind", kind).range(from, from + 199);
      if (error) throw new Error(error.message);
      for (const row of data ?? []) {
        for (const q of questionsWithPictures(row.lesson_json)) {
          pictures++;
          const read = readDiagram(q.diagram);
          const problems = read ? diagramProblems(q.question, q.answer, repairDiagram(q.question, q.answer, read)) : ["the picture cannot be read"];
          if (problems.length) bad.set(row.cache_key, [...(bad.get(row.cache_key) ?? []), `${q.question.slice(0, 70)} → ${problems.join("; ")}`]);
        }
      }
      if (!data || data.length < 200) break;
    }
  }
  console.log(`${pictures} saved pictures checked; ${bad.size} sets have one that fails.`);
  for (const [key, list] of bad) {
    console.log(key);
    for (const line of list) console.log(`   ${line}`);
  }
  fs.mkdirSync("scripts/output", { recursive: true });
  fs.writeFileSync("scripts/output/diagram-audit.json", JSON.stringify([...bad.keys()], null, 1));
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

/**
 * List the saved KS2 maths lesson answers that a built-in method would change
 * when the lesson is served (lib/ks2-maths-accuracy.ts), so each change can be
 * read: a stored answer that was wrong, or a method that misread the question.
 *
 *   npx tsx scripts/audit-ks2-answers.ts
 *
 * Writes scripts/output/ks2-answer-changes.json. Reads .env.local. Changes nothing.
 */
import fs from "node:fs";

for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split("\n") : []) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}

type Item = { question?: unknown; answer?: unknown };
type SavedLesson = {
  workedExample?: Item;
  guidedPractice?: Item[];
  independentPractice?: Item[];
  quickCheck?: Item;
  tryThis?: Item;
};

async function main() {
  const { supabaseAdmin } = await import("../lib/supabase/admin");
  const { answerAlreadySays, deterministicMathsAnswer, mathsAnswersEquivalent } = await import("../lib/ks2-maths-accuracy");
  const { data, error } = await supabaseAdmin.from("ks2_lesson_cache").select("cache_key, subject, lesson_json").like("cache_key", "v19|%");
  if (error) throw new Error(error.message);
  const rows = (data ?? []).filter((r) => /math/i.test(String(r.subject)));

  const changes: { key: string; where: string; builder: string; question: string; saved: string; served: string }[] = [];
  for (const row of rows) {
    const lesson = row.lesson_json as SavedLesson;
    const items: [string, Item | undefined][] = [
      ["worked", lesson.workedExample],
      ...(lesson.guidedPractice ?? []).map((it, i) => [`guided ${i + 1}`, it] as [string, Item]),
      ...(lesson.independentPractice ?? []).map((it, i) => [`independent ${i + 1}`, it] as [string, Item]),
      ["quick check", lesson.quickCheck],
      ["try this", lesson.tryThis],
    ];
    for (const [where, item] of items) {
      const question = String(item?.question ?? "");
      const saved = String(item?.answer ?? "");
      if (!question) continue;
      const solved = deterministicMathsAnswer(question);
      if (solved && !mathsAnswersEquivalent(saved, solved.answer) && !answerAlreadySays(saved, solved.answer)) {
        changes.push({ key: row.cache_key, where, builder: solved.builderId, question, saved, served: solved.answer });
      }
    }
  }
  fs.mkdirSync("scripts/output", { recursive: true });
  fs.writeFileSync("scripts/output/ks2-answer-changes.json", JSON.stringify(changes, null, 1));
  console.log(`${rows.length} saved maths lessons; ${changes.length} answers changed when served.`);
  for (const c of changes) console.log(`${c.builder} | ${c.where} | ${c.question.slice(0, 90)}\n   saved: ${c.saved.slice(0, 70)}  →  served: ${c.served.slice(0, 70)}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

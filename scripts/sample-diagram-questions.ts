/**
 * Write a few grade sheets for picture topics WITHOUT saving them, and print
 * each question with its diagram, so the drawings can be looked over before
 * any saved set is rewritten.
 *
 *   npx tsx scripts/sample-diagram-questions.ts pythagoras-theorem straight-line-graphs
 *
 * Writes the results to scripts/output/diagram-sample.json. Reads .env.local.
 */
import fs from "node:fs";
import { withUsage } from "../lib/usage-context";

for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split("\n") : []) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}

async function main() {
  const { GRADE_TOPICS } = await import("../lib/grade-topics");
  const { assembleGradeSheet, buildGradeSheetPrompt } = await import("../lib/grade-sheets");
  const { checkSheetQuestions, writeSheetQuestions } = await import("../lib/sheet-generation");

  const wanted = process.argv.slice(2);
  const topics = GRADE_TOPICS.filter((t) => wanted.includes(t.id));
  if (topics.length === 0) throw new Error(`No topics matched. Try one of: ${GRADE_TOPICS.slice(0, 8).map((t) => t.id).join(", ")}`);

  const out = await Promise.all(
    topics.map(async (topic) => {
      const written = await writeSheetQuestions(buildGradeSheetPrompt(topic), `Write the ${topic.name} question sheet now.`);
      const passed = await checkSheetQuestions(written, "Sample");
      const sheet = assembleGradeSheet(topic, written, passed);
      const withPictures = sheet.questions.filter((q) => q.diagram).length;
      console.log(`${topic.name}: ${written.length} written, ${sheet.questions.length} kept, ${withPictures} with a diagram, checked=${sheet.checked}`);
      return { topic: topic.id, name: topic.name, sheet };
    }),
  );
  fs.mkdirSync("scripts/output", { recursive: true });
  fs.writeFileSync("scripts/output/diagram-sample.json", JSON.stringify(out, null, 2));
  console.log("Saved to scripts/output/diagram-sample.json (not to the site).");
}

withUsage({ feature: "grade-sheets" }, main).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

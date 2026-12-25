/**
 * Keeps which questions are in each A-level mock paper, in
 * lib/alevel/mock-papers.generated.json, so a mock stays the same paper as the
 * bank grows: a student can print one now and have it marked online later.
 *
 *   npx tsx scripts/build-alevel-mocks.ts [--only <board>]
 *
 * Only papers not kept yet are chosen. To choose one again (which changes it
 * for anyone who has printed it), delete its entry first.
 */
import fs from "node:fs";
import { ALEVEL_QUESTIONS } from "../lib/alevel/questions";
import { allMocks, buildMock } from "../lib/alevel/exams";

const OUT = "lib/alevel/mock-papers.generated.json";
const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;
const kept = JSON.parse(fs.readFileSync(OUT, "utf8")) as Record<string, string[][]>;
let added = 0;
for (const { board, paper, version, marks } of allMocks()) {
  const key = `${board}/${paper}/${version}`;
  if (kept[key] || (only && board !== only)) continue;
  const built = buildMock(board, paper, version, ALEVEL_QUESTIONS)?.built;
  if (!built) throw new Error(`${key}: no paper`);
  if (built.totalMarks !== marks) throw new Error(`${key}: ${built.totalMarks} marks, not ${marks}`);
  kept[key] = built.sections.map((s) => s.questions.map((q) => q.id));
  added++;
}
const lines = Object.entries(kept).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
fs.writeFileSync(OUT, `{\n${lines.join(",\n")}\n}\n`);
console.log(`${added} papers added, ${lines.length} kept.`);

/**
 * Write every "Topics by grade" question sheet that is not saved yet, so no
 * pupil waits a minute for one and a topic that cannot be written is found
 * here rather than by a pupil. Saved sheets are skipped, so it is safe to stop
 * and run again.
 *
 *   npx tsx scripts/write-grade-sheets.ts --dry-run          what is missing
 *   npx tsx scripts/write-grade-sheets.ts                    write every missing sheet
 *   npx tsx scripts/write-grade-sheets.ts --grades 1-7       only these grades (8 is the 8–9 group)
 *   npx tsx scripts/write-grade-sheets.ts --topic surds      one topic
 *   npx tsx scripts/write-grade-sheets.ts --rewrite surds,box-plots
 *                                     write saved sheets again; kept only if the new one has more questions
 *   npx tsx scripts/write-grade-sheets.ts --sol              check with Sol, not the live checker
 *
 * Needs GEMINI_API_KEY (or another CHECKER_MODEL key) in .env.local: the sheets
 * are saved for the live site, so they are checked by the same model it uses,
 * never by the fallback, unless --sol is passed. Each topic's result, with the checker's reason for
 * every question it turned down, goes to scripts/output/grade-sheets-report.json.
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
/** Check with Sol, the fallback, when the live site's checker has no key here. */
const USE_SOL = process.argv.includes("--sol");
const AT_ONCE = Number(arg("at-once") || 4);
const TRIES = 2;
const REPORT = "scripts/output/grade-sheets-report.json";

/** "1-7" → [1..7]; "3" → [3]; missing → every grade. */
function gradesWanted(spec: string | undefined): number[] | null {
  if (!spec) return null;
  const [from, to] = spec.split("-").map(Number);
  return Array.from({ length: (to || from) - from + 1 }, (_, i) => from + i);
}

async function main() {
  // Imported after the keys are loaded: the clients read them when created.
  const { GRADE_TOPICS } = await import("../lib/grade-topics");
  const { lookupGradeSheet, writeGradeSheet } = await import("../lib/grade-sheet-writing");
  const { CHECKER_MODEL, checkerAvailable } = await import("../lib/checker");

  const grades = gradesWanted(arg("grades"));
  const rewrite = (arg("rewrite") ?? "").split(",").filter(Boolean);
  const only = arg("topic") ? [arg("topic")!] : rewrite;
  const topics = GRADE_TOPICS.filter((t) => (!grades || grades.includes(t.grade)) && (only.length === 0 || only.includes(t.id)));
  if (topics.length === 0) throw new Error(`No topic matched. Ids are in lib/grade-topics.ts, e.g. ${GRADE_TOPICS[0].id}.`);

  const saved = await Promise.all(topics.map((t) => lookupGradeSheet(t)));
  const todo = topics.filter((t, i) => !saved[i] || rewrite.includes(t.id));
  // A rewrite is kept only if it beats the saved sheet; a new sheet needs no more than the website asks.
  const beat = new Map(topics.map((t, i) => [t.id, saved[i] ? saved[i]!.questions.length + 1 : 0]));
  console.log(`${topics.length} topics, ${topics.length - todo.length} already saved, ${todo.length} to write.`);
  if (DRY_RUN) {
    for (const t of todo) console.log(`  grade ${t.grade === 8 ? "8–9" : t.grade}: ${t.id}`);
    return;
  }
  if (!checkerAvailable() && !USE_SOL) {
    throw new Error(
      `The checker (${CHECKER_MODEL}) has no key in .env.local. Add GEMINI_API_KEY so saved sheets are checked as the live site checks them, or pass --sol to have Sol check them instead.`,
    );
  }
  if (USE_SOL) console.log("Checking with Sol (--sol), not the live site's checker.");

  type Result = {
    id: string;
    grade: number;
    saved: boolean;
    questions: number;
    attempts: Array<{ written: number; kept: number; checkedBy: string | null; error?: string; rejected: Array<{ question: string; answer: string; problem: string }> }>;
  };
  const report: Result[] = fs.existsSync(REPORT) ? (JSON.parse(fs.readFileSync(REPORT, "utf8")) as Result[]) : [];
  const record = (r: Result) => {
    const i = report.findIndex((x) => x.id === r.id);
    if (i >= 0) report[i] = r;
    else report.push(r);
    fs.mkdirSync("scripts/output", { recursive: true });
    fs.writeFileSync(REPORT, JSON.stringify(report, null, 2));
  };

  const queue = [...todo];
  const failed: string[] = [];
  const worker = async () => {
    for (let topic = queue.shift(); topic; topic = queue.shift()) {
      const result: Result = { id: topic.id, grade: topic.grade, saved: false, questions: 0, attempts: [] };
      for (let attempt = 1; attempt <= TRIES && !result.saved; attempt++) {
        const start = Date.now();
        // Saved only after a check by the live site's checker, never the fallback, unless --sol says Sol will do.
        const got = await writeGradeSheet(topic, { checkerOnly: !USE_SOL, atLeast: beat.get(topic.id) }).catch((err: Error) => ({
          sheet: null, saved: false, written: 0, rejected: [], checkedBy: null, error: err.message,
        }));
        result.attempts.push({ written: got.written, kept: got.sheet?.questions.length ?? 0, checkedBy: got.checkedBy, error: got.error, rejected: got.rejected });
        result.saved = got.saved;
        result.questions = got.sheet?.questions.length ?? 0;
        const why =
          got.error ??
          (got.saved
            ? ""
            : got.sheet && got.sheet.checked && got.sheet.questions.length < (beat.get(topic.id) ?? 0)
              ? `only ${got.sheet.questions.length} questions, no better than the saved sheet, so it is kept`
              : got.checkedBy === "sol" && !USE_SOL
                ? `${CHECKER_MODEL} failed and the fallback checked it, so not saved`
                : "not checked, so not saved");
        console.log(
          got.saved
            ? `✓ ${topic.id}: ${result.questions} questions (${got.rejected.length} turned down), ${Math.round((Date.now() - start) / 1000)}s`
            : `  ${topic.id}: ${why}${attempt < TRIES ? ", trying again" : ""}`,
        );
      }
      if (!result.saved) failed.push(topic.id);
      record(result);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, AT_ONCE) }, worker));

  console.log(`\nReport: ${REPORT}`);
  if (failed.length > 0) {
    console.log(`${failed.length} not saved: ${failed.join(", ")}. Run again to retry them.`);
    process.exitCode = 1;
  } else {
    console.log("Every sheet asked for is saved.");
  }
}

// Logged against this feature on the admin dashboard.
withUsage({ feature: "grade-sheets" }, main).catch((err) => {
  console.error(err);
  process.exit(1);
});

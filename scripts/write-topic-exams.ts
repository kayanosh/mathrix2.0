/**
 * Write every end-of-topic exam that is not saved yet, so no pupil waits for
 * one to be written. Saved exams are skipped, so it is safe to run again: after
 * a failure, or after EXAM_VERSION is bumped in lib/topic-exams.ts.
 *
 *   npm run write:topic-exams
 *   npm run write:topic-exams -- --board AQA --tier higher
 *
 * Reads .env.local for the OpenAI, checker and Supabase keys.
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

/** Exams written at once: enough to finish in minutes, few enough not to hit rate limits. */
const AT_ONCE = Number(arg("at-once") || 4);
/** Tries for an exam that comes back short or unchecked (and so is not saved). */
const TRIES = 2;

async function main() {
  // Imported after the keys are loaded: the clients read them when created.
  const { GCSE_SYLLABUS, getSubtopicsForTier } = await import("../lib/syllabus");
  const { SHEET_BOARDS } = await import("../lib/topic-sheets");
  const { EXAM_QUESTION_COUNT, resolveExamRequest, topicExamKey } = await import("../lib/topic-exams");
  const { lookupExam, writeExam } = await import("../lib/topic-exam-writing");

  const boards = SHEET_BOARDS.filter((b) => !arg("board") || b.toLowerCase() === arg("board")!.toLowerCase());
  const tiers = (["foundation", "higher"] as const).filter((t) => !arg("tier") || t === arg("tier"));
  const all = boards.flatMap((board) =>
    tiers.flatMap((tier) =>
      GCSE_SYLLABUS[board]
        .filter((topic) => getSubtopicsForTier(topic, tier).length > 0)
        .map((topic) => resolveExamRequest({ board, tier, topic: topic.id })!),
    ),
  );

  const todo = [];
  for (const request of all) if (!(await lookupExam(topicExamKey(request)))) todo.push(request);
  console.log(`${all.length} exams, ${all.length - todo.length} already saved, ${todo.length} to write.`);

  const failed: string[] = [];
  let done = 0;
  const queue = [...todo];
  await Promise.all(
    Array.from({ length: Math.min(AT_ONCE, queue.length) }, async () => {
      for (let request = queue.shift(); request; request = queue.shift()) {
        const name = `${request.board} ${request.tier} ${request.topic.name}`;
        const key = topicExamKey(request);
        const start = Date.now();
        let ok = false;
        for (let attempt = 1; attempt <= TRIES && !ok; attempt++) {
          const exam = await writeExam(request, key).catch((err) => {
            console.error(`  ${name}: ${(err as Error).message}`);
            return null;
          });
          ok = exam !== null && exam.checked && exam.questions.length === EXAM_QUESTION_COUNT && (await lookupExam(key)) !== null;
          if (!ok && attempt < TRIES) console.log(`  ${name}: came back with ${exam?.questions.length ?? 0} questions, trying again`);
          if (ok) console.log(`✓ ${name}: ${exam!.totalMarks} marks, ${Math.round((Date.now() - start) / 1000)}s (${++done}/${todo.length})`);
        }
        if (!ok) {
          failed.push(name);
          console.log(`✗ ${name}: not saved (${++done}/${todo.length})`);
        }
      }
    }),
  );

  if (failed.length > 0) {
    console.log(`\n${failed.length} not saved: ${failed.join("; ")}. Run again to retry them.`);
    process.exitCode = 1;
  } else {
    console.log("\nEvery exam is saved.");
  }
}

// Logged against this feature on the admin dashboard.
withUsage({ feature: "batch: topic exams" }, main).catch((err) => {
  console.error(err);
  process.exit(1);
});

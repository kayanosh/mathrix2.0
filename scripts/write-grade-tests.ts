/**
 * Write every grade test that is not saved yet (one per board and tier), so no
 * pupil waits for one. Saved tests are skipped, so it is safe to run again.
 *
 *   npm run write:grade-tests
 *
 * Reads .env.local for the OpenAI, checker and Supabase keys.
 */
import fs from "node:fs";
import { withUsage } from "../lib/usage-context";

for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split("\n") : []) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}

const TRIES = 2;

async function main() {
  // Imported after the keys are loaded: the clients read them when created.
  const { GRADE_TEST_BOARDS, GRADE_TEST_FORMS, GRADE_TEST_QUESTIONS } = await import("../lib/grade-test");
  const { lookupGradeTest, writeGradeTest } = await import("../lib/grade-test-writing");

  // Every version of every test: a pupil taking it again gets the next version.
  const all = GRADE_TEST_BOARDS.flatMap((board) =>
    (["foundation", "higher"] as const).flatMap((tier) => Array.from({ length: GRADE_TEST_FORMS }, (_, form) => ({ board, tier, form }))),
  );
  const todo = [];
  for (const t of all) if (!(await lookupGradeTest(t.board, t.tier, t.form))) todo.push(t);
  console.log(`${all.length} tests, ${all.length - todo.length} already saved, ${todo.length} to write.`);

  const failed: string[] = [];
  await Promise.all(
    todo.map(async ({ board, tier, form }) => {
      const name = `${board} ${tier} version ${form + 1}`;
      for (let attempt = 1; attempt <= TRIES; attempt++) {
        const start = Date.now();
        const test = await writeGradeTest(board, tier, form).catch((err) => {
          console.error(`  ${name}: ${(err as Error).message}`);
          return null;
        });
        if (test?.checked && test.questions.length === GRADE_TEST_QUESTIONS && (await lookupGradeTest(board, tier, form))) {
          console.log(`✓ ${name}: ${Math.round((Date.now() - start) / 1000)}s`);
          return;
        }
        console.log(`  ${name}: came back with ${test?.questions.length ?? 0} questions${attempt < TRIES ? ", trying again" : ""}`);
      }
      failed.push(name);
      console.log(`✗ ${name}: not saved`);
    }),
  );
  if (failed.length > 0) {
    console.log(`\n${failed.length} not saved: ${failed.join("; ")}. Run again to retry them.`);
    process.exitCode = 1;
  } else {
    console.log("\nEvery grade test is saved.");
  }
}

// Logged against this feature on the admin dashboard.
withUsage({ feature: "batch: grade tests" }, main).catch((err) => {
  console.error(err);
  process.exit(1);
});

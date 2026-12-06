/**
 * Write the worked solutions for past papers that do not have them yet, so no
 * pupil waits two or three minutes for a paper to be read. Saved papers are
 * skipped, so it is safe to run again after a failure.
 *
 *   npm run write:paper-solutions -- --board "Edexcel IGCSE"
 *   npm run write:paper-solutions -- --board Eduqas --limit 1
 *   npm run write:paper-solutions -- --all          (every board)
 *
 * With no --board or --all, it writes the boards added most recently:
 * Eduqas, Edexcel IGCSE and Cambridge IGCSE. Reads .env.local for the keys.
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

const NEW_BOARDS = ["Eduqas", "Edexcel IGCSE", "Cambridge IGCSE"];
/** Papers read at once: each is a long request, and the API allows several. */
const AT_ONCE = Number(arg("at-once") || 4);

async function main() {
  const { PAST_PAPERS } = await import("../lib/past-papers");
  const { paperId, paperTitle } = await import("../lib/paper-solutions");
  const { savedSolutions, writeSolutions } = await import("../lib/paper-solution-writing");

  const boards = process.argv.includes("--all") ? null : arg("board") ? [arg("board")!] : NEW_BOARDS;
  const wanted = PAST_PAPERS.filter((p) => p.markScheme && (!boards || boards.includes(p.board)));
  const todo = [];
  for (const paper of wanted) if (!(await savedSolutions(paper))) todo.push(paper);
  const limit = Number(arg("limit") || todo.length);
  const queue = todo.slice(0, limit);
  console.log(`${wanted.length} papers, ${wanted.length - todo.length} already have solutions, writing ${queue.length}.`);

  const failed: string[] = [];
  let done = 0;
  await Promise.all(
    Array.from({ length: Math.min(AT_ONCE, queue.length) }, async () => {
      for (let paper = queue.shift(); paper; paper = queue.shift()) {
        const name = paperTitle(paper);
        const start = Date.now();
        const result = await writeSolutions(paper).catch((err) => ({ solutions: null, problem: (err as Error).message }));
        const seconds = Math.round((Date.now() - start) / 1000);
        done += 1;
        if (result.problem) {
          failed.push(`${paperId(paper)} (${result.problem})`);
          console.log(`✗ ${name}: ${result.problem}, ${seconds}s (${done}/${limit})`);
        } else {
          const s = result.solutions!;
          console.log(`✓ ${name}: ${s.items.length} answers, ${s.withheld} withheld, ${seconds}s (${done}/${limit})`);
        }
      }
    }),
  );

  if (failed.length > 0) {
    console.log(`\n${failed.length} not saved:\n  ${failed.join("\n  ")}\nRun again to retry them.`);
    process.exitCode = 1;
  } else {
    console.log("\nEvery paper has its solutions.");
  }
}

// Logged against this feature on the admin dashboard.
withUsage({ feature: "batch: paper solutions" }, main).catch((err) => {
  console.error(err);
  process.exit(1);
});

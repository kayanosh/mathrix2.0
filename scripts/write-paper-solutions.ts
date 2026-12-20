/**
 * Write the worked solutions for past papers that do not have them yet, so no
 * pupil waits two or three minutes for a paper to be read. Saved papers are
 * skipped, so it is safe to run again after a failure.
 *
 *   npm run write:paper-solutions -- --board "Edexcel IGCSE"
 *   npm run write:paper-solutions -- --board Eduqas --limit 1
 *   npm run write:paper-solutions -- --all          (every GCSE board)
 *   npm run write:paper-solutions -- --alevel       (every A-level and AS paper)
 *   npm run write:paper-solutions -- --alevel --board "OCR A"
 *   npm run write:paper-solutions -- --alevel --dry-run   (count and rough cost, writes nothing)
 *   npm run write:paper-solutions -- --alevel --writer gemini-3.8-flash   (Gemini writes, not Sol;
 *                                                     needs GEMINI_API_KEY in .env.local)
 *
 * With no --board, --all or --alevel, it writes the GCSE boards added most
 * recently: Eduqas, Edexcel IGCSE and Cambridge IGCSE. Reads .env.local for
 * the keys.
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

// Who writes the solutions (lib/paper-solution-writing.ts): Sol unless a Gemini model is named.
const writer = arg("writer");
if (writer) {
  if (!writer.startsWith("gemini-")) throw new Error(`--writer takes a Gemini model, e.g. gemini-3.8-flash (not ${writer})`);
  if (!process.env.GEMINI_API_KEY && !process.env.GOOGLE_API_KEY) throw new Error("--writer gemini-… needs GEMINI_API_KEY in .env.local");
  process.env.PAPER_WRITER_MODEL = writer;
}

const NEW_BOARDS = ["Eduqas", "Edexcel IGCSE", "Cambridge IGCSE"];
/**
 * Rough cost of one paper in US dollars: the writer reading both PDFs and
 * writing every solution, then the check, from the AI call log: about $0.13
 * for a GCSE paper and $0.14 for an A-level one (AQA June 2025 Paper 1).
 */
const COST_PER_PAPER = { gcse: 0.13, alevel: 0.15 };
/** Papers read at once: each is a long request, and the API allows several. */
const AT_ONCE = Number(arg("at-once") || 4);

async function main() {
  const { PAST_PAPERS } = await import("../lib/past-papers");
  const { ALEVEL_PAST_PAPERS } = await import("../lib/alevel/past-papers");
  const { paperId, paperTitle } = await import("../lib/paper-solutions");
  const { savedSolutions, writeSolutions } = await import("../lib/paper-solution-writing");
  type Paper = Parameters<typeof writeSolutions>[0];

  const alevel = process.argv.includes("--alevel");
  const boards = process.argv.includes("--all") || (alevel && !arg("board")) ? null : arg("board") ? [arg("board")!] : NEW_BOARDS;
  const list: Paper[] = alevel ? ALEVEL_PAST_PAPERS : PAST_PAPERS;
  const wanted = list.filter((p) => p.markScheme && (!boards || boards.includes(p.board)));
  const todo: Paper[] = [];
  for (const paper of wanted) if (!(await savedSolutions(paper))) todo.push(paper);
  const limit = Number(arg("limit") || todo.length);
  const queue = todo.slice(0, limit);
  console.log(`${wanted.length} papers, ${wanted.length - todo.length} already have solutions, writing ${queue.length}.`);

  if (process.argv.includes("--dry-run")) {
    const byBoard = new Map<string, number>();
    for (const paper of queue) byBoard.set(paper.board, (byBoard.get(paper.board) ?? 0) + 1);
    for (const [board, n] of byBoard) console.log(`  ${board}: ${n}`);
    const each = COST_PER_PAPER[alevel ? "alevel" : "gcse"];
    console.log(`Dry run: nothing written. Rough cost $${(queue.length * each).toFixed(2)} (about $${each.toFixed(2)} a paper).`);
    return;
  }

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

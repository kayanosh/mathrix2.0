/**
 * Add drafted A-level questions to the bank without an AI key: the drafts are
 * written in a Claude Code session, and solved there by a separate agent that
 * never sees their answers. The gates and the comparison are the same as
 * scripts/draft-alevel-questions.ts uses.
 *
 *   npx tsx scripts/keep-alevel-drafts.ts gate <drafts.mjs>
 *     The drafts file's default export is { "<topic id>": [draft, …] }. Each draft
 *     goes through every gate. What passes is written to scripts/output/drafts/<name>/:
 *       pending.json – the questions with their answers and new ids
 *       blind.json   – the same questions with no answers, for the solver
 *       proofs.json  – proofs and explanations with their model answers, to be reviewed
 *
 *   npx tsx scripts/keep-alevel-drafts.ts keep <name> [--dry-run] [--in-code]
 *     Reads every solved*.json in that folder: { "<id>": { steps: […], finalAnswer: "…" } },
 *     or { "<id>": { correct: true } } for a proof. A question whose blind answer its
 *     own marking rule marks right is kept, with that worked solution saved for
 *     students; any other is dropped and listed. With --in-code the solutions go in
 *     lib/alevel/checked-solutions.json, not the database, so they go live with the code.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { loadEnv, loadKept, nextId, saveKept, writeIndex } from "./alevel-generated";
import type { ALevelQuestion } from "../lib/alevel/question";

loadEnv();
const OUT = "scripts/output/drafts";
const read = <T,>(file: string) => JSON.parse(fs.readFileSync(file, "utf8")) as T;
const write = (file: string, value: unknown) => fs.writeFileSync(file, JSON.stringify(value, null, 1) + "\n");

async function gate(file: string) {
  const { ALEVEL_QUESTIONS } = await import("../lib/alevel/questions");
  const { readDraft, questionProblems } = await import("../lib/alevel/question-gates");
  const { describeALevelPicture } = await import("../lib/alevel/diagram");
  const drafts = ((await import(pathToFileURL(path.resolve(file)).href)) as { default: Record<string, unknown[]> }).default;
  const passed: ALevelQuestion[] = [];
  let failed = 0;
  for (const [topic, list] of Object.entries(drafts)) {
    for (const raw of list) {
      const set = (raw as { set: ALevelQuestion["set"] }).set;
      const got = readDraft(raw, topic, nextId(topic, set, [...ALEVEL_QUESTIONS, ...passed].map((q) => q.id)));
      const problems = "problem" in got ? [got.problem] : questionProblems(got.question, [...ALEVEL_QUESTIONS.filter((q) => q.topic === topic), ...passed]);
      if ("question" in got && problems.length === 0) passed.push(got.question);
      else {
        failed++;
        console.log(`✗ ${topic}: ${String((raw as { question?: string }).question).slice(0, 90)}\n    ${problems.join("\n    ")}`);
      }
    }
  }
  const dir = path.join(OUT, path.basename(file).replace(/\.\w+$/, ""));
  fs.mkdirSync(dir, { recursive: true });
  write(path.join(dir, "pending.json"), passed);
  const picture = (q: ALevelQuestion) => (q.diagram ? { picture: describeALevelPicture(q.diagram) } : {});
  write(path.join(dir, "blind.json"), passed.filter((q) => q.accept.kind !== "self").map((q) => ({ id: q.id, marks: q.marks, calculator: q.calculator, question: q.question, ...picture(q) })));
  write(path.join(dir, "proofs.json"), passed.filter((q) => q.accept.kind === "self").map((q) => ({ id: q.id, marks: q.marks, question: q.question, modelAnswer: q.answer, ...picture(q) })));
  console.log(`${passed.length} passed the gates, ${failed} failed. In ${dir}`);
}

async function keep(name: string, dryRun: boolean, inCode: boolean) {
  const { solutionAgrees } = await import("../lib/alevel/agree");
  const { repairLatex, saveSolution } = await import("../lib/alevel/solutions");
  const { fromJson } = await import("../lib/alevel/questions/generated/from-json");
  const { default: katex } = await import("katex");
  /** Maths in the working that a student would see as an error: unpaired $, bare LaTeX, or a piece KaTeX can't draw. */
  const badMaths = (steps: string[]) =>
    steps.find((step) => {
      const parts = repairLatex(step).split("$");
      if (parts.length % 2 === 0) return true;
      return parts.some((part, i) => {
        if (i % 2 === 0) return /\\[a-z]/i.test(part);
        try {
          katex.renderToString(part, { throwOnError: true, strict: false });
          return false;
        } catch {
          return true;
        }
      });
    });
  const dir = path.join(OUT, name);
  const pending = fromJson(read(path.join(dir, "pending.json")));
  type Solved = { steps?: string[]; finalAnswer?: string; correct?: boolean; problems?: string };
  const solved: Record<string, Solved> = Object.assign({}, ...fs.readdirSync(dir).filter((f) => /^solved.*\.json$/.test(f)).map((f) => read<Record<string, Solved>>(path.join(dir, f))));
  const kept: ALevelQuestion[] = [];
  for (const q of pending) {
    const s = solved[q.id];
    const agrees = q.accept.kind === "self" ? s?.correct === true : !!s?.steps?.length && !!s.finalAnswer && solutionAgrees(s.finalAnswer, q.accept);
    const bad = agrees && s.steps ? badMaths(s.steps) : undefined;
    if (bad) console.log(`✗ ${q.id}: its working can't be shown: ${bad}`);
    else if (agrees) kept.push(q);
    else console.log(`✗ ${q.id}: ${s ? `solver says "${s.finalAnswer ?? s.problems}", the draft says "${q.answer.slice(0, 80)}"` : "not solved"}`);
  }
  console.log(`${kept.length} of ${pending.length} agree.`);
  if (dryRun) return;
  for (const topic of new Set(kept.map((q) => q.topic))) {
    const mine = kept.filter((q) => q.topic === topic);
    saveKept(topic, [...loadKept(topic).filter((q) => !mine.some((m) => m.id === q.id)), ...mine]);
  }
  writeIndex();
  const file = "lib/alevel/checked-solutions.json";
  const shipped = read<Record<string, unknown>>(file);
  for (const q of kept) {
    const s = solved[q.id];
    if (q.accept.kind === "self") continue;
    if (inCode) {
      shipped[q.id] = { steps: s.steps!.map(repairLatex), finalAnswer: repairLatex(s.finalAnswer!), status: "agrees", model: "claude-opus-5-6 (blind solve)", writtenAt: new Date().toISOString() };
      continue;
    }
    await saveSolution(q, { questionId: q.id, steps: s.steps!.map(repairLatex), finalAnswer: repairLatex(s.finalAnswer!), status: "agrees", model: "claude-opus-5-6 (blind solve)", writtenAt: new Date().toISOString() });
  }
  if (inCode) write(file, Object.fromEntries(Object.entries(shipped).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))));
  console.log("Kept, with their worked solutions saved.");
}

const [command, target] = process.argv.slice(2);
(command === "gate" && target ? gate(target) : command === "keep" && target ? keep(target, process.argv.includes("--dry-run"), process.argv.includes("--in-code")) : Promise.reject(new Error("Say gate <drafts.mjs> or keep <name>"))).catch((e) => {
  console.error(e);
  process.exit(1);
});

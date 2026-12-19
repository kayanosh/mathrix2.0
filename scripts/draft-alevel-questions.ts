/**
 * Grow an A-level topic's question bank with drafted questions that are
 * checked twice before any student sees them.
 *
 *   npx tsx scripts/draft-alevel-questions.ts --topic differentiation-y12 --dry-run   # the plan only, no AI
 *   npx tsx scripts/draft-alevel-questions.ts --topic differentiation-y12             # draft, check, keep
 *   npx tsx scripts/draft-alevel-questions.ts --topic moments --max-calls 2           # stop after 2 drafting calls
 *
 * For each batch of questions the topic still needs (lib/alevel/draft-plan.ts):
 *   1. Claude Opus 5.5 drafts them as JSON, in the bank's own format, told the
 *      course's rules and shown some of the topic's existing questions.
 *   2. Each must pass every gate (lib/alevel/question-gates.ts): its maths
 *      renders, its own answer is marked right and the question's own maths
 *      isn't, its machine check agrees, its picture can be drawn, and it is not
 *      a copy of a question already in the bank.
 *   3. Sol, a different model, then solves it from scratch
 *      (lib/alevel/solutions.ts writeSolution) and must agree with its answer;
 *      that worked solution is what students see. A proof or explanation is
 *      read by Sol instead, which must find the model answer correct.
 * Only what survives all three is kept, in lib/alevel/questions/generated/<topic>.json.
 * Every draft and what became of it is logged to scripts/output/drafts/.
 *
 * Needs a Claude key (ANTHROPIC_API_KEY or CLAUDE_API_KEY) and the OpenAI and
 * Supabase keys, from .env.local.
 */
import fs from "node:fs";
import path from "node:path";

for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split("\n") : []) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}

const arg = (name: string) => {
  const at = process.argv.indexOf(`--${name}`);
  return at > 0 ? process.argv[at + 1] : undefined;
};
const DRY_RUN = process.argv.includes("--dry-run");
const MAX_CALLS = Number(arg("max-calls") ?? 12);
const MODEL = "claude-opus-5-5";
const GENERATED_DIR = "lib/alevel/questions/generated";

/** The Pearson Edexcel Pure Year 1/AS sections each Year 12 Pure topic covers: the textbook the course follows. */
const BOOK_SECTIONS: Record<string, string[]> = {
  "indices-surds": ["Index laws", "Expanding brackets", "Factorising", "Negative and fractional indices", "Surds", "Rationalising denominators"],
  quadratics: ["Solving quadratic equations", "Completing the square", "Functions", "Quadratic graphs", "The discriminant", "Modelling with quadratics"],
  "equations-inequalities": ["Linear simultaneous equations", "Quadratic simultaneous equations", "Simultaneous equations on graphs", "Linear inequalities", "Quadratic inequalities", "Inequalities on graphs", "Regions"],
  "graphs-transformations": ["Cubic graphs", "Quartic graphs", "Reciprocal graphs", "Points of intersection", "Translating graphs", "Stretching graphs", "Transforming functions"],
  "straight-lines": ["y = mx + c", "Equations of straight lines", "Parallel and perpendicular lines", "Length and area", "Modelling with straight lines"],
  circles: ["Midpoints and perpendicular bisectors", "Equation of a circle", "Intersections of straight lines and circles", "Tangent and chord properties", "Circles and triangles"],
  "algebraic-methods": ["Algebraic fractions", "Dividing polynomials", "The factor theorem"],
  "proof-y12": ["Mathematical proof", "Methods of proof"],
  "binomial-y12": ["Pascal's triangle", "Factorial notation", "The binomial expansion", "Solving binomial problems", "Binomial estimation"],
  "trig-y12": ["The cosine rule", "The sine rule", "Areas of triangles", "Solving triangle problems", "Graphs of sine, cosine and tangent", "Transforming trigonometric graphs"],
  "trig-identities-y12": ["Angles in all four quadrants", "Exact values of trigonometrical ratios", "Trigonometric identities", "Simple trigonometric equations", "Harder trigonometric equations", "Equations and identities"],
  "vectors-2d": ["Vectors", "Representing vectors", "Magnitude and direction", "Position vectors", "Solving geometric problems", "Modelling with vectors"],
  "differentiation-y12": ["Gradients of curves", "Finding the derivative", "Differentiating x^n", "Differentiating quadratics", "Differentiating functions with two or more terms", "Gradients, tangents and normals", "Increasing and decreasing functions", "Second order derivatives", "Stationary points", "Sketching gradient functions", "Modelling with differentiation"],
  "integration-y12": ["Integrating x^n", "Indefinite integrals", "Finding functions", "Definite integrals", "Areas under curves", "Areas under the x-axis", "Areas between curves and lines"],
  "exponentials-logs": ["Exponential functions", "y = e^x", "Exponential modelling", "Logarithms", "Laws of logarithms", "Solving equations using logarithms", "Working with natural logarithms", "Logarithms and non-linear data"],
};

/** A slice of a source file, from the line that starts with `from` up to the line that starts with `to`: the types the drafter must write to. */
function sourceSlice(file: string, from: string, to: string): string {
  const text = fs.readFileSync(file, "utf8");
  const a = text.indexOf(from);
  const b = text.indexOf(to, a + 1);
  if (a < 0 || b < 0) throw new Error(`can't find ${from} in ${file}`);
  return text.slice(a, b).trim();
}

function formatSpec(): string {
  return [
    "// How an answer is marked (lib/alevel/answer.ts):",
    sourceSlice("lib/alevel/answer.ts", " *   number ", " *\n * Expressions"),
    sourceSlice("lib/alevel/answer.ts", "export type ExpressionForm", "export type Accept"),
    sourceSlice("lib/alevel/answer.ts", "export type Accept", "// Spread out"),
    "// How a question's answer is recomputed by machine (lib/alevel/question.ts):",
    sourceSlice("lib/alevel/question.ts", "/**\n * How a question's answer can be recomputed by machine", "export interface ALevelQuestion"),
    "// A-level pictures (lib/alevel/diagram.ts); GCSE pictures (coordinate_graph, table, venn_diagram, probability_tree, chart) are as in the examples:",
    sourceSlice("lib/alevel/diagram.ts", "export interface GraphCurve", "export type MechanicsPicture"),
  ].join("\n\n");
}

const SYSTEM = `You are an experienced A-level Maths examiner and teacher writing ORIGINAL practice questions for UK students (AQA, Edexcel and OCR teach the same DfE content). Every question you write must be correct, unambiguous and answerable, with one right final answer that a machine can mark.

Write questions of your own: never copy or closely paraphrase a textbook, a past paper or the examples you are shown. Vary the contexts, numbers and question styles.

Return ONLY a JSON array of question objects, no other text. Each object has:
  "subtopic": exactly one of the subtopic names you are given
  "set": "warm-up" (one skill, 1-3 marks), "practice" (2-4 steps, 3-6 marks) or "exam" (exam-style, several parts, 5-10 marks)
  "examOnly": true only where you are asked for exam-only questions
  "marks": a whole number from 1 to 12
  "calculator": true if a calculator is allowed
  "question": the question, maths in $...$ (KaTeX). A question in parts ends "Give your answer to (b) as your answer." naming the one part that is marked
  "answer": the final answer as shown to the student, maths in $...$; for "set" and "coordinates" marking ONLY the values (no working after them); otherwise the marked value first, then any short working
  "accept": how the typed answer is marked (the Accept type below); use "self" only for proofs and explanations, "choice" only for worded conclusions
  "check" (optional, strongly preferred): a machine check that recomputes the answer (the MachineCheck type below)
  "diagram" (optional): a picture drawn from data (types below and in the examples)
  "answerInQuestion" (optional): true only when the answer is one of the options the question lists

Marking rules you must respect, or the question is thrown away:
  - The marking rule must mark the answer you give as right, and must NOT mark any piece of maths in the question, typed back, as right.
  - "expression" answers that ask to expand, factorise, simplify, complete the square, or give a single fraction or partial fractions must set "form" to match.
  - "number" answers rounded in the question ("to 3 significant figures") set "sf" or "dp" to match; exact answers use "exact".
  - Every $...$ must render in KaTeX. Use \\dfrac, \\sqrt{}, \\le/\\ge (or \\leqslant/\\geqslant), \\theta, \\pi, \\mathbf{i}.

Course rules:
  - Year 12 is the AS content: in Year 12 Statistics write events in words (P(A and B), not set notation); no product moment correlation coefficient or regression-line calculations in Year 12 Correlation (only interpreting a given line and describing correlation); simplifying algebraic fractions in Year 12 is by factorising and cancelling only.
  - Every Mechanics question has a "diagram" drawing the situation (motion, rod, ladder, projectile, vectors, tow or forces), its labels and numbers matching the question, never giving the answer away. Take g = 9.8 m s^-2 unless stated.
  - Statistics questions with data give it in a table or picture where that helps.
  - Use UK spelling and plain, short sentences.`;

interface Draft {
  raw: unknown;
  id: string;
  verdict: "kept" | "failed gates" | "disputed" | "unparsed" | "solve failed";
  problems?: string[];
}

async function main() {
  const topicId = arg("topic");
  const { ALEVEL_TOPICS, alevelTopicById } = await import("../lib/alevel/syllabus");
  const { ALEVEL_QUESTIONS } = await import("../lib/alevel/questions");
  const { draftRequests, batches } = await import("../lib/alevel/draft-plan");
  const { readDraft, questionProblems } = await import("../lib/alevel/question-gates");
  type Q = (typeof ALEVEL_QUESTIONS)[number];

  const topic = topicId ? alevelTopicById(topicId) : null;
  if (!topic) {
    console.log(`Give --topic, one of: ${ALEVEL_TOPICS.map((t) => t.id).join(", ")}`);
    process.exit(1);
  }

  const file = path.join(GENERATED_DIR, `${topic.id}.json`);
  const kept: Q[] = fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as Q[]) : [];
  // The bank as this run sees it: the hand-written questions, and the drafts kept so far (from the file, not the import, which may be stale).
  const bank = () => [...ALEVEL_QUESTIONS.filter((q) => q.topic === topic.id && q.source !== "ai-checked"), ...kept];

  const plan = batches(draftRequests(topic, bank()));
  const wanted = plan.flat().reduce((n, r) => n + r.count, 0);
  console.log(`${topic.name}: ${bank().length} questions now; ${wanted} to draft in ${plan.length} calls.`);
  for (const b of plan) console.log("  " + b.map((r) => `${r.count}× ${r.set}${r.examOnly ? " (exam only)" : ""}: ${r.subtopic}`).join("; "));
  if (DRY_RUN || wanted === 0) return;

  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const apiKey = process.env.ANTHROPIC_API_KEY || process.env.CLAUDE_API_KEY;
  if (!apiKey) throw new Error("No Claude key: add ANTHROPIC_API_KEY (or CLAUDE_API_KEY) to .env.local");
  const claude = new Anthropic({ apiKey });
  const { writeSolution, deleteSolution, canHaveSolution } = await import("../lib/alevel/solutions");
  const { askOpenAI, SOL_MODEL } = await import("../lib/ai-models");

  const spec = formatSpec();
  const examples = ALEVEL_QUESTIONS.filter((q) => q.topic === topic.id && q.source !== "ai-checked").slice(0, 6);
  const strandPictures = ALEVEL_QUESTIONS.filter((q) => q.diagram && q.topic !== topic.id && q.topic.split("-")[0] !== "x")
    .filter((q) => alevelTopicById(q.topic)?.strand === topic.strand)
    .slice(0, 3);
  const strip = (q: Q) => {
    const { id: _id, topic: _t, source: _s, ...rest } = q;
    return rest;
  };

  const log: Draft[] = [];
  let calls = 0;
  let tokensIn = 0;
  let tokensOut = 0;
  const nextId = (set: Q["set"]) => {
    const letter = set === "warm-up" ? "w" : set === "practice" ? "p" : "e";
    const used = [...ALEVEL_QUESTIONS, ...kept].filter((q) => q.topic === topic.id).map((q) => q.id.match(new RegExp(`^${topic.id}-${letter}(\\d+)$`))?.[1]).filter(Boolean).map(Number);
    const taken = new Set([...used, ...log.map((d) => Number(d.id.match(new RegExp(`^${topic.id}-${letter}(\\d+)$`))?.[1] ?? 0))]);
    let n = Math.max(0, ...taken) + 1;
    while (taken.has(n)) n++;
    return `${topic.id}-${letter}${n}`;
  };

  // Rounds: draft what is still needed, until the plan is met or the calls run out.
  for (let round = 0; round < 3 && calls < MAX_CALLS; round++) {
    const todo = batches(draftRequests(topic, bank()));
    if (todo.length === 0) break;
    for (const batch of todo) {
      if (calls >= MAX_CALLS) break;
      calls++;
      const ask = batch.map((r) => `- ${r.count} ${r.set} question${r.count > 1 ? "s" : ""}${r.examOnly ? ' with "examOnly": true' : ""} on "${r.subtopic}"`).join("\n");
      const user = [
        `Topic: ${topic.name} (A-level Maths, Year ${topic.year}, ${topic.strand}). ${topic.summary}`,
        `Its subtopics, the only names to use for "subtopic": ${topic.subtopics.map((s) => `"${s}"`).join(", ")}.`,
        BOOK_SECTIONS[topic.id] ? `The textbook sections it teaches (cover these skills): ${BOOK_SECTIONS[topic.id].join("; ")}.` : "",
        `Write exactly these questions:\n${ask}`,
        `Questions already in the bank, which you must not repeat:\n${bank().map((q) => `- ${q.question.slice(0, 160)}`).join("\n")}`,
        `Examples of the format (from this topic):\n${JSON.stringify(examples.map(strip), null, 1)}`,
        strandPictures.length ? `Examples of pictures used in ${topic.strand}:\n${JSON.stringify(strandPictures.map((q) => q.diagram), null, 1)}` : "",
        `The types:\n${spec}`,
      ]
        .filter(Boolean)
        .join("\n\n");

      let text = "";
      try {
        const stream = claude.beta.messages.stream({
          model: MODEL,
          max_tokens: 64000,
          system: SYSTEM,
          messages: [{ role: "user", content: user }],
          output_config: { effort: "high" },
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
        } as unknown as Parameters<typeof claude.beta.messages.stream>[0]);
        const message = await stream.finalMessage();
        tokensIn += message.usage?.input_tokens ?? 0;
        tokensOut += message.usage?.output_tokens ?? 0;
        if (message.stop_reason === "refusal") throw new Error("declined");
        text = message.content.map((b) => (b.type === "text" ? b.text : "")).join("");
      } catch (e) {
        console.log(`  call ${calls}: Claude failed: ${(e as Error).message}`);
        continue;
      }
      const start = text.indexOf("[");
      const end = text.lastIndexOf("]");
      let drafts: unknown[] = [];
      try {
        drafts = JSON.parse(text.slice(start, end + 1));
      } catch {
        log.push({ raw: text.slice(0, 2000), id: "-", verdict: "unparsed" });
        console.log(`  call ${calls}: reply wasn't JSON`);
        continue;
      }

      // The gates, then the independent solve, a few at a time.
      const passed: Q[] = [];
      for (const raw of drafts) {
        const set = (raw as { set?: Q["set"] })?.set ?? "practice";
        const id = nextId(set);
        const read = readDraft(raw, topic.id, id);
        if ("problem" in read) {
          log.push({ raw, id, verdict: "failed gates", problems: [read.problem] });
          continue;
        }
        const problems = questionProblems(read.question, [...bank(), ...passed]);
        if (problems.length) {
          log.push({ raw, id, verdict: "failed gates", problems });
          continue;
        }
        log.push({ raw, id, verdict: "solve failed" });
        passed.push(read.question);
      }
      const results = await pool(passed, 4, async (q) => {
        try {
          if (canHaveSolution(q)) {
            const s = await writeSolution(q);
            if (s?.status === "agrees") return { q, ok: true, why: "" };
            await deleteSolution(q.id);
            return { q, ok: false, why: s ? `Sol's answer "${s.finalAnswer}" disagrees` : "Sol gave no solution" };
          }
          // A proof or explanation: Sol reads the model answer.
          const reply = await askOpenAI({
            model: SOL_MODEL,
            system: 'You are an A-level Maths examiner. Read the question and its model answer. Reply with JSON only: {"correct": true|false, "problems": "what is wrong or missing, or empty"}. correct is true only if the model answer is a complete, correct answer that would earn full marks.',
            messages: [{ role: "user", content: `Question (${q.marks} marks):\n${q.question}\n\nModel answer:\n${q.answer}` }],
            json: true,
            maxTokens: 4000,
          });
          const verdict = JSON.parse(reply.content || "{}") as { correct?: boolean; problems?: string };
          return { q, ok: verdict.correct === true, why: verdict.problems || "Sol found the model answer wrong" };
        } catch (e) {
          return { q, ok: false, why: (e as Error).message };
        }
      });
      for (const r of results) {
        const entry = log.find((d) => d.id === r.q.id)!;
        if (r.ok) {
          entry.verdict = "kept";
          kept.push(r.q);
        } else {
          entry.verdict = "disputed";
          entry.problems = [r.why];
        }
      }
      save(file, kept);
      const k = results.filter((r) => r.ok).length;
      console.log(`  call ${calls}: ${drafts.length} drafted, ${passed.length} passed the gates, ${k} agreed and kept.`);
    }
  }

  writeIndex();
  fs.mkdirSync("scripts/output/drafts", { recursive: true });
  const logFile = `scripts/output/drafts/${topic.id}-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  fs.writeFileSync(logFile, JSON.stringify(log, null, 1));
  const count = (v: Draft["verdict"]) => log.filter((d) => d.verdict === v).length;
  const cost = (tokensIn * 4 + tokensOut * 20) / 1e6;
  console.log(
    `\nDone: ${log.length} drafted in ${calls} calls; kept ${count("kept")}, failed the gates ${count("failed gates")}, disputed ${count("disputed")}, unparsed ${count("unparsed")}.`,
  );
  console.log(`Claude: ${tokensIn} tokens in, ${tokensOut} out, about $${cost.toFixed(2)} (Sol's solves are extra). Log: ${logFile}`);
  console.log(`${topic.name} now has ${bank().length} questions (${bank().filter((q) => q.examOnly).length} exam only).`);
}

/** Run `work` over `items`, at most `size` at once. */
async function pool<T, R>(items: T[], size: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await work(items[i]);
      }
    }),
  );
  return out;
}

/** A topic's kept drafts, in set order. */
function save(file: string, questions: Array<{ set: string; id: string }>) {
  const order = ["warm-up", "practice", "exam"];
  const sorted = [...questions].sort((a, b) => order.indexOf(a.set) - order.indexOf(b.set) || a.id.localeCompare(b.id, undefined, { numeric: true }));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(sorted, null, 1) + "\n");
}

/** generated/index.ts: every topic's JSON file, imported. */
function writeIndex() {
  const files = fs.readdirSync(GENERATED_DIR).filter((f) => f.endsWith(".json")).sort();
  const name = (f: string) => f.replace(/\.json$/, "").replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
  const body = [
    "/**",
    " * The questions drafted by scripts/draft-alevel-questions.ts, one JSON file a",
    " * topic, each kept only after it passed every gate and an independent solve.",
    " * This file is written by that script: edit the JSON, not the list here.",
    " */",
    'import type { ALevelQuestion } from "@/lib/alevel/question";',
    ...files.map((f) => `import ${name(f)} from "./${f}";`),
    "",
    `export const GENERATED: ALevelQuestion[] = [${files.map((f) => `...(${name(f)} as ALevelQuestion[])`).join(", ")}];`,
    "",
  ].join("\n");
  fs.writeFileSync(path.join(GENERATED_DIR, "index.ts"), body);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

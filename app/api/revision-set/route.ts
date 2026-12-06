import { NextRequest, NextResponse } from "next/server";
import { getOpenAI } from "@/lib/openai";
import { check as askChecker } from "@/lib/checker";
import { LUNA_MODEL, SOL_MODEL, askOpenAI, openAIRequest } from "@/lib/ai-models";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import { runToolChecks } from "@/lib/verification-tools";
import { casSolve } from "@/lib/cas-solver";
import {
  SET_MIN_QUESTIONS,
  assembleSet,
  buildSameAnswerPrompt,
  buildSetPrompt,
  buildSetSolvePrompt,
  calculationIn,
  givesAwayItsAnswer,
  gradeNeeded,
  hasNoAnswer,
  linesOfWorking,
  parseSetQuestions,
  readSameAnswers,
  readSavedSet,
  readSetSolutions,
  resolveRevisionRequest,
  revisionSetKey,
  sameAnswer,
  sameAnswerInput,
  sameQuestion,
  tidySet,
  setSolveInput,
  solutionFault,
  tooEasy,
  type RevisionQuestion,
  type RevisionRequest,
  type RevisionSet,
  type Solution,
} from "@/lib/revision-sets";
import type { WhiteboardResponse } from "@/types/whiteboard";
import { withUsage } from "@/lib/usage-context";

export const maxDuration = 120;

/** New sets one visitor may have written in ten minutes. Saved sets are free. */
const NEW_SETS_PER_WINDOW = 8;
const WINDOW_MS = 600_000;

const TABLE = "tutor_lesson_cache";

async function lookupSet(key: string): Promise<RevisionSet | null> {
  try {
    const { data, error } = await supabaseAdmin.from(TABLE).select("lesson_json").eq("cache_key", key).maybeSingle();
    if (error || !data) return null;
    return readSavedSet(data.lesson_json);
  } catch {
    return null;
  }
}

async function saveSet(key: string, request: RevisionRequest, set: RevisionSet): Promise<void> {
  try {
    const { error } = await supabaseAdmin.from(TABLE).upsert(
      {
        cache_key: key,
        stage_id: "gcse",
        subject: "Maths",
        exam_board: "GCSE",
        topic_id: request.topic.id,
        topic_name: request.subtopic.name,
        level: request.tier,
        kind: "revision_set",
        lesson_json: set,
        hit_count: 0,
      },
      { onConflict: "cache_key" },
    );
    if (error) console.error("[RevisionSet] Save failed:", error.message);
  } catch (err) {
    console.error("[RevisionSet] Save threw:", (err as Error).message);
  }
}

async function writeQuestions(
  request: RevisionRequest,
  only?: Array<{ level: number; problem: string }>,
): Promise<RevisionQuestion[]> {
  const completion = await getOpenAI().chat.completions.create(openAIRequest({
    model: LUNA_MODEL,
    json: true,
    messages: [
      { role: "system", content: buildSetPrompt(request, only) },
      {
        role: "user",
        content: only
          ? `Write the replacement questions for ${request.subtopic.name} now.`
          : `Write the six questions on ${request.subtopic.name} now.`,
      },
    ],
    // Room for Luna's reasoning as well as the six questions. A later set
    // differs from the first because it is told what to avoid, and the
    // reasoning models answer with their own variety (no temperature).
    maxTokens: 12000,
    effort: "low",
  }));
  return parseSetQuestions(completion.choices[0]?.message?.content || "");
}

/**
 * The sums in a worked answer, done in code.
 *
 * A second model asked to check a first can make the same slip, and with one
 * provider it is the same model. The arithmetic checks do not have that
 * weakness: "$1500 \times 1.02^3 = 1591.22$" is wrong whoever agrees with it.
 * Returns what is wrong, or an empty string.
 */
function arithmeticFault(question: RevisionQuestion): string {
  const lines = linesOfWorking(question);
  if (lines.length === 0) return "";
  const board: WhiteboardResponse = {
    intro: "",
    blocks: [
      {
        type: "equation_steps",
        steps: lines.map((line, i) => ({
          stepNumber: i + 1,
          operationLabel: "",
          explanation: "",
          latexBefore: "",
          latexAfter: line,
          arrowDirection: "down" as const,
        })),
      },
    ],
    conclusion: "",
    subject: "Maths",
  };
  try {
    const failed = runToolChecks(board, question.question).checks.find((c) => !c.passed && c.decisive);
    return failed ? failed.detail : "";
  } catch {
    return "";
  }
}

/**
 * What the answer has to be, where code can work that out without a model:
 * a bare calculation, or an equation or expression the algebra engine can do.
 * Null for every other question.
 */
function knownAnswer(question: string): string | null {
  const value = calculationIn(question);
  if (value !== null) return String(value);
  try {
    const solved = casSolve(question);
    if (solved?.verified && solved.answers.length > 0) return solved.answers.join(" or ");
  } catch {
    // The engine could not read it. That is not a fault in the question.
  }
  return null;
}

/** One check, as JSON: the checker, or Sol when it cannot be asked (lib/ai-models.ts). */
async function ask(system: string, input: string, maxTokens: number): Promise<string | null> {
  try {
    const reply = await askChecker({ system, input: [{ type: "text", text: input }], maxTokens: Math.max(maxTokens * 2, 16000) });
    if (reply.text.trim()) return reply.text;
  } catch {
    // Reported by the checker. Sol checks instead.
  }
  try {
    const reply = await askOpenAI({ model: SOL_MODEL, system, messages: [{ role: "user", content: input }], json: true, maxTokens: maxTokens * 3 });
    return reply.content || null;
  } catch (err) {
    console.error("[RevisionSet] Check failed:", (err as Error).message);
    return null;
  }
}

/** Each question solved again by a model that is not shown the answer. */
async function solveBlind(questions: RevisionQuestion[]): Promise<Map<number, Solution> | null> {
  if (questions.length === 0) return new Map();
  const raw = await ask(buildSetSolvePrompt(), setSolveInput(questions), 3500);
  return raw ? readSetSolutions(raw, questions) : null;
}

/**
 * The checks on a batch of questions. `checked` is false when the blind solve
 * could not be had at all. `problems` says what is wrong with each question
 * that failed, in words the writer can act on.
 *
 *   1. The sums in the worked answer, done in code.
 *   2. A blind solve, compared with the given answer in code (sameAnswer).
 *   3. Only for answers code cannot read (words, inequalities): a model is
 *      asked whether the two answers are the same.
 */
async function check(
  questions: RevisionQuestion[],
  options: { proof: boolean; others: RevisionQuestion[] },
): Promise<{ checked: boolean; problems: Map<number, string>; grades: Map<number, number> }> {
  const problems = new Map<number, string>();
  const grades = new Map<number, number>();
  for (const q of questions) {
    // A question that states its own answer cannot be checked by solving it.
    if (!options.proof && givesAwayItsAnswer(q.question)) {
      problems.set(q.id, 'it asks the pupil to "show that" a value is right, which gives the answer away. Ask for the value instead');
      continue;
    }
    if (hasNoAnswer(q.answer)) {
      problems.set(q.id, "it has no solution. Change the numbers so that it has one");
      continue;
    }
    const twin = [...options.others, ...questions].find((other) => other.id < q.id && sameQuestion(other.question, q.question));
    if (twin) {
      problems.set(q.id, `it is the same question as number ${twin.id}. Write a different, harder one`);
      continue;
    }
    const unfit = solutionFault(q.question, q.answer);
    if (unfit) {
      problems.set(q.id, `the answer does not fit the question: ${unfit}`);
      continue;
    }
    const fault = arithmeticFault(q);
    if (fault) {
      problems.set(q.id, `a sum in the working is wrong: ${fault}`);
      continue;
    }
    // Only a clear disagreement counts. The engine writes answers its own way
    // ("-12-x+x^2"), and "cannot tell" is not "wrong".
    const known = knownAnswer(q.question);
    if (known !== null && sameAnswer(q.answer, known, q.question) === "different") {
      problems.set(q.id, `worked out exactly, the answer is ${known}, not ${q.answer}`);
    }
  }
  const toSolve = questions.filter((q) => !problems.has(q.id));
  const solutions = await solveBlind(toSolve);
  if (!solutions) return { checked: false, problems, grades };
  for (const [id, solution] of solutions) if (solution.grade !== null) grades.set(id, solution.grade);

  const unsure: RevisionQuestion[] = [];
  for (const q of toSolve) {
    const solution = solutions.get(q.id);
    if (!solution || !solution.answer) {
      // Silence is not agreement.
      problems.set(q.id, "it could not be solved from the question as written");
    } else if (solution.unclear) {
      problems.set(q.id, `the question cannot be answered as written: ${solution.problem}`);
    } else {
      const verdict = sameAnswer(q.answer, solution.answer, q.question);
      console.log(`[RevisionSet] Q${q.id} given "${q.answer}" | solved blind "${solution.answer}" | ${verdict}`);
      if (verdict === "different") {
        problems.set(q.id, `solved separately, the answer came to ${solution.answer}, not ${q.answer}`);
      } else if (verdict === "unsure") {
        unsure.push(q);
      }
    }
  }

  if (unsure.length > 0) {
    const raw = await ask(
      buildSameAnswerPrompt(),
      sameAnswerInput(unsure.map((q) => ({ id: q.id, question: q.question, first: q.answer, second: solutions.get(q.id)!.answer }))),
      600,
    );
    const same = raw ? readSameAnswers(raw) : new Set<number>();
    for (const q of unsure) {
      console.log(`[RevisionSet] Q${q.id} asked whether they are the same answer: ${same.has(q.id) ? "yes" : "no"}`);
      if (!same.has(q.id)) {
        problems.set(q.id, `solved separately, the answer came to ${solutions.get(q.id)!.answer}, not ${q.answer}`);
      }
    }
  }
  return { checked: true, problems, grades };
}

/**
 * POST /api/revision-set
 * Body: { topic, subtopic, tier, set } — a revision topic, and which numbered
 * set of its questions.
 *
 * Returns the saved set, writing and checking it first if nobody has asked for
 * it before. A question that fails a check is written again once; if it fails
 * again it is left out. A wrong worked answer is worse than a shorter lesson.
 */
async function handlePOST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const request = resolveRevisionRequest(body);
    if (!request) {
      return NextResponse.json({ error: "That is not a revision topic." }, { status: 400 });
    }

    const key = revisionSetKey(request);
    const saved = await lookupSet(key);
    if (saved) return NextResponse.json({ set: tidySet(saved), cached: true });

    if (!allowRequest(`revision-set:${requestClientKey(req.headers)}`, NEW_SETS_PER_WINDOW, WINDOW_MS)) {
      return NextResponse.json(
        { error: "That's a lot of new questions at once. Try again in a few minutes." },
        { status: 429 },
      );
    }

    let questions = await writeQuestions(request);
    if (questions.length < SET_MIN_QUESTIONS) {
      return NextResponse.json({ error: "Could not write those questions. Please try again." }, { status: 502 });
    }

    const proof = /proof/i.test(request.subtopic.name);
    const first = await check(questions, { proof, others: [] });
    let checked = first.checked;
    const problems = first.problems;

    for (const [id, problem] of problems) {
      console.warn(`[RevisionSet] ${request.subtopic.name} Q${id} failed: ${problem || "(no reason given)"}`);
    }

    // A Higher question that came out too easy for its place is right, but it
    // is not what was asked for. It is written again too. If the new one is
    // no better, or fails a check, the one we have is kept: a correct easy
    // question beats a missing one.
    const easy = new Map<number, number>();
    for (const q of questions) {
      const grade = first.grades.get(q.id) ?? null;
      if (!problems.has(q.id) && tooEasy(request.tier, q.level, grade)) easy.set(q.id, grade as number);
    }
    for (const [id, grade] of easy) {
      console.warn(`[RevisionSet] ${request.subtopic.name} Q${id} is too easy: grade ${grade}, needs ${gradeNeeded(id)}`);
    }

    // Up to two more goes at the ones that failed, told what was wrong with
    // them. The first go also rewrites the ones that were too easy.
    for (let round = 1; round <= 2; round++) {
      const harder = round === 1 ? [...easy] : [];
      if (problems.size === 0 && harder.length === 0) break;
      const again = await writeQuestions(request, [
        ...[...problems].map(([level, problem]) => ({ level, problem })),
        ...harder.map(([level, grade]) => ({
          level,
          problem: `it was too easy: a grade ${grade} question, where this place needs grade ${gradeNeeded(level)} or above. Write a harder KIND of question, not the same one with bigger numbers`,
        })),
      ]).catch(() => [] as RevisionQuestion[]);
      const replacements = again.filter((q) => problems.has(q.id) || (round === 1 && easy.has(q.id)));
      if (replacements.length === 0) continue;
      const kept = questions.filter((q) => !replacements.some((r) => r.id === q.id) && !problems.has(q.id));
      const second = await check(replacements, { proof, others: kept });
      checked = checked && second.checked;
      for (const [id, problem] of second.problems) {
        console.warn(`[RevisionSet] ${request.subtopic.name} Q${id} failed again: ${problem || "(no reason given)"}`);
      }
      const good = replacements.filter((q) => {
        if (second.problems.has(q.id)) return false;
        // In place of a question that was right but easy, only a harder one.
        if (!problems.has(q.id)) return (second.grades.get(q.id) ?? 0) > (easy.get(q.id) ?? 0);
        return true;
      });
      questions = questions.map((q) => good.find((g) => g.id === q.id) ?? q);
      for (const q of good) problems.delete(q.id);
      // The reason given to the next go is the latest one.
      for (const [id, problem] of second.problems) if (problems.has(id)) problems.set(id, problem);
    }

    const passed = new Set(questions.filter((q) => !problems.has(q.id)).map((q) => q.id));
    const set = assembleSet(request, questions, checked ? passed : null);
    // Whatever the second opinion, a set never shows a question whose own
    // arithmetic is wrong.
    if (!checked) set.questions = set.questions.filter((q) => passed.has(q.id));
    if (set.questions.length < SET_MIN_QUESTIONS) {
      return NextResponse.json(
        { error: "Too many of those questions failed our checks. Please try again." },
        { status: 502 },
      );
    }

    // Only a checked set is kept. An unchecked one is still shown, labelled,
    // but the next request writes a fresh one rather than serving it for ever.
    if (set.checked) await saveSet(key, request, set);

    return NextResponse.json({ set: tidySet(set), cached: false });
  } catch (err) {
    console.error("[RevisionSet]", err);
    return NextResponse.json({ error: "Could not load those questions. Please try again." }, { status: 500 });
  }
}

/** Every AI call made for this request is logged against "revision" (lib/ai-call-log.ts). */
export function POST(req: NextRequest) {
  return withUsage({ feature: "revision" }, () => handlePOST(req));
}

/**
 * Worked solutions for A-level questions: written by Mr Mathrix (the site's
 * AI) the first time a student asks, saved, and checked against the
 * hand-written answer before anyone sees them.
 *
 *   agrees    – the AI's final answer is marked right by the question's own
 *               marking rule (lib/alevel/answer.ts): saved and shown to everyone.
 *   disputed  – it isn't: saved but never shown. The student gets the
 *               whiteboard instead, and the question appears on the admin
 *               review list (/admin/alevel-solutions), where either answer can be
 *               looked at and the solution written again.
 *
 * Proof and "explain" questions (accept "self") have no typed answer to check
 * against, so they aren't written: their answer is the model answer itself.
 */
import { supabaseAdmin } from "@/lib/supabase/admin";
import { askOpenAI, SOL_MODEL } from "@/lib/ai-models";
import { solutionAgrees } from "@/lib/alevel/agree";
import { alevelTopicById } from "@/lib/alevel/syllabus";
import { describeALevelPicture } from "@/lib/alevel/diagram";
import type { ALevelQuestion } from "@/lib/alevel/question";
import CHECKED from "@/lib/alevel/checked-solutions.json";

const TABLE = "tutor_lesson_cache";
const KIND = "alevel_solution";
const VERSION = "v1";

export interface ALevelSolution {
  questionId: string;
  steps: string[];
  finalAnswer: string;
  status: "agrees" | "disputed";
  model: string;
  writtenAt: string;
}

export function solutionKey(questionId: string): string {
  return `alevel-solution:${VERSION}:${questionId}`;
}

/** Can this question have a checked worked solution? Not a proof or explanation. */
export function canHaveSolution(q: ALevelQuestion): boolean {
  return q.accept.kind !== "self";
}

// A LaTeX command whose backslash JSON read as an escape: "\frac" arrives as a form feed and "rac",
// "\times" as a tab and "imes". Put the backslash back.
const LOST_BACKSLASH: Record<string, string> = { "\f": "\\f", "\t": "\\t", "\b": "\\b", "\r": "\\r", "\v": "\\v" };

/** A worked solution's text with any LaTeX backslash lost to a JSON escape put back. */
export function repairLatex(text: string): string {
  return text
    .replace(/[\f\t\b\r\v](?=[a-zA-Z])/g, (c) => LOST_BACKSLASH[c])
    // "\neq", "\nu", "\nabla", "\not": a newline then the rest of the command.
    .replace(/\n(?=(?:eq|e|u|abla|ot|eg)(?![a-zA-Z]))/g, "\\n");
}

export function readSolution(value: unknown): ALevelSolution | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Partial<ALevelSolution>;
  if (!Array.isArray(v.steps) || typeof v.finalAnswer !== "string" || (v.status !== "agrees" && v.status !== "disputed")) return null;
  return { ...(v as ALevelSolution), steps: v.steps.map((step) => repairLatex(String(step))), finalAnswer: repairLatex(v.finalAnswer) };
}

/**
 * Working that ships with the code (checked-solutions.json, written by
 * scripts/keep-alevel-drafts.ts keep --in-code): for a question whose wording
 * changed, so its new working goes live with it and the old one, still saved, is
 * never shown beside it.
 */
const IN_CODE = CHECKED as Record<string, Omit<ALevelSolution, "questionId">>;

export function newerSolution(inCode: ALevelSolution | null, saved: ALevelSolution | null): ALevelSolution | null {
  if (!inCode || !saved) return inCode ?? saved;
  return Date.parse(saved.writtenAt) > Date.parse(inCode.writtenAt) ? saved : inCode;
}

/** A question's worked solution: the saved one, or the one in the code where that is newer. */
export async function loadSolution(questionId: string): Promise<ALevelSolution | null> {
  const inCode = readSolution(IN_CODE[questionId] ? { ...IN_CODE[questionId], questionId } : null);
  return newerSolution(inCode, await loadSaved(questionId));
}

async function loadSaved(questionId: string): Promise<ALevelSolution | null> {
  try {
    const { data, error } = await supabaseAdmin.from(TABLE).select("lesson_json").eq("cache_key", solutionKey(questionId)).maybeSingle();
    return error || !data ? null : readSolution(data.lesson_json);
  } catch {
    return null;
  }
}

export async function saveSolution(q: ALevelQuestion, solution: ALevelSolution): Promise<void> {
  const topic = alevelTopicById(q.topic);
  const { error } = await supabaseAdmin.from(TABLE).upsert(
    {
      cache_key: solutionKey(q.id),
      stage_id: "a-level",
      subject: "Maths",
      exam_board: null,
      topic_id: q.topic,
      topic_name: topic?.name ?? q.topic,
      level: `Year ${topic?.year ?? ""}`.trim(),
      kind: KIND,
      lesson_json: solution,
      hit_count: 0,
    },
    { onConflict: "cache_key" },
  );
  if (error) console.error("[alevel-solution] could not save:", error.message);
}

export async function deleteSolution(questionId: string): Promise<boolean> {
  const { error } = await supabaseAdmin.from(TABLE).delete().eq("cache_key", solutionKey(questionId));
  return !error;
}

/** Every disputed solution, for the admin review list. */
export async function disputedSolutions(): Promise<ALevelSolution[]> {
  const { data, error } = await supabaseAdmin.from(TABLE).select("lesson_json").eq("kind", KIND).eq("lesson_json->>status", "disputed").limit(500);
  if (error) {
    console.error("[alevel-solution] could not list disputed:", error.message);
    return [];
  }
  return (data ?? []).map((r) => readSolution(r.lesson_json)).filter((s): s is ALevelSolution => s !== null);
}

const SYSTEM = `You are an experienced A-level Maths examiner writing a worked solution for a student, as a mark scheme would show it.
Solve the question fully and correctly. Return JSON only: {"steps": [...], "finalAnswer": "..."}.
- "steps": 3 to 10 short steps, each one line of working with a few words of explanation. Maths in $...$ (KaTeX).
- "finalAnswer": only the final answer the question asks for (for a question in parts, label each part's answer: "(a) … (b) …"), typed plainly as a student would type it, with no working,
  e.g. "x = 30, 150", "3x^2 sin x + x^3 cos x", "(2, -3)", "0.2734", "x < -2 or x > 3", "y = 3x - 2", "reject H0".
  Use the precision the question asks for. For several values, separate them with commas.
- Take g = 9.8 m s^-2 when needed. Use UK spelling.`;

/** Year 12 is the AS content, which describes events in words: set notation is taught in Year 13. */
const YEAR_12 = `- This is a Year 12 (AS) question. Describe events in words, not set notation: write P(A and B), P(A or B) and P(not A), never \\cap, \\cup, A' or \\varnothing.`;

export { answerReadings, solutionAgrees } from "@/lib/alevel/agree";

/** Have Mr Mathrix solve a question, and check his final answer against the hand-written one. */
export async function writeSolution(q: ALevelQuestion): Promise<ALevelSolution | null> {
  const reply = await askOpenAI({
    model: SOL_MODEL,
    system: alevelTopicById(q.topic)?.year === 12 ? `${SYSTEM}\n${YEAR_12}` : SYSTEM,
    messages: [{ role: "user", content: `Question (${q.marks} marks${q.calculator ? ", calculator allowed" : ", no calculator"}):\n${q.question}${
          q.diagram ? `\n\nThe question shows this picture: ${describeALevelPicture(q.diagram)}` : ""
        }` }],
    json: true,
    maxTokens: 6000,
    effort: "medium",
  });
  let parsed: { steps?: unknown; finalAnswer?: unknown };
  try {
    parsed = JSON.parse(reply.content);
  } catch {
    return null;
  }
  const steps = Array.isArray(parsed.steps) ? parsed.steps.map((step) => repairLatex(String(step))).filter((s) => s.trim()).slice(0, 12) : [];
  const finalAnswer = repairLatex(String(parsed.finalAnswer ?? "")).trim();
  if (steps.length === 0 || !finalAnswer) return null;
  const solution: ALevelSolution = {
    questionId: q.id,
    steps,
    finalAnswer,
    status: solutionAgrees(finalAnswer, q.accept) ? "agrees" : "disputed",
    model: reply.model,
    writtenAt: new Date().toISOString(),
  };
  await saveSolution(q, solution);
  return solution;
}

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
import { markALevelAnswer } from "@/lib/alevel/answer";
import { alevelTopicById } from "@/lib/alevel/syllabus";
import { describeALevelPicture } from "@/lib/alevel/diagram";
import type { ALevelQuestion } from "@/lib/alevel/question";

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

export async function loadSolution(questionId: string): Promise<ALevelSolution | null> {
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

// Words that end the value part of an answer ("3.54 m from A", "12 N m anticlockwise"),
// other than maths written in words.
const MATH_WORDS = new Set(["sin", "cos", "tan", "sec", "cosec", "cot", "arcsin", "arccos", "arctan", "ln", "log", "exp", "sqrt", "pi", "and", "or", "cm", "mm", "km", "kg", "ms", "pm", "am"]);

/**
 * The ways a worked solution's final answer can be read: the whole of it; each
 * labelled part, "(a) … (b) …", since a question's checked answer is one of its
 * parts; each piece between semicolons; and each of those with the words after
 * the value dropped ("3.54 m from A" → "3.54 m"), "≈" read as "=" and
 * thousands commas removed ("25,156" → "25156").
 */
export function answerReadings(finalAnswer: string): string[] {
  const text = String(finalAnswer ?? "").trim();
  const parts = text.split(/\(\s*(?:[a-h]|i{1,3}|iv|vi{0,3})\s*\)/i).map((p) => p.trim()).filter(Boolean);
  const pieces = new Set<string>([text, ...parts]);
  // Pieces between semicolons, and sentences ("Reject H0. There is sufficient evidence…").
  for (const p of parts) for (const q of p.split(/;|\.\s+(?=[A-Z])/)) pieces.add(q.trim());
  const readings = new Set<string>();
  for (const raw of pieces) {
    // A full stop at the end, but not the "..." of a series.
    const piece = raw.replace(/[,;:]+$/, "").replace(/(?<!\.)\.$/, "").trim();
    if (!piece) continue;
    const tidy = piece
      .replace(/≈/g, "=")
      .replace(/(\d),(\d{3})(?!\d)/g, "$1$2")
      // "37th month" → "37 month".
      .replace(/(\d)(?:st|nd|rd|th)\b/g, "$1")
      // A domain or condition after the answer: ", x ≠ ±3", ", valid for |x| < 1".
      .replace(/,\s*(?:[a-z]\s*(?:≠|!=)|domain|valid|where|for\b).*$/i, "")
      // A range after an equation: "y = 1 - x^2/2, −2 ≤ x ≤ 2", "…, y > 0".
      .replace(/^([^,<>≤≥]*=[^,<>≤≥]*),[^,=]*[<>≤≥].*$/, "$1")
      // A reason after the value: "3.283, an overestimate because…".
      .replace(/,\s*(?:an?|the|so|since|because|which|as)\b.*$/i, "");
    readings.add(piece);
    readings.add(tidy);
    // Two named answers in one piece: "a = 2i + 2j + k, |a| = 3".
    for (const named of tidy.split(/,\s*(?=\|?[A-Za-z][\w()^'-]*\|?\s*=)/)) readings.add(named.trim());
    // Keep the words up to the first one that isn't maths or a short unit.
    const words = tidy.split(/\s+/);
    const stop = words.findIndex((w) => /^[A-Za-z]{2,}[.,]?$/.test(w) && !MATH_WORDS.has(w.replace(/[.,]$/, "").toLowerCase()));
    if (stop > 0) readings.add(words.slice(0, stop).join(" ").replace(/[,;:]+$/, ""));
    // The value at the end of a sentence: "The ball clears the wall by 1.74 m", "…collide at 2 pm at (10i + j) km".
    const last = tidy.match(/^.*\b(?:by|at|is|of|equals)\s+([-−]?[\d(][^]*)$/i);
    if (last) readings.add(last[1].trim());
  }
  return [...readings].filter(Boolean);
}

/** Does a worked solution's final answer agree with the question's answer, read any of those ways? */
export function solutionAgrees(finalAnswer: string, accept: ALevelQuestion["accept"]): boolean {
  return answerReadings(finalAnswer).some((reading) => markALevelAnswer(reading, accept));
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

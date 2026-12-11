/**
 * Writing and checking a question sheet: shared by the syllabus topic sheets
 * (/api/topic-questions) and the topics-by-grade sheets (/api/grade-questions).
 * Luna writes; the checker (lib/checker.ts) checks, or Sol when it cannot be asked.
 */
import { LUNA_MODEL, SOL_MODEL, askOpenAI } from "./ai-models";
import { check } from "./checker";
import { buildCheckPrompt, checkInput, parseSheetQuestions, readChecks, type SheetQuestion } from "./topic-sheets";

/** What the check said: the ids passed, the reason for each that was not, and who checked. */
export interface SheetCheck {
  passed: Set<number>;
  problems: Map<number, string>;
  /** "checker" is the model in lib/checker.ts (Gemini unless set otherwise); "sol" is the fallback. */
  by: "checker" | "sol";
}

/** The questions Luna writes for a sheet, those that can be used. */
export async function writeSheetQuestions(system: string, ask: string, limit?: number): Promise<SheetQuestion[]> {
  const reply = await askOpenAI({ model: LUNA_MODEL, system, messages: [{ role: "user", content: ask }], json: true, maxTokens: 16000 });
  return parseSheetQuestions(reply.content, limit);
}

/**
 * A second opinion on every answer: the checker, or Sol when it cannot be asked.
 * Returns the ids it agreed with, or null when no check could be made at all.
 */
export async function checkSheetQuestions(questions: SheetQuestion[], label = "Sheet"): Promise<Set<number> | null> {
  return (await checkSheetQuestionsWithReasons(questions, label))?.passed ?? null;
}

/**
 * The same check, keeping the checker's reason for every question it turned
 * down and which model checked: what a report on many sheets needs to find the
 * cause of a failure, not just its count.
 */
export async function checkSheetQuestionsWithReasons(questions: SheetQuestion[], label = "Sheet"): Promise<SheetCheck | null> {
  const system = buildCheckPrompt();
  const input = checkInput(questions);
  try {
    const reply = await check({ system, input: [{ type: "text", text: input }] });
    const read = readChecks(reply.text, questions);
    if (read) return { ...read, by: "checker" };
  } catch {
    // Reported by the checker. Sol checks instead.
  }
  try {
    const reply = await askOpenAI({ model: SOL_MODEL, system, messages: [{ role: "user", content: input }], json: true, maxTokens: 16000 });
    const read = readChecks(reply.content, questions);
    return read ? { ...read, by: "sol" } : null;
  } catch (err) {
    console.error(`[${label}] Check failed:`, (err as Error).message);
    return null;
  }
}

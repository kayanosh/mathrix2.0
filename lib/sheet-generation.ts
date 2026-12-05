/**
 * Writing and checking a question sheet: shared by the syllabus topic sheets
 * (/api/topic-questions) and the topics-by-grade sheets (/api/grade-questions).
 * Luna writes; the checker (lib/checker.ts) checks, or Sol when it cannot be asked.
 */
import { LUNA_MODEL, SOL_MODEL, askOpenAI } from "./ai-models";
import { check } from "./checker";
import { buildCheckPrompt, checkInput, parseSheetQuestions, passedChecks, type SheetQuestion } from "./topic-sheets";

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
  const system = buildCheckPrompt();
  const input = checkInput(questions);
  try {
    const reply = await check({ system, input: [{ type: "text", text: input }] });
    const passed = passedChecks(reply.text, questions);
    if (passed) return passed;
  } catch {
    // Reported by the checker. Sol checks instead.
  }
  try {
    const reply = await askOpenAI({ model: SOL_MODEL, system, messages: [{ role: "user", content: input }], json: true, maxTokens: 16000 });
    return passedChecks(reply.content, questions);
  } catch (err) {
    console.error(`[${label}] Check failed:`, (err as Error).message);
    return null;
  }
}

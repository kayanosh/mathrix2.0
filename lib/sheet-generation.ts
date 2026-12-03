/**
 * Writing and checking a question sheet: shared by the syllabus topic sheets
 * (/api/topic-questions) and the topics-by-grade sheets (/api/grade-questions).
 */
import { getOpenAI } from "./openai";
import { claudeSolve } from "./claude-solver";
import { buildCheckPrompt, checkInput, parseSheetQuestions, passedChecks, type SheetQuestion } from "./topic-sheets";

/** The questions a model writes for a sheet, those that can be used. */
export async function writeSheetQuestions(system: string, ask: string): Promise<SheetQuestion[]> {
  const completion = await getOpenAI().chat.completions.create({
    model: "gpt-4o",
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: ask },
    ],
    max_tokens: 4500,
    temperature: 0.6,
  });
  return parseSheetQuestions(completion.choices[0]?.message?.content || "");
}

/**
 * A second opinion on every answer, from a different model where possible.
 * Returns the ids it agreed with, or null when no check could be made at all.
 */
export async function checkSheetQuestions(questions: SheetQuestion[], label = "Sheet"): Promise<Set<number> | null> {
  const system = buildCheckPrompt();
  const input = checkInput(questions);
  try {
    const result = await claudeSolve(system, [{ role: "user", content: input }], {
      thinkingBudget: 4096,
      maxTokens: 9000,
    });
    const passed = passedChecks(result.content, questions);
    if (passed) return passed;
  } catch {
    // Fall through to the other model.
  }
  try {
    const completion = await getOpenAI().chat.completions.create({
      model: "gpt-4o",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: input },
      ],
      max_tokens: 3000,
      temperature: 0,
    });
    return passedChecks(completion.choices[0]?.message?.content || "", questions);
  } catch (err) {
    console.error(`[${label}] Check failed:`, (err as Error).message);
    return null;
  }
}

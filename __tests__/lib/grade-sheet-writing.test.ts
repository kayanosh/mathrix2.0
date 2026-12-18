/** @jest-environment node */
const upsert = jest.fn().mockResolvedValue({ error: null });
const maybeSingle = jest.fn();
jest.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: { from: () => ({ upsert, select: () => ({ eq: () => ({ maybeSingle }) }) }) },
}));
const writeSheetQuestions = jest.fn();
const checkSheetQuestionsWithReasons = jest.fn();
jest.mock("@/lib/sheet-generation", () => ({
  writeSheetQuestions: (...a: unknown[]) => writeSheetQuestions(...a),
  checkSheetQuestionsWithReasons: (...a: unknown[]) => checkSheetQuestionsWithReasons(...a),
}));

import { gradeSheetRow, lookupGradeSheet, writeGradeSheet } from "@/lib/grade-sheet-writing";
import { gradeTopicById } from "@/lib/grade-topics";
import type { SheetQuestion } from "@/lib/topic-sheets";

const topic = gradeTopicById("the-quadratic-formula")!;
const questions: SheetQuestion[] = Array.from({ length: 6 }, (_, i) => ({
  id: i + 1,
  question: `Q${i + 1}`,
  answer: String(i + 1),
  difficulty: (["easy", "easy", "medium", "medium", "hard", "exam"] as const)[i],
  marks: 2,
  method: [],
  markScheme: [],
}));

beforeEach(() => jest.clearAllMocks());

describe("writing a grade sheet", () => {
  it("saves a checked sheet as the route always has, and gives the checker's reasons", async () => {
    writeSheetQuestions.mockResolvedValue(questions);
    checkSheetQuestionsWithReasons.mockResolvedValue({ passed: new Set([1, 2, 3, 4, 5]), problems: new Map([[6, "The answer is wrong."]]), by: "checker" });
    const got = await writeGradeSheet(topic);
    expect(got.saved).toBe(true);
    expect(got.sheet?.questions).toHaveLength(5);
    expect(got.rejected).toEqual([{ question: "Q6", answer: "6", problem: "The answer is wrong." }]);
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ cache_key: "grade-sheet:v1:the-quadratic-formula", kind: "grade_sheet", level: "grade-7" }), { onConflict: "cache_key" });
  });

  it("does not save a sheet the fallback checked when only the main checker will do", async () => {
    writeSheetQuestions.mockResolvedValue(questions);
    checkSheetQuestionsWithReasons.mockResolvedValue({ passed: new Set([1, 2, 3, 4, 5, 6]), problems: new Map(), by: "sol" });
    expect((await writeGradeSheet(topic, { checkerOnly: true })).saved).toBe(false);
    expect((await writeGradeSheet(topic)).saved).toBe(true);
  });

  it("does not save an unchecked sheet, and gives up on one with too few questions", async () => {
    writeSheetQuestions.mockResolvedValue(questions);
    checkSheetQuestionsWithReasons.mockResolvedValue(null);
    const unchecked = await writeGradeSheet(topic);
    expect(unchecked.sheet?.checked).toBe(false);
    expect(unchecked.saved).toBe(false);
    checkSheetQuestionsWithReasons.mockResolvedValue({ passed: new Set([1, 2]), problems: new Map(), by: "checker" });
    const thin = await writeGradeSheet(topic);
    expect(thin.sheet).toBeNull();
    expect(thin.error).toMatch(/failed our checks/);
    expect(upsert).not.toHaveBeenCalled();
  });

  it("reads a saved sheet back, and nothing for a row in the wrong shape", async () => {
    maybeSingle.mockResolvedValueOnce({ data: { lesson_json: { topicId: "the-quadratic-formula", questions } }, error: null });
    expect((await lookupGradeSheet(topic))?.questions).toHaveLength(6);
    maybeSingle.mockResolvedValueOnce({ data: { lesson_json: { questions: [] } }, error: null });
    expect(await lookupGradeSheet(topic)).toBeNull();
  });

  it("saves a row with the topic's key, name and grade", () => {
    const row = gradeSheetRow(topic, { topicId: "the-quadratic-formula" } as never);
    expect(row).toMatchObject({ cache_key: "grade-sheet:v1:the-quadratic-formula", topic_id: "the-quadratic-formula", topic_name: "The quadratic formula", stage_id: "gcse", hit_count: 0 });
  });
});

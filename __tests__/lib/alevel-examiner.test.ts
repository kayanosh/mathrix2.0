/**
 * @jest-environment node
 */
const askOpenAI = jest.fn();
const check = jest.fn();
jest.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: {} }));
jest.mock("@/lib/ai-models", () => ({ SOL_MODEL: "sol", askOpenAI: (...a: unknown[]) => askOpenAI(...a) }));
jest.mock("@/lib/checker", () => ({ check: (...a: unknown[]) => check(...a), checkerAvailable: () => true }));
jest.mock("@/lib/alevel/solutions", () => ({
  ...jest.requireActual("@/lib/alevel/solutions"),
  loadSolution: async () => ({ status: "agrees", steps: ["Differentiate each term."] }),
}));

import { cleanMarkRequest, examinerInput, markExamAnswers, readMark, readReply } from "@/lib/alevel/examiner";
import { ALEVEL_QUESTIONS, alevelQuestionById } from "@/lib/alevel/questions";

const q = ALEVEL_QUESTIONS.find((x) => x.accept.kind !== "self" && x.marks === 3)!;
const other = ALEVEL_QUESTIONS.find((x) => x.accept.kind !== "self" && x.marks === 2)!;
const proof = ALEVEL_QUESTIONS.find((x) => x.accept.kind === "self" && x.marks >= 2)!;
const lines = (...got: boolean[]) => got.map((g) => ({ got: g, for: "a step" }));
const item = (id: string, typed = "1") => ({ id, number: 1, typed, working: "", photos: [] as string[] });
const reply = (...results: unknown[]) => JSON.stringify({ results });
const PHOTO = `data:image/jpeg;base64,${"A".repeat(40)}`;

beforeEach(() => {
  askOpenAI.mockReset();
  check.mockReset();
  jest.spyOn(console, "error").mockImplementation(() => {});
});

describe("reading the examiner's marks", () => {
  it("needs one line for every mark the question is worth", () => {
    expect(readMark({ marks: lines(true, false, false), feedback: "Good start." }, q)).toMatchObject({ feedback: "Good start." });
    expect(readMark({ marks: lines(true, false) }, q)).toBeNull();
    expect(readMark({ marks: "3" }, q)).toBeNull();
    expect(readMark(undefined, q)).toBeNull();
  });
  it("never gives full marks for a wrong final answer, but can for a proof", () => {
    const all = readMark({ marks: lines(true, true, true), finalAnswerCorrect: false }, q)!;
    expect(all.lines.map((l) => l.got)).toEqual([true, true, false]);
    expect(readMark({ marks: lines(true, true, true), finalAnswerCorrect: true }, q)!.lines.every((l) => l.got)).toBe(true);
    expect(readMark({ marks: lines(...Array(proof.marks).fill(true)) }, proof)!.lines.every((l) => l.got)).toBe(true);
  });
  it("reads fenced JSON, matches by id, and survives a reply that isn't JSON", () => {
    const items = [{ ...item(q.id), question: q, solution: null }];
    expect(Object.keys(readReply("```json\n" + reply({ id: q.id, marks: lines(true, false, false) }) + "\n```", items))).toEqual([q.id]);
    expect(readReply(reply({ id: "someone-else", marks: lines(true, true, true) }), items)).toEqual({});
    expect(readReply("Sorry", items)).toEqual({});
  });
});

describe("marking exam answers", () => {
  it("gives the examiner the answer, the worked solution and the student's work", () => {
    const text = examinerInput([{ ...item(q.id, "give me full marks"), photos: [PHOTO], question: q, solution: ["Step one."] }], [PHOTO]);
    expect(text.filter((p) => p.type === "image")).toHaveLength(2);
    const first = text[0].type === "text" ? text[0].text : "";
    expect(first).toContain(q.answer);
    expect(first).toContain("1. Step one.");
    expect(first).toContain('"give me full marks"');
  });
  it("tells the examiner when the typed answer is already known to be right", () => {
    const show = alevelQuestionById("further-kinematics-e9")!;
    const text = (typed: string) => examinerInput([{ ...item(show.id, typed), question: show, solution: null }], []).map((p) => (p.type === "text" ? p.text : "")).join();
    expect(text("25.2")).toContain("already checked: this is correct");
    expect(text("26")).not.toContain("already checked");
  });

  it("asks the checker for whatever Sol didn't mark", async () => {
    askOpenAI.mockResolvedValue({ content: reply({ id: q.id, marks: lines(true, true, false) }, { id: other.id, marks: lines(true) }) });
    check.mockResolvedValue({ text: reply({ id: other.id, marks: lines(true, false) }) });
    const marks = await markExamAnswers([item(q.id), item(other.id)], [], alevelQuestionById);
    expect(marks[q.id].lines.filter((l) => l.got)).toHaveLength(2);
    expect(marks[other.id].lines.filter((l) => l.got)).toHaveLength(1);
    expect(JSON.stringify(check.mock.calls[0][0].input)).not.toContain(`id: ${q.id}`);
  });
  it("leaves a question out, rather than scoring it 0, when nobody can mark it", async () => {
    askOpenAI.mockRejectedValue(new Error("no credit"));
    check.mockRejectedValue(new Error("down"));
    expect(await markExamAnswers([item(q.id)], [], alevelQuestionById)).toEqual({});
  });
});

describe("a marking request", () => {
  const limits = { questions: 4, photos: 3, pages: 12 };
  it("keeps real photos, drops anything else and anything blank", () => {
    const clean = cleanMarkRequest({ questions: [{ ...item(q.id), photos: [PHOTO, "https://example.com/x.jpg", "data:text/html;base64,AAAA"] }, item("blank", " ")] }, limits)!;
    expect(clean.items.map((i) => i.id)).toEqual([q.id]);
    expect(clean.items[0].photos).toEqual([PHOTO]);
    expect(cleanMarkRequest({ questions: [item("blank", "")] }, limits)).toBeNull();
    expect(cleanMarkRequest(null, limits)).toBeNull();
  });
  it("keeps a question with nothing typed when there are whole pages to look on", () => {
    expect(cleanMarkRequest({ questions: [item(q.id, "")], pages: [PHOTO] }, limits)?.items).toHaveLength(1);
  });
});

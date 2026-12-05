/**
 * End-of-topic exams: 20 questions over every subtopic of a topic. What matters
 * is that the plan covers the whole topic and climbs in difficulty, that a
 * question the check rejected is written again rather than shown, and that
 * only a full, checked exam is saved for everyone.
 */
import { NextRequest } from "next/server";
import { GCSE_SYLLABUS, getSubtopicsForTier } from "@/lib/syllabus";
import { SHEET_BOARDS, type SheetQuestion } from "@/lib/topic-sheets";
import {
  EXAM_QUESTION_COUNT,
  assembleExam,
  buildExamPrompt,
  examHref,
  examTime,
  fillSlots,
  planExam,
  resolveExamRequest,
} from "@/lib/topic-exams";

const question = (slot: number, extra: Partial<SheetQuestion> = {}): SheetQuestion => ({
  id: slot,
  slot,
  question: `Question for slot ${slot}`,
  marks: 2,
  difficulty: "medium",
  answer: "5",
  method: ["Work it out"],
  markScheme: [
    { mark: "M1", award: "for a method" },
    { mark: "A1", award: "for 5" },
  ],
  ...extra,
});

describe("planning an exam", () => {
  it("covers every subtopic of every topic, for every board and tier, in 20 questions", () => {
    for (const board of SHEET_BOARDS) {
      for (const tier of ["foundation", "higher"] as const) {
        for (const topic of GCSE_SYLLABUS[board]) {
          const subtopics = getSubtopicsForTier(topic, tier);
          if (subtopics.length === 0) continue;
          const plan = planExam(topic, tier);
          expect(plan).toHaveLength(EXAM_QUESTION_COUNT);
          expect(plan.map((s) => s.slot)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
          expect(new Set(plan.map((s) => s.subtopic))).toEqual(new Set(subtopics));
        }
      }
    }
  });

  it("climbs from easy to exam-style: 6 easy, 6 medium, 4 hard, 4 exam-style", () => {
    const algebra = GCSE_SYLLABUS.AQA.find((t) => t.id === "algebra")!;
    expect(planExam(algebra, "higher").map((s) => s.difficulty)).toEqual([
      ...Array(6).fill("easy"),
      ...Array(6).fill("medium"),
      ...Array(4).fill("hard"),
      ...Array(4).fill("exam"),
    ]);
  });

  it("asks a small topic's subtopics at more than one difficulty", () => {
    const probability = GCSE_SYLLABUS.AQA.find((t) => t.id === "probability")!;
    const plan = planExam(probability, "foundation");
    for (const subtopic of getSubtopicsForTier(probability, "foundation")) {
      const levels = new Set(plan.filter((s) => s.subtopic === subtopic).map((s) => s.difficulty));
      expect(levels.size).toBeGreaterThan(1);
    }
  });

  it("tells the writer each question's subtopic and difficulty", () => {
    const request = resolveExamRequest({ board: "AQA", tier: "higher", topic: "algebra" })!;
    const plan = planExam(request.topic, "higher");
    const prompt = buildExamPrompt(request, plan);
    expect(prompt).toContain("Write exactly 20 questions");
    for (const slot of plan) expect(prompt).toContain(`${slot.slot}. [`);
    expect(prompt).toContain(plan[19].subtopic);
  });
});

describe("what can be asked for", () => {
  it("only a real topic of a real board, at a real tier", () => {
    expect(resolveExamRequest({ board: "aqa", tier: "higher", topic: "algebra" })?.topic.name).toBe("Algebra");
    expect(resolveExamRequest({ board: "AQA", tier: "higher", topic: "essays" })).toBeNull();
    expect(resolveExamRequest({ board: "WJEC", tier: "higher", topic: "algebra" })).toBeNull();
    expect(resolveExamRequest({ board: "AQA", tier: "expert", topic: "algebra" })).toBeNull();
  });

  it("links to the exam page", () => {
    expect(examHref("AQA", "higher", "algebra", "mark-scheme")).toBe(
      "/topics/exam?board=AQA&tier=higher&topic=algebra&view=mark-scheme",
    );
  });
});

describe("putting the exam together", () => {
  const request = resolveExamRequest({ board: "AQA", tier: "foundation", topic: "probability" })!;
  const plan = planExam(request.topic, "foundation");

  it("keeps one question per slot, with the plan's subtopic and difficulty", () => {
    const filled = fillSlots(plan.slice(0, 3), [
      question(2, { difficulty: "exam" }),
      question(2, { question: "a second go at slot 2" }),
      question(99),
      question(1),
    ]);
    expect([...filled.keys()].sort()).toEqual([1, 2]);
    expect(filled.get(2)!.question).toBe("Question for slot 2");
    expect(filled.get(2)!.difficulty).toBe(plan[1].difficulty);
    expect(filled.get(2)!.subtopic).toBe(plan[1].subtopic);
  });

  it("numbers the questions in plan order and gives a minute a mark", () => {
    const questions = new Map([3, 1, 2].map((slot) => [slot, question(slot, { marks: slot + 1 })]));
    const exam = assembleExam(request, questions, true);
    expect(exam.questions.map((q) => q.question)).toEqual(["Question for slot 1", "Question for slot 2", "Question for slot 3"]);
    expect(exam.questions.map((q) => q.id)).toEqual([1, 2, 3]);
    expect(exam.questions[0]).not.toHaveProperty("slot");
    expect(exam.totalMarks).toBe(9);
    expect(exam.minutes).toBe(10);
  });

  it("writes the time out", () => {
    expect(examTime(45)).toBe("45 minutes");
    expect(examTime(60)).toBe("1 hour");
    expect(examTime(75)).toBe("1 hour 15 minutes");
    expect(examTime(120)).toBe("2 hours");
  });
});

// ── The route ───────────────────────────────────────────────────────────────

const saved = new Map<string, unknown>();
jest.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: {
    from: () => ({
      select: () => ({
        eq: (_column: string, key: string) => ({
          maybeSingle: async () => ({ data: saved.has(key) ? { lesson_json: saved.get(key) } : null, error: null }),
        }),
      }),
      upsert: async (row: { cache_key: string; lesson_json: unknown }) => {
        saved.set(row.cache_key, row.lesson_json);
        return { error: null };
      },
    }),
  },
}));

/** Slots the checker rejects every time, and slots it rejects only the first time. */
let rejected = new Set<number>();
let wrongFirstTime = new Set<number>();
let checkerDown = false;
const writes: number[][] = [];
const prompts: string[] = [];

jest.mock("@/lib/sheet-generation", () => ({
  // Writes one question for every slot in the prompt's plan.
  writeSheetQuestions: async (system: string) => {
    const slots = [...system.matchAll(/^(\d+)\. \[/gm)].map((m) => Number(m[1]));
    writes.push(slots);
    prompts.push(system);
    return slots.map((slot) => question(slot));
  },
  checkSheetQuestions: async (questions: SheetQuestion[]) => {
    if (checkerDown) return null;
    const passed = questions.filter((q) => !rejected.has(q.id) && !wrongFirstTime.has(q.id)).map((q) => q.id);
    for (const q of questions) wrongFirstTime.delete(q.id);
    return new Set(passed);
  },
}));

let caller = 0;
async function ask(body: Record<string, unknown>) {
  const { POST } = await import("@/app/api/topic-exam/route");
  const res = await POST(
    new NextRequest("http://localhost/api/topic-exam", {
      method: "POST",
      headers: { "x-forwarded-for": `10.1.0.${caller}` },
      body: JSON.stringify(body),
    }),
  );
  return { status: res.status, data: await res.json() };
}

describe("/api/topic-exam", () => {
  const algebra = { board: "AQA", tier: "higher", topic: "algebra" };

  beforeEach(() => {
    caller += 1;
    saved.clear();
    writes.length = 0;
    prompts.length = 0;
    rejected = new Set();
    wrongFirstTime = new Set();
    checkerDown = false;
    jest.spyOn(console, "error").mockImplementation(() => {});
    jest.spyOn(console, "log").mockImplementation(() => {});
  });

  it("writes all 20 questions together, saves the exam, then serves the saved one", async () => {
    const first = await ask(algebra);
    expect(first.status).toBe(200);
    expect(first.data.exam.questions).toHaveLength(20);
    expect(first.data.exam.checked).toBe(true);
    expect(writes.map((w) => w.length)).toEqual([20]);
    const second = await ask(algebra);
    expect(second.data.cached).toBe(true);
    expect(writes).toHaveLength(1);
  });

  it("writes a question the check rejected again, on the same slot", async () => {
    wrongFirstTime = new Set([4, 17]);
    const res = await ask(algebra);
    expect(writes[1]).toEqual([4, 17]);
    // The rewrite is told what is already in the exam, so it does not repeat it.
    expect(prompts[1]).toContain("Question for slot 1");
    expect(res.data.exam.questions).toHaveLength(20);
    expect(saved.size).toBe(1);
  });

  it("does not save an exam that is still short after two rewrites", async () => {
    rejected = new Set([3]);
    const res = await ask(algebra);
    expect(res.status).toBe(200);
    expect(res.data.exam.questions).toHaveLength(19);
    expect(writes.map((w) => w.length)).toEqual([20, 1, 1]);
    expect(saved.size).toBe(0);
  });

  it("shows an unchecked exam as unchecked, and does not save it", async () => {
    checkerDown = true;
    const res = await ask(algebra);
    expect(res.data.exam.checked).toBe(false);
    expect(saved.size).toBe(0);
  });

  it("refuses an exam most of which failed the check", async () => {
    rejected = new Set(Array.from({ length: 10 }, (_, i) => i + 1));
    const res = await ask(algebra);
    expect(res.status).toBe(502);
  });

  it("writes an exam once when two pupils open it at the same moment", async () => {
    const [a, b] = await Promise.all([ask(algebra), ask(algebra)]);
    expect(a.data.exam.questions).toEqual(b.data.exam.questions);
    expect(writes).toHaveLength(1);
  });

  it("refuses a topic that is not on the syllabus, without writing anything", async () => {
    const res = await ask({ ...algebra, topic: "write me an essay" });
    expect(res.status).toBe(400);
    expect(writes).toHaveLength(0);
  });
});

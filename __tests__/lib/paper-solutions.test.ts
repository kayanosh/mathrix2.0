/**
 * Worked solutions for past papers are written by a model, so the tests are
 * about what is guaranteed whatever it writes: only papers on our list, only
 * the boards' own PDFs, no answer shown as checked unless the mark scheme
 * agreed, and nothing unchecked saved for everyone.
 */
import { NextRequest } from "next/server";
import { PAST_PAPERS, type PastPaper } from "@/lib/past-papers";
import { ALEVEL_PAST_PAPERS, type ALevelPastPaper } from "@/lib/alevel/past-papers";
import {
  WITHHELD_ANSWER,
  assembleSolutions,
  buildSolutionsPrompt,
  confirmedRefs,
  findPaper,
  isOfficialUrl,
  paperId,
  paperTitle,
  parseSolutions,
  solutionsHref,
  solutionsKey,
  type SolutionItem,
} from "@/lib/paper-solutions";

const PAPER = PAST_PAPERS.find((p) => p.board === "AQA" && p.year === 2022 && p.month === "June" && p.tier === "higher" && p.paper === 1)!;

const item = (ref: string, answer = "$x = 3$"): SolutionItem => ({
  ref,
  marks: 2,
  working: ["Subtract 7 from both sides.", "Divide both sides by 3."],
  answer,
  confirmed: false,
});

const written = (refs: string[]) =>
  JSON.stringify({
    solutions: refs.map((ref) => ({ ref, marks: 2, working: ["Do the sum."], answer: `answer to ${ref}` })),
  });

const TWELVE = ["1", "2", "3", "4", "5(a)", "5(b)", "6", "7", "8", "9", "10", "11"];

describe("which paper", () => {
  it("gives every paper on the list its own id, and finds it again", () => {
    const ids = PAST_PAPERS.map(paperId);
    expect(new Set(ids).size).toBe(PAST_PAPERS.length);
    for (const paper of PAST_PAPERS) expect(findPaper(paperId(paper))).toBe(paper);
  });

  it("offers solutions for every paper, since every paper has a mark scheme", () => {
    expect(PAST_PAPERS.length).toBeGreaterThanOrEqual(240);
    expect(PAST_PAPERS.every((p) => Boolean(p.markScheme))).toBe(true);
  });

  it.each([["aqa-2099-june-higher-1"], ["https://evil.example/paper.pdf"], [""], [42], [null], ["x".repeat(200)]])(
    "refuses %p",
    (id) => {
      expect(findPaper(id)).toBeNull();
    },
  );

  it("will not write solutions for a paper with no mark scheme to check against", () => {
    const bare: PastPaper = { ...PAPER, markScheme: null };
    expect(findPaper(paperId(bare), [bare])).toBeNull();
  });

  it("links to the solutions page by id", () => {
    expect(solutionsHref(PAPER)).toBe("/exam-papers/solutions?paper=aqa-2022-june-higher-1");
    expect(solutionsKey(PAPER)).not.toBe(solutionsKey(PAPER, "draft"));
  });

  it("only ever fetches a paper from its own exam board's website", () => {
    for (const paper of PAST_PAPERS) {
      expect(isOfficialUrl(paper.board, paper.questionPaper)).toBe(true);
      expect(isOfficialUrl(paper.board, paper.markScheme as string)).toBe(true);
    }
    expect(isOfficialUrl("AQA", "https://evil.example/AQA-83001H-QP-JUN22.PDF")).toBe(false);
    expect(isOfficialUrl("AQA", "https://filestore.aqa.org.uk.evil.example/x.pdf")).toBe(false);
    expect(isOfficialUrl("OCR", "https://www.ocr.org.uk/Images/1-question-paper.html")).toBe(false);
    expect(isOfficialUrl("Edexcel", "http://qualifications.pearson.com/x.pdf")).toBe(false);
  });

  it("tells the writer to follow the mark scheme and not to copy the questions", () => {
    const prompt = buildSolutionsPrompt(PAPER);
    expect(prompt).toContain("AQA June 2022 Higher Paper 1");
    expect(prompt).toMatch(/must be the answer in the mark scheme/);
    expect(prompt).toMatch(/Never reproduce the wording of a question/);
    expect(prompt).toMatch(/NON-CALCULATOR paper/);
  });
});

describe("A-level and AS papers", () => {
  const find = (board: string, level: string, year: number, paper: number) =>
    ALEVEL_PAST_PAPERS.find((p) => p.board === board && p.level === level && p.year === year && p.month === "June" && p.paper === paper)!;
  const AQA_1 = find("AQA", "A-level", 2022, 1);
  const MEI_AS = find("OCR B (MEI)", "AS", 2023, 2);
  const EDEXCEL_STATS = find("Edexcel", "A-level", 2023, 31);
  const WITH_MARK_SCHEME = ALEVEL_PAST_PAPERS.filter((p) => p.markScheme);

  it("lists papers from every board, Edexcel included", () => {
    expect(new Set(WITH_MARK_SCHEME.map((p) => p.board))).toEqual(new Set(["AQA", "Edexcel", "OCR A", "OCR B (MEI)"]));
    expect(WITH_MARK_SCHEME.length).toBeGreaterThanOrEqual(160);
  });

  it("gives every A-level paper its own id, unlike any GCSE paper's, and finds it again", () => {
    const ids = ALEVEL_PAST_PAPERS.map(paperId);
    expect(new Set(ids).size).toBe(ALEVEL_PAST_PAPERS.length);
    const gcse = new Set(PAST_PAPERS.map(paperId));
    for (const id of ids) {
      expect(gcse.has(id)).toBe(false);
      expect(id).toMatch(/^(alevel|as)-[a-z0-9-]+$/);
      expect(id.length).toBeLessThanOrEqual(60);
    }
    for (const paper of WITH_MARK_SCHEME) expect(findPaper(paperId(paper))).toBe(paper);
  });

  it("names the level, board and paper in the id", () => {
    expect(paperId(AQA_1)).toBe("alevel-aqa-2022-june-1");
    expect(paperId(MEI_AS)).toBe("as-ocr-b-mei-2023-june-2");
    expect(paperId(EDEXCEL_STATS)).toBe("alevel-edexcel-2023-june-31");
    expect(findPaper("ALEVEL-AQA-2022-JUNE-1")).toBe(AQA_1);
  });

  it("keeps the GCSE ids and cache keys as they were, so saved GCSE solutions are found", () => {
    expect(paperId(PAPER)).toBe("aqa-2022-june-higher-1");
    expect(solutionsKey(PAPER)).toBe("paper-solutions:v3:aqa-2022-june-higher-1:final");
    expect(solutionsKey(AQA_1)).toBe("paper-solutions:v3:alevel-aqa-2022-june-1:final");
  });

  it("will not write answers for an A-level paper with no mark scheme", () => {
    const bare = ALEVEL_PAST_PAPERS.find((p) => !p.markScheme);
    if (bare) expect(findPaper(paperId(bare))).toBeNull();
    const made: ALevelPastPaper = { ...AQA_1, markScheme: null };
    expect(findPaper(paperId(made), [made])).toBeNull();
  });

  it("links to the A-level solutions page", () => {
    expect(solutionsHref(AQA_1)).toBe("/a-level/past-papers/solutions?paper=alevel-aqa-2022-june-1");
    expect(solutionsHref(PAPER)).toMatch(/^\/exam-papers\/solutions\?/);
  });

  it("only ever fetches an A-level paper from its own board's website", () => {
    for (const paper of WITH_MARK_SCHEME) {
      expect(isOfficialUrl(paper.board, paper.questionPaper)).toBe(true);
      expect(isOfficialUrl(paper.board, paper.markScheme as string)).toBe(true);
    }
    expect(isOfficialUrl("OCR A", "https://qualifications.pearson.com/x.pdf")).toBe(false);
    expect(isOfficialUrl("OCR B (MEI)", "https://www.ocr.org.uk.evil.example/x.pdf")).toBe(false);
    expect(isOfficialUrl("Edexcel", "https://www.ocr.org.uk/Images/x.pdf")).toBe(false);
  });

  it("tells the writer the level and the board's code, and that the mark scheme decides", () => {
    expect(paperTitle(AQA_1)).toBe("AQA June 2022 A-level (7357) Paper 1 (Pure)");
    expect(paperTitle(MEI_AS)).toMatch(/^OCR B \(MEI\) June 2023 AS \(H630\) Paper 2/);
    const prompt = buildSolutionsPrompt(EDEXCEL_STATS);
    expect(prompt).toContain("expert A-level Maths teacher");
    expect(prompt).toContain("Edexcel June 2023 A-level (9MA0) Paper 31 (Statistics)");
    expect(prompt).toMatch(/must be the answer in the mark scheme/);
    expect(prompt).toMatch(/Never reproduce the wording of a question/);
    expect(prompt).not.toMatch(/NON-CALCULATOR|GCSE/);
    expect(buildSolutionsPrompt(PAPER)).toContain("expert GCSE Maths teacher");
  });

  it("records the level, not a tier, on the finished paper", () => {
    const paper = assembleSolutions(AQA_1, [item("1"), item("2")], new Set(["1"]));
    expect(paper.paperId).toBe("alevel-aqa-2022-june-1");
    expect(paper.level).toBe("A-level");
    expect(paper.tier).toBeUndefined();
    expect(paper.note).toBe("Calculator");
    expect(paper.withheld).toBe(1);
    expect(assembleSolutions(PAPER, [item("1")], null).tier).toBe("higher");
  });

  it("keeps the marks of a long A-level part", () => {
    const [only] = parseSolutions(JSON.stringify({ solutions: [{ ref: "14(b)", marks: 12, working: ["Integrate."], answer: "$4$" }] }));
    expect(only.marks).toBe(12);
  });
});

describe("reading what the writer wrote", () => {
  it("keeps one entry per question part, in order", () => {
    const items = parseSolutions(written(["1", "2(a)", "2(b)(ii)", "12"]));
    expect(items.map((i) => i.ref)).toEqual(["1", "2(a)", "2(b)(ii)", "12"]);
    expect(items.every((i) => i.confirmed === false)).toBe(true);
  });

  it("tidies a reference written as 'Question 7 (a)'", () => {
    const [only] = parseSolutions(JSON.stringify({ solutions: [{ ref: "Question 7 (a)", working: [], answer: "5" }] }));
    expect(only.ref).toBe("7(a)");
  });

  it("drops entries with no answer, a repeated reference, or a reference that is not one", () => {
    const items = parseSolutions(
      JSON.stringify({
        solutions: [
          { ref: "1", answer: "4" },
          { ref: "1", answer: "5" },
          { ref: "2", answer: "" },
          { ref: "the last one", answer: "6" },
          { ref: "3", answer: 7 },
        ],
      }),
    );
    expect(items.map((i) => [i.ref, i.answer])).toEqual([["1", "4"], ["3", "7"]]);
  });

  it("returns nothing for a reply it cannot read", () => {
    expect(parseSolutions("I could not open the PDF")).toEqual([]);
    expect(parseSolutions(JSON.stringify({ solutions: {} }))).toEqual([]);
  });
});

describe("held to the mark scheme", () => {
  const items = [item("1"), item("2(a)"), item("2(b)"), item("3")];

  it("confirms only what the checker said matched", () => {
    const confirmed = confirmedRefs(
      JSON.stringify({ checks: [{ ref: "1", matches: true }, { ref: "2(a)", matches: false }, { ref: "2 (b)", matches: true }] }),
      items,
    )!;
    expect([...confirmed].sort()).toEqual(["1", "2(b)"]);
  });

  it("does not confirm a part the checker never mentioned, or a vague yes", () => {
    const confirmed = confirmedRefs(JSON.stringify({ checks: [{ ref: "1", matches: "yes" }, { ref: "99", matches: true }] }), items)!;
    expect(confirmed.size).toBe(0);
  });

  it("knows the difference between 'nothing matched' and 'no check happened'", () => {
    expect(confirmedRefs("the mark scheme would not open", items)).toBeNull();
    expect(confirmedRefs(JSON.stringify({ checks: [] }), items)?.size).toBe(0);
  });

  it("withholds working whose answer did not match, rather than showing it with a warning", () => {
    const paper = assembleSolutions(PAPER, items, new Set(["1", "3"]));
    expect(paper.checked).toBe(true);
    expect(paper.withheld).toBe(2);
    const shown = paper.items.find((i) => i.ref === "1")!;
    const held = paper.items.find((i) => i.ref === "2(a)")!;
    expect(shown.confirmed).toBe(true);
    expect(shown.working).toHaveLength(2);
    expect(held.confirmed).toBe(false);
    expect(held.working).toEqual([]);
    expect(held.answer).toBe(WITHHELD_ANSWER);
    expect(JSON.stringify(held)).not.toContain("x = 3");
  });

  it("marks nothing as confirmed when the check could not run", () => {
    const paper = assembleSolutions(PAPER, items, null);
    expect(paper.checked).toBe(false);
    expect(paper.items.every((i) => !i.confirmed)).toBe(true);
    expect(paper.items[0].working).toHaveLength(2);
  });

  it("does not change the draft it was given", () => {
    assembleSolutions(PAPER, items, new Set());
    expect(items[0].answer).toBe("$x = 3$");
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
        in: async (_column: string, keys: string[]) => ({
          data: keys.filter((key) => saved.has(key)).map((cache_key) => ({ cache_key })),
          error: null,
        }),
      }),
      upsert: async (row: { cache_key: string; lesson_json: unknown }) => {
        saved.set(row.cache_key, row.lesson_json);
        return { error: null };
      },
    }),
  },
}));

let writerReply = written(TWELVE);
let checkerReply: string | Error = "";
// Sol writes the solutions (OpenAI); Claude checks them against the mark scheme.
const model = jest.fn(async (system: string) => {
  if (/checking a worked-solutions paper/.test(system)) {
    if (checkerReply instanceof Error) throw checkerReply;
    return checkerReply;
  }
  return writerReply;
});
jest.mock("@/lib/checker", () => ({
  check: async ({ system }: { system: string }) => ({
    text: await model(system),
    model: "claude-opus-5-5",
    usage: { inputTokens: 0, outputTokens: 0, cachedInputTokens: 0 },
  }),
}));
jest.mock("@/lib/openai", () => ({
  getOpenAI: () => ({
    chat: {
      completions: {
        create: async (request: { messages: Array<{ content: string }> }) => {
          const system = request.messages[0].content;
          // Sol standing in for Claude's check is not part of these tests.
          if (/checking a worked-solutions paper/.test(system)) throw new Error("fallback checker unavailable in this test");
          return { choices: [{ message: { content: await model(system) } }] };
        },
      },
    },
  }),
}));

const fetched: string[] = [];
let caller = 100;
async function ask(body: Record<string, unknown>) {
  const { POST } = await import("@/app/api/paper-solutions/route");
  const res = await POST(
    new NextRequest("http://localhost/api/paper-solutions", {
      method: "POST",
      headers: { "x-forwarded-for": `10.1.0.${caller}` },
      body: JSON.stringify(body),
    }),
  );
  return { status: res.status, data: await res.json() };
}

describe("/api/paper-solutions", () => {
  const id = paperId(PAPER);
  const allMatch = (refs: string[]) => JSON.stringify({ checks: refs.map((ref) => ({ ref, matches: true })) });

  beforeEach(() => {
    caller += 1;
    saved.clear();
    fetched.length = 0;
    model.mockClear();
    writerReply = written(TWELVE);
    checkerReply = allMatch(TWELVE);
    jest.spyOn(console, "error").mockImplementation(() => {});
    global.fetch = jest.fn(async (url: string | URL | Request) => {
      fetched.push(String(url));
      return new Response(Buffer.from("%PDF-1.7 pretend paper"), { status: 200 });
    }) as typeof fetch;
  });

  it("says a paper has no solutions yet without writing any", async () => {
    const res = await ask({ paper: id });
    expect(res.data).toEqual({ status: "missing" });
    expect(model).not.toHaveBeenCalled();
    expect(fetched).toEqual([]);
  });

  it("refuses a paper that is not on the list, without fetching or calling a model", async () => {
    const res = await ask({ paper: "https://evil.example/paper.pdf", step: "write" });
    expect(res.status).toBe(400);
    expect(model).not.toHaveBeenCalled();
    expect(fetched).toEqual([]);
  });

  it("writes from the board's two PDFs, checks against the mark scheme, then serves the saved paper", async () => {
    expect((await ask({ paper: id, step: "write" })).data).toEqual({ status: "written" });
    expect(fetched.sort()).toEqual([PAPER.markScheme, PAPER.questionPaper].sort());

    const checked = await ask({ paper: id, step: "check" });
    expect(checked.status).toBe(200);
    expect(checked.data.solutions.checked).toBe(true);
    expect(checked.data.solutions.items).toHaveLength(12);
    expect(checked.data.solutions.items.every((i: SolutionItem) => i.confirmed)).toBe(true);

    model.mockClear();
    const again = await ask({ paper: id });
    expect(again.data.cached).toBe(true);
    expect(again.data.solutions.items).toEqual(checked.data.solutions.items);
    expect(model).not.toHaveBeenCalled();
  });

  it("does not write the same paper twice if the check has to be retried", async () => {
    await ask({ paper: id, step: "write" });
    await ask({ paper: id, step: "write" });
    expect(model).toHaveBeenCalledTimes(1);
  });

  it("will not check solutions that were never written", async () => {
    expect((await ask({ paper: id, step: "check" })).status).toBe(409);
  });

  it("withholds the answers the mark scheme did not confirm", async () => {
    await ask({ paper: id, step: "write" });
    checkerReply = allMatch(TWELVE.filter((ref) => ref !== "7" && ref !== "5(b)"));
    const { data } = await ask({ paper: id, step: "check" });
    expect(data.solutions.withheld).toBe(2);
    expect(data.solutions.items.find((i: SolutionItem) => i.ref === "7").answer).toBe(WITHHELD_ANSWER);
  });

  it("shows nothing when most answers failed the mark scheme", async () => {
    await ask({ paper: id, step: "write" });
    checkerReply = allMatch(["1", "2"]);
    const res = await ask({ paper: id, step: "check" });
    expect(res.status).toBe(502);
    expect(saved.has(solutionsKey(PAPER))).toBe(false);
  });

  it("shows an unchecked paper as unchecked, and does not save it for everyone", async () => {
    await ask({ paper: id, step: "write" });
    checkerReply = new Error("model down");
    const res = await ask({ paper: id, step: "check" });
    expect(res.status).toBe(200);
    expect(res.data.solutions.checked).toBe(false);
    expect(saved.has(solutionsKey(PAPER))).toBe(false);
    // The draft is kept, so the next visit only needs the check.
    expect(saved.has(solutionsKey(PAPER, "draft"))).toBe(true);
  });

  it("refuses a paper it could not read properly", async () => {
    writerReply = written(["1", "2"]);
    const res = await ask({ paper: id, step: "write" });
    expect(res.status).toBe(502);
    expect(saved.size).toBe(0);
  });

  it("refuses a download that is not a PDF", async () => {
    global.fetch = jest.fn(async () => new Response("<html>Sign in</html>", { status: 200 })) as typeof fetch;
    const res = await ask({ paper: id, step: "write" });
    expect(res.status).toBe(500);
    expect(model).not.toHaveBeenCalled();
  });

  it("writes an A-level paper from its board's own two PDFs, and saves it under its own key", async () => {
    const alevel = ALEVEL_PAST_PAPERS.find((p) => p.board === "OCR A" && p.level === "A-level" && p.markScheme)!;
    const alevelId = paperId(alevel);
    expect((await ask({ paper: alevelId, step: "write" })).data).toEqual({ status: "written" });
    expect(fetched.sort()).toEqual([alevel.markScheme, alevel.questionPaper].sort());
    const { data } = await ask({ paper: alevelId, step: "check" });
    expect(data.solutions.level).toBe("A-level");
    expect(saved.has(solutionsKey(alevel))).toBe(true);
    expect(saved.has(solutionsKey(PAPER))).toBe(false);
  });

  it("knows which A-level papers have their worked answers saved, for the past-papers page", async () => {
    const { papersWithSolutions } = await import("@/lib/paper-solution-writing");
    const [done, notYet] = ALEVEL_PAST_PAPERS.filter((p) => p.board === "Edexcel" && p.markScheme);
    await ask({ paper: paperId(done), step: "write" });
    // A draft is not enough: only checked answers are offered.
    expect(await papersWithSolutions([done, notYet])).toEqual(new Set());
    await ask({ paper: paperId(done), step: "check" });
    expect(await papersWithSolutions([done, notYet])).toEqual(new Set([paperId(done)]));
    expect(await papersWithSolutions([])).toEqual(new Set());
  });

  it("stops one visitor having paper after paper written", async () => {
    const papers = PAST_PAPERS.slice(0, 7);
    let last = 200;
    for (const paper of papers) last = (await ask({ paper: paperId(paper), step: "write" })).status;
    expect(last).toBe(429);
    expect(model.mock.calls.length).toBeLessThanOrEqual(4);
  });
});

/**
 * Writing a past paper's worked solutions and checking them against the mark
 * scheme: used by /api/paper-solutions (in two requests, to keep each within
 * the time limit) and by scripts/write-paper-solutions.ts to write them in
 * advance. Server only.
 */
import { check as askChecker } from "./checker";
import { geminiCheck } from "./gemini-checker";
import { SOL_MODEL, askOpenAI } from "./ai-models";
import { supabaseAdmin } from "./supabase/admin";
import {
  SOLUTIONS_MIN_ITEMS,
  assembleSolutions,
  buildSolutionsCheckPrompt,
  buildSolutionsPrompt,
  confirmedRefs,
  isALevelPaper,
  isOfficialUrl,
  paperId,
  parseSolutions,
  readSavedDraft,
  readSavedSolutions,
  solutionsCheckInput,
  solutionsKey,
  type PaperSolutions,
  type SolutionItem,
  type SolutionsPaper,
} from "./paper-solutions";

const MAX_PDF_BYTES = 25 * 1024 * 1024;

/**
 * Who writes a paper's worked solutions: Sol, unless PAPER_WRITER_MODEL names a
 * Gemini model (e.g. when OpenAI has no credit). The check against the mark
 * scheme is the same either way.
 */
export function writerModel(): string {
  return process.env.PAPER_WRITER_MODEL || SOL_MODEL;
}
/** Below this share of answers matching the mark scheme, the paper was misread. */
export const MIN_CONFIRMED_SHARE = 0.6;

const TABLE = "tutor_lesson_cache";

export async function load(key: string): Promise<unknown> {
  try {
    const { data, error } = await supabaseAdmin.from(TABLE).select("lesson_json").eq("cache_key", key).maybeSingle();
    return error || !data ? null : data.lesson_json;
  } catch {
    return null;
  }
}

/**
 * Text a model read out of a PDF can carry control characters, and Postgres
 * refuses a NUL ("\u0000") anywhere in a JSON value. They mean nothing on the
 * page, so they are taken out before saving.
 */
function withoutControlCharacters<T>(value: T): T {
  return JSON.parse(JSON.stringify(value).replace(/\\u0000|[\u0001-\u0008\u000b\u000c\u000e-\u001f]/g, "")) as T;
}

/** Save to the shared cache. False when the database refused it. */
export async function save(key: string, paper: SolutionsPaper, kind: string, value: unknown): Promise<boolean> {
  try {
    const { error } = await supabaseAdmin.from(TABLE).upsert(
      {
        cache_key: key,
        stage_id: isALevelPaper(paper) ? "a-level" : "gcse",
        subject: "Maths",
        exam_board: paper.board,
        topic_id: `${paper.year}-${paper.month}`.toLowerCase(),
        topic_name: `${paper.month} ${paper.year} ${paper.name}`,
        level: isALevelPaper(paper) ? paper.level : paper.tier,
        kind,
        lesson_json: withoutControlCharacters(value),
        hit_count: 0,
      },
      { onConflict: "cache_key" },
    );
    if (error) console.error("[PaperSolutions] Save failed:", error.message);
    return !error;
  } catch (err) {
    console.error("[PaperSolutions] Save threw:", (err as Error).message);
    return false;
  }
}

/** One of the paper's official PDFs, as base64. Only ever an address from our own list. */
async function fetchPdf(paper: SolutionsPaper, url: string): Promise<string> {
  if (!isOfficialUrl(paper.board, url)) throw new Error("not an official paper address");
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; Mathrix)" },
    signal: AbortSignal.timeout(40_000),
  });
  if (!res.ok) throw new Error(`paper fetch answered ${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_PDF_BYTES) throw new Error("paper is empty or too large");
  if (bytes.subarray(0, 5).toString("latin1") !== "%PDF-") throw new Error("paper is not a PDF");
  return bytes.toString("base64");
}

interface Pdf {
  name: string;
  data: string;
}

/**
 * Ask a model that reads PDFs. Writing the worked solutions to a whole paper is
 * hard work, so Sol does it; checking them against the mark scheme is the
 * checker's job, with Sol standing in when it cannot be asked (lib/ai-models.ts).
 */
async function askWithPdfs(role: "write" | "check", system: string, pdfs: Pdf[], text: string, maxTokens: number): Promise<string> {
  if (role === "check") {
    try {
      const reply = await askChecker({
        system,
        input: [...pdfs.map((pdf) => ({ type: "pdf" as const, data: pdf.data })), { type: "text", text }],
        maxTokens: Math.max(maxTokens, 16000),
      });
      if (reply.text.trim()) return reply.text;
    } catch {
      // Reported by the checker. Sol checks instead.
    }
  }
  const writer = writerModel();
  if (role === "write" && writer.startsWith("gemini-")) {
    const reply = await geminiCheck(writer, {
      system,
      input: [...pdfs.map((pdf) => ({ type: "pdf" as const, data: pdf.data })), { type: "text", text }],
      // Room for the thinking as well as the written solutions.
      maxTokens: Math.min(maxTokens * 2, 64_000),
      json: true,
    });
    return reply.text;
  }
  const reply = await askOpenAI({
    model: SOL_MODEL,
    system,
    messages: [
      {
        role: "user",
        content: [
          ...pdfs.map((pdf) => ({
            type: "file" as const,
            file: { filename: pdf.name, file_data: `data:application/pdf;base64,${pdf.data}` },
          })),
          { type: "text" as const, text },
        ],
      },
    ],
    json: true,
    // Room for the reasoning as well as the written solutions.
    maxTokens: Math.min(maxTokens * 2, 64_000),
  });
  return reply.content;
}

export async function write(paper: SolutionsPaper): Promise<SolutionItem[]> {
  const [questionPaper, markScheme] = await Promise.all([
    fetchPdf(paper, paper.questionPaper),
    fetchPdf(paper, paper.markScheme as string),
  ]);
  const raw = await askWithPdfs("write", 
    buildSolutionsPrompt(paper),
    [
      { name: "question-paper.pdf", data: questionPaper },
      { name: "mark-scheme.pdf", data: markScheme },
    ],
    "The first PDF is the question paper and the second is the mark scheme. Write the worked solutions now.",
    // An A-level paper is 100 marks of longer working.
    isALevelPaper(paper) ? 24_000 : 16_000,
  );
  return parseSolutions(raw);
}

export async function check(paper: SolutionsPaper, items: SolutionItem[]): Promise<Set<string> | null> {
  try {
    const markScheme = await fetchPdf(paper, paper.markScheme as string);
    const raw = await askWithPdfs("check", 
      buildSolutionsCheckPrompt(paper),
      [{ name: "mark-scheme.pdf", data: markScheme }],
      `These are the final answers from our worked solutions:\n${solutionsCheckInput(items)}`,
      8_000,
    );
    return confirmedRefs(raw, items);
  } catch (err) {
    console.error("[PaperSolutions] Check failed:", (err as Error).message);
    return null;
  }
}

/**
 * The ids of those papers whose checked solutions are saved, in one query; null
 * when the database could not be asked.
 */
export async function papersWithSolutions(papers: SolutionsPaper[]): Promise<Set<string> | null> {
  if (papers.length === 0) return new Set();
  try {
    const { data, error } = await supabaseAdmin
      .from(TABLE)
      .select("cache_key")
      .in(
        "cache_key",
        papers.map((paper) => solutionsKey(paper)),
      );
    if (error || !data) return null;
    const saved = new Set(data.map((row: { cache_key: string }) => row.cache_key));
    return new Set(papers.filter((paper) => saved.has(solutionsKey(paper))).map(paperId));
  } catch {
    return null;
  }
}

/** The saved, checked solutions to a paper, if there are any. */
export async function savedSolutions(paper: SolutionsPaper): Promise<PaperSolutions | null> {
  return readSavedSolutions(await load(solutionsKey(paper)));
}

/**
 * Write and check a paper's solutions from start to finish, reusing a saved
 * draft. Saved for everyone when checked. Returns why not, when it could not be done.
 */
export async function writeSolutions(paper: SolutionsPaper): Promise<{ solutions: PaperSolutions | null; problem: string | null }> {
  const draftKey = solutionsKey(paper, "draft");
  let draft = readSavedDraft(await load(draftKey));
  if (!draft) {
    draft = await write(paper);
    if (draft.length < SOLUTIONS_MIN_ITEMS) return { solutions: null, problem: `only ${draft.length} solutions read` };
    await save(draftKey, paper, "paper_solutions_draft", { draft });
  }
  const confirmed = await check(paper, draft);
  if (confirmed && confirmed.size < draft.length * MIN_CONFIRMED_SHARE) {
    return { solutions: null, problem: `${confirmed.size} of ${draft.length} matched the mark scheme` };
  }
  const solutions = assembleSolutions(paper, draft, confirmed);
  if (!solutions.checked) return { solutions, problem: "could not be checked" };
  if (!(await save(solutionsKey(paper), paper, "paper_solutions", solutions))) return { solutions, problem: "could not be saved" };
  return { solutions, problem: null };
}

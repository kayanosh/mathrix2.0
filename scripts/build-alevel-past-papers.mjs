#!/usr/bin/env node
/**
 * Builds lib/alevel/past-papers.generated.json: A-level and AS Maths past
 * papers and mark schemes on the exam boards' OWN websites, for
 * /a-level/past-papers.
 *
 * As for GCSE (scripts/build-past-papers.mjs), Mathrix links to the boards'
 * copies and does not host them. Every link is checked to answer with a PDF,
 * one HEAD request each; one that does not is left out. Nothing is downloaded.
 *
 * Run it again each year after results day:
 *
 *     node scripts/build-alevel-past-papers.mjs
 *
 * AQA names its files to a pattern, so its links are worked out and checked.
 * OCR's are read from OCR's own pages. Pearson lists Edexcel's only through a
 * script on its course-materials page, with file names that can't be worked
 * out, so Edexcel is linked by that page rather than paper by paper.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "lib", "alevel", "past-papers.generated.json");
const AGENT = "Mozilla/5.0 (compatible; past-paper-link-check)";
const CONCURRENCY = 5;

async function isPdf(url) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { method: "HEAD", redirect: "manual", headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(20_000) });
      if (res.status === 200) return /pdf/i.test(res.headers.get("content-type") || "");
      if (res.status < 500) return false;
    } catch {
      /* retry once */
    }
  }
  return false;
}

async function inBatches(jobs) {
  const results = new Array(jobs.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < jobs.length) {
        const i = next++;
        results[i] = await jobs[i]();
      }
    }),
  );
  return results;
}

/** Keep an entry only if its question paper is a PDF; drop a mark scheme that isn't. */
async function checked(entries) {
  const jobs = entries.map((e) => async () => {
    if (!e.questionPaper || !(await isPdf(e.questionPaper))) return null;
    if (e.markScheme && !(await isPdf(e.markScheme))) e.markScheme = null;
    return e;
  });
  return (await inBatches(jobs)).filter(Boolean);
}

// ── AQA 7357 (A-level) and 7356 (AS) ────────────────────────────────────────
const AQA_NAMES = {
  "7357": { 1: "Paper 1 (Pure)", 2: "Paper 2 (Pure and Mechanics)", 3: "Paper 3 (Pure and Statistics)" },
  "7356": { 1: "Paper 1 (Pure and Mechanics)", 2: "Paper 2 (Pure and Statistics)" },
};
const AQA_SERIES = [
  ...[2018, 2019, 2022, 2023, 2024, 2025].map((year) => ({ year, month: "June" })),
  ...[2020, 2021].map((year) => ({ year, month: "November" })),
];

async function firstPdf(candidates) {
  for (const url of candidates) if (await isPdf(url)) return url;
  return null;
}

async function aqa() {
  const jobs = [];
  for (const [code, names] of Object.entries(AQA_NAMES)) {
    for (const { year, month } of AQA_SERIES) {
      const tag = `${month === "June" ? "JUN" : "NOV"}${String(year).slice(2)}`;
      const base = `https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/${year}/${month.toLowerCase()}`;
      for (const paper of Object.keys(names).map(Number)) {
        jobs.push(async () => {
          const questionPaper = await firstPdf([`${base}/AQA-${code}${paper}-QP-${tag}.PDF`]);
          if (!questionPaper) return null;
          // AQA spells the mark scheme one of two ways, year by year.
          const markScheme = await firstPdf([`${base}/AQA-${code}${paper}-MS-${tag}.PDF`, `${base}/AQA-${code}${paper}-W-MS-${tag}.PDF`]);
          return { board: "AQA", level: code === "7357" ? "A-level" : "AS", year, month, paper, name: names[paper], questionPaper, markScheme };
        });
      }
    }
  }
  const fromPattern = (await inBatches(jobs)).filter(Boolean);
  const listed = (await Promise.all(Object.keys(AQA_NAMES).map(aqaListed))).flat();
  // The listing fills series the pattern missed, and mark schemes it couldn't find.
  const byKey = new Map(fromPattern.map((p) => [`${p.level}-${p.year}-${p.month}-${p.paper}`, p]));
  for (const item of listed) {
    const key = `${item.level}-${item.year}-${item.month}-${item.paper}`;
    const have = byKey.get(key);
    if (!have) byKey.set(key, item);
    else have.markScheme ??= item.markScheme;
  }
  return [...byKey.values()];
}

/** Papers named on AQA's own resources page (the newest series use unpatterned links), each checked. */
async function aqaListed(code) {
  const slug = code === "7357" ? "a-level/mathematics-7357" : "as-and-a-level/mathematics-7356";
  const page = `https://www.aqa.org.uk/subjects/mathematics/${slug}/assessment-resources?num_ranks=400`;
  let html = "";
  try {
    const res = await fetch(page, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(40_000) });
    if (!res.ok) return [];
    html = (await res.text()).replaceAll('\\"', '"');
  } catch {
    return [];
  }
  const record = /"url":"(https:\/\/[^"]+\.pdf)"[\s\S]{0,400}?"title":"([^"]+)"/gi;
  // "Question paper: Paper 1 - June 2025", "Mark scheme: Paper 1 - June 2025". Modified copies don't match.
  const title = /^(Question paper|Mark scheme): Paper ([123]) - (June|November) (\d{4})$/i;
  const found = new Map();
  for (const [, url, rawTitle] of html.matchAll(record)) {
    const parts = rawTitle.trim().match(title);
    if (!parts) continue;
    const [, kind, paperText, month, yearText] = parts;
    const paper = Number(paperText);
    if (!AQA_NAMES[code][paper]) continue;
    const key = `${yearText}-${month}-${paper}`;
    const item = found.get(key) ?? {
      board: "AQA",
      level: code === "7357" ? "A-level" : "AS",
      year: Number(yearText),
      month,
      paper,
      name: AQA_NAMES[code][paper],
      questionPaper: null,
      markScheme: null,
    };
    if (/question/i.test(kind)) item.questionPaper ??= url;
    else item.markScheme ??= url;
    found.set(key, item);
  }
  return checked([...found.values()]);
}

// ── OCR A (H240, H230) and OCR B MEI (H640, H630) ───────────────────────────
// One page per qualification lists both the A-level and the AS papers by
// series; each link is followed by its unit code (H240/01 …), which says which.
const OCR_PAGES = [
  { board: "OCR A", page: "https://www.ocr.org.uk/qualifications/as-and-a-level/mathematics-a-h230-h240-from-2017/assessment/", alevel: "H240", as: "H230" },
  { board: "OCR B (MEI)", page: "https://www.ocr.org.uk/qualifications/as-and-a-level/mathematics-b-mei-h630-h640-from-2017/assessment/", alevel: "H640", as: "H630" },
];

async function ocr({ board, page, alevel, as }) {
  const res = await fetch(page, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(40_000) });
  if (!res.ok) throw new Error(`${board} page answered ${res.status}`);
  const html = await res.text();
  const found = new Map();
  let series = null;
  const token = new RegExp(
    `<h[2-5][^>]*>([\\s\\S]*?)<\\/h[2-5]>|<a[^>]*href="(\\/Images\\/[^"]+\\.pdf)"[^>]*>([\\s\\S]*?)<\\/a>[\\s\\S]{0,400}?((?:${alevel}|${as})\\/\\d\\d)`,
    "g",
  );
  for (const m of html.matchAll(token)) {
    if (m[1] !== undefined) {
      const text = m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      const heading = text.match(/^(\d{4})\s*-\s*(June|November) series$/i);
      if (heading) series = { year: Number(heading[1]), month: heading[2][0].toUpperCase() + heading[2].slice(1).toLowerCase() };
      continue;
    }
    if (!series) continue;
    const text = m[3].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    // The paper itself and its mark scheme; not answer books, inserts or reports.
    const link = text.match(/^(Question paper|Mark scheme)\s*-\s*(.+)$/i);
    if (!link || /answer book|insert|printed answer|data sheet|pre-release/i.test(link[2])) continue;
    const [code, unit] = m[4].split("/");
    const paper = Number(unit);
    const level = code === alevel ? "A-level" : "AS";
    const key = `${level}-${series.year}-${series.month}-${paper}`;
    const name = link[2].trim();
    const entry = found.get(key) ?? {
      board,
      level,
      year: series.year,
      month: series.month,
      paper,
      name: `Paper ${paper} (${name[0].toUpperCase()}${name.slice(1).toLowerCase().replace("mathematics", "maths")})`,
      questionPaper: null,
      markScheme: null,
    };
    const url = `https://www.ocr.org.uk${m[2]}`;
    if (/question/i.test(link[1])) entry.questionPaper ??= url;
    else entry.markScheme ??= url;
    found.set(key, entry);
  }
  // The new specification's first A-level exams were in June 2018 (AS: 2018 too).
  return checked([...found.values()].filter((e) => e.year >= 2018));
}

const BOARDS = ["AQA", "OCR A", "OCR B (MEI)"];
const MONTH_ORDER = { November: 0, June: 1 };
const lists = await Promise.all([aqa(), ...OCR_PAGES.map(ocr)]);
const papers = lists
  .flat()
  .sort(
    (a, b) =>
      BOARDS.indexOf(a.board) - BOARDS.indexOf(b.board) ||
      a.level.localeCompare(b.level) ||
      b.year - a.year ||
      MONTH_ORDER[a.month] - MONTH_ORDER[b.month] ||
      a.paper - b.paper,
  );

writeFileSync(OUT, `${JSON.stringify({ checkedOn: new Date().toISOString().slice(0, 10), papers }, null, 1)}\n`);
for (const board of BOARDS)
  for (const level of ["A-level", "AS"]) {
    const mine = papers.filter((p) => p.board === board && p.level === level);
    const series = [...new Set(mine.map((p) => `${p.month.slice(0, 3)} ${p.year}`))];
    console.log(`${board} ${level}: ${mine.length} papers, ${mine.filter((p) => p.markScheme).length} with a mark scheme — ${series.join(", ")}`);
  }
console.log(`Wrote ${OUT}`);

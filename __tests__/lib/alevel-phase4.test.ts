/**
 * @jest-environment node
 */
import katex from "katex";
import { FORMULA_SECTIONS } from "@/lib/alevel/formulae";
import { ALEVEL_PAPER_BOARDS, ALEVEL_PAST_PAPERS, alevelPaperSeries } from "@/lib/alevel/past-papers";
import { ALEVEL_BOARDS } from "@/lib/alevel/syllabus";

/** Every $…$ / $$…$$ piece of a string. */
const mathIn = (text: string) => [...text.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+)\$/g)].map((m) => m[1] ?? m[2]);

describe("A-level formulae", () => {
  it("renders every formula", () => {
    for (const s of FORMULA_SECTIONS)
      for (const f of [...s.learn, ...s.given])
        for (const tex of mathIn(`${f.name} ${f.tex}`)) expect(() => katex.renderToString(tex, { throwOnError: true })).not.toThrow();
  });
  it("covers all three strands, and never lists a formula as both learnt and given", () => {
    expect(new Set(FORMULA_SECTIONS.map((s) => s.strand))).toEqual(new Set(["Pure", "Mechanics", "Statistics"]));
    const learn = new Set(FORMULA_SECTIONS.flatMap((s) => s.learn.map((f) => f.tex)));
    for (const s of FORMULA_SECTIONS) for (const f of s.given) expect(learn.has(f.tex)).toBe(false);
  });
});

describe("A-level past papers", () => {
  it("has a page for every board in the syllabus", () => {
    expect(ALEVEL_PAPER_BOARDS.map((b) => b.board).sort()).toEqual([...ALEVEL_BOARDS].sort());
  });
  it("links only the boards' own sites, over https", () => {
    for (const p of ALEVEL_PAST_PAPERS)
      for (const url of [p.questionPaper, p.markScheme].filter(Boolean) as string[])
        expect(url).toMatch(/^https:\/\/(filestore\.aqa\.org\.uk|cdn\.sanity\.io\/files\/p28bar15|qualifications\.pearson\.com|www\.ocr\.org\.uk)\//);
  });
  it("lists each series once, newest first, papers in order", () => {
    const series = alevelPaperSeries("AQA", "A-level");
    expect(series.length).toBeGreaterThan(4);
    expect(series[0].year).toBeGreaterThanOrEqual(series[series.length - 1].year);
    for (const s of series) expect(s.papers.map((p) => p.paper)).toEqual([...s.papers.map((p) => p.paper)].sort());
    expect(new Set(series.map((s) => s.label)).size).toBe(series.length);
  });
});

it("writes no backslash-less spacing commands (a lone \; shows as a semicolon)", () => {
  for (const s of FORMULA_SECTIONS) for (const f of [...s.learn, ...s.given]) expect(f.tex).not.toMatch(/(^|[^\\a-z])[;,](?=\\)/);
});

/**
 * A-level and AS Maths past papers, as links to the exam boards' own copies.
 *
 * past-papers.generated.json is written by scripts/build-alevel-past-papers.mjs,
 * which checks every link answers with a PDF. Mathrix does not host the
 * papers: they are the boards' copyright, published on their own sites.
 */
import generated from "./past-papers.generated.json";
import type { ALevelBoard } from "@/lib/alevel/syllabus";

export type PaperLevel = "A-level" | "AS";
/** The summer series, or the autumn one (Edexcel's 2020 autumn series was sat in October). */
export type ALevelPaperMonth = "June" | "October" | "November";

export interface ALevelPastPaper {
  board: ALevelBoard;
  level: PaperLevel;
  year: number;
  month: ALevelPaperMonth;
  /** The board's own paper number: Edexcel's applied papers are 31 and 32 (AS: 21 and 22). */
  paper: number;
  name: string;
  questionPaper: string;
  markScheme: string | null;
}

export interface ALevelPaperBoard {
  board: ALevelBoard;
  slug: string;
  /** The qualification codes, A-level then AS. */
  codes: { "A-level": string; AS: string };
  indexUrl: string;
  indexLabel: string;
  /** Said when papers are linked through the board's page rather than one by one. */
  note?: string;
}

export const ALEVEL_PAPER_BOARDS: ALevelPaperBoard[] = [
  {
    board: "AQA",
    slug: "aqa",
    codes: { "A-level": "7357", AS: "7356" },
    indexUrl: "https://www.aqa.org.uk/subjects/mathematics/a-level/mathematics-7357/assessment-resources",
    indexLabel: "All AQA papers on aqa.org.uk",
  },
  {
    board: "Edexcel",
    slug: "edexcel",
    codes: { "A-level": "9MA0", AS: "8MA0" },
    indexUrl:
      "https://qualifications.pearson.com/en/qualifications/edexcel-a-levels/mathematics-2017.coursematerials.html#%2FfilterQuery=category:Pearson-UK:Category%2FExam-materials",
    indexLabel: "All Edexcel papers on pearson.com",
  },
  {
    board: "OCR A",
    slug: "ocr-a",
    codes: { "A-level": "H240", AS: "H230" },
    indexUrl: "https://www.ocr.org.uk/qualifications/as-and-a-level/mathematics-a-h230-h240-from-2017/assessment/",
    indexLabel: "All OCR A papers on ocr.org.uk",
  },
  {
    board: "OCR B (MEI)",
    slug: "ocr-b-mei",
    codes: { "A-level": "H640", AS: "H630" },
    indexUrl: "https://www.ocr.org.uk/qualifications/as-and-a-level/mathematics-b-mei-h630-h640-from-2017/assessment/",
    indexLabel: "All OCR B (MEI) papers on ocr.org.uk",
  },
];

export const ALEVEL_PAST_PAPERS = generated.papers as ALevelPastPaper[];
/** The date the links were last checked, as YYYY-MM-DD. */
export const ALEVEL_PAPERS_CHECKED_ON: string = generated.checkedOn;

export interface ALevelPaperSeries {
  label: string;
  year: number;
  month: ALevelPaperMonth;
  papers: ALevelPastPaper[];
}

/** One board's papers at one level, grouped into series, newest first. */
export function alevelPaperSeries(board: ALevelBoard, level: PaperLevel, papers: ALevelPastPaper[] = ALEVEL_PAST_PAPERS): ALevelPaperSeries[] {
  const groups = new Map<string, ALevelPaperSeries>();
  for (const p of papers.filter((x) => x.board === board && x.level === level)) {
    const label = `${p.month} ${p.year}`;
    const group = groups.get(label) ?? { label, year: p.year, month: p.month, papers: [] };
    group.papers.push(p);
    groups.set(label, group);
  }
  return [...groups.values()]
    .map((g) => ({ ...g, papers: [...g.papers].sort((a, b) => a.paper - b.paper) }))
    // The autumn series comes after June in the same year.
    .sort((a, b) => b.year - a.year || (a.month === b.month ? 0 : a.month === "June" ? 1 : -1));
}

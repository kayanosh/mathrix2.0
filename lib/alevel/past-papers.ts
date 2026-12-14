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

export interface ALevelPastPaper {
  board: ALevelBoard;
  level: PaperLevel;
  year: number;
  month: "June" | "November";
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
    indexLabel: "Edexcel's papers on pearson.com",
    note: "Pearson lists its papers only on its own course-materials page, so they're linked from there rather than one by one. Choose Exam materials, then the series. Pearson keeps the newest series for teachers for a few months.",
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
  month: "June" | "November";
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
    .sort((a, b) => b.year - a.year || (a.month === b.month ? 0 : a.month === "November" ? -1 : 1));
}

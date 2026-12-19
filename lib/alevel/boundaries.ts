/**
 * Grade boundaries for A-level and AS Maths, June 2026, as the boards
 * published them, for estimating a grade from a mock or exam score.
 *
 * Each is the whole qualification's raw-mark boundary (A-level out of 300, or
 * 275 for OCR B), so an estimate from one paper or a topic exam uses the same
 * share of the marks: it is a guide, said as such wherever it is shown.
 *
 * Sources (read 2026-12-19):
 *   Edexcel 9MA0, 8MA0: https://qualifications.pearson.com/content/dam/pdf/Support/Grade-boundaries/A-level/grade-boundaries-june-2026-gce.pdf
 *   AQA 7357:           https://www.aqa.org.uk/files/paCVKfw5La60f7r6i5pOHf/63cb28a7468d750e12f2f8859cba85fbf62213d3.pdf
 *   OCR H240, H640, H230, H630: https://www.ocr.org.uk/Images/760861-as-and-a-level-grade-boundaries-june-2026.pdf
 * AQA's AS boundaries are published separately and aren't here: an AQA AS
 * estimate uses the other boards' average.
 */
import type { ALevelBoard } from "@/lib/alevel/syllabus";

export type Level = "A-level" | "AS";
export const SERIES = "June 2026";

interface Boundary {
  max: number;
  /** Lowest raw mark for each grade, best grade first. */
  grades: Array<[string, number]>;
}

export const BOUNDARIES: Record<Level, Partial<Record<ALevelBoard, Boundary>>> = {
  "A-level": {
    Edexcel: { max: 300, grades: [["A*", 254], ["A", 210], ["B", 173], ["C", 136], ["D", 100], ["E", 64]] },
    AQA: { max: 300, grades: [["A*", 260], ["A", 219], ["B", 182], ["C", 145], ["D", 108], ["E", 72]] },
    "OCR A": { max: 300, grades: [["A*", 250], ["A", 208], ["B", 172], ["C", 136], ["D", 100], ["E", 65]] },
    "OCR B (MEI)": { max: 275, grades: [["A*", 223], ["A", 187], ["B", 155], ["C", 123], ["D", 92], ["E", 61]] },
  },
  AS: {
    Edexcel: { max: 160, grades: [["A", 113], ["B", 99], ["C", 85], ["D", 71], ["E", 58]] },
    "OCR A": { max: 150, grades: [["A", 109], ["B", 96], ["C", 83], ["D", 71], ["E", 59]] },
    "OCR B (MEI)": { max: 140, grades: [["A", 110], ["B", 99], ["C", 88], ["D", 77], ["E", 66]] },
  },
};

/** Each grade's boundary as a share of the marks, for a board or averaged over the boards there are. */
export function boundaryShares(level: Level, board?: ALevelBoard | null): Array<[string, number]> {
  const one = board ? BOUNDARIES[level][board] : undefined;
  const chosen = one ? [one] : (Object.values(BOUNDARIES[level]) as Boundary[]);
  const names = chosen[0].grades.map(([g]) => g);
  return names.map((g) => {
    const shares = chosen.map((b) => (b.grades.find(([name]) => name === g)?.[1] ?? 0) / b.max);
    return [g, shares.reduce((a, b) => a + b, 0) / shares.length] as [string, number];
  });
}

export interface GradeEstimate {
  /** The grade, or "U" below E. */
  grade: string;
  /** Marks short of the next grade up, when there is one. */
  toNext: { grade: string; marks: number } | null;
  /** Whose boundaries: "Edexcel, June 2026" or "the boards' average, June 2026". */
  from: string;
}

/** The grade a score would get on the boundaries' share of the marks. */
export function estimateGrade(score: number, total: number, level: Level = "A-level", board?: ALevelBoard | null): GradeEstimate {
  const shares = boundaryShares(level, board);
  const share = total > 0 ? score / total : 0;
  const index = shares.findIndex(([, s]) => share >= s - 1e-9);
  const grade = index === -1 ? "U" : shares[index][0];
  const nextIndex = index === -1 ? shares.length - 1 : index - 1;
  const toNext = nextIndex >= 0 ? { grade: shares[nextIndex][0], marks: Math.max(1, Math.ceil(shares[nextIndex][1] * total - score)) } : null;
  const named = board && BOUNDARIES[level][board] ? board : "the boards' average";
  return { grade, toNext, from: `${named}, ${SERIES}` };
}

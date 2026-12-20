/**
 * When the A-level Maths exams are, for the hub's countdown.
 *
 * June 2027, from the boards' final timetables (all four boards sit the three
 * A-level Maths papers on the same afternoons):
 *   Pearson Edexcel 9MA0 – https://qualifications.pearson.com/content/dam/pdf/Support/Examination-timetables/gce-summer-2027-final.xlsx
 *   OCR H240 and H640    – https://www.ocr.org.uk/Images/758613-june-2027-final-exam-timetable-as-a-level-core-maths-and-fsmq.xlsx
 *   AQA 7357             – https://www.aqa.org.uk/subjects/mathematics/a-level/mathematics-7357/key-dates
 * Read 20 December 2026. Update for each new series.
 */
export const EXAM_SERIES = "June 2027";

export interface ExamPaperDate {
  paper: 1 | 2 | 3;
  /** The day, YYYY-MM-DD (UK). */
  date: string;
  session: "am" | "pm";
}

export const ALEVEL_EXAM_DATES: ExamPaperDate[] = [
  { paper: 1, date: "2027-05-26", session: "pm" },
  { paper: 2, date: "2027-06-09", session: "pm" },
  { paper: 3, date: "2027-06-16", session: "pm" },
];

/** Whole days from `now` (UK calendar day) to a YYYY-MM-DD day: 0 on the day, negative after. */
export function daysUntil(date: string, now: Date): number {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(now); // YYYY-MM-DD
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}

/** The next paper still to come (today counts), or null once the series is over. */
export function nextExam(now: Date): (ExamPaperDate & { days: number }) | null {
  for (const p of ALEVEL_EXAM_DATES) {
    const days = daysUntil(p.date, now);
    if (days >= 0) return { ...p, days };
  }
  return null;
}

/** "Wednesday 26 May". */
export function examDay(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/London" });
}

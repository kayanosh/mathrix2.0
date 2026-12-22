/**
 * When the A-level Maths exams are, for the hub's countdown.
 *
 * June 2027, from the boards' final timetables (all four boards sit the three
 * A-level Maths papers on the same afternoons):
 *   Pearson Edexcel 9MA0 – https://qualifications.pearson.com/content/dam/pdf/Support/Examination-timetables/gce-summer-2027-final.xlsx
 *   OCR H240 and H640    – https://www.ocr.org.uk/Images/758613-june-2027-final-exam-timetable-as-a-level-core-maths-and-fsmq.xlsx
 *   AQA 7357             – https://www.aqa.org.uk/subjects/mathematics/a-level/mathematics-7357/key-dates
 * The AS papers (Pearson 8MA0, OCR H230 and H630, AQA 7356) are from the same
 * timetables and https://www.aqa.org.uk/subjects/mathematics/as-level/mathematics-7356/key-dates
 * Read 20 and 22 December 2026. Update for each new series.
 */
export const EXAM_SERIES = "June 2027";

export interface ExamPaperDate {
  paper: 1 | 2 | 3;
  /** AS papers are sat at the end of Year 12, by students their school enters. */
  level?: "AS";
  /** The day, YYYY-MM-DD (UK). */
  date: string;
  session: "am" | "pm";
}

export const ALEVEL_EXAM_DATES: ExamPaperDate[] = [
  { paper: 1, date: "2027-05-26", session: "pm" },
  { paper: 2, date: "2027-06-09", session: "pm" },
  { paper: 3, date: "2027-06-16", session: "pm" },
];

export const AS_EXAM_DATES: ExamPaperDate[] = [
  { paper: 1, date: "2027-05-13", session: "pm", level: "AS" },
  { paper: 2, date: "2027-05-21", session: "pm", level: "AS" },
];

/** The papers a year's students are working towards: AS at the end of Year 12, the A level at the end of Year 13. */
export function examDatesFor(year: 12 | 13): ExamPaperDate[] {
  return year === 12 ? AS_EXAM_DATES : ALEVEL_EXAM_DATES;
}

/** Whole days from `now` (UK calendar day) to a YYYY-MM-DD day: 0 on the day, negative after. */
export function daysUntil(date: string, now: Date): number {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(now); // YYYY-MM-DD
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}

/** The next paper still to come (today counts), or null once the series is over. */
export function nextExam(now: Date, dates: ExamPaperDate[] = ALEVEL_EXAM_DATES): (ExamPaperDate & { days: number }) | null {
  for (const p of dates) {
    const days = daysUntil(p.date, now);
    if (days >= 0) return { ...p, days };
  }
  return null;
}

/** "Wednesday 26 May". */
export function examDay(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/London" });
}

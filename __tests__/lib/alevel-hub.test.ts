import { ALEVEL_EXAM_DATES, AS_EXAM_DATES, daysUntil, examDatesFor, examDay, nextExam } from "@/lib/alevel/exam-dates";
import { yearOfPaper } from "@/lib/alevel/my-year";
import { alevelTopicById } from "@/lib/alevel/syllabus";
import { isBoardSlug } from "@/lib/alevel/my-board";

describe("the A-level exam countdown", () => {
  it("has the three papers in order, all on Wednesdays", () => {
    expect(ALEVEL_EXAM_DATES.map((p) => p.paper)).toEqual([1, 2, 3]);
    const days = ALEVEL_EXAM_DATES.map((p) => p.date);
    expect([...days].sort()).toEqual(days);
    for (const p of ALEVEL_EXAM_DATES) expect(examDay(p.date)).toMatch(/^Wednesday/);
  });
  it("counts whole UK days to the next paper", () => {
    expect(daysUntil("2027-05-26", new Date("2026-12-20T09:00:00Z"))).toBe(157);
    // Late in the UK evening in summer is already the next day there.
    expect(daysUntil("2027-05-26", new Date("2027-05-25T23:30:00Z"))).toBe(0);
    expect(nextExam(new Date("2027-05-26T15:00:00Z"))).toMatchObject({ paper: 1, days: 0 });
    expect(nextExam(new Date("2027-05-27T09:00:00Z"))).toMatchObject({ paper: 2, days: 13 });
    expect(nextExam(new Date("2027-06-17T09:00:00Z"))).toBeNull();
  });
});

describe("the student's board", () => {
  it("knows the board slugs", () => {
    expect(["aqa", "edexcel", "ocr-a", "ocr-b-mei"].every(isBoardSlug)).toBe(true);
    expect(isBoardSlug("ocr")).toBe(false);
    expect(isBoardSlug("toString")).toBe(false);
  });
});

describe("Year 12 and Year 13 apart", () => {
  it("counts Year 12 down to the AS papers and Year 13 to the A level", () => {
    expect(examDatesFor(12)).toBe(AS_EXAM_DATES);
    expect(examDatesFor(13)).toBe(ALEVEL_EXAM_DATES);
    for (const p of AS_EXAM_DATES) expect(p.level).toBe("AS");
    expect(AS_EXAM_DATES.map((p) => examDay(p.date))).toEqual(["Thursday 13 May", "Friday 21 May"]);
    expect(nextExam(new Date("2027-05-14T09:00:00Z"), AS_EXAM_DATES)).toMatchObject({ paper: 2, days: 7 });
  });
  it("puts each finished paper in its year", () => {
    const year = (id: string) => alevelTopicById(id)?.year ?? null;
    expect(yearOfPaper("/a-level/exam/differentiation-y12/online", year)).toBe(12);
    expect(yearOfPaper("/a-level/exam/moments", year)).toBe(13);
    expect(yearOfPaper("/a-level/mock/year-12/pure?v=1", year)).toBe(12);
    expect(yearOfPaper("/a-level/mock/aqa/1?v=2", year)).toBe(13);
    expect(yearOfPaper("/a-level/elsewhere", year)).toBeNull();
  });
});

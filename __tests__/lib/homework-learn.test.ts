/**
 * @jest-environment node
 *
 * Homework that is a skill to learn: done when the star is earned.
 * Also the class's weak skills, and the marks as a spreadsheet file.
 */
import { asLearn, classGaps, learnCells, learnResults, learnRow, starCounts, toCsv, type LearnHomework, type Stars } from "@/lib/homework/learn";
import { classOverview, pupilReport, type Attempt, type Homework, type Pupil } from "@/lib/homework/summary";

const pupils: Pupil[] = [
  { id: "p1", name: "Amara K" },
  { id: "p2", name: "Ben T" },
  { id: "p3", name: "Chloe W" },
];

const learn: LearnHomework = {
  id: "L1",
  title: "Learn: fractions",
  topicName: "Fractions",
  dueDate: "2026-12-11",
  createdAt: "2026-12-01T09:00:00Z",
  pupilIds: null,
  skills: ["Equivalent fractions", "Add and subtract fractions"],
};

const stars: Stars = {
  // Both, in time.
  p1: { "Fractions — Equivalent fractions": "2026-12-03T16:00:00Z", "Fractions — Add and subtract fractions": "2026-12-09T16:00:00Z" },
  // One of the two, and a star on something else.
  p2: { "Fractions — Equivalent fractions": "2026-12-05T16:00:00Z", "Place Value — Rounding": "2026-11-01T10:00:00Z" },
};

describe("a skill set to learn", () => {
  it("is done when every skill has its star", () => {
    const row = learnRow(learn, pupils[0], stars);
    expect(row).toMatchObject({ status: "done", starred: 2, total: 2, doneAt: "2026-12-09T16:00:00Z" });
  });

  it("is not done on some of the stars, and says how many", () => {
    const row = learnRow(learn, pupils[1], stars);
    expect(row).toMatchObject({ status: "not_started", starred: 1, total: 2, doneAt: null });
    expect(row.skills).toEqual([
      { skill: "Equivalent fractions", starredAt: "2026-12-05T16:00:00Z" },
      { skill: "Add and subtract fractions", starredAt: null },
    ]);
  });

  it("is not done with no stars, or with stars on other skills only", () => {
    expect(learnRow(learn, pupils[2], stars)).toMatchObject({ status: "not_started", starred: 0 });
    expect(learnRow({ ...learn, skills: ["Fraction of an amount"] }, pupils[1], stars).starred).toBe(0);
  });

  it("is late when the last star came after the due day", () => {
    const late: Stars = { p1: { ...stars.p1, "Fractions — Add and subtract fractions": "2026-12-12T08:00:00Z" } };
    expect(learnRow(learn, pupils[0], late).status).toBe("done_late");
    // On the day itself is in time.
    const onTheDay: Stars = { p1: { ...stars.p1, "Fractions — Add and subtract fractions": "2026-12-11T20:00:00" } };
    expect(learnRow(learn, pupils[0], onTheDay).status).toBe("done");
  });

  it("counts a star earned before it was set: the pupil can already do it", () => {
    const early: Stars = { p3: { "Fractions — Equivalent fractions": "2026-10-01T10:00:00Z", "Fractions — Add and subtract fractions": "2026-10-02T10:00:00Z" } };
    expect(learnRow(learn, pupils[2], early).status).toBe("done");
  });

  it("is never done when it names no skills", () => {
    expect(learnRow({ ...learn, skills: [] }, pupils[0], stars).status).toBe("not_started");
  });

  it("is totalled for the class, and only for the pupils it was set for", () => {
    expect(learnResults(learn, pupils, stars)).toMatchObject({ setFor: 3, done: 1, started: 1 });
    const forTwo = learnResults({ ...learn, pupilIds: ["p2", "p3"] }, pupils, stars);
    expect(forTwo.rows.map((r) => r.pupil.id)).toEqual(["p2", "p3"]);
    expect(forTwo).toMatchObject({ setFor: 2, done: 0, started: 1 });
  });

  it("counts every star a pupil has", () => {
    expect(starCounts(pupils, stars)).toEqual({ p1: 2, p2: 2, p3: 0 });
  });
});

const q = (id: string, skill: string) => ({ id, question: `Question ${id}`, answer: "1", skill });
const marked: Homework = {
  id: "H1",
  title: "Rounding",
  topicName: "Place value",
  dueDate: "2026-11-20",
  createdAt: "2026-11-13T09:00:00Z",
  pupilIds: null,
  questions: [q("a", "Rounding"), q("b", "Rounding"), q("c", "Place value"), q("d", "Place value")],
};
const attempt = (pupilId: string, marks: boolean[]): Attempt => ({
  id: `H1-${pupilId}`,
  homeworkId: "H1",
  pupilId,
  attemptNo: 1,
  answers: marked.questions.map((question, i) => ({ id: question.id, response: marks[i] ? "1" : "2", correct: marks[i] })),
  score: marks.filter(Boolean).length,
  total: 4,
  submittedAt: "2026-11-18T16:00:00Z",
});
const attempts = [attempt("p1", [false, true, true, true]), attempt("p2", [false, false, true, true]), attempt("p3", [true, false, true, false])];

describe("the class grid with both kinds of homework", () => {
  const learnAsHomework: Homework = { ...learn, questions: [], kind: "learn" };
  const all = [learnAsHomework, marked];
  const grid = classOverview(all, pupils, attempts, learnCells(all, pupils, stars));

  it("shows a score for marked homework and stars for learn homework", () => {
    const amara = grid.find((r) => r.pupil.id === "p1")!;
    expect(amara.cells).toEqual([
      { homeworkId: "L1", status: "done", percent: null, stars: "2/2" },
      { homeworkId: "H1", status: "done", percent: 75 },
    ]);
    expect(grid.find((r) => r.pupil.id === "p2")!.cells[0]).toEqual({ homeworkId: "L1", status: "not_started", percent: null, stars: "1/2" });
  });

  it("averages marked homework only, and counts unfinished learn homework as missing", () => {
    expect(grid.find((r) => r.pupil.id === "p1")).toMatchObject({ average: 75, missing: 0 });
    expect(grid.find((r) => r.pupil.id === "p2")).toMatchObject({ average: 50, missing: 1 });
  });

  it("leaves a blank where learn homework was not set for a pupil", () => {
    const forOne = [{ ...learnAsHomework, pupilIds: ["p1"] }];
    const g = classOverview(forOne, pupils, [], learnCells(forOne, pupils, stars));
    expect(g.find((r) => r.pupil.id === "p2")!.cells[0]).toEqual({ homeworkId: "L1", status: null, percent: null });
  });

  it("keeps learn homework out of a pupil's marked report, where it has no score", () => {
    const report = pupilReport(pupils[0], all, attempts);
    expect(report.homework.map((h) => h.id)).toEqual(["H1"]);
    expect(asLearn(learnAsHomework).skills).toEqual(learn.skills);
  });
});

describe("what the class finds hard", () => {
  it("names the skill most of the class got wrong, with how many pupils", () => {
    // Rounding: 6 answers, 4 wrong, all three pupils. Place value: 6 answers, 1 wrong.
    expect(classGaps([marked], pupils, attempts)).toEqual([{ skill: "Rounding", wrong: 4, asked: 6, pupils: 3 }]);
  });

  it("says nothing on too few answers, and ignores homework nobody has done", () => {
    expect(classGaps([marked], pupils, [attempts[0]])).toEqual([]);
    expect(classGaps([marked], pupils, [])).toEqual([]);
    expect(classGaps([{ ...learn, questions: [], kind: "learn" }], pupils, attempts)).toEqual([]);
  });
});

describe("the marks as a spreadsheet file", () => {
  it("has a line for each row and quotes what needs quoting", () => {
    expect(toCsv([["Pupil", "Rounding", "Average"], ["Amara K", 75, 75], ["O'Neil, Sam", null, ""]])).toBe('Pupil,Rounding,Average\r\nAmara K,75,75\r\n"O\'Neil, Sam",,\r\n');
  });

  it("doubles a quote inside a value", () => {
    expect(toCsv([['The "Falcons"']])).toBe('"The ""Falcons"""\r\n');
  });

  it("does not let a name be run as a formula", () => {
    expect(toCsv([["=SUM(A1:A9)"], ["+44 20"], ["-5"], ["@home"]])).toBe("'=SUM(A1:A9)\r\n'+44 20\r\n'-5\r\n'@home\r\n");
  });
});

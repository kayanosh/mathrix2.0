import { classOverview, homeworkResults, pupilHomeworkList, pupilReport, type Attempt, type Homework } from "@/lib/homework/summary";

const pupils = [
  { id: "p1", name: "Amara K" },
  { id: "p2", name: "Ben T" },
  { id: "p3", name: "Chloe W" },
];

const rounding: Homework = {
  id: "h1",
  title: "Rounding",
  topicName: "Place Value",
  dueDate: "2026-12-04",
  createdAt: "2026-12-01T09:00:00Z",
  pupilIds: null,
  questions: [
    { id: "q1", question: "Round 4,681 to the nearest hundred.", answer: "4,700", skill: "Rounding" },
    { id: "q2", question: "Round 4,681 to the nearest thousand.", answer: "5,000", skill: "Rounding" },
    { id: "q3", question: "What is the value of the 6 in 4,681?", answer: "600", skill: "Place value of each digit" },
  ],
};
const forTwo: Homework = { ...rounding, id: "h2", title: "Extra practice", pupilIds: ["p1", "p2"], createdAt: "2026-12-02T09:00:00Z", dueDate: null };

const attempt = (id: string, homeworkId: string, pupilId: string, attemptNo: number, marks: boolean[], submittedAt: string): Attempt => ({
  id,
  homeworkId,
  pupilId,
  attemptNo,
  answers: marks.map((correct, i) => ({ id: `q${i + 1}`, response: correct ? "right" : "wrong", correct })),
  score: marks.filter(Boolean).length,
  total: marks.length,
  submittedAt,
});

const attempts = [
  attempt("a1", "h1", "p1", 1, [true, false, false], "2026-12-03T16:00:00Z"),
  attempt("a2", "h1", "p1", 2, [true, true, true], "2026-12-03T16:10:00Z"),
  attempt("a3", "h1", "p2", 1, [true, false, true], "2026-12-06T08:00:00Z"),
  attempt("a4", "h2", "p1", 1, [false, false, true], "2026-12-03T17:00:00Z"),
];

describe("the results of one piece of homework", () => {
  const results = homeworkResults(rounding, pupils, attempts);

  it("scores the first go, and shows the best beside it", () => {
    // After a go the pupil is shown the answers, so a second go says less.
    const amara = results.rows[0];
    expect(amara.pupil.name).toBe("Amara K");
    expect(amara.first).toEqual({ score: 1, total: 3, percent: 33 });
    expect(amara.best).toEqual({ score: 3, total: 3, percent: 100 });
    expect(amara.attempts).toBe(2);
    expect(amara.marks).toEqual([true, false, false]);
    expect(amara.firstAttemptId).toBe("a1");
  });

  it("says who has not started and who was late", () => {
    expect(results.rows.map((r) => r.status)).toEqual(["done", "done_late", "not_started"]);
    expect(results.rows[2].marks).toEqual([null, null, null]);
    expect(results.setFor).toBe(3);
    expect(results.handedIn).toBe(2);
  });

  it("averages only those who handed in", () => {
    // 33% and 67%.
    expect(results.average).toBe(50);
    expect(homeworkResults(rounding, pupils, []).average).toBeNull();
  });

  it("picks out the questions most got wrong", () => {
    expect(results.questions.map((x) => `${x.right}/${x.answered}`)).toEqual(["2/2", "0/2", "1/2"]);
    expect(results.hardest.map((x) => x.id)).toEqual(["q2"]);
  });

  it("does not call a question hard on one pupil's answer", () => {
    const onlyAmara = attempts.filter((a) => a.pupilId === "p1");
    expect(homeworkResults(rounding, pupils, onlyAmara).hardest).toEqual([]);
  });

  it("lists only the pupils it was set for", () => {
    expect(homeworkResults(forTwo, pupils, attempts).rows.map((r) => r.pupil.id)).toEqual(["p1", "p2"]);
  });
});

describe("the class at a glance", () => {
  const overview = classOverview([rounding, forTwo], pupils, attempts);

  it("has a row for each pupil and a cell for each homework", () => {
    expect(overview.map((r) => r.pupil.name)).toEqual(["Amara K", "Ben T", "Chloe W"]);
    expect(overview[0].cells).toEqual([
      { homeworkId: "h1", status: "done", percent: 33 },
      { homeworkId: "h2", status: "done", percent: 33 },
    ]);
  });

  it("does not count homework that was not set for a pupil as missing", () => {
    const chloe = overview[2];
    expect(chloe.cells[1]).toEqual({ homeworkId: "h2", status: null, percent: null });
    expect(chloe.missing).toBe(1);
    expect(chloe.average).toBeNull();
    expect(overview[1].missing).toBe(1);
    expect(overview[1].average).toBe(67);
  });
});

describe("one pupil's report", () => {
  const report = pupilReport(pupils[0], [rounding, forTwo], attempts);

  it("lists their homework, newest first, with what they got wrong", () => {
    expect(report.homework.map((h) => h.title)).toEqual(["Extra practice", "Rounding"]);
    expect(report.homework[1].wrong.map((w) => w.question)).toEqual([
      "Round 4,681 to the nearest thousand.",
      "What is the value of the 6 in 4,681?",
    ]);
    expect(report.homework[1].wrong[0]).toMatchObject({ answer: "5,000", response: "wrong" });
    expect(report.average).toBe(33);
    expect(report.missing).toBe(0);
  });

  it("names the skills they get wrong more often than right", () => {
    // Rounding: wrong 3 of 4. The digit's value: wrong 1 of 2.
    expect(report.gaps).toEqual([
      { skill: "Rounding", wrong: 3, asked: 4 },
      { skill: "Place value of each digit", wrong: 1, asked: 2 },
    ]);
  });

  it("leaves out homework that was not set for them", () => {
    expect(pupilReport(pupils[2], [rounding, forTwo], attempts).homework.map((h) => h.title)).toEqual(["Rounding"]);
  });
});

describe("a pupil's own list", () => {
  it("puts what is still to do first, and shows the best score for what is done", () => {
    const list = pupilHomeworkList(
      "p2",
      [rounding, forTwo].map(({ questions, ...hw }) => ({ ...hw, questionCount: questions.length })),
      attempts,
    );
    expect(list.map((h) => [h.title, h.done])).toEqual([["Extra practice", false], ["Rounding", true]]);
    expect(list[1].best).toEqual({ score: 2, total: 3 });
    expect(pupilHomeworkList("p3", [{ ...forTwo, questionCount: 3 }], attempts)).toEqual([]);
  });
});

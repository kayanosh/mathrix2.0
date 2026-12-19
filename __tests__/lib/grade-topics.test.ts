import { GRADES, GRADE_TOPICS, PRACTICE_SETS, gradeLabel, gradeTier, gradeTopicById, topicsInGrade } from "@/lib/grade-topics";
import { buildGradeSheetPrompt, gradeSheetKey, assembleGradeSheet } from "@/lib/grade-sheets";
import { recordAnswer, setScore, topicScore } from "@/lib/grade-progress";
import type { SheetQuestion } from "@/lib/topic-sheets";

describe("topics by grade", () => {
  it("has topics at every grade, each with a unique id", () => {
    for (const g of GRADES) expect(topicsInGrade(g).length).toBeGreaterThanOrEqual(8);
    const ids = GRADE_TOPICS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("names the grades and the papers they are on", () => {
    expect(gradeLabel(3)).toBe("Grade 3");
    expect(gradeLabel(8)).toBe("Grade 8–9");
    expect([gradeTier(1), gradeTier(4), gradeTier(7)]).toEqual(["foundation", "both", "higher"]);
  });

  it("finds a topic only by an id on the list", () => {
    expect(gradeTopicById("pythagoras-theorem")?.grade).toBe(4);
    expect(gradeTopicById("anything else")).toBeNull();
  });

  it("splits a sheet's ten questions into three sets that cover every difficulty", () => {
    const covered = PRACTICE_SETS.flatMap((s) => s.difficulties).sort();
    expect(covered).toEqual(["easy", "exam", "hard", "medium"]);
  });

  it("asks for questions at the topic's grade, with pictures only where the topic has them", () => {
    const prompt = buildGradeSheetPrompt(gradeTopicById("circle-theorems")!);
    expect(prompt).toContain("Circle theorems (Grade 6, Higher tier)");
    expect(prompt).toContain("at grade 6");
    // A shape topic describes its pictures for the site to draw.
    expect(prompt).toContain('"type": "labeled_shape"');
    expect(prompt).not.toContain("There are NO diagrams");
    expect(buildGradeSheetPrompt(gradeTopicById("the-quadratic-formula")!)).toContain("There are NO diagrams");
    expect(gradeSheetKey(gradeTopicById("the-quadratic-formula")!)).toBe("grade-sheet:v1:the-quadratic-formula");
  });

  it("tells the writer how to set a proof topic, and rewrites one topic's sheet alone", () => {
    const proof = buildGradeSheetPrompt(gradeTopicById("algebraic-proof")!);
    expect(proof).toContain("HOW TO WRITE THIS TOPIC");
    expect(proof).toContain("$3(n+1)$");
    expect(buildGradeSheetPrompt(gradeTopicById("the-quadratic-formula")!)).not.toContain("HOW TO WRITE THIS TOPIC");
    // Harder probability was written again twice (too easy, then all "find n"): its key moves on, the rest stay.
    expect(gradeSheetKey(gradeTopicById("harder-probability")!)).toBe("grade-sheet:v1:harder-probability:r3");
    expect(gradeSheetKey(gradeTopicById("the-quadratic-formula")!)).toBe("grade-sheet:v1:the-quadratic-formula");
  });

  it("keeps only the questions the check passed, easiest first", () => {
    const q = (id: number, difficulty: SheetQuestion["difficulty"]): SheetQuestion => ({
      id, question: `Q${id}`, marks: 2, difficulty, answer: "1", method: [], markScheme: [],
    });
    const sheet = assembleGradeSheet(gradeTopicById("surds")!, [q(1, "hard"), q(2, "easy"), q(3, "medium")], new Set([1, 2]));
    expect(sheet.questions.map((x) => [x.id, x.difficulty])).toEqual([[1, "easy"], [2, "hard"]]);
    expect(sheet.removed).toBe(1);
    expect(sheet.checked).toBe(true);
  });
});

describe("progress on a topic", () => {
  it("counts a question right once, and the topic as the average of its sets", () => {
    let p = recordAnswer({}, "surds", "warm-up", 1, false, 3);
    p = recordAnswer(p, "surds", "warm-up", 1, true, 3);
    p = recordAnswer(p, "surds", "warm-up", 1, false, 3);
    p = recordAnswer(p, "surds", "warm-up", 2, true, 3);
    expect(p.surds!["warm-up"]).toEqual({ total: 3, tried: [1, 2], right: [1, 2] });
    expect(setScore(p.surds!["warm-up"])).toBeCloseTo(2 / 3);
    expect(topicScore(p, "surds", ["warm-up", "practice", "exam"])).toBeCloseTo(2 / 9);
    expect(topicScore(p, "bounds", ["warm-up"])).toBe(0);
  });
});

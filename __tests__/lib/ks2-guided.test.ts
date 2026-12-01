/**
 * @jest-environment node
 *
 * Guided practice as a run of questions with hints, built from the lessons
 * already saved (one hint each) and from new ones (a ladder of hints).
 */
import { GUIDED_PRACTICE_RULES, GUIDED_TRIES, guidedItems, guidedSummary, hintsOf, judgeGuided, pictureFor, refersToPicture } from "@/lib/ks2-guided";
import { plain } from "@/lib/ks2-quiz-marking";

// As saved today: one hint, answers written as maths.
const saved = {
  guidedPractice: [
    { question: "Complete $\\frac{1}{2} = \\frac{\\square}{6}$.", hint: "Ask: $2 \\times \\square = 6$.", answer: "$\\frac{3}{6}$" },
    { question: "Complete $\\frac{2}{5} = \\frac{\\square}{10}$.", hint: "The denominator is multiplied by $2$.", answer: "$\\frac{4}{10}$" },
    { question: "Is $\\frac{2}{3} = \\frac{8}{12}$ true? Explain using multiplication.", hint: "What is $3$ multiplied by?", answer: "Yes, because both numbers are multiplied by $4$." },
  ],
  tryThis: { question: "Find an equivalent fraction to $\\frac{2}{5}$ with a denominator of $15$.", answer: "$\\frac{6}{15}$" },
};

describe("the questions of a guided session", () => {
  const items = guidedItems(saved);

  it("are the lesson's guided questions, then its 'now you try' with no hint", () => {
    expect(items.map((i) => `${i.from}:${i.index}`)).toEqual(["guided:0", "guided:1", "guided:2", "try:0"]);
    expect(items[0].hints).toEqual(["Ask: $2 \\times \\square = 6$."]);
    expect(items[3].hints).toEqual([]);
  });

  it("carry no answers, which stay on the server", () => {
    expect(JSON.stringify(items)).not.toMatch(/answer/);
    expect(JSON.stringify(items)).not.toContain("3}{6}");
  });

  it("are at most four with hints, and never the same question twice", () => {
    const many = { guidedPractice: Array.from({ length: 7 }, (_, i) => ({ question: `Question ${i % 5}`, hint: "h", answer: "1" })), tryThis: { question: "Question 0", answer: "1" } };
    const out = guidedItems(many);
    expect(out).toHaveLength(4);
    expect(new Set(out.map((i) => i.question)).size).toBe(4);
  });

  it("skip blanks and cope with a lesson that has neither", () => {
    expect(guidedItems({ guidedPractice: [{ question: "  " }, { question: "Real one", answer: "2" }] })).toHaveLength(1);
    expect(guidedItems({})).toEqual([]);
  });
});

describe("the hints for a question", () => {
  it("come smallest first from a ladder, with the single old hint as a fallback", () => {
    expect(hintsOf({ hints: ["What changes?", "The bottom is multiplied by 2, so multiply the top by 2."], hint: "What changes?" })).toEqual([
      "What changes?",
      "The bottom is multiplied by 2, so multiply the top by 2.",
    ]);
    expect(hintsOf({ hint: "Only one." })).toEqual(["Only one."]);
    expect(hintsOf({})).toEqual([]);
  });
});

describe("judging a try", () => {
  const item = saved.guidedPractice[0];

  it("reads an answer saved as maths, and marks what a pupil can type", () => {
    expect(plain("$\\frac{3}{6}$")).toBe("3/6");
    expect(plain("$2\\frac{3}{4}$")).toBe("2 3/4");
    expect(judgeGuided(item, "3/6", 1)).toEqual({ judged: true, correct: true, answer: "$\\frac{3}{6}$" });
  });

  it("does not give the answer away on a wrong first try", () => {
    expect(judgeGuided(item, "2/6", 1)).toEqual({ judged: true, correct: false });
  });

  it("gives the answer once the tries are used up", () => {
    expect(judgeGuided(item, "2/6", GUIDED_TRIES)).toEqual({ judged: true, correct: false, answer: "$\\frac{3}{6}$" });
  });

  it("hands an explanation to the pupil to check, with the answer to check against", () => {
    const verdict = judgeGuided(saved.guidedPractice[2], "yes", 1);
    expect(verdict.judged).toBe(false);
    expect(verdict.answer).toContain("multiplied by $4$");
  });

  it("marks the last question, whose answer is a fraction, by value", () => {
    expect(judgeGuided(saved.tryThis, "6/15", 1).correct).toBe(true);
    expect(judgeGuided(saved.tryThis, "6/10", 1).correct).toBe(false);
  });

  it("takes either word where two are offered", () => {
    const either = { question: "Which word joins the clause?", answer: "which/that" };
    expect(judgeGuided(either, "that", 1).correct).toBe(true);
    expect(judgeGuided(either, "who", 1).correct).toBe(false);
  });

  it("says it cannot judge a question that has no answer saved", () => {
    expect(judgeGuided({ question: "What is 2 + 2?" }, "4", 1)).toEqual({ judged: false, correct: false });
  });
});

describe("a question that needs the picture", () => {
  it("is one that points at a graph, table or shape", () => {
    expect(refersToPicture("How many pages did Maya read on Tuesday, using the line graph?")).toBe(true);
    expect(refersToPicture("What are the coordinates of point P?")).toBe(true);
    expect(refersToPicture("Use the table to find the total.")).toBe(true);
    expect(refersToPicture("Complete 1/2 = □/6.")).toBe(false);
  });
});

describe("the picture shown with a question", () => {
  const graph = { type: "chart" };
  const valuesTable = { type: "table" };
  const blocks = [graph, valuesTable];

  it("is the graph for a question about the graph, and not the table that answers it", () => {
    expect(pictureFor("Using the line graph, how many pages did Aisha read on Tuesday?", blocks)).toEqual([graph]);
  });

  it("is the table for a question about the table", () => {
    expect(pictureFor("Use the table to find the total.", blocks)).toEqual([valuesTable]);
  });

  it("is the first picture for a question that only says 'shown above'", () => {
    expect(pictureFor("What is the value shown above for Friday?", blocks)).toEqual([graph]);
  });

  it("is nothing for a question that stands on its own words, or when there is no picture", () => {
    expect(pictureFor("Complete 1/2 = □/6.", blocks)).toEqual([]);
    expect(pictureFor("Using the line graph, what happened on Friday?", [])).toEqual([]);
  });
});

describe("what a model is told when it writes guided questions", () => {
  it("asks for four questions with a ladder of two hints and one short answer", () => {
    expect(GUIDED_PRACTICE_RULES).toMatch(/exactly 4 "guidedPractice" questions/);
    expect(GUIDED_PRACTICE_RULES).toMatch(/"hints": two of them/);
    expect(GUIDED_PRACTICE_RULES).toMatch(/Neither states the answer/);
    expect(GUIDED_PRACTICE_RULES).toMatch(/one short answer/);
    expect(GUIDED_PRACTICE_RULES).toMatch(/Never ask the pupil to explain/);
  });
});

describe("the end of a session", () => {
  it("says a pupil who got most right first time is ready to practise alone", () => {
    const s = guidedSummary([
      { result: "first", hintsUsed: 1 },
      { result: "first", hintsUsed: 0 },
      { result: "later", hintsUsed: 1 },
      { result: "first", hintsUsed: 0 },
    ]);
    expect(s).toMatchObject({ total: 4, right: 4, firstTime: 3, hints: 2, ready: true });
  });

  it("sends a pupil who needed the answers back for another go", () => {
    const s = guidedSummary([
      { result: "shown", hintsUsed: 1 },
      { result: "later", hintsUsed: 1 },
      { result: "shown", hintsUsed: 1 },
      { result: "first", hintsUsed: 0 },
    ]);
    expect(s.ready).toBe(false);
    expect(s.right).toBe(2);
    expect(s.message).toMatch(/One more go/);
  });

  it("counts an answer the pupil checked themselves", () => {
    expect(guidedSummary([{ result: "self_right", hintsUsed: 0 }, { result: "self_wrong", hintsUsed: 0 }])).toMatchObject({ right: 1, firstTime: 1 });
  });
});

import {
  answerView,
  failureMessage,
  isStartingLine,
  numberSteps,
  pictureName,
  stepsToTeach,
  TEACHER_NAME,
} from "@/lib/answer-view";

describe("what a pupil sees when a reply arrives", () => {
  it("puts the answer first only for a solved question", () => {
    expect(answerView("solve").answerOnTop).toBe(true);
    // A hint, a lesson and a follow-up end with a line too, but it is not an answer.
    expect(answerView("hint").answerOnTop).toBe(false);
    expect(answerView("lesson").answerOnTop).toBe(false);
    expect(answerView("followup").answerOnTop).toBe(false);
    // An older saved chat does not say what kind each reply was.
    expect(answerView().answerOnTop).toBe(true);
  });

  it("names the teacher on the offer to be taught", () => {
    // The button read "Watch on Whiteboard", which did not say anyone would teach.
    expect(answerView("solve").watchTitle).toBe("Watch Mr Mathrix teach this");
    for (const kind of ["solve", "lesson", "followup"] as const) {
      expect(answerView(kind).watchTitle).toContain(TEACHER_NAME);
      expect(answerView(kind).offerWatch).toBe(true);
    }
    expect(answerView("solve").watchLine).toMatch(/whiteboard/);
    expect(answerView("solve").watchLine).toMatch(/out loud/);
  });

  it("makes the large offer for a solution and a lesson, and none for a hint", () => {
    expect(answerView("solve").teachCard).toBe(true);
    expect(answerView("lesson").teachCard).toBe(true);
    expect(answerView("followup").teachCard).toBe(false);
    // A two-line hint is not a lesson to sit and watch.
    expect(answerView("hint").offerWatch).toBe(false);
    expect(answerView("hint").offerPractice).toBe(false);
  });

  it("does not count the line that only writes down the question as a step", () => {
    const steps = [
      { latexBefore: "3x + 7 = 22", latexAfter: "3x + 7 = 22" },
      { latexBefore: "3x + 7 = 22", latexAfter: "3x = 22 - 7" },
      { latexBefore: "3x = 22 - 7", latexAfter: "3x = 15" },
      { latexBefore: "3x = 15", latexAfter: "x = 5" },
    ];
    expect(isStartingLine(steps[0], 0)).toBe(true);
    expect(isStartingLine(steps[1], 1)).toBe(false);
    // It used to read "Step 1 of 4" over the pupil's own question.
    expect(numberSteps(steps)).toEqual([
      { number: null, count: 3 },
      { number: 1, count: 3 },
      { number: 2, count: 3 },
      { number: 3, count: 3 },
    ]);
  });

  it("numbers from one when the working starts with a real step", () => {
    const steps = [
      { latexBefore: "2(x + 3)", latexAfter: "2x + 6" },
      { latexBefore: "2x + 6", latexAfter: "2x + 6 = 10" },
    ];
    expect(numberSteps(steps).map((s) => s.number)).toEqual([1, 2]);
    // Spacing is not a difference.
    expect(isStartingLine({ latexBefore: "x=5", latexAfter: "x = 5" }, 0)).toBe(true);
    // A single line is the working, not a starting line with nothing after it.
    expect(numberSteps([{ latexBefore: "x = 5", latexAfter: "x = 5" }])).toEqual([{ number: 1, count: 1 }]);
  });

  it("says how many steps the lesson has", () => {
    const block = (n: number) => ({
      type: "equation_steps" as const,
      steps: Array.from({ length: n }, (_, i) => ({
        stepNumber: i + 1,
        operationLabel: "Do it",
        explanation: "",
        latexBefore: `a${i}`,
        latexAfter: i === 0 ? "a0" : `a${i + 1}`,
        arrowDirection: "down" as const,
      })),
    });
    expect(stepsToTeach({ blocks: [block(5)] } as never)).toBe("4 steps");
    expect(stepsToTeach({ blocks: [block(2)] } as never)).toBe("1 step");
    expect(stepsToTeach({ blocks: [{ type: "text", content: "Words only." }] } as never)).toBeNull();
  });

  it("gives a picture a name a pupil would use", () => {
    // A triangle was captioned "labeled shape".
    expect(pictureName("labeled_shape")).toBe("Diagram");
    expect(pictureName("probability_tree")).toBe("Tree diagram");
    expect(pictureName("something_new")).toBe("Diagram");
  });

  it("does not show the server's own words when a question fails", () => {
    // Shown to a pupil: "Sorry, Failed to get response from tutor. Please try again."
    expect(failureMessage("Failed to get response from tutor")).toBe(
      "Sorry, I couldn't work that one out just now. Please ask it again.",
    );
    expect(failureMessage("Request failed (500)")).not.toMatch(/500|failed/i);
    expect(failureMessage("Image is too large. Please use a smaller photo.")).toMatch(/too large/);
  });
});

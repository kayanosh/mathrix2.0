import { spokenTermIndex, termMentions, type TermDetail } from "@/lib/spoken-terms";

/**
 * The lesson for "Solve 3/x + 5x = 10", as it was played. A pupil reported that
 * the pen pointed at the wrong x, and at an x from a different line.
 *
 * Terms are listed as they are read: a fraction's top before its bottom.
 */
const where = (above: string[], line: string[]) => ({
  labels: [...above, ...line],
  lines: [...above.map(() => ({ line: 0 })), ...line.map(() => ({ line: 1 }))] as TermDetail[],
});

/** The term the pen is on for the nth time `saying` is spoken. */
const penAt = (
  board: { labels: string[]; lines: TermDetail[] },
  narration: string,
  saying: string,
  nth = 0,
  under?: boolean[],
) => {
  const words = narration.split(/\s+/);
  let seen = -1;
  const word = words.findIndex((w) => w.replace(/[.,:!?]/g, "") === saying && ++seen === nth);
  const details = board.lines.map((d, i) => ({ ...d, under: under?.[i] }));
  return spokenTermIndex(board.labels, narration, word, details);
};

describe("a phrase of maths is pointed at where it is written", () => {
  // 3/x + 5x = 10 above; 3 + 5x² = 10x being written.
  const board = where(["3", "x", "5", "x", "10"], ["3", "5", "x", "10", "x"]);
  const narration =
    "Multiply every term by x to remove 3 over x. This clears the fraction. Multiplying by x undoes dividing by x in 3 over x. This is called inverse operations.";

  it("'3 over x' is the 3 and the x under it", () => {
    expect(penAt(board, narration, "3", 0)).toBe(0);
    // It went to index 3, the x of 5x.
    expect(penAt(board, narration, "x", 1)).toBe(1);
  });

  it("an x said on its own stays where the pen last touched x", () => {
    // "Multiplying by x", "dividing by x": the pen walked on to a different x
    // each time, ending on the new line.
    expect(penAt(board, narration, "x", 2)).toBe(1);
    expect(penAt(board, narration, "x", 3)).toBe(1);
  });

  it("the same phrase said again is the same place", () => {
    // The second "3 over x" went to the 3 and an x on the line being written.
    expect(penAt(board, narration, "3", 1)).toBe(0);
    expect(penAt(board, narration, "x", 4)).toBe(1);
  });
});

describe("a line read out is followed along that line", () => {
  // 3 + 5x² = 10x above; 5x² − 10x + 3 = 0 being written.
  const board = where(["3", "5", "x", "10", "x"], ["5", "x", "10", "x", "3", "0"]);
  const narration = "Move all terms to one side to set equation to zero: 5 x squared minus 10 x plus 3, equals 0.";

  it("goes along the new line, in order", () => {
    // It read "5 x … 10 x … 3" along the line above, where they also appear.
    const terms = termMentions(board.labels, narration, board.lines).map((m) => m.term);
    expect(terms).toEqual([5, 6, 7, 8, 9, 10]);
  });

  it("keeps to one line when the line is read twice", () => {
    // x = (10 ± √40)/10 above; x = (10 ± 2√10)/10 being written.
    const twice = where(["x", "10", "40", "10"], ["x", "10", "2", "10", "10"]);
    const said =
      "The solutions are x equals 10 plus the square root of 40, all over 10 and x equals 10 minus the square root of 40, all over 10.";
    const terms = termMentions(twice.labels, said, twice.lines).map((m) => m.term);
    // The second reading jumped to the line below for x and 10, and back up for 40.
    expect(terms).toEqual([0, 1, 2, 3, 0, 1, 2, 3]);
  });

  it("moves on when the phrase is written again just as fully", () => {
    // 5x − 3 = 2x + 9 above; 5x − 2x − 3 = 9 being written.
    const again = where(["5", "x", "3", "2", "x", "9"], ["5", "x", "2", "x", "3", "9"]);
    const said = "Move 2 x to the left. Subtracting 2 x brings all x terms to one side.";
    expect(termMentions(again.labels, said, again.lines).slice(0, 4).map((m) => m.term)).toEqual([3, 4, 8, 9]);
  });

  it("does not join terms from two lines into one phrase", () => {
    // The 7 that ends the line above and the x that starts the new one are not
    // "7 x". The 7x is further along the new line.
    const two = where(["3", "7"], ["x", "7", "x"]);
    expect(termMentions(two.labels, "Now 7 x appears.", two.lines).map((m) => m.term)).toEqual([3, 4]);
    // Told nothing about lines, they look next to each other.
    expect(termMentions(two.labels, "Now 7 x appears.").map((m) => m.term)).toEqual([1, 2]);
  });
});

describe("the quadratic formula", () => {
  // 5x² − 10x + 3 = 0 above; x = (10 ± √((−10)² − 4×5×3)) / (2×5) being written.
  const board = where(["5", "x", "10", "x", "3", "0"], ["x", "10", "10", "4", "5", "3", "2", "5"]);

  it("the formula said in letters is pointed at where the numbers went in", () => {
    const narration =
      "We'll use the quadratic formula to solve: x equals minus b plus or minus the square root of b squared minus 4 a c, all over 2 a.";
    // "x equals" went to an x on the line above.
    expect(penAt(board, narration, "x")).toBe(6);
    expect(penAt(board, narration, "4")).toBe(9);
    expect(penAt(board, narration, "2")).toBe(12);
  });

  it("the general quadratic is the quadratic above", () => {
    const narration = "The quadratic formula finds x by solving a x squared plus b x plus c, equals 0.";
    expect(penAt(board, narration, "x", 1)).toBe(1);
    expect(penAt(board, narration, "x", 2)).toBe(3);
    expect(penAt(board, narration, "0")).toBe(5);
  });

  it("the sum under the root is read where it is written, and its answer below", () => {
    // The formula line above; x = (10 ± √40)/10 being written.
    const next = where(["x", "10", "10", "4", "5", "3", "2", "5"], ["x", "10", "40", "10"]);
    const narration = "Work out inside the square root: bracket minus 10, all squared minus 4 times 5 times 3, equals 40.";
    const terms = termMentions(next.labels, narration, next.lines).map((m) => m.term);
    // The −10 under the root (not the 10 before it), then 4, 5, 3, then the 40 on the new line.
    expect(terms).toEqual([2, 3, 4, 5, 10]);
  });
});

describe("what the pen leaves alone", () => {
  it("a number read out that is not on the board ends the pointing", () => {
    // x = (10 ± √40)/10 above; x = (10 ± 2√10)/10 being written.
    const board = where(["x", "10", "40", "10"], ["x", "10", "2", "10", "10"]);
    const narration = "Simplify further: the square root of 40 equals the square root of 4 times 10.";
    // There is no 4. The 10 after it sent the pen to the 10 under the bar.
    expect(termMentions(board.labels, narration, board.lines).map((m) => m.term)).toEqual([2]);
  });

  it("'dividing by 10' is the 10 under the bar", () => {
    // x = (10 ± 2√10)/10 above; x = 1 ± √10/5 being written.
    const board = where(["x", "10", "2", "10", "10"], ["x", "1", "10", "5"]);
    const under = [false, false, false, false, true, false, false, false, true];
    const narration = "Dividing by 10, the solutions become x equals 1 plus the square root of 10 over 5.";
    expect(penAt(board, narration, "10", 0, under)).toBe(4);
    // Without knowing what is under a bar it is the first 10, as before.
    expect(penAt(board, narration, "10", 0)).toBe(1);
    // "x equals 1 plus the square root of 10 over 5" is the new line.
    expect(penAt(board, narration, "x", 0, under)).toBe(5);
    expect(penAt(board, narration, "5", 0, under)).toBe(8);
  });

  it("a number said on its own still goes to its first appearance, then its next", () => {
    const board = where(["3", "x", "7", "25"], ["3", "x", "25", "7"]);
    const narration = "That 7 is in the way, so subtract 7 from both sides.";
    expect(penAt(board, narration, "7", 0)).toBe(2);
    expect(penAt(board, narration, "7", 1)).toBe(7);
  });
});

describe("a number said with a sign", () => {
  // 3x − 3 = 9 above; 3x = 9 + 3 being written.
  const labels = ["3", "x", "3", "9", "3", "x", "9", "3"];
  const details: TermDetail[] = [
    { line: 0, coefficient: true },
    { line: 0 },
    { line: 0, sign: "-" },
    { line: 0 },
    { line: 1, coefficient: true },
    { line: 1 },
    { line: 1 },
    { line: 1, sign: "+" },
  ];
  const narration = "Move minus 3 across by adding 3, balancing the equation.";
  const at = (saying: string, nth = 0) => {
    const words = narration.split(/\s+/);
    let seen = -1;
    return spokenTermIndex(labels, narration, words.findIndex((w) => w.replace(/[.,]/g, "") === saying && ++seen === nth), details);
  };

  it("'minus 3' is the 3 with a minus in front, not the 3 of 3x", () => {
    // It went to index 0, the 3 of 3x, because that 3 comes first.
    expect(at("3", 0)).toBe(2);
  });

  it("'adding 3' is the + 3 just written", () => {
    expect(at("3", 1)).toBe(7);
  });

  it("a bare number is not the number in front of a letter, when there is another", () => {
    expect(spokenTermIndex(labels, "Look at the 3 here.", 3, details)).toBe(2);
    // With only 3x on the board it is that 3.
    expect(spokenTermIndex(["3", "x"], "Look at the 3 here.", 3, [{ coefficient: true }, {}])).toBe(0);
  });

  it("a bare number stays where the pen last touched it", () => {
    // 3x = 12 being written, under 3x = 9 + 3. "Divided by 3" went back up to a 3 on the line above.
    const board = ["3", "x", "9", "3", "3", "x", "12"];
    const lines: TermDetail[] = [0, 0, 0, 0, 1, 1, 1].map((line) => ({ line }));
    const said = "What does 3 x equals 12 give us when divided by 3?";
    const mentions = termMentions(board, said, lines).map((m) => m.term);
    expect(mentions).toEqual([4, 5, 6, 4]);
  });
});

describe("maths that is not what is written", () => {
  it("an equation read out from elsewhere is not pointed at", () => {
    // x = 12/3 above; x = 4 being written. The check reads out the question.
    const labels = ["x", "12", "3", "x", "4"];
    const lines: TermDetail[] = [0, 0, 0, 1, 1].map((line) => ({ line }));
    const said = "Let's check. Put x equals 4 into both sides of 5 x minus 3, equals 2 x plus 9.";
    // The pen went to the x and the 3 of 12/3 for "x minus 3".
    expect(termMentions(labels, said, lines).map((m) => m.term)).toEqual([3, 4]);
  });

  it("a number in ordinary words does not stop the pen for the rest of the sentence", () => {
    const said = "There are 2 ways to do this, and x equals 5 is the first.";
    expect(termMentions(["x", "5"], said).map((m) => m.term)).toEqual([0, 1]);
  });
});

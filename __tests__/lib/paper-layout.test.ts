import { findCircle, findStarts, findTick, findTreeFills, normaliseRef, planPlacements, withoutPrinted, type PdfPage, type PdfText } from "@/lib/paper-layout";

// Text as pdf.js reads it from real papers: [baseline from the top, x, width, text].
const page = (rows: Array<[number, number, number, string]>): PdfPage => ({
  width: 595,
  height: 842,
  items: rows.map(([y, x, w, str]): PdfText => ({ str, x, y, w, h: 10 })),
});

// AQA November 2025 Foundation Paper 2, page 4.
const aqa = page([
  [39, 286, 6, "4"],
  [77, 47, 6, "3"],
  [78, 62, 15, "(a)"],
  [77, 99, 251, "Write down the next number in the linear sequence."],
  [108, 140, 12, "10"],
  [121, 490, 43, "[1 mark]"],
  [240, 183, 37, "Answer"],
  [307, 47, 6, "3"],
  [307, 62, 15, "(b)"],
  [307, 99, 251, "Write down the next number in the linear sequence."],
  [351, 490, 43, "[1 mark]"],
  [470, 183, 37, "Answer"],
  [530, 44, 33, "4 (a)"],
  [530, 99, 120, "Work out the total pay."],
  [560, 490, 43, "[2 marks]"],
  [700, 180, 50, "Answer £"],
  [823, 480, 64, "IB/M/Nov25/8300/2F"],
]);

// Edexcel June 2022 Higher Paper 1, page 4.
const edexcel = page([
  [42, 71, 6, "4"],
  [42, 89, 13, "(a)"],
  [42, 108, 54, "Write 1.63"],
  [127, 466, 115, "......................................................."],
  [141, 524, 14, "(1)"],
  [164, 89, 14, "(b)"],
  [164, 108, 51, "Write 438 000 in standard form."],
  [249, 466, 115, "......................................................."],
  [263, 524, 14, "(1)"],
  [552, 371, 168, "(Total for Question 4 is 4 marks)"],
  [580, 71, 6, "5"],
  [580, 89, 200, "Work out the area. Give your answer in cm."],
  [740, 466, 100, ".................................................."],
  [740, 570, 14, "cm"],
  [760, 371, 168, "(Total for Question 5 is 3 marks)"],
]);

describe("finding each part on the paper", () => {
  it("reads AQA's question numbers, parts, and later parts printed as one piece", () => {
    expect(findStarts([aqa]).map((s) => s.ref)).toEqual(["3", "3(a)", "3(b)", "4", "4(a)"]);
  });

  it("reads Edexcel's question numbers and parts", () => {
    expect(findStarts([edexcel]).map((s) => s.ref)).toEqual(["4", "4(a)", "4(b)", "5"]);
  });

  it("tidies a reference", () => {
    expect(normaliseRef("Q 12 (b)")).toBe("12(b)");
    expect(normaliseRef("02")).toBe("2");
    expect(normaliseRef("12b")).toBe("12(b)");
    expect(normaliseRef("3(b)(ii)")).toBe("3(b)(ii)");
  });
});

describe("where each solution goes", () => {
  it("puts an AQA answer after its Answer label, and the working above it", () => {
    const [a, b] = planPlacements([aqa], ["3(a)", "3(b)"]);
    expect(a.answer).toMatchObject({ page: 0, lines: [240] });
    expect(a.answer!.x).toBeGreaterThan(183 + 37);
    expect(a.working!.top).toBeGreaterThan(108);
    expect(a.working!.bottom).toBeLessThan(240);
    expect(b.answer!.lines).toEqual([470]);
  });

  it("puts an Edexcel answer on its dotted line, with the working between the question and the line", () => {
    const [a, b] = planPlacements([edexcel], ["4(a)", "4(b)"]);
    expect(a.answer).toMatchObject({ page: 0, lines: [127] });
    expect(a.working!.top).toBeGreaterThan(42);
    expect(a.working!.bottom).toBeLessThan(127);
    expect(b.answer!.lines).toEqual([249]);
  });

  it("finds a part's parent when the part itself is not printed", () => {
    expect(planPlacements([edexcel], ["5(a)"])[0].answer!.lines).toEqual([740]);
  });

  it("knows what the answer line already prints", () => {
    const [q4] = planPlacements([aqa], ["4(a)"]);
    expect(withoutPrinted("£154", q4.answer!.printed)).toBe("154");
    const [q5] = planPlacements([edexcel], ["5"]);
    expect(withoutPrinted("24 cm", q5.answer!.printed)).toBe("24");
    expect(withoutPrinted("24", [])).toBe("24");
  });

  it("gives space below the answer line when there is some, and none when it is too small", () => {
    const [a, b] = planPlacements([edexcel], ["4(a)", "4(b)"]);
    expect(a.spare).toBeUndefined();
    expect(b.spare).toBeDefined();
    expect(b.spare!.top).toBeGreaterThan(249);
    expect(b.spare!.bottom).toBeLessThan(580);
  });

  it("says when a part is not on the paper", () => {
    expect(planPlacements([edexcel], ["9(c)"])[0]).toMatchObject({ working: null, answer: null });
  });
});

describe("circling and ticking", () => {
  const choice = page([
    [134, 46, 6, "1"],
    [134, 64, 13, "(a)"],
    [134, 99, 97, "Circle the answer to"],
    [134, 212, 18, "150 ÷ 5"],
    [183, 174, 6, "3"],
    [183, 264, 12, "30"],
    [328, 168, 6, "–"],
    [328, 174, 12, "12"],
    [328, 264, 6, "–"],
    [328, 270, 6, "2"],
    [276, 46, 6, "1"],
  ]);

  it("rings the option that is the answer, even one printed in pieces", () => {
    const [p] = planPlacements([choice], ["1(a)"]);
    expect(findCircle([choice], p, "30")).toMatchObject({ x: 264 });
    expect(findCircle([choice], p, "-2")).toMatchObject({ x: 264 });
    expect(findCircle([choice], p, "7")).toBeUndefined();
  });

  it("ticks the box beside the right statement when the instruction is printed in pieces", () => {
    const tickPage = page([
      [600, 44, 33, "14 (b)"],
      [600, 99, 200, "What does this mean about the total?"],
      [620, 99, 20, "Tick"],
      [620, 121, 16, "one"],
      [620, 139, 20, "box."],
      [660, 198, 150, "It is greater than the answer to part (a)"],
      [690, 198, 150, "It is the same as the answer to part (a)"],
    ]);
    const [p] = planPlacements([tickPage], ["14(b)"]);
    const tick = findTick([tickPage], p, "Greater than the answer to part (a)");
    expect(tick).toBeDefined();
    expect(tick!.y).toBeLessThan(660);
    expect(tick!.y).toBeGreaterThan(640);
  });
});

describe("filling in a tree diagram", () => {
  const dots = "....................";
  // Edexcel November 2024 Higher Paper 3, page 4, as pdf.js reads it.
  const dan = page([
    [70, 43, 6, "4"],
    [70, 61, 102, "Dan is playing cards."],
    [94, 61, 263, "The probability that he will win a game of cards is 0.3"],
    [118, 61, 149, "Dan plays two games of cards."],
    [142, 61, 13, "(a)"],
    [142, 79, 187, "Complete the probability tree diagram."],
    [167, 225, 40, "Game 1"],
    [168, 415, 40, "Game 2"],
    [196, 416, 23, "wins"],
    [214, 323, 41, dots],
    [263, 224, 23, "wins"],
    [290, 145, 15, "0.3"],
    [317, 323, 41, dots],
    [328, 416, 22, "does not win"],
    [381, 416, 23, "wins"],
    [401, 323, 41, dots],
    [430, 132, 41, dots],
    [449, 224, 22, "does not win"],
    [502, 323, 41, dots],
    [541, 496, 14, "(2)"],
    [565, 61, 14, "(b)"],
  ]);
  const solution = "Game 1: the lower branch is 1 - 0.3 = 0.7. Game 2: 0.3 for wins and 0.7 for does not win, on both pairs.";

  it("writes every branch of Dan's tree: 0.7 under 0.3, and 0.3 over 0.7 for each second game", () => {
    const fills = findTreeFills([dan], "4(a)", solution);
    const at = (y: number) => fills.find((f) => f.y === y)?.text;
    expect(fills).toHaveLength(5);
    expect(at(430)).toBe("0.7");
    expect([at(214), at(317), at(401), at(502)]).toEqual(["0.3", "0.7", "0.3", "0.7"]);
  });

  it("writes nothing the solution does not arrive at", () => {
    expect(findTreeFills([dan], "4(a)", "The answer is 0.25")).toEqual([]);
  });

  it("does not copy the first game onto the second when the events are not independent", () => {
    const counters = page([
      [70, 43, 6, "5"],
      [70, 61, 300, "A bag has 3 red and 5 blue counters. Two are taken without replacement."],
      [142, 61, 13, "(a)"],
      [142, 79, 187, "Complete the probability tree diagram."],
      [280, 145, 6, "3"],
      [294, 145, 6, "8"],
      [430, 132, 41, dots],
      [214, 323, 41, dots],
      [317, 323, 41, dots],
      [401, 323, 41, dots],
      [502, 323, 41, dots],
      [565, 61, 14, "(b)"],
    ]);
    const fills = findTreeFills([counters], "5(a)", "First pick: 3/8 red, 5/8 blue. Second: 2/7, 5/7, 3/7, 4/7.");
    // Only the first stage can be worked out from the pairs alone, as a fraction.
    expect(fills.map((f) => [f.y, f.text])).toEqual([[430, "5/8"]]);
  });

  it("is not used on a part that is not a tree diagram", () => {
    expect(findTreeFills([edexcel], "4(a)", "0.3 0.7")).toEqual([]);
  });
});

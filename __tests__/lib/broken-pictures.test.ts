import { boardReady, isBrokenPicture } from "@/lib/board-ready";
import type { VisualBlock, WhiteboardResponse } from "@/types/whiteboard";

const steps: VisualBlock = {
  type: "equation_steps",
  steps: [
    {
      stepNumber: 1,
      operationLabel: "Divide by the multiplier",
      explanation: "120% is 1.2.",
      latexBefore: "1.2 \\times p = 144",
      latexAfter: "p = 120",
      arrowDirection: "down",
    },
  ],
} as VisualBlock;

describe("a picture that should not be drawn", () => {
  it("is a bar model with the whole listed as one of its parts", () => {
    // Shown for "After a 20% increase, a coat costs £144".
    const bar = {
      type: "bar_model",
      parts: [
        { label: "120% of original", value: 144, weight: 120 },
        { label: "Original cost", value: 120, weight: 100 },
      ],
      totalLabel: "Current cost = £144",
    } as VisualBlock;
    expect(isBrokenPicture(bar)).toBe(true);
  });

  it("is not a bar whose parts are real parts", () => {
    const sound = {
      type: "bar_model",
      parts: [
        { label: "Original", value: 120, weight: 100 },
        { label: "Increase", value: 24, weight: 20 },
      ],
      totalLabel: "New price = £144",
    } as VisualBlock;
    expect(isBrokenPicture(sound)).toBe(false);
    // A ratio bar: the parts are 3 and 5, and the total is money.
    const ratio = {
      type: "bar_model",
      parts: [{ label: "Amy", value: 3 }, { label: "Ben", value: 5 }],
      totalLabel: "Total = £40",
    } as VisualBlock;
    expect(isBrokenPicture(ratio)).toBe(false);
    // The percentage in a label is not the total.
    const percent = {
      type: "bar_model",
      parts: [{ label: "Original", value: 100 }, { label: "Increase", value: 20 }],
      totalLabel: "100% of the price",
    } as VisualBlock;
    expect(isBrokenPicture(percent)).toBe(false);
    // Nothing to compare: no values, or no total written.
    expect(isBrokenPicture({ type: "bar_model", parts: [{ label: "a" }, { label: "b" }], totalLabel: "£40" } as VisualBlock)).toBe(false);
    expect(isBrokenPicture({ type: "bar_model", parts: [{ label: "a", value: 4 }, { label: "b", value: 4 }] } as VisualBlock)).toBe(false);
  });

  it("is a long division that comes to nothing", () => {
    // Drawn as "6)5 = 0 r 5" beside a question about the fraction 5/6.
    const nothing = { type: "column_method", method: "long_division", question: "5 ÷ 6", rows: ["0", "6)5"], answer: "0 r 5" } as VisualBlock;
    expect(isBrokenPicture(nothing)).toBe(true);
    const real = { type: "column_method", method: "long_division", question: "156 ÷ 12", rows: ["13", "12)156"], answer: "13" } as VisualBlock;
    expect(isBrokenPicture(real)).toBe(false);
    const remainder = { ...real, answer: "10 r 5" } as VisualBlock;
    expect(isBrokenPicture(remainder)).toBe(false);
  });

  it("is taken off the board, and the working stays", () => {
    const bar = {
      type: "bar_model",
      parts: [{ label: "120% of original", value: 144 }, { label: "Original cost", value: 120 }],
      totalLabel: "Current cost = £144",
    } as VisualBlock;
    const board = { intro: "Work backwards.", blocks: [bar, steps], conclusion: "£120" } as WhiteboardResponse;
    expect(boardReady(board).blocks.map((b) => b.type)).toEqual(["equation_steps"]);
  });

  it("is kept when it is all the board has, and on a built-in method's own board", () => {
    const nothing = { type: "column_method", method: "long_division", question: "5 ÷ 6", rows: ["0", "6)5"], answer: "0 r 5" } as VisualBlock;
    const only = { intro: "", blocks: [nothing], conclusion: "" } as WhiteboardResponse;
    expect(boardReady(only).blocks).toHaveLength(1);
    // A built-in method's script points at its blocks by position.
    const scripted = { intro: "", blocks: [nothing, steps], conclusion: "", teachingSteps: [{ narration: "x" }] } as unknown as WhiteboardResponse;
    expect(boardReady(scripted).blocks).toHaveLength(2);
  });
});

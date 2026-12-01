import { buildColumnAddition, buildColumnSubtraction } from "@/lib/methods/column-addition";
import { buildColumnMultiplication } from "@/lib/methods/column-multiplication";
import { buildLongDivision } from "@/lib/methods/long-division";
import { compactTeachingSteps } from "@/lib/methods/types";
import { columnRowCells } from "@/lib/column-method-layout";
import { cellKey, gridMaxCols, revealStateAt } from "@/lib/column-reveal";
import type { ColumnMethodBlock } from "@/types/whiteboard";

/** Every cell of the drawing that has something written in it. */
function writtenCells(block: ColumnMethodBlock): string[] {
  const maxCols = gridMaxCols(block.rows);
  return block.rows.flatMap((row, ri) =>
    columnRowCells(row, maxCols).flatMap((char, ci) => (char === "" ? [] : [cellKey(ri, ci)])),
  );
}

describe("a column lesson shows every digit by the end", () => {
  it("23 × 47: the lesson's own steps reveal the whole working, answer included", () => {
    // The drawing counted through a list of its own, one step per digit, while
    // the lesson had been merged down to six. The 9 of 920 and the answer 1081
    // were never shown.
    const built = buildColumnMultiplication(23, 47);
    const lesson = compactTeachingSteps(built.teachingSteps);
    expect(lesson.length).toBeLessThan(built.teachingSteps.length);
    const end = revealStateAt(lesson, lesson.length - 1);
    for (const key of writtenCells(built.block as ColumnMethodBlock)) expect(end.cells.has(key)).toBe(true);
  });

  it("156 ÷ 12: every digit of every row is one the lesson writes", () => {
    const built = buildLongDivision(156, 12);
    const lesson = compactTeachingSteps(built.teachingSteps);
    const end = revealStateAt(lesson, lesson.length - 1);
    // The 2 of the "12" taken away was drawn one column to the right of where
    // the lesson wrote it, and so never appeared.
    for (const key of writtenCells(built.block as ColumnMethodBlock)) expect(end.cells.has(key)).toBe(true);
  });

  it("a row placed on purpose keeps its place", () => {
    // "12" under the "15" of 12)156, in a grid six wide.
    expect(columnRowCells("   12 ", 6)).toEqual(["", "", "", "1", "2", ""]);
    // Otherwise digits go to the right, whatever spaces came with them.
    expect(columnRowCells("  12", 6)).toEqual(["", "", "", "", "1", "2"]);
    expect(columnRowCells("+278", 3)).toEqual(["2", "7", "8"]);
    expect(columnRowCells("12)156", 6)).toEqual(["1", "2", ")", "1", "5", "6"]);
  });
});

describe("where the pen goes in a column lesson", () => {
  it("addition: the two digits, the carry brought across, the answer, the carry on", () => {
    const built = buildColumnAddition(456, 278);
    // Setup, then ones, tens, hundreds.
    const [, ones, tens] = built.teachingSteps;
    // "6 plus 8 is 14. Write 4 and carry 1." The pen sat on the 4 throughout.
    expect(ones.focusTargetIds).toEqual(["cell:0-2", "cell:1-2", "cell:2-2", "carry:0-1"]);
    // "5 plus 7 plus the carry 1 is 13. Write 3 and carry 1."
    expect(tens.focusTargetIds).toEqual(["cell:0-1", "cell:1-1", "carry:0-1", "cell:2-1", "carry:0-0"]);
  });

  it("addition: a number with no digit in a column is not pointed at there", () => {
    const built = buildColumnAddition(456, 78);
    const hundreds = built.teachingSteps[3];
    expect(hundreds.focusTargetIds).not.toContain("cell:1-0");
    expect(hundreds.focusTargetIds).toContain("cell:0-0");
  });

  it("subtraction: the exchange first, then the two digits and the answer", () => {
    const built = buildColumnSubtraction(503, 278);
    const ones = built.teachingSteps[1];
    expect(ones.focusTargetIds?.slice(-3)).toEqual(["cell:0-2", "cell:1-2", "cell:2-2"]);
    // Nothing twice: the top digit is also one of the exchange marks.
    expect(new Set(ones.focusTargetIds).size).toBe(ones.focusTargetIds?.length);
  });

  it("multiplication: the digit underneath, the digit on top, then what is written", () => {
    const built = buildColumnMultiplication(23, 47);
    const steps = built.teachingSteps.filter((s) => /times|×/.test(s.explanation) && s.focusTargetIds);
    // "7 × 3 = 21. Write 1 and carry 2."
    expect(steps[0].focusTargetIds).toEqual(["cell:1-3", "cell:0-3", "cell:2-3", "carry:0-2"]);
    // "7 × 2 = 14, plus carry 2 is 16. Write 6 (and 1 next door)." The pen went
    // to the 1 first, and for "next door" to the digit written a step earlier.
    expect(steps[1].focusTargetIds).toEqual(["cell:1-3", "cell:0-2", "carry:0-2", "cell:2-2", "cell:2-1"]);
  });

  it("a merged step keeps the path of each step it was made from", () => {
    const built = buildColumnMultiplication(23, 47);
    const lesson = compactTeachingSteps(built.teachingSteps);
    const merged = lesson.find((step, i) => step.explanation !== built.teachingSteps[i]?.explanation);
    expect(merged?.focusTargetIds?.length).toBeGreaterThan(3);
    // It used to be dropped, and the pen fell back to "the cells this step writes".
    const all = lesson.flatMap((step) => step.focusTargetIds ?? []);
    expect(all).toContain("cell:1-3");
    expect(all).toContain("cell:0-2");
  });
});

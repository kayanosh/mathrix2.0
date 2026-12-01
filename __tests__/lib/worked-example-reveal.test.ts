import { linesToShow } from "@/lib/worked-example-reveal";

describe("the written working keeps in step with the steps pressed", () => {
  it("shows one more line for each step when there are as many lines as steps", () => {
    expect([1, 2, 3].map((shown) => linesToShow(3, shown, 3))).toEqual([1, 2, 3]);
  });

  it("never shows the last line, which holds the answer, before the last step", () => {
    for (const [lines, steps] of [[3, 3], [5, 3], [2, 4], [4, 2], [6, 5], [2, 2]]) {
      for (let shown = 1; shown < steps; shown++) {
        expect(linesToShow(lines, shown, steps)).toBeLessThan(lines);
        expect(linesToShow(lines, shown, steps)).toBeGreaterThanOrEqual(1);
      }
      expect(linesToShow(lines, steps, steps)).toBe(lines);
    }
  });

  it("shares more lines than steps across the steps", () => {
    expect([1, 2, 3].map((shown) => linesToShow(5, shown, 3))).toEqual([2, 4, 5]);
  });

  it("never goes backwards as the pupil presses on", () => {
    for (const [lines, steps] of [[5, 3], [2, 4], [7, 4], [3, 6]]) {
      const seen = Array.from({ length: steps }, (_, i) => linesToShow(lines, i + 1, steps));
      expect([...seen].sort((a, b) => a - b)).toEqual(seen);
    }
  });

  it("shows everything for 'Show all', and when there are no steps to press", () => {
    expect(linesToShow(4, 1, 3, true)).toBe(4);
    expect(linesToShow(4, 1, 0)).toBe(4);
  });

  it("shows a single line of working from the start: there is nothing to hold back but itself", () => {
    expect(linesToShow(1, 1, 3)).toBe(1);
    expect(linesToShow(0, 1, 3)).toBe(0);
  });
});

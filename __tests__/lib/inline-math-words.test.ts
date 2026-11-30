import { latexForKatex, splitInlineMath, wordsWrittenAsMaths } from "@/lib/inline-math";

describe("words written between dollar signs", () => {
  it("are shown as words", () => {
    // "One mark for squaring and adding" was drawn in the maths typeface in the
    // middle of an exam tip.
    expect(splitInlineMath("One mark for $\\text{squaring and adding}$, one for the root.")).toEqual([
      { content: "One mark for ", isMath: false },
      { content: "squaring and adding", isMath: false },
      { content: ", one for the root.", isMath: false },
    ]);
    expect(wordsWrittenAsMaths("frequency density")).toBe("frequency density");
  });

  it("leaves maths alone", () => {
    expect(wordsWrittenAsMaths("x + 3")).toBeNull();
    expect(wordsWrittenAsMaths("\\sin x")).toBeNull();
    expect(wordsWrittenAsMaths("a b")).toBeNull();
    // One word may be a unit or the name of a quantity.
    expect(wordsWrittenAsMaths("cm")).toBeNull();
    expect(wordsWrittenAsMaths("\\text{cm}")).toBeNull();
    expect(wordsWrittenAsMaths("\\text{Area} = 12")).toBeNull();
    expect(splitInlineMath("So $x = 6$.")[1]).toEqual({ content: "x = 6", isMath: true });
  });
});

describe("a percentage in maths", () => {
  it("is not a LaTeX comment", () => {
    // Shown to a pupil as red source code: \text{120% of original price} = 144
    expect(latexForKatex("\\text{120% of original price} = 144")).toBe("\\text{120\\% of original price} = 144");
    expect(latexForKatex("20% + 5%")).toBe("20\\% + 5\\%");
    expect(latexForKatex("%")).toBe("\\%");
  });

  it("is left alone when it is already written properly", () => {
    expect(latexForKatex("120\\% = 144")).toBe("120\\% = 144");
    expect(latexForKatex("x = 6")).toBe("x = 6");
  });
});

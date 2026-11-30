import { exactProbability, pathProbability } from "@/lib/tree-probability";

describe("the probability at the end of a tree diagram", () => {
  it("multiplies the fractions on the branches exactly", () => {
    // Shown to a pupil as 13/61: the rounded decimals 0.4615 × 0.4615, then the
    // smallest fraction near the product.
    expect(pathProbability(["\\frac{6}{13}", "\\frac{6}{13}"])).toBe("36/169");
    expect(pathProbability(["\\frac{6}{13}", "\\frac{7}{13}"])).toBe("42/169");
    expect(pathProbability(["\\frac{7}{13}", "\\frac{7}{13}"])).toBe("49/169");
  });

  it("gives the answer in its lowest terms", () => {
    expect(pathProbability(["\\frac{3}{8}", "\\frac{2}{7}"])).toBe("3/28");
    expect(pathProbability(["1/2", "1/2"])).toBe("1/4");
    expect(pathProbability(["\\dfrac{2}{5}", "$\\frac{5}{2}$"])).toBeNull();
  });

  it("reads decimals as exact values too", () => {
    expect(exactProbability("0.3")).toEqual([3, 10]);
    expect(pathProbability(["0.3", "0.5"])).toBe("3/20");
    expect(pathProbability(["0.5", "\\frac{1}{3}"])).toBe("1/6");
    expect(pathProbability(["1", "\\frac{1}{3}"])).toBe("1/3");
  });

  it("stands aside when a branch is not a number", () => {
    // The caller then falls back to the decimals that travel with the branch.
    expect(pathProbability(["\\frac{x}{x+4}", "\\frac{1}{2}"])).toBeNull();
    expect(pathProbability(["30%"])).toBeNull();
    expect(pathProbability([])).toBeNull();
    expect(exactProbability("1.5")).toBeNull();
    expect(exactProbability("\\frac{7}{3}")).toBeNull();
  });
});

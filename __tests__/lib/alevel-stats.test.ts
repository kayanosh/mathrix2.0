import { binomialBetween, choose, inverseNormal, mean, normalBetween, phi, pmcc, variance } from "@/lib/alevel/stats";
import { markALevelAnswer } from "@/lib/alevel/answer";

describe("the statistics behind the A-level checks", () => {
  it("matches the binomial tables", () => {
    expect(choose(10, 3)).toBe(120);
    expect(binomialBetween(10, 0.3, 0, 3)).toBeCloseTo(0.6496, 4);
    expect(binomialBetween(20, 0.4, 5, 5)).toBeCloseTo(0.0746, 4);
    expect(binomialBetween(15, 0.25, 6, 15)).toBeCloseTo(1 - 0.8516, 4);
  });
  it("matches the normal tables", () => {
    expect(phi(1.96)).toBeCloseTo(0.975, 4);
    expect(phi(-1)).toBeCloseTo(0.1587, 4);
    expect(normalBetween(50, 4, 45, 55)).toBeCloseTo(0.7887, 4);
    expect(inverseNormal(0, 1, 0.95)).toBeCloseTo(1.6449, 4);
    expect(inverseNormal(100, 15, 0.1)).toBeCloseTo(80.7767, 3);
  });
  it("gives the summary statistics A-level uses", () => {
    expect(mean([2, 4, 4, 4, 5, 5, 7, 9])).toBe(5);
    expect(Math.sqrt(variance([2, 4, 4, 4, 5, 5, 7, 9]))).toBe(2);
    expect(mean([1, 2, 3], [2, 3, 5])).toBeCloseTo(2.3);
    expect(pmcc([1, 2, 3, 4], [2, 4, 6, 8.5])).toBeCloseTo(0.9986, 3);
  });
});

describe("a worded conclusion", () => {
  it("isn't fooled by 'do not reject'", () => {
    const reject = { kind: "choice" as const, any: [["reject", "h0"]], not: ["not", "insufficient", "accept"] };
    expect(markALevelAnswer("Reject H0", reject)).toBe(true);
    expect(markALevelAnswer("Do not reject H0", reject)).toBe(false);
    expect(markALevelAnswer("insufficient evidence to reject H0", reject)).toBe(false);
  });
});

import { handwritingText } from "@/lib/handwriting-text";

describe("maths as handwriting", () => {
  it.each([
    ["$\\frac{3}{4} + \\frac{2}{5}$", "3/4 + 2/5"],
    ["$4.5 \\times 10^{-4}$", "4.5 × 10⁻⁴"],
    ["$x^{2} - 2x - 15$", "x² - 2x - 15"],
    ["$\\sqrt{50} = 5\\sqrt{2}$", "√50 = 5√2"],
    ["$\\frac{x+1}{2}$", "(x+1)/2"],
    ["$120^{\\circ}$", "120°"],
    ["$\\text{Area} = \\frac{1}{2} \\times 10 \\times 6 = 30 \\text{ cm}^2$", "Area = 1/2 × 10 × 6 = 30 cm²"],
    ["Subtract 7 from 5: $5 - 7 = -2$.", "Subtract 7 from 5: 5 - 7 = -2."],
    ["$P(\\text{RR}) = \\frac{3}{8} \\times \\frac{2}{7}$", "P(RR) = 3/8 × 2/7"],
    ["$x \\leq 5$", "x ≤ 5"],
    ["$a_{n+1}$", "aₙ₊₁"],
    ["$\\begin{pmatrix} 7 \\\\ -2 \\end{pmatrix}$", "(7, -2)"],
    ["£3.55", "£3.55"],
  ])("writes %s as %s", (latex, hand) => {
    expect(handwritingText(latex)).toBe(hand);
  });
});

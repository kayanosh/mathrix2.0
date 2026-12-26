import { markALevelAnswer, readIntervals, vectorComponents, listedValues, type Accept } from "@/lib/alevel/answer";
import { parseMath, valueOf } from "@/lib/alevel/expr";

const right = (accept: Accept, answers: string[]) => answers.forEach((a) => expect([a, markALevelAnswer(a, accept)]).toEqual([a, true]));
const wrong = (accept: Accept, answers: string[]) => answers.forEach((a) => expect([a, markALevelAnswer(a, accept)]).toEqual([a, false]));

describe("reading typed maths", () => {
  it("reads how students type, unicode and LaTeX alike", () => {
    expect(valueOf("2sqrt3")).toBeCloseTo(2 * Math.sqrt(3));
    expect(valueOf("√(3)/2")).toBeCloseTo(Math.sqrt(3) / 2);
    expect(valueOf("\\frac{\\sqrt{3}}{2}")).toBeCloseTo(Math.sqrt(3) / 2);
    expect(valueOf("π/3")).toBeCloseTo(Math.PI / 3);
    expect(valueOf("e^2")).toBeCloseTo(Math.E ** 2);
    expect(valueOf("ln 5 / 2")).toBeCloseTo(Math.log(5) / 2);
    expect(valueOf("½ln3")).toBeCloseTo(Math.log(3) / 2);
    expect(valueOf("log_2 8")).toBeCloseTo(3);
    expect(valueOf("sin^-1(0.5)", true)).toBeCloseTo(30);
    expect(valueOf("(-8)^(1/3)")).toBeCloseTo(-2);
    expect(valueOf("|−4|")).toBe(4);
    expect(parseMath("2x +")).toBeNull();
    expect(parseMath("x ? 2")).toBeNull();
  });
});

describe("marking an expression", () => {
  const derivative: Accept = { kind: "expression", expr: "3x^2 sin(x) + x^3 cos(x)" };
  it("accepts any correct form", () => {
    right(derivative, ["3x^2 sin x + x^3 cos x", "x^3cosx+3x^2sinx", "x²(3sin x + x cos x)", "$3x^{2}\\sin x+x^{3}\\cos x$", "dy/dx = x^2(3 sin x + x cos x)"]);
  });
  it("refuses a near miss or a stray letter", () => {
    wrong(derivative, ["3x^2 cos x + x^3 sin x", "3x^2 sin x - x^3 cos x", "3x^2 sin x + x^3 cos y", ""]);
  });
  it("reads e^2x as e^(2x), and the chain rule forms", () => {
    right({ kind: "expression", expr: "2e^(2x)" }, ["2e^2x", "2e^(2x)", "2exp(2x)"]);
    right({ kind: "expression", expr: "2cos(2x)" }, ["2cos 2x", "2cos(2x)"]);
    right({ kind: "expression", expr: "-6sin(3x)cos(3x)" }, ["-3sin(6x)", "-6 sin 3x cos 3x"]);
  });
});

describe("marking an integral", () => {
  const integral: Accept = { kind: "integral", expr: "x^4/4 - 2x^2" };
  it("needs + c, and allows any constant form", () => {
    right(integral, ["x^4/4 - 2x^2 + c", "¼x⁴ − 2x² + C", "(x^4 - 8x^2)/4 + k", "0.25x^4-2x^2+5+c"]);
    wrong(integral, ["x^4/4 - 2x^2", "x^4/4 - 4x + c", "x^3 - 4x + c"]);
  });
  it("accepts ln|x| for a log integral", () => {
    right({ kind: "integral", expr: "3ln(abs(x))" }, ["3ln|x| + c", "3 ln x + c"]);
  });
});

describe("marking exact values and numbers", () => {
  it("wants an exact value when asked for one", () => {
    const a: Accept = { kind: "exact", expr: "sqrt(3)/2" };
    right(a, ["√3/2", "\\frac{\\sqrt3}{2}", "0.5sqrt3", "sqrt(3/4)"]);
    wrong(a, ["0.866", "0.8660254", "3/2"]);
    right({ kind: "exact", expr: "1/4" }, ["0.25", "1/4", "\\frac14"]);
  });
  it("rounds to the precision asked", () => {
    const a: Accept = { kind: "number", value: 12.3456, sf: 3 };
    right(a, ["12.3", "12.35", "12.346", "x = 12.3", "12.3 m/s"]);
    wrong(a, ["12.4", "12", "12.2"]);
    right({ kind: "number", value: 0.1234, dp: 2 }, ["0.12", "0.123"]);
    right({ kind: "number", value: 4.9, tolerance: 0.05 }, ["4.9", "4.88"]);
  });
});

describe("marking equations, sets, points, vectors and intervals", () => {
  it("takes a line in any rearrangement", () => {
    const line: Accept = { kind: "equation", expr: "y - (3x - 2)" };
    right(line, ["y = 3x - 2", "3x - y - 2 = 0", "2y = 6x - 4", "y + 2 = 3x"]);
    wrong(line, ["y = 3x + 2", "y = 2x - 2", "3x - 2"]);
  });
  it("takes solutions in any order", () => {
    const set: Accept = { kind: "set", values: ["30", "150"], tolerance: 0.05 };
    right(set, ["x = 30°, 150°", "150, 30", "30 or 150", "x=30, x=150"]);
    wrong(set, ["30", "30, 150, 210", "30, 160"]);
    expect(listedValues("x = -1 and x = 2")).toEqual(["-1", "2"]);
    right(set, ["\\theta = 30°, 150°", "θ = 30, θ = 150"]);
  });
  it("takes points in any order", () => {
    const pts: Accept = { kind: "coordinates", points: [["1", "3"], ["-2", "0"]] };
    right(pts, ["(1, 3) and (-2, 0)", "(-2,0), (1,3)"]);
    wrong(pts, ["(1, 3)", "(3, 1), (-2, 0)"]);
  });
  it("reads vectors in every form", () => {
    expect(vectorComponents("3i - 2j + k", 3)).toEqual([3, -2, 1]);
    expect(vectorComponents("(3, -2)", 2)).toEqual([3, -2]);
    expect(vectorComponents("\\begin{pmatrix}3\\\\-2\\end{pmatrix}", 2)).toEqual([3, -2]);
    right({ kind: "vector", components: ["3", "-2"] }, ["3i - 2j", "(3, -2)", "3i-2j"]);
    wrong({ kind: "vector", components: ["3", "-2"] }, ["3i + 2j", "-2i + 3j"]);
  });
  it("reads inequalities and interval notation as the same set", () => {
    const outside: Accept = { kind: "interval", intervals: [[-Infinity, -2, false, false], [3, Infinity, false, false]] };
    right(outside, ["x < -2 or x > 3", "x > 3 or x < -2", "(-∞, -2) ∪ (3, ∞)", "{x: x < -2} ∪ {x: x > 3}"]);
    wrong(outside, ["-2 < x < 3", "x <= -2 or x > 3", "x < -2"]);
    right({ kind: "interval", intervals: [[-1, 4, true, false]] }, ["-1 ≤ x < 4", "[-1, 4)"]);
    expect(readIntervals("x ≥ 1/2")).toEqual([[0.5, Infinity, true, false]]);
  });
  it("matches a worded answer by its key words", () => {
    const decision: Accept = { kind: "choice", any: [["reject", "h0"], ["sufficient", "evidence"]] };
    right(decision, ["Reject H0", "There is sufficient evidence to reject H₀"]);
    wrong(decision, ["Do not reject", "insufficient"]);
  });
});

describe("answers that must be in a form", () => {
  it("wants an expansion expanded and a factorisation factorised", () => {
    const expanded: Accept = { kind: "expression", expr: "1 + 4x + 6x^2 + 4x^3 + x^4", form: "expanded" };
    right(expanded, ["1 + 4x + 6x^2 + 4x^3 + x^4", "x^4 + 4x^3 + 6x^2 + 4x + 1"]);
    wrong(expanded, ["(1+x)^4", "(1+x)^2(1+x)^2", "1 + 4x + 6x^2 + 4x^3"]);
    const factorised: Accept = { kind: "expression", expr: "(x+1)(x-2)(x+3)", form: "factorised" };
    right(factorised, ["(x+1)(x-2)(x+3)", "(x-2)(x+3)(x+1)"]);
    wrong(factorised, ["x^3 + 2x^2 - 5x - 6", "(x+1)(x^2 + x - 6)+0"]);
  });
  it("reads pounds and degree signs", () => {
    right({ kind: "number", value: 175 }, ["£175", "175"]);
    right({ kind: "number", value: 68.2, dp: 1 }, ["68.2^\\circ", "68.2°"]);
  });
});

describe("more forms students write", () => {
  it("takes a curve in any rearrangement, not only a multiple", () => {
    const hyperbola: Accept = { kind: "equation", expr: "y - 6/x" };
    right(hyperbola, ["y = 6/x", "xy = 6", "x = 6/y"]);
    wrong(hyperbola, ["xy = 5", "y = 6x"]);
    right({ kind: "equation", expr: "y^2 - (4x)" }, ["y^2 = 4x", "x = y^2/4"]);
  });
  it("counts a whole number's trailing zeros as place holders", () => {
    right({ kind: "number", value: 31623, sf: 3 }, ["31600", "31620", "31623"]);
    wrong({ kind: "number", value: 31623, sf: 3 }, ["32000", "31700"]);
  });
  it("reads \\tfrac and LaTeX spaces", () => {
    expect(valueOf("\\tfrac{1}{2}\\ \\ln 3")).toBeCloseTo(Math.log(3) / 2);
  });
});

describe("inequalities in any letter, with LaTeX bounds", () => {
  it("reads k as well as x, and fractions written in LaTeX", () => {
    const outside: Accept = { kind: "interval", intervals: [[-Infinity, -3, false, false], [0.5, Infinity, false, false]] };
    right(outside, ["k < -3 or k > 1/2", "x < -3 \\text{ or } x > \\dfrac{1}{2}", "(-\\infty, -3) \\cup (\\frac12, \\infty)", "\\{x : x < -3\\} \\cup \\{x : x > 0.5\\}"]);
    wrong(outside, ["k < -3 or k > 2", "-3 < k < 1/2"]);
  });
});

describe("typed cube roots", () => {
  it("reads each way a student might type one", () => {
    const a: Accept = { kind: "exact", expr: "6 - 3^(1/3)" };
    right(a, ["6 - ∛3", "6 - ³√3", "6 - cbrt(3)", "6 - cuberoot(3)", "6 - cube root of 3", "6 - 3^(1/3)", "6 - \\sqrt[3]{3}"]);
    wrong(a, ["6 - √3", "6 - 3√3", "6 - ∛9"]);
    right({ kind: "exact", expr: "2*3^(1/3)" }, ["2∛3", "2cbrt(3)", "2 cube root 3"]);
    expect(valueOf("2³√3")).toBeCloseTo(8 * Math.sqrt(3));
  });
});

describe("answers in the form the question asks for", () => {
  it("wants exact values in their simplest form", () => {
    const a: Accept = { kind: "exact", expr: "3sqrt(3)" };
    right(a, ["3√3", "3sqrt3"]);
    wrong(a, ["\\sqrt{75} - \\sqrt{12}", "5.196", "sqrt27"]);
    right({ kind: "exact", expr: "2sqrt(3)" }, ["2√3"]);
    wrong({ kind: "exact", expr: "2sqrt(3)" }, ["6/√3", "\\dfrac{6}{\\sqrt{3}}"]);
    wrong({ kind: "exact", expr: "-2/sqrt(3)" }, ["cosec(4pi/3)"]);
    wrong({ kind: "exact", expr: "29 - 12sqrt(5)" }, ["(3 - 2√5)^2"]);
    // A number taken out as a factor is finished; a surd or another bracket isn't.
    right({ kind: "exact", expr: "36sqrt(3) - 36" }, ["36√3 − 36", "36(√3 − 1)", "-36(1 - √3)"]);
    right({ kind: "exact", expr: "pi/2 + 1" }, ["(1/2)(π + 2)", "(π + 2)/2"]);
    wrong({ kind: "exact", expr: "6 + 2sqrt(3)" }, ["√3(2 + 2√3)", "(1 + √3)(3 - 1 + 2)", "2(√12 + 3)"]);
    wrong({ kind: "exact", expr: "1/9" }, ["27^(-2/3)"]);
  });

  it("wants a factorised answer factorised as far as it goes", () => {
    const a: Accept = { kind: "expression", expr: "3x(2x - 5)(2x + 5)", form: "factorised" };
    right(a, ["3x(2x - 5)(2x + 5)", "3x(5 + 2x)(2x - 5)", "-3x(5 - 2x)(2x + 5)", "(2x + 5)(2x - 5)3x"]);
    wrong(a, ["3x(4x^2 - 25)", "12x^3 - 75x", "x(6x - 15)(2x + 5)"]);
    const b: Accept = { kind: "expression", expr: "x(x + 3)^2", form: "factorised" };
    right(b, ["x(x + 3)^2", "x(x+3)(x+3)", "(x + 3)^2 x"]);
    wrong(b, ["x(x^2 + 6x + 9)", "(x^2 + 3x)(x + 3)"]);
    right({ kind: "expression", expr: "(x - 1)(x^2 + x + 1)", form: "factorised" }, ["(x - 1)(x^2 + x + 1)", "(x^2 + x + 1)(x - 1)"]);
  });
  it("wants a decimal when a precision is asked for", () => {
    wrong({ kind: "number", value: 2.44949, dp: 4 }, ["√6", "sqrt(6)"]);
    right({ kind: "number", value: 2.44949, dp: 4 }, ["2.4495"]);
  });
  it("checks completed squares, single fractions and partial fractions", () => {
    const cs: Accept = { kind: "expression", expr: "(x+4)^2 - 11", form: "completed-square" };
    right(cs, ["(x+4)^2 - 11", "-11 + (x + 4)^2"]);
    wrong(cs, ["x^2 + 8x + 5"]);
    const single: Accept = { kind: "expression", expr: "(5x-1)/((x+1)(x-2))", form: "single-fraction" };
    right(single, ["(5x-1)/((x+1)(x-2))", "(5x-1)/(x^2-x-2)"]);
    wrong(single, ["2/(x+1) + 3/(x-2)"]);
    const pf: Accept = { kind: "expression", expr: "2/(x-1) + 3/(x+2)", form: "partial-fractions" };
    right(pf, ["2/(x-1) + 3/(x+2)", "3/(x+2) + 2/(x-1)"]);
    wrong(pf, ["(5x+1)/((x-1)(x+2))"]);
    right({ kind: "expression", expr: "2 + 1/(x-1) - 3/(x+2)", form: "partial-fractions" }, ["2 + 1/(x-1) - 3/(x+2)"]);
  });
});

describe("the last forms from writing the bank", () => {
  it("reads modulus inequalities and f(x) ranges", () => {
    right({ kind: "interval", intervals: [[-1 / 3, 1 / 3, false, false]] }, ["|x| < 1/3", "-1/3 < x < 1/3"]);
    right({ kind: "interval", intervals: [[-Infinity, -2, false, true], [2, Infinity, true, false]] }, ["|x| >= 2", "x <= -2 or x >= 2"]);
    right({ kind: "interval", intervals: [[5, Infinity, true, false]] }, ["f(x) >= 5", "y ≥ 5", "[5, ∞)"]);
  });
  it("takes ln(x − 2) + c for ln|x − 2| + c", () => {
    right({ kind: "integral", expr: "ln(abs(x - 2))" }, ["ln(x-2) + c", "ln|x - 2| + c"]);
    wrong({ kind: "integral", expr: "ln(abs(x - 2))" }, ["ln(x+2) + c"]);
  });
  it("wants a single fraction with nothing left to cancel", () => {
    const a: Accept = { kind: "expression", expr: "1/(x+1)", form: "single-fraction" };
    right(a, ["1/(x+1)"]);
    wrong(a, ["(x-1)/(x^2-1)", "2x/(x^2-1) - 1/(x-1)"]);
  });
});

describe("mechanics answers", () => {
  it("takes units written with a space, and on each of several values", () => {
    right({ kind: "number", value: 9 }, ["9 N m", "9Nm", "9 N"]);
    right({ kind: "set", values: ["490", "392"], tolerance: 0.05 }, ["490 N, 392 N", "R_C = 490, R_D = 392", "392, 490"]);
  });
  it("takes the exact value of an answer asked to 3 s.f., but not the exact value of an estimate", () => {
    right({ kind: "number", value: Math.sqrt(3) / 6, sf: 3 }, ["0.289", "√3/6"]);
    wrong({ kind: "number", value: 2.4495, dp: 4 }, ["√6"]);
  });
});

describe("statistics answers", () => {
  it("takes a critical region in either form for a whole-number variable", () => {
    const region: Accept = { kind: "interval", intervals: [[-Infinity, 2, false, true], [13, Infinity, true, false]], discrete: true };
    right(region, ["X ≤ 2 or X ≥ 13", "X < 3 or X > 12", "x <= 2 or x >= 13"]);
    wrong(region, ["X ≤ 3 or X ≥ 13", "X ≤ 2"]);
  });
  it("strips time units", () => {
    right({ kind: "number", value: 48.2, dp: 1 }, ["48.2 minutes", "48.2 min", "48.2"]);
  });
});

describe("reading powers of functions and units in maths", () => {
  it("reads cos(x)^2 as (cos x)², and sin x^2 as sin(x²)", () => {
    expect(valueOf("cos(0.5)^2")).toBeCloseTo(Math.cos(0.5) ** 2);
    expect(valueOf("sin^2(0.5)")).toBeCloseTo(Math.sin(0.5) ** 2);
    expect(parseMath("sin x^2")).toEqual(parseMath("sin(x^2)"));
    right({ kind: "expression", expr: "(cos(x))^2" }, ["cos(x)^2", "cos^2 x", "1 - sin^2 x"]);
  });
  it("strips units written in LaTeX", () => {
    right({ kind: "number", value: 14 }, ["14 \\text{ m s}^{-1}", "14\\,\\mathrm{N}"]);
  });
});

describe("last units and rounding", () => {
  it("strips mm and °C, and rounds a final 5 up", () => {
    right({ kind: "number", value: 40 }, ["40 mm"]);
    right({ kind: "number", value: 4.6, dp: 1 }, ["4.6 °C", "4.6°C"]);
    right({ kind: "number", value: 3.225, sf: 3 }, ["3.23", "3.225"]);
  });
});

describe("answers typed with symbols", () => {
  it("reads superscript units and the − sign", () => {
    right({ kind: "number", value: 15, units: "cm^2" }, ["15 cm²", "15 cm^2"]);
    right({ kind: "number", value: 13 }, ["13 m s⁻¹", "13 m s^-1"]);
    right({ kind: "number", value: 8 }, ["8 cm² s⁻¹", "8 cm^2 s^-1"]);
    right({ kind: "exact", expr: "81sqrt(3) - 27pi" }, ["81√3 − 27π cm²", "81√3 − 27π"]);
    wrong({ kind: "number", value: 13 }, ["31 m s⁻¹"]);
  });
  it("reads a vector in brackets with units after it", () => {
    right({ kind: "vector", components: ["2", "-5"] }, ["(2i − 5j) N", "F = (2i - 5j) N", "2i - 5j"]);
    right({ kind: "vector", components: ["13", "-1"] }, ["(13i − j) m s⁻¹"]);
    wrong({ kind: "vector", components: ["2", "-5"] }, ["(2i + 5j) N"]);
  });
  it("takes one exact fraction as finished, and other exact routes where allowed", () => {
    right({ kind: "exact", expr: "pi/8 - 1/4" }, ["(pi - 2)/8", "π/8 - 1/4"]);
    right({ kind: "exact", expr: "196/113", or: ["339/196"] }, ["196/113", "339/196"]);
    wrong({ kind: "exact", expr: "196/113", or: ["339/196"] }, ["113/98"]);
  });
  it("reads a point with a bracketed coordinate, and a series ending + ...", () => {
    right({ kind: "coordinates", points: [["ln(2)/3", "-1"]] }, ["((ln 2)/3, -1)", "P = ((ln 2)/3, -1)"]);
    right({ kind: "expression", expr: "1 + x + 3x^2/2" }, ["1 + x + (3/2)x^2 + ...", "1 + x + 1.5x^2 + …"]);
  });
  it("reads a line's number, a count with its noun, a percentage and a thousands comma", () => {
    right({ kind: "number", value: 4 }, ["Line 4", "in line 4"]);
    right({ kind: "number", value: 23 }, ["23 people", "23 red counters", "23 h", "23 hours"]);
    right({ kind: "expression", expr: "6 + h" }, ["6 + h", "h + 6"]);
    right({ kind: "expression", expr: "3 - m" }, ["3 - m"]);
    right({ kind: "number", value: 1200 }, ["1,200", "£1,200", "1,200 people"]);
    right({ kind: "number", value: 1.3438, sf: 3 }, ["1.34%", "1.34 %", "1.34 per cent"]);
    right({ kind: "number", value: 0.134, sf: 3 }, ["13.4%"]);
    wrong({ kind: "number", value: 4 }, ["Line 3", "4 million", "4 squared", "4 pi", "4 sin", "4 or 5"]);
    wrong({ kind: "number", value: 1.3438, sf: 3 }, ["1.35%", "0.0134%", "1%"]);
  });
  it("reads an interval written from the top down", () => {
    right({ kind: "interval", intervals: [[2.5, 11, true, false]] }, ["11 > t >= 2.5", "2.5 <= t < 11"]);
    wrong({ kind: "interval", intervals: [[2.5, 11, true, false]] }, ["11 >= t > 2.5", "2.5 >= t > 11"]);
  });
  it("takes a critical region written with the smallest count", () => {
    right({ kind: "interval", intervals: [[-Infinity, 7, false, true]], discrete: true }, ["X <= 7", "X < 8", "0 <= X <= 7"]);
    wrong({ kind: "interval", intervals: [[-Infinity, 7, false, true]], discrete: true }, ["X < 7", "1 <= X <= 7", "X >= 7"]);
  });
});

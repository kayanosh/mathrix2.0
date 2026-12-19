import { answerMatches, numberFromWords, plainAnswer } from "@/lib/grade-answer";

describe("checking a typed answer", () => {
  it.each([
    ["4", "$x = 4$"],
    ["x=4", "$x = 4$"],
    ["x = 4", "x=4"],
    ["92", "£92"],
    ["£92.00", "£92"],
    ["0.5", "$\\frac{1}{2}$"],
    ["1/2", "$\\frac{1}{2}$"],
    ["3/28", "$\\frac{3}{28}$"],
    ["13", "13 cm"],
    ["13cm", "$13$ cm"],
    ["120", "$120^{\\circ}$"],
    ["120 degrees", "120°"],
    ["2a + 6b", "$2a + 6b$"],
    ["x^2 - 2x - 15", "$x^{2} - 2x - 15$"],
    ["x < 5", "$x < 5$"],
    ["-1, 6", "$x = 6$ or $x = -1$"],
    ["x=6 or x=-1", "$x = 6$ or $x = -1$"],
    ["(2, -5)", "$(2, -5)$"],
    ["3:4", "$3:4$"],
    ["y = 3x + 2", "$y = 3x + 2$"],
    ["3x+2", "$y = 3x + 2$"],
    ["4.5 × 10^-4", "$4.5 \\times 10^{-4}$"],
    ["positive", "Positive correlation"],
  ])("accepts %s for %s", (said, want) => {
    expect(answerMatches(said, want)).toBe(true);
  });

  it.each([
    ["5", "$x = 4$"],
    ["0.4", "$\\frac{1}{2}$"],
    ["6", "$x = 6$ or $x = -1$"],
    ["(2, 5)", "$(2, -5)$"],
    ["2a + 5b", "$2a + 6b$"],
    ["x > 5", "$x < 5$"],
    ["", "$x = 4$"],
    ["negative", "Positive correlation"],
  ])("rejects %s for %s", (said, want) => {
    expect(answerMatches(said, want)).toBe(false);
  });
});

describe("units and letters", () => {
  it("drops a unit at the end but keeps a letter in algebra", () => {
    expect(answerMatches("13", "13 m")).toBe(true);
    expect(answerMatches("3", "$3m + 2$")).toBe(false);
    expect(answerMatches("3m+2", "$3m + 2$")).toBe(true);
  });
});

describe("mixed numbers and square roots", () => {
  it("reads a mixed number as a whole and a fraction, not as one number", () => {
    expect(answerMatches("17/12", "1 5/12")).toBe(true);
    expect(answerMatches("1 5/12", "$1\\frac{5}{12}$")).toBe(true);
    expect(answerMatches("2.5", "2 1/2")).toBe(true);
    // "1 5/12" once read as 15/12, so 15/12 (which is 1.25) passed and 17/12 failed.
    expect(answerMatches("15/12", "1 5/12")).toBe(false);
  });

  it("accepts a square root typed as √, sqrt or root", () => {
    for (const typed of ["2√3", "2sqrt3", "2 sqrt(3)", "2root3"]) expect(answerMatches(typed, "$2\\sqrt{3}$")).toBe(true);
    expect(answerMatches("3√2", "$2\\sqrt{3}$")).toBe(false);
  });
});

describe("grade 8–9 answers", () => {
  it.each([
    ["n²+2n", "$n^2 + 2n$"],
    ["15x²-2", "$15x^2-2$"],
    ["(x+3)²-4", "$(x+3)^2-4$"],
    ["2n² + 4n + 2", "$2n^2 + 4n + 2$ tiles"],
    ["x = -1 ± √10/2", "$x=-1\\pm\\frac{\\sqrt{10}}{2}$"],
    ["x = (-2 ± √10)/2", "$x=-1\\pm\\frac{\\sqrt{10}}{2}$"],
    ["2+√3 or 2-√3", "$x = 2 \\pm \\sqrt{3}$"],
    ["x < 2, x > 3", "$x < 2$ or $x > 3$"],
    ["x>3 or x<2", "$x < 2$ or $x > 3$"],
    ["-1≤x≤4", "$-1 \\leq x \\leq 4$"],
    ["0.5<x<3", "$\\frac{1}{2} < x < 3$"],
    ["(1,6) max, (3,2) min", "$(1,6)$ maximum; $(3,2)$ minimum"],
    ["(1-√3, 5-2√3) and (1+√3, 5+2√3)", "$(1 - \\sqrt{3}, 5 - 2\\sqrt{3})$ and $(1 + \\sqrt{3}, 5 + 2\\sqrt{3})$"],
    ["6 and 8", "Width $6$ m, length $8$ m"],
    ["2, -5", "$(2, -5)$"],
    ["1200", "£1,200"],
    ["1/3(b-a)", "$\\frac{1}{3}(\\mathbf{b}-\\mathbf{a})$"],
    ["2/5a", "$\\frac{2}{5}\\mathbf{a}$"],
    ["4", "4 m/s²"],
  ])("accepts %s for %s", (said, want) => {
    expect(answerMatches(said, want)).toBe(true);
  });

  it.each([
    // The same numbers, but the signs, words or pairs are wrong: these all once passed.
    ["x>2 or x<3", "$x < 2$ or $x > 3$"],
    ["(1,6) min, (3,2) max", "$(1,6)$ maximum; $(3,2)$ minimum"],
    ["(1+√3, 5-2√3) and (1-√3, 5+2√3)", "$(1 - \\sqrt{3}, 5 - 2\\sqrt{3})$ and $(1 + \\sqrt{3}, 5 + 2\\sqrt{3})$"],
    ["(-5, 2)", "$(2, -5)$"],
    ["-1<x<4", "$-1 \\leq x \\leq 4$"],
    ["x = 1 ± √10/2", "$x=-1\\pm\\frac{\\sqrt{10}}{2}$"],
    ["sin30", "30"],
  ])("rejects %s for %s", (said, want) => {
    expect(answerMatches(said, want)).toBe(false);
  });
});

describe("grade 1–7 answers", () => {
  it.each([
    ["12 + 4x", "$4x + 12$"],
    ["6q+2p", "$2p + 6q$"],
    ["5*x", "$5x$"],
    ["10ba", "$10ab$"],
    ["-1-x", "$-x - 1$"],
    ["four thousand five hundred and sixty-seven", "Four thousand five hundred sixty-seven"],
    ["four thousand five hundred sixty seven", "Four thousand five hundred sixty-seven"],
    ["three thousand two hundred and four point seven five", "Three thousand two hundred four point seven five"],
    ["reflection in y axis", "Reflection in the $y$-axis"],
    ["25%", "$25\\%$"],
    ["25", "$25\\%$"],
    ["12.5% increase", "$12.5\\%$ increase"],
    ["x/2 + 9", "$\\frac{x}{2} + 9$"],
    ["b=A/5", "$b=\\frac{A}{5}$"],
    ["t=(v-u)/a", "$t=\\frac{v-u}{a}$"],
    ["8/x", "$\\frac{8}{x}$"],
    ["3√5/5", "$\\frac{3\\sqrt{5}}{5}$"],
    ["(7, -3)", "$\\begin{pmatrix}7\\\\-3\\end{pmatrix}$"],
    ["1 3/5", "$1\\frac{3}{5}$"],
    ["((1-√33)/2, (9+√33)/2) and ((1+√33)/2, (9-√33)/2)", "$(\\frac{1 - \\sqrt{33}}{2}, \\frac{9 + \\sqrt{33}}{2})$ and $(\\frac{1 + \\sqrt{33}}{2}, \\frac{9 - \\sqrt{33}}{2})$"],
  ])("accepts %s for %s", (said, want) => {
    expect(answerMatches(said, want)).toBe(true);
  });

  it.each([
    // Another form is another answer: expanding is not factorising.
    ["2(3x+4)", "$6x + 8$"],
    ["6x+8", "$2(3x+4)$"],
    ["4x+13", "$4x + 12$"],
    ["x+1", "$-x - 1$"],
    ["four thousand five hundred and sixty-eight", "Four thousand five hundred sixty-seven"],
    // Asked in words, so digits are not the answer.
    ["4567", "Four thousand five hundred sixty-seven"],
    ["reflection in the x-axis", "Reflection in the $y$-axis"],
    ["2.5%", "$25\\%$"],
    ["x/2 + 8", "$\\frac{x}{2} + 9$"],
    ["t=v-u/a", "$t=\\frac{v-u}{a}$"],
    ["(-3, 7)", "$\\begin{pmatrix}7\\\\-3\\end{pmatrix}$"],
    ["13/5", "$1\\frac{3}{5}$"],
  ])("rejects %s for %s", (said, want) => {
    expect(answerMatches(said, want)).toBe(false);
  });

  it("reads a column vector however it is typed on one line", () => {
    const want = "$\\begin{pmatrix}6\\\\-3\\end{pmatrix}$";
    for (const typed of ["(6,-3)", "(6, −3)", "6,-3", "6 -3", "[6, -3]", "6; -3", "( 6  -3 )"]) expect(answerMatches(typed, want)).toBe(true);
    for (const typed of ["(-3, 6)", "6 3", "6 - 3", "6", "(6, -3, 1)"]) expect(answerMatches(typed, want)).toBe(false);
    expect(answerMatches("7 7", "$\\begin{pmatrix}7\\\\7\\end{pmatrix}$")).toBe(true);
    expect(answerMatches("(-2,-2)m", "$\\begin{pmatrix}-2\\\\-2\\end{pmatrix}$ m")).toBe(true);
    expect(answerMatches("-5 -7 km", "$\\begin{pmatrix}-5\\\\-7\\end{pmatrix}$ km")).toBe(true);
    expect(answerMatches("1/2 3", "$\\begin{pmatrix}\\frac{1}{2}\\\\3\\end{pmatrix}$")).toBe(true);
  });

  it("accepts a vector in a and b in any form a mark scheme gives marks for", () => {
    const third = "$\\frac{1}{3}(\\mathbf{b}-\\mathbf{a})$";
    for (const typed of ["1/3(b-a)", "1/3b - 1/3a", "-1/3a + 1/3b", "(b-a)/3", "b/3 - a/3", "PQ = 1/3(b - a)", "-1/3(a-b)"]) expect(answerMatches(typed, third)).toBe(true);
    for (const typed of ["1/3(a-b)", "3(b-a)", "b-a", "1/3b+1/3a", "0.33(b-a)", "1/3"]) expect(answerMatches(typed, third)).toBe(false);
    for (const typed of ["2/5a", "2a/5", "0.4a", "2/5 a"]) expect(answerMatches(typed, "$\\frac{2}{5}\\mathbf{a}$")).toBe(true);
    expect(answerMatches("5/2a", "$\\frac{2}{5}\\mathbf{a}$")).toBe(false);
    expect(answerMatches("b", "$\\mathbf{b}$")).toBe(true);
    expect(answerMatches("a", "$\\mathbf{b}$")).toBe(false);
    expect(answerMatches("2b + 3a", "$3\\mathbf{a} + 2\\mathbf{b}$")).toBe(true);
  });

  it("accepts an answer in terms of π without its unit, or with π typed as letters", () => {
    for (const typed of ["9π", "9pi", "9 PI", "9π cm²", "9π cm^2"]) expect(answerMatches(typed, "$9\\pi$ cm$^2$")).toBe(true);
    for (const typed of ["45π", "45pi"]) expect(answerMatches(typed, "$45\\pi\\text{ cm}^3$")).toBe(true);
    for (const typed of ["9", "28.27", "28.3"]) expect(answerMatches(typed, "$9\\pi$ cm$^2$")).toBe(false);
  });

  it("accepts the same exact value written another way, with the same surds and π", () => {
    for (const typed of ["12+6π", "6pi + 12", "(6π+12) cm"]) expect(answerMatches(typed, "$(6\\pi+12)$ cm")).toBe(true);
    for (const typed of ["3.5π", "7pi/2", "7/2π"]) expect(answerMatches(typed, "$\\frac{7\\pi}{2}$ cm")).toBe(true);
    for (const typed of ["(1+√3)/2", "√3/2 + 1/2"]) expect(answerMatches(typed, "$\\frac{\\sqrt{3}+1}{2}$")).toBe(true);
    // Not simplified, not exact, or a surd left in the bottom: another answer.
    expect(answerMatches("√72", "$6\\sqrt{2}$ cm")).toBe(false);
    expect(answerMatches("8.49", "$6\\sqrt{2}$ cm")).toBe(false);
    expect(answerMatches("1+1/√3", "$\\frac{3+\\sqrt{3}}{3}$")).toBe(false);
    expect(answerMatches("18π", "$(6\\pi+12)$ cm")).toBe(false);
  });

  it("accepts an angle without the reason given with it, but not with the wrong reason", () => {
    const want = "$65°$, corresponding angles are equal";
    for (const typed of ["65", "65°", "65 degrees", "65, corresponding angles", "65 corresponding"]) expect(answerMatches(typed, want)).toBe(true);
    for (const typed of ["115", "65, alternate angles are equal", "65 co-interior"]) expect(answerMatches(typed, want)).toBe(false);
    for (const typed of ["90", "x = 90", "x=90°"]) expect(answerMatches(typed, "$x = 90°$, angle in a semicircle")).toBe(true);
    for (const typed of ["106", "106 co-interior", "106° co-interior angles"]) expect(answerMatches(typed, "$106°$, co-interior angles add to $180°$")).toBe(true);
    expect(answerMatches("106 alternate", "$106°$, co-interior angles add to $180°$")).toBe(false);
  });

  it("keeps parts named by what they are in the order asked, when typed as bare numbers", () => {
    const want = "Area $=88\\text{ cm}^2$, perimeter $=42\\text{ cm}$";
    for (const typed of ["88, 42", "88cm² and 42cm", "area 88, perimeter 42"]) expect(answerMatches(typed, want)).toBe(true);
    for (const typed of ["42, 88", "42cm, 88cm²", "88"]) expect(answerMatches(typed, want)).toBe(false);
    expect(answerMatches("-1, 6", "$x = 6$ or $x = -1$")).toBe(true);
  });

  it("reads a transformation however it is worded, but wants all of it", () => {
    const want = "Reflection in the $y$-axis";
    for (const typed of ["reflection in the y-axis", "reflection in y axis", "reflect in the y-axis", "reflection in x = 0", "reflection in the line x=0", "reflection, y-axis"]) {
      expect(answerMatches(typed, want)).toBe(true);
    }
    for (const typed of ["reflection", "reflection in the x-axis", "reflection in y = 0", "rotation"]) expect(answerMatches(typed, want)).toBe(false);
  });

  it("keeps the order of a list to put in order, and the direction of a change", () => {
    expect(answerMatches("3/8, 0.4, 42%", "$\\frac{3}{8},\\ 0.4,\\ 42\\%$")).toBe(true);
    expect(answerMatches("42%, 0.4, 3/8", "$\\frac{3}{8},\\ 0.4,\\ 42\\%$")).toBe(false);
    expect(answerMatches("Cal, Ali, Beth", "Cal, Ali, Beth")).toBe(true);
    expect(answerMatches("Ali, Beth, Cal", "Cal, Ali, Beth")).toBe(false);
    expect(answerMatches("1 2 3 4 6 12", "$1, 2, 3, 4, 6, 12$")).toBe(true);
    expect(answerMatches("12.5%", "$12.5\\%$ increase")).toBe(true);
    expect(answerMatches("12.5% decrease", "$12.5\\%$ increase")).toBe(false);
  });

  it("reads a time of day and a length of time however they are written", () => {
    for (const typed of ["15:25", "3:25 pm", "3:25pm", "1525"]) expect(answerMatches(typed, "15:25")).toBe(true);
    for (const typed of ["3:25 am", "15:35"]) expect(answerMatches(typed, "15:25")).toBe(false);
    for (const typed of ["7:40", "07:40", "7.40am"]) expect(answerMatches(typed, "7:40 am")).toBe(true);
    expect(answerMatches("7:40 pm", "7:40 am")).toBe(false);
    expect(answerMatches("9:36 am", "$9{:}36$")).toBe(true);
    for (const typed of ["1 hour 35 minutes", "1h 35m", "95 minutes", "1 hr 35 min", "1:35"]) expect(answerMatches(typed, "1 hour 35 minutes")).toBe(true);
    for (const typed of ["135 minutes", "1 hour 25 minutes"]) expect(answerMatches(typed, "1 hour 35 minutes")).toBe(false);
  });

  it("reads standard form and prime factors written with x, in any order", () => {
    for (const typed of ["4.5 x 10^6", "4.5 × 10^6", "4.5×10⁶"]) expect(answerMatches(typed, "$4.5 \\times 10^6$")).toBe(true);
    for (const typed of ["4.5 x 10^5", "4500000"]) expect(answerMatches(typed, "$4.5 \\times 10^6$")).toBe(false);
    for (const typed of ["2 × 3^2", "3^2 × 2", "2 × 3 × 3", "2 x 3 x 3"]) expect(answerMatches(typed, "$2 \\times 3^2$")).toBe(true);
    for (const typed of ["2 × 9", "18", "2 × 3"]) expect(answerMatches(typed, "$2 \\times 3^2$")).toBe(false);
  });

  it("reads a set in any order, with or without braces", () => {
    for (const typed of ["{1,3,5,7}", "{7, 5, 3, 1}", "1, 3, 5, 7"]) expect(answerMatches(typed, "\\{1,3,5,7\\}")).toBe(true);
    for (const typed of ["{1,3,5}", "{1,3,5,7,9}"]) expect(answerMatches(typed, "\\{1,3,5,7\\}")).toBe(false);
    expect(answerMatches("2", "\\{2\\}")).toBe(true);
  });

  it("reads °C, labelled parts, a fraction in words and the name of a choice", () => {
    for (const typed of ["8", "8°C", "8 degrees"]) expect(answerMatches(typed, "$8^\\circ\\text{C}$")).toBe(true);
    expect(answerMatches("-8", "$8^\\circ\\text{C}$")).toBe(false);
    expect(answerMatches("(a) 12 (b) 720", "(a) HCF $= 12$, (b) LCM $= 720$")).toBe(true);
    expect(answerMatches("(a) 720 (b) 12", "(a) HCF $= 12$, (b) LCM $= 720$")).toBe(false);
    expect(answerMatches("45.2325, 46.6125", "Lower bound: $45.2325$ cm$^2$; upper bound: $46.6125$ cm$^2$")).toBe(true);
    for (const typed of ["half", "a half"]) expect(answerMatches(typed, "$\\frac{1}{2}$ of the bottle")).toBe(true);
    expect(answerMatches("C", "Bottle C")).toBe(true);
    expect(answerMatches("B", "Bottle C")).toBe(false);
  });

  it("reads a recurring decimal and a temperature written with \\degree", () => {
    const want = "$0.\\overline{45}$";
    for (const typed of ["0.45 recurring", "0.(45)", "0.4545...", "0.454545", "0.4545…"]) expect(answerMatches(typed, want)).toBe(true);
    for (const typed of ["0.45", "0.4545", "0.46 recurring", "0.(54)"]) expect(answerMatches(typed, want)).toBe(false);
    expect(answerMatches("0.1(6)", "$0.1\\dot{6}$")).toBe(true);
    for (const typed of ["8", "8°C", "8 degrees"]) expect(answerMatches(typed, "$8\\degree\\text{C}$")).toBe(true);
    expect(answerMatches("-8", "$8\\degree\\text{C}$")).toBe(false);
  });

  it("reads a square root around a fraction", () => {
    const want = "$r=\\sqrt{\\frac{A}{\\pi}}$";
    for (const typed of ["r = √(A/π)", "sqrt(A/pi)", "√(A/π)"]) expect(answerMatches(typed, want)).toBe(true);
    for (const typed of ["√A/π", "r = A/π"]) expect(answerMatches(typed, want)).toBe(false);
  });

  it("does not take an equation for the number after its last '='", () => {
    expect(answerMatches("8x + 6y = 100", "$8x-6y=100$")).toBe(false);
    expect(answerMatches("3", "$x=-3$ or $x=3$")).toBe(false);
    expect(answerMatches("x = 3", "$x=-3$ or $x=3$")).toBe(false);
    expect(answerMatches("x + y = 10", "$10$")).toBe(true);
    expect(answerMatches("k = 1/4", "$\\frac{1}{4}$")).toBe(true);
  });

  it("keeps a minus sign in function notation, and the order of a table of values", () => {
    expect(answerMatches("y = f(-x)", "$y=-f(x)$")).toBe(false);
    expect(answerMatches("y=-f(x)", "$y=-f(x)$")).toBe(true);
    expect(answerMatches("1, -1, 5", "$-1, 1, 5$")).toBe(false);
    expect(answerMatches("-1, 1, 5", "$-1, 1, 5$")).toBe(true);
    expect(answerMatches("-3, -1/2", "$x = -\\frac{1}{2}$ or $x = -3$")).toBe(true);
  });

  it("accepts brackets multiplied in another order, but not an expanded answer", () => {
    for (const typed of ["(x+3)(x+2)", "(x + 2)(x + 3)", "(3+x)(2+x)"]) expect(answerMatches(typed, "$(x+2)(x+3)$")).toBe(true);
    expect(answerMatches("4(x+3)(x-3)", "$4(x-3)(x+3)$")).toBe(true);
    expect(answerMatches("(2x+3)(3x+1)", "$(3x+1)(2x+3)$")).toBe(true);
    for (const typed of ["x^2+5x+6", "(x+2)(x-3)", "2(x+2)(x+3)"]) expect(answerMatches(typed, "$(x+2)(x+3)$")).toBe(false);
  });

  it("accepts the answer without the label or unit after it", () => {
    for (const typed of ["18a + 11b", "11b + 18a", "18a+11b beads"]) expect(answerMatches(typed, "$18a + 11b$ beads")).toBe(true);
    expect(answerMatches("29ab", "$18a + 11b$ beads")).toBe(false);
    for (const typed of ["-1", "-1°C", "−1 °C"]) expect(answerMatches(typed, "$-1$ °C")).toBe(true);
    for (const typed of ["200", "200 m/min"]) expect(answerMatches(typed, "200 m/min")).toBe(true);
    for (const typed of ["(3x-2) by (4x+3)", "3x-2 and 4x+3", "(4x+3) by (3x-2)"]) expect(answerMatches(typed, "$(3x-2)$ metres by $(4x+3)$ metres")).toBe(true);
    expect(answerMatches("(3x+2) by (4x-3)", "$(3x-2)$ metres by $(4x+3)$ metres")).toBe(false);
  });

  it("reads a point given as x = and y =, and an inequality written the other way round", () => {
    for (const typed of ["x = 5, y = 3", "x=5 y=3", "x = 5 and y = 3"]) expect(answerMatches(typed, "$(5,3)$")).toBe(true);
    expect(answerMatches("x = 3, y = 5", "$(5,3)$")).toBe(false);
    expect(answerMatches("5 < x", "$x > 5$; open circle at $5$, shade to the right")).toBe(true);
    expect(answerMatches("5 > x", "$x > 5$; open circle at $5$, shade to the right")).toBe(false);
  });

  it("accepts either value of an answer given two ways, without its number-line description", () => {
    const want = "$7$ booklets; $n \\leq 7$, filled circle at $7$, shade to the left";
    for (const typed of ["7", "7 booklets", "n ≤ 7", "n <= 7"]) expect(answerMatches(typed, want)).toBe(true);
    for (const typed of ["8", "n < 7"]) expect(answerMatches(typed, want)).toBe(false);
  });

  it("accepts the equation of a line in an equivalent form, keeping y = mx + c when asked for", () => {
    const slope = "$y = -\\frac{3}{2}x + \\frac{7}{2}$";
    for (const typed of ["y = -3/2x + 7/2", "y = -1.5x + 3.5", "y = (7 - 3x)/2", "y = 3.5 - 1.5x"]) expect(answerMatches(typed, slope)).toBe(true);
    for (const typed of ["3x + 2y = 7", "y = 3/2x + 7/2", "x = -2/3y + 7/3"]) expect(answerMatches(typed, slope)).toBe(false);
    const general = "$8x-6y=100$";
    for (const typed of ["8x - 6y = 100", "4x - 3y = 50", "-4x + 3y = -50", "y = 4/3x - 50/3", "6y = 8x - 100"]) expect(answerMatches(typed, general)).toBe(true);
    for (const typed of ["8x + 6y = 100", "4x - 3y = 25"]) expect(answerMatches(typed, general)).toBe(false);
    expect(answerMatches("C = 3g + 5", "$C = 3g + 5$")).toBe(true);
    expect(answerMatches("C = 5g + 3", "$C = 3g + 5$")).toBe(false);
    // Making x the subject is not the same as making y the subject.
    expect(answerMatches("y = x + 6", "$x=y-6$")).toBe(false);
  });

  it("reads \\left( as a bracket, not as ≤ followed by 'ft'", () => {
    expect(plainAnswer("$8\\left(n+1\\right)$")).toBe("8(n+1)");
  });

  it("reads a number in words, with or without 'and', but not a list as a sum", () => {
    expect(numberFromWords("four thousand five hundred and sixty-seven")).toBe(4567);
    expect(numberFromWords("minus twelve point five")).toBe(-12.5);
    expect(numberFromWords("seven and eight")).toBeNull();
    expect(numberFromWords("x = 4")).toBeNull();
  });
});

describe("statistics answers", () => {
  it("tells one group from another", () => {
    expect(answerMatches("Group B", "Group B")).toBe(true);
    expect(answerMatches("Group A", "Group B")).toBe(false);
  });
  it("reads a rate with minutes in it as its number", () => {
    expect(answerMatches("3", "3 students per minute")).toBe(true);
    expect(answerMatches("30", "3 students per minute")).toBe(false);
  });
  it("takes a class written by its ends", () => {
    expect(answerMatches("10-20", "$10\\leq s<20$")).toBe(true);
    expect(answerMatches("20 to 30", "$20<t\\leq30$ minutes")).toBe(true);
    expect(answerMatches("20-30", "$10\\leq s<20$")).toBe(false);
  });
  it("takes a name in the plural, and a number and a half", () => {
    expect(answerMatches("bananas", "Banana")).toBe(true);
    expect(answerMatches("apples", "Banana")).toBe(false);
    expect(answerMatches("3 and a half", "3.5 stars")).toBe(true);
    expect(answerMatches("4 and a half", "3.5 stars")).toBe(false);
  });
  it("takes an amount in thousands written out", () => {
    expect(answerMatches("£10,500", "$10.5$ thousand pounds")).toBe(true);
    expect(answerMatches("10500", "$10.5$ thousand pounds")).toBe(true);
    expect(answerMatches("10000", "$10.5$ thousand pounds")).toBe(false);
  });
});

describe("ratio and measures answers", () => {
  it("reads euros, yen and dollars, and turns down another currency", () => {
    expect(answerMatches("36", "€36")).toBe(true);
    expect(answerMatches("36 euros", "€36")).toBe(true);
    expect(answerMatches("5,400 yen", "¥5400")).toBe(true);
    expect(answerMatches("£36", "€36")).toBe(false);
    expect(answerMatches("€18", "$18")).toBe(false);
  });
  it("reads pence and pounds both ways", () => {
    expect(answerMatches("£0.35", "35p")).toBe(true);
    expect(answerMatches("35", "35p")).toBe(true);
    expect(answerMatches("180p", "£1.80")).toBe(true);
    expect(answerMatches("3.5p", "35p")).toBe(false);
    expect(answerMatches("£35", "35p")).toBe(false);
  });
  it("converts between units of one kind, and turns down the wrong size", () => {
    expect(answerMatches("3600 m", "$3.6\\text{ km}$")).toBe(true);
    expect(answerMatches("20 N/m²", "$20\\text{ Pa}$")).toBe(true);
    expect(answerMatches("20", "$20\\text{ Pa}$")).toBe(true);
    expect(answerMatches("3.6 m", "$3.6\\text{ km}$")).toBe(false);
  });
  it("reads a ratio with 'to', and a choice named by its size", () => {
    expect(answerMatches("2 to 3", "$2:3$")).toBe(true);
    expect(answerMatches("3 to 2", "$2:3$")).toBe(false);
    expect(answerMatches("1500 ml", "The $1.5$ litre bottle")).toBe(true);
    expect(answerMatches("900 ml", "The $1.5$ litre bottle")).toBe(false);
  });
});

describe("ratio answers with two parts", () => {
  it("takes an amount per unit without the unit, and a rate alone", () => {
    expect(answerMatches("7p", "£0.07 per 100 g")).toBe(true);
    expect(answerMatches("70p", "£0.07 per 100 g")).toBe(false);
    expect(answerMatches("1.25", "£1 = $1.25")).toBe(true);
    expect(answerMatches("$1.25", "£1 = $1.25")).toBe(true);
    expect(answerMatches("0.8", "£1 = $1.25")).toBe(false);
  });
  it("takes a choice and how much by", () => {
    expect(answerMatches("France by £2", "France, by £2")).toBe(true);
    expect(answerMatches("USA by £2", "France, by £2")).toBe(false);
    expect(answerMatches("bank by $2.50", "The bank, by $2.50")).toBe(true);
  });
  it("wants parts named by different letters in order, roots of one letter in any", () => {
    expect(answerMatches("4.5, 45", "$k=4.5$, $y=45$")).toBe(true);
    expect(answerMatches("45, 4.5", "$k=4.5$, $y=45$")).toBe(false);
    expect(answerMatches("5, 4", "$x=4$ or $x=5$")).toBe(true);
  });
});

describe("probability answers", () => {
  const Q = "A bag has 2 red and 3 blue counters. What is the probability that a counter is red?";
  it("are right as a fraction, a decimal or a percentage when no form is asked for", () => {
    expect(answerMatches("40%", "$\\frac{2}{5}$", Q)).toBe(true);
    expect(answerMatches("0.4", "$\\frac{2}{5}$", Q)).toBe(true);
    expect(answerMatches("2:5", "$\\frac{2}{5}$", Q)).toBe(false);
    expect(answerMatches("60%", "$\\frac{2}{5}$", Q)).toBe(false);
  });
  it("take a decimal that does not end to 3 significant figures, or recurring", () => {
    expect(answerMatches("0.222", "$\\frac{2}{9}$", Q)).toBe(true);
    expect(answerMatches("0.2 recurring", "$\\frac{2}{9}$", Q)).toBe(true);
    expect(answerMatches("22.2%", "$\\frac{2}{9}$", Q)).toBe(true);
    expect(answerMatches("0.22", "$\\frac{2}{9}$", Q)).toBe(false);
    expect(answerMatches("0.223", "$\\frac{2}{9}$", Q)).toBe(false);
  });
  it("must be in the form the question asks for", () => {
    expect(answerMatches("0.25", "$25\\%$", "Work out the relative frequency of a win as a percentage.")).toBe(false);
    expect(answerMatches("40%", "$\\frac{2}{5}$", "Write 2/5 as a percentage.")).toBe(false);
    expect(answerMatches("40%", "$\\frac{2}{5}$")).toBe(false);
  });
});

describe("yes or no, and profit or loss", () => {
  it("takes a yes or no with its reason after it", () => {
    expect(answerMatches("Yes, it is biased", "Yes")).toBe(true);
    expect(answerMatches("No, it is not", "Yes")).toBe(false);
  });
  it("wants a profit or loss to say which", () => {
    expect(answerMatches("a loss of £100", "£100 loss")).toBe(true);
    expect(answerMatches("-£100", "£100 loss")).toBe(true);
    expect(answerMatches("£100", "£100 loss")).toBe(false);
    expect(answerMatches("£100 profit", "£100 loss")).toBe(false);
  });
  it("reads P( ) as a probability question", () => {
    expect(answerMatches("52%", "$0.52$", "P(A) = x, P(B) = 2x and P(A and B) = 0.08. Find P(A or B).")).toBe(true);
  });
});

describe("transformation answers", () => {
  const E = "Reflection in the line $x=2$";
  it("must name the same transformation and the same line", () => {
    expect(answerMatches("reflect in x = 2", E)).toBe(true);
    expect(answerMatches("reflection, x=2", E)).toBe(true);
    expect(answerMatches("reflection in y = 2", E)).toBe(false);
    expect(answerMatches("reflection in x = -2", E)).toBe(false);
    expect(answerMatches("x = 2", E)).toBe(false);
    expect(answerMatches("2", E)).toBe(false);
  });
  it("reads an axis without its hyphen", () => {
    expect(answerMatches("reflection in y axis", "Reflection in the $y$-axis")).toBe(true);
    expect(answerMatches("reflection in x axis", "Reflection in the $y$-axis")).toBe(false);
  });
});

describe("words and symbols for numbers", () => {
  it("reads ordinals and one-character fractions", () => {
    expect(answerMatches("third", "Third quadrant")).toBe(true);
    expect(answerMatches("3rd quadrant", "Third quadrant")).toBe(true);
    expect(answerMatches("second", "Third quadrant")).toBe(false);
    expect(answerMatches("½b − a", "$\\frac{1}{2}\\mathbf{b}-\\mathbf{a}$")).toBe(true);
  });
});

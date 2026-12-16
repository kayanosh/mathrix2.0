import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "partial-fractions";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Adding and subtracting algebraic fractions",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "Simplify fully $\\dfrac{2x^2 + 5x - 3}{x^2 - 9}$.",
    answer: "$\\dfrac{2x - 1}{x - 3}$",
    accept: { kind: "expression", expr: "(2x - 1)/(x - 3)", form: "simplified" },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Partial fractions",
    set: "warm-up",
    marks: 3,
    calculator: false,
    question: "Express $\\dfrac{5x + 1}{(x-1)(x+2)}$ in partial fractions.",
    answer: "$\\dfrac{2}{x-1} + \\dfrac{3}{x+2}$",
    accept: { kind: "expression", expr: "2/(x - 1) + 3/(x + 2)", form: "partial-fractions" },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Algebraic division",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "Find the remainder when $2x^3 - 3x^2 + 4x - 5$ is divided by $(2x - 1)$.",
    answer: "$-\\dfrac{7}{2}$",
    accept: { kind: "exact", expr: "-7/2" },
    check: { kind: "value", expr: "2*(1/2)^3 - 3*(1/2)^2 + 4*(1/2) - 5" },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Repeated factors",
    set: "warm-up",
    marks: 3,
    calculator: false,
    question:
      "Given that $\\dfrac{3x - 5}{(x-1)^2} \\equiv \\dfrac{A}{x-1} + \\dfrac{B}{(x-1)^2}$, find the values of the constants $A$ and $B$. Give the value of $B$ as your answer.",
    answer: "$B = -2$, with $A = 3$, so the fraction is $\\dfrac{3}{x-1} - \\dfrac{2}{(x-1)^2}$",
    accept: { kind: "number", value: -2 },
    // B is the numerator at x = 1 (multiply through by (x − 1)²).
    check: { kind: "value", expr: "3*1 - 5" },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Partial fractions",
    set: "practice",
    marks: 4,
    calculator: false,
    question: "Express $\\dfrac{4x^2 + x - 2}{x(x-1)(x+2)}$ in partial fractions.",
    answer: "$\\dfrac{1}{x} + \\dfrac{1}{x-1} + \\dfrac{2}{x+2}$",
    accept: { kind: "expression", expr: "1/x + 1/(x - 1) + 2/(x + 2)", form: "partial-fractions" },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Repeated factors",
    set: "practice",
    marks: 5,
    calculator: false,
    question:
      "Given that $\\dfrac{x^2 - 4x + 13}{(x+1)(x-2)^2} \\equiv \\dfrac{A}{x+1} + \\dfrac{B}{x-2} + \\dfrac{C}{(x-2)^2}$, find the values of the constants $A$, $B$ and $C$. Give the value of $B$ as your answer.",
    answer: "$B = -1$, with $A = 2$ and $C = 3$, so the fraction is $\\dfrac{2}{x+1} - \\dfrac{1}{x-2} + \\dfrac{3}{(x-2)^2}$",
    accept: { kind: "number", value: -1 },
    // Comparing x² coefficients, A + B = 1, and A = 18/9 by substituting x = −1.
    check: { kind: "value", expr: "1 - ((-1)^2 - 4*(-1) + 13)/(-1 - 2)^2" },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Algebraic division",
    set: "practice",
    marks: 5,
    calculator: false,
    question:
      "Express $\\dfrac{2x^2 - x + 2}{(x-1)(x+2)}$ in the form $A + \\dfrac{B}{x-1} + \\dfrac{C}{x+2}$, where $A$, $B$ and $C$ are constants.",
    answer: "$2 + \\dfrac{1}{x-1} - \\dfrac{4}{x+2}$",
    accept: { kind: "expression", expr: "2 + 1/(x - 1) - 4/(x + 2)", form: "partial-fractions" },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Adding and subtracting algebraic fractions",
    set: "practice",
    marks: 3,
    calculator: false,
    question: "Express $\\dfrac{2x}{x^2 - 1} - \\dfrac{1}{x-1}$ as a single fraction in its simplest form.",
    answer: "$\\dfrac{1}{x+1}$",
    accept: { kind: "expression", expr: "1/(x + 1)", form: "single-fraction" },
    // d/dx of ln|x² − 1| − ln|x − 1| is the question's expression.
    check: { kind: "derivative", f: "ln(abs(x^2 - 1)) - ln(abs(x - 1))" },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Partial fractions",
    set: "exam",
    marks: 7,
    calculator: false,
    question:
      "$f(x) = \\dfrac{x + 11}{(x-1)(x+3)}$, $x > 1$. (a) Express $f(x)$ in partial fractions. (b) Hence find the exact value of $\\displaystyle\\int_2^5 f(x)\\,dx$, giving your answer in the form $\\ln k$, where $k$ is an integer.",
    answer: "$\\ln 25$, using $f(x) = \\dfrac{3}{x-1} - \\dfrac{2}{x+3}$",
    accept: { kind: "exact", expr: "ln(25)" },
    check: { kind: "definite", f: "(x + 11)/((x - 1)(x + 3))", a: "2", b: "5" },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Repeated factors",
    set: "exam",
    marks: 8,
    calculator: false,
    question:
      "$f(x) = \\dfrac{2x^2 + x + 2}{x^2(x+1)}$, $x > 0$. (a) Express $f(x)$ in the form $\\dfrac{A}{x} + \\dfrac{B}{x^2} + \\dfrac{C}{x+1}$. (b) Hence show that $\\displaystyle\\int_1^2 f(x)\\,dx$ can be written as $a + \\ln b$, where $a$ and $b$ are rational, and find $a + \\ln b$.",
    answer: "$1 + \\ln\\dfrac{27}{16}$, using $f(x) = -\\dfrac{1}{x} + \\dfrac{2}{x^2} + \\dfrac{3}{x+1}$",
    accept: { kind: "exact", expr: "1 + ln(27/16)" },
    check: { kind: "definite", f: "(2x^2 + x + 2)/(x^2 (x + 1))", a: "1", b: "2" },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Algebraic division",
    set: "exam",
    marks: 7,
    calculator: false,
    question:
      "$f(x) = \\dfrac{3x^2 - 2x - 2}{(x-2)(x+1)}$. (a) Express $f(x)$ in the form $A + \\dfrac{B}{x-2} + \\dfrac{C}{x+1}$. (b) Hence find $\\displaystyle\\int f(x)\\,dx$.",
    answer: "$3x + 2\\ln|x-2| - \\ln|x+1| + c$, using $f(x) = 3 + \\dfrac{2}{x-2} - \\dfrac{1}{x+1}$",
    accept: { kind: "integral", expr: "3x + 2ln(abs(x - 2)) - ln(abs(x + 1))" },
    check: { kind: "integral", f: "(3x^2 - 2x - 2)/((x - 2)(x + 1))" },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Adding and subtracting algebraic fractions",
    set: "exam",
    marks: 6,
    calculator: false,
    question:
      "By first writing the left-hand side as a single fraction, solve the equation $\\dfrac{3}{x-1} - \\dfrac{2}{x+1} = 1$. Give the solutions as your answer.",
    answer: "$x = -2$ or $x = 3$",
    accept: { kind: "set", values: ["-2", "3"] },
    check: { kind: "roots", f: "3/(x - 1) - 2/(x + 1) - 1", range: [-10, 10] },
  },

  // ── From Year 12 Algebraic methods: adding, dividing and solving with algebraic fractions are Year 13 work ──
  {
    id: `${topic}-p5`,
    topic,
    subtopic: "Adding and subtracting algebraic fractions",
    set: "practice",
    marks: 3,
    calculator: false,
    question: "Write $\\dfrac{3}{x + 1} - \\dfrac{2}{x - 2}$ as a single fraction in its simplest form.",
    answer: "$\\dfrac{x - 8}{(x + 1)(x - 2)}$",
    accept: { kind: "expression", expr: "(x - 8)/((x + 1)(x - 2))", form: "single-fraction" },
  },
  {
    id: `${topic}-e5`,
    topic,
    subtopic: "Simplifying algebraic fractions",
    set: "exam",
    marks: 5,
    calculator: false,
    question: "Simplify fully $\\dfrac{x^2 + x - 12}{2x^2 - 9x + 9} \\div \\dfrac{x^2 + 4x}{6x - 9}$.",
    answer: "$\\dfrac{3}{x}$",
    accept: { kind: "expression", expr: "3/x", form: "simplified" },
  },
  {
    id: `${topic}-e6`,
    topic,
    subtopic: "Adding and subtracting algebraic fractions",
    set: "exam",
    marks: 7,
    calculator: false,
    question:
      "By first writing the left-hand side as a single fraction in its simplest form, solve the equation $\\dfrac{2x}{x + 2} - \\dfrac{3}{x - 1} + \\dfrac{9}{x^2 + x - 2} = \\dfrac{1}{2}$.",
    answer: "$x = \\dfrac{8}{3}$",
    accept: { kind: "set", values: ["8/3"] },
    check: { kind: "roots", f: "2x/(x + 2) - 3/(x - 1) + 9/(x^2 + x - 2) - 1/2", range: [1.5, 10] },
  },
];

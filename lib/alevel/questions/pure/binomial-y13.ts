import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "binomial-y13";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Expanding (1 + x)^n",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "Find the coefficient of $x^3$ in the binomial expansion of $(1 + x)^{\\frac{1}{2}}$.",
    answer: "$\\dfrac{1}{16}$",
    accept: { kind: "exact", expr: "1/16" },
    check: { kind: "value", expr: "(1/2)*(-1/2)*(-3/2)/6" },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Expanding (1 + x)^n",
    set: "warm-up",
    marks: 3,
    calculator: false,
    question: "Find the binomial expansion of $\\sqrt{1 + 2x}$, up to and including the term in $x^3$.",
    answer: "$1 + x - \\dfrac{1}{2}x^2 + \\dfrac{1}{2}x^3$",
    accept: { kind: "expression", expr: "1 + x - x^2/2 + x^3/2" },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Validity of an expansion",
    set: "warm-up",
    marks: 1,
    calculator: false,
    question: "State the set of values of $x$ for which the binomial expansion of $(1 - 3x)^{-2}$ is valid.",
    answer: "$-\\dfrac{1}{3} < x < \\dfrac{1}{3}$, that is, $|x| < \\dfrac{1}{3}$",
    accept: { kind: "interval", intervals: [[-1 / 3, 1 / 3, false, false]] },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Expanding (a + bx)^n",
    set: "warm-up",
    marks: 3,
    calculator: false,
    question: "Find the first three terms, in ascending powers of $x$, of the binomial expansion of $\\sqrt{4 + x}$.",
    answer: "$2 + \\dfrac{1}{4}x - \\dfrac{1}{64}x^2$",
    accept: { kind: "expression", expr: "2 + x/4 - x^2/64", form: "expanded" },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Expanding (a + bx)^n",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "In the binomial expansion of $(2 + kx)^{-2}$, where $k$ is a constant, the coefficient of $x$ is $-\\dfrac{3}{4}$. Find the value of $k$, and hence find the coefficient of $x^2$. Give the coefficient of $x^2$ as your answer.",
    answer: "$\\dfrac{27}{16}$, with $k = 3$",
    accept: { kind: "exact", expr: "27/16" },
    check: { kind: "value", expr: "2^(-2)*((-2)*(-3)/2)*(3/2)^2" },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Expanding (1 + x)^n",
    set: "practice",
    marks: 4,
    calculator: false,
    question: "Find the binomial expansion of $\\dfrac{1}{\\sqrt{1 - 2x}}$, up to and including the term in $x^3$.",
    answer: "$1 + x + \\dfrac{3}{2}x^2 + \\dfrac{5}{2}x^3$",
    accept: { kind: "expression", expr: "1 + x + 3x^2/2 + 5x^3/2" },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Validity of an expansion",
    set: "practice",
    marks: 5,
    calculator: false,
    question:
      "(a) Find the binomial expansion of $\\sqrt{1 - 4x}$, up to and including the term in $x^2$, and state the values of $x$ for which it is valid. (b) By substituting $x = 0.01$, and noting that $\\sqrt{0.96} = \\dfrac{2\\sqrt{6}}{5}$, find an approximation to $\\sqrt{6}$, giving your answer to 4 decimal places.",
    answer: "$2.4495$, from $\\sqrt{1 - 4x} \\approx 1 - 2x - 2x^2$, valid for $|x| < \\dfrac{1}{4}$",
    accept: { kind: "number", value: 2.4495, dp: 4 },
    check: { kind: "value", expr: "5/2*(1 - 2*0.01 - 2*0.01^2)" },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Using partial fractions",
    set: "practice",
    marks: 5,
    calculator: false,
    question:
      "$f(x) = \\dfrac{3}{(1 + x)(1 - 2x)}$. (a) Express $f(x)$ in partial fractions. (b) Hence find the coefficient of $x^3$ in the binomial expansion of $f(x)$.",
    answer: "$15$, using $f(x) = \\dfrac{1}{1 + x} + \\dfrac{2}{1 - 2x}$",
    accept: { kind: "number", value: 15 },
    check: { kind: "value", expr: "(-1)^3 + 2*2^3" },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Using partial fractions",
    set: "exam",
    marks: 8,
    calculator: false,
    question:
      "$f(x) = \\dfrac{4 - 5x}{(1 + x)(2 - x)}$. (a) Express $f(x)$ in partial fractions. (b) Hence find the binomial expansion of $f(x)$, in ascending powers of $x$, up to and including the term in $x^2$. (c) State the values of $x$ for which the expansion is valid. Give your answer to (b) as your answer.",
    answer: "$2 - \\dfrac{7}{2}x + \\dfrac{11}{4}x^2$, using $f(x) = \\dfrac{3}{1 + x} - \\dfrac{2}{2 - x}$, valid for $|x| < 1$",
    accept: { kind: "expression", expr: "2 - 7x/2 + 11x^2/4", form: "expanded" },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Expanding (a + bx)^n",
    set: "exam",
    marks: 7,
    calculator: false,
    question:
      "(a) Find the binomial expansion of $(8 + 3x)^{\\frac{1}{3}}$, in ascending powers of $x$, up to and including the term in $x^2$. (b) Use your expansion, with a suitable value of $x$, to find an approximation to $\\sqrt[3]{8.3}$, giving your answer to 6 significant figures.",
    answer: "$2.02469$, from $(8 + 3x)^{\\frac{1}{3}} \\approx 2 + \\dfrac{1}{4}x - \\dfrac{1}{32}x^2$ with $x = 0.1$",
    accept: { kind: "number", value: 2.0246875, sf: 6 },
    check: { kind: "value", expr: "2 + 0.1/4 - 0.1^2/32" },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Expanding (1 + x)^n",
    set: "exam",
    marks: 7,
    calculator: false,
    question:
      "(a) Find the binomial expansion of $(1 - 2x)^{-2}$, up to and including the term in $x^3$. (b) Hence find the expansion of $\\dfrac{1 + x}{(1 - 2x)^2}$, up to and including the term in $x^3$. (c) State the values of $x$ for which the expansion in (b) is valid. Give your answer to (b) as your answer.",
    answer: "$1 + 5x + 16x^2 + 44x^3$, from $(1 - 2x)^{-2} = 1 + 4x + 12x^2 + 32x^3 + \\cdots$, valid for $|x| < \\dfrac{1}{2}$",
    accept: { kind: "expression", expr: "1 + 5x + 16x^2 + 44x^3" },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Validity of an expansion",
    set: "exam",
    marks: 8,
    calculator: false,
    question:
      "(a) Find the binomial expansion of $\\sqrt{\\dfrac{1 + x}{1 - x}}$, in ascending powers of $x$, up to and including the term in $x^2$. (b) State the values of $x$ for which the expansion is valid. (c) Show that, when $x = \\dfrac{1}{7}$, the exact value of $\\sqrt{\\dfrac{1 + x}{1 - x}}$ is $\\dfrac{2\\sqrt{3}}{3}$. Hence use your expansion to find an approximation to $\\sqrt{3}$, giving your answer as a fraction. Give your approximation to $\\sqrt{3}$ as your answer.",
    answer: "$\\dfrac{339}{196}$ (or $\\dfrac{196}{113}$), from $\\sqrt{\\dfrac{1 + x}{1 - x}} \\approx 1 + x + \\dfrac{1}{2}x^2$, valid for $|x| < 1$, and $\\dfrac{2\\sqrt{3}}{3} \\approx \\dfrac{113}{98}$",
    // (2√3)/3 ≈ 113/98 gives √3 ≈ 339/196; writing it as 2/√3 gives 196/113: both are right.
    accept: { kind: "exact", expr: "339/196", or: ["196/113"] },
    check: { kind: "value", expr: "3/2*(1 + 1/7 + (1/7)^2/2)" },
  },
];

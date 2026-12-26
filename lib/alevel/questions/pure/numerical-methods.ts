import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "numerical-methods";

/** The first Newton-Raphson step for ln x + x − 3 = 0 from x₀ = 2. */
const NR1 = "(2 - (ln(2) - 1)/1.5)";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Locating roots",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "Show that the equation $x^3 - 3x - 5 = 0$ has a root between $x = 2$ and $x = 3$.",
    answer:
      "Let $f(x) = x^3 - 3x - 5$. Then $f(2) = 8 - 6 - 5 = -3 < 0$ and $f(3) = 27 - 9 - 5 = 13 > 0$. There is a change of sign and $f$ is continuous, so there is a root between $x = 2$ and $x = 3$.",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Iteration",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question:
      "Using the iteration formula $x_{n+1} = \\sqrt[3]{2x_n + 5}$ with $x_0 = 2$, find the value of $x_2$, giving your answer to 4 decimal places.",
    answer: "$x_2 = 2.0924$ (from $x_1 = 2.0801$)",
    accept: { kind: "number", value: 2.092350677797578, dp: 4 },
    check: { kind: "value", expr: "(2*9^(1/3) + 5)^(1/3)" },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "The Newton-Raphson method",
    set: "warm-up",
    marks: 3,
    calculator: false,
    question:
      "The equation $x^3 - 2x - 5 = 0$ has a root near $x = 2$. Taking $x_0 = 2$, apply the Newton-Raphson method once to find $x_1$.",
    answer: "$x_1 = 2.1$",
    accept: { kind: "number", value: 2.1 },
    check: { kind: "value", expr: "2 - (2^3 - 2*2 - 5)/(3*2^2 - 2)" },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "The trapezium rule",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "Use the trapezium rule with 2 strips to estimate $\\displaystyle\\int_0^2 2^x\\,dx$.",
    answer: "$4.5$",
    accept: { kind: "number", value: 4.5 },
    check: { kind: "value", expr: "0.5*1*(2^0 + 2*2^1 + 2^2)" },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Locating roots",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "The function $f$ is given by $f(x) = \\dfrac{3}{x - 2} + 1$, $x \\neq 2$. (a) Show that $f(1)$ and $f(3)$ have opposite signs. (b) Explain why this does not show that $f(x) = 0$ has a root between $x = 1$ and $x = 3$. (c) Solve $f(x) = 0$.",
    answer: "$x = -1$ ($f(1) = -2$ and $f(3) = 4$, but $f$ is not continuous at $x = 2$, so the change of sign comes from the asymptote, not a root)",
    accept: { kind: "number", value: -1 },
    check: { kind: "roots", f: "3/(x - 2) + 1", range: [-10, 10] },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Iteration",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "(a) Show that the equation $x^3 - 5x + 1 = 0$ can be written as $x = \\dfrac{x^3 + 1}{5}$. (b) Using the iteration $x_{n+1} = \\dfrac{x_n^3 + 1}{5}$ with $x_0 = 0.5$, find $x_1$, $x_2$ and $x_3$, to 4 decimal places. (c) Hence find the root $\\alpha$ that the iteration converges to, correct to 3 decimal places, and justify your answer with a change of sign.",
    answer: "$\\alpha = 0.202$ (the iterates are $0.2250$, $0.2023$, $0.2017$; $f(0.2015) > 0$ and $f(0.2025) < 0$)",
    accept: { kind: "number", value: 0.20163967572340463, dp: 3 },
    check: { kind: "roots", f: "x^3 - 5x + 1", range: [0, 1] },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "The Newton-Raphson method",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "The equation $\\ln x + x - 3 = 0$ has a single root. Taking $x_0 = 2$, apply the Newton-Raphson method twice to find $x_2$, giving your answer to 4 decimal places.",
    answer: "$x_2 = 2.2079$ (from $x_1 = 2.2046$)",
    accept: { kind: "number", value: 2.2079392279009724, dp: 4 },
    check: { kind: "value", expr: `${NR1} - (ln(${NR1}) + ${NR1} - 3)/(1/${NR1} + 1)` },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "The trapezium rule",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "(a) Use the trapezium rule with 4 strips to estimate $\\displaystyle\\int_0^1 e^{x^2}\\,dx$, giving your answer to 3 significant figures. (b) State, with a reason, whether your answer is an overestimate or an underestimate. Give your answer to (a) as your answer.",
    answer: "$1.49$, an overestimate, since the curve $y = e^{x^2}$ is convex for $0 \\le x \\le 1$",
    accept: { kind: "number", value: 1.4906788616988553, sf: 3 },
    check: { kind: "value", expr: "0.125*(1 + exp(1) + 2*(exp(0.0625) + exp(0.25) + exp(0.5625)))" },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Iteration",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "The function $f$ is given by $f(x) = x^3 - 3x^2 - 2$. (a) Show that the equation $f(x) = 0$ has a root $\\alpha$ between $x = 3$ and $x = 4$. (b) Show that $f(x) = 0$ can be written as $x = 3 + \\dfrac{2}{x^2}$. (c) Using the iteration $x_{n+1} = 3 + \\dfrac{2}{x_n^2}$ with $x_0 = 3$, find $x_1$, $x_2$ and $x_3$, to 4 decimal places. (d) By choosing a suitable interval, find $\\alpha$ correct to 3 decimal places.",
    answer: "$\\alpha = 3.196$ (the iterates are $3.2222$, $3.1926$, $3.1962$; $f(3.1955) < 0$ and $f(3.1965) > 0$)",
    accept: { kind: "number", value: 3.195823345445647, dp: 3 },
    check: { kind: "roots", f: "x^3 - 3x^2 - 2", range: [3, 4] },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "The Newton-Raphson method",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "The function $f$ is given by $f(x) = xe^x - 2$. (a) Find $f'(x)$. (b) Explain why $x_0 = -1$ cannot be used as a first approximation in the Newton-Raphson method. (c) Taking $x_0 = 1$, use the Newton-Raphson method to find the root of $f(x) = 0$, correct to 4 decimal places.",
    answer: "$x = 0.8526$ ($f'(x) = (x + 1)e^x$, which is $0$ at $x = -1$; the iterates are $0.8679$, $0.8528$, $0.8526$)",
    accept: { kind: "number", value: 0.8526055020137254, dp: 4 },
    check: { kind: "roots", f: "x*exp(x) - 2", range: [0, 2] },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Applications to modelling",
    set: "exam",
    marks: 6,
    calculator: true,
    question:
      "A car starts from rest. Its speed, $v$ m/s, is recorded every 10 seconds for one minute: at $t = 0, 10, 20, 30, 40, 50, 60$ the speeds are $0$, $8.2$, $13.5$, $16.1$, $17.4$, $18.0$ and $18.3$. (a) Use the trapezium rule with all of the data to estimate the distance the car travels in the minute, to 3 significant figures. (b) The graph of $v$ against $t$ is concave. State, with a reason, whether your estimate is an overestimate or an underestimate. Give your answer to (a) as your answer.",
    answer: "$824$ m, an underestimate: on a concave curve each trapezium lies below the curve",
    accept: { kind: "number", value: 823.5, sf: 3, units: "m" },
    check: { kind: "value", expr: "5*(0 + 18.3 + 2*(8.2 + 13.5 + 16.1 + 17.4 + 18.0))" },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "The trapezium rule",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "The curve $C$ has equation $y = x\\ln x$, $x > 0$. The region $R$ is bounded by $C$, the $x$-axis and the line $x = 3$, as shaded in the diagram. (a) Find the $x$-coordinate of the point where $C$ meets the $x$-axis. (b) Use the trapezium rule with 4 strips of equal width to estimate the area of $R$, giving your answer to 4 significant figures. (c) State, with a reason, whether your answer is an overestimate or an underestimate. Give your answer to (b) as your answer.",
    answer: "$2.967$ ($C$ meets the $x$-axis at $x = 1$; an overestimate, since $\\dfrac{d^2y}{dx^2} = \\dfrac{1}{x} > 0$, so $C$ is convex)",
    accept: { kind: "number", value: 2.9665686429848446, sf: 4 },
    check: { kind: "value", expr: "0.25*(1ln(1) + 3ln(3) + 2*(1.5ln(1.5) + 2ln(2) + 2.5ln(2.5)))" },
    diagram: {
      type: "graph",
      xRange: [0, 3.5],
      yRange: [-1, 4.5],
      curves: [{ expr: "x*ln(x)", label: "C", domain: [0.01, 3.5] }],
      shade: { curve: 0, from: 1, toX: 3 },
    },
  },
];

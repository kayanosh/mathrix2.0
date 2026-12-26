import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "parametric";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Parametric equations",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A curve has parametric equations $x = t + 2$, $y = t^2 - 1$. Find a Cartesian equation of the curve, in the form $y = ax^2 + bx + c$.",
    answer: "$y = x^2 - 4x + 3$",
    accept: { kind: "equation", expr: "y - (x^2 - 4x + 3)" },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Parametric equations",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A curve has parametric equations $x = t^2 + 1$, $y = 3t - 2$, $t > 0$. The point $P(10, k)$ lies on the curve. Find the value of $k$.",
    answer: "$k = 7$",
    accept: { kind: "number", value: 7 },
    check: { kind: "value", expr: "3*sqrt(10 - 1) - 2" },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Curve sketching",
    set: "warm-up",
    marks: 3,
    calculator: false,
    question:
      "The curve $C$ has parametric equations $x = 2t + 1$, $y = t^2 - t - 2$. Find the coordinates of the points where $C$ meets the $x$-axis.",
    answer: "$(-1, 0)$ and $(5, 0)$",
    accept: { kind: "coordinates", points: [["-1", "0"], ["5", "0"]] },
    check: { kind: "roots", f: "((x - 1)/2)^2 - (x - 1)/2 - 2", range: [-5, 10] },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Points of intersection",
    set: "warm-up",
    marks: 3,
    calculator: false,
    question:
      "The curve $C$ has parametric equations $x = t^2$, $y = 4t$. Find the coordinates of the points where $C$ meets the line $y = x + 3$.",
    answer: "$(1, 4)$ and $(9, 12)$",
    accept: { kind: "coordinates", points: [["1", "4"], ["9", "12"]] },
    check: { kind: "roots", f: "(x + 3)^2 - 16x", range: [-5, 20] },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Using trigonometric identities",
    set: "practice",
    marks: 3,
    calculator: false,
    question:
      "A curve has parametric equations $x = 2\\sin t$, $y = \\cos 2t$, $0 \\le t < 2\\pi$. Find a Cartesian equation of the curve in the form $y = f(x)$, and state the domain of $f$.",
    answer: "$y = 1 - \\dfrac{1}{2}x^2$, for $-2 \\le x \\le 2$",
    accept: { kind: "equation", expr: "y - (1 - x^2/2)" },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Using trigonometric identities",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "A curve has parametric equations $x = 1 + \\tan t$, $y = 2\\sec t$, $-\\dfrac{\\pi}{2} < t < \\dfrac{\\pi}{2}$. Find a Cartesian equation of the curve in the form $y^2 = f(x)$.",
    answer: "$y^2 = 4 + 4(x - 1)^2$",
    accept: { kind: "equation", expr: "y^2 - 4 - 4(x - 1)^2" },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Curve sketching",
    set: "practice",
    marks: 5,
    calculator: false,
    question:
      "The curve $C$ has parametric equations $x = \\ln t$, $y = t^2 - 4$, $t > 0$. (a) Find a Cartesian equation of $C$ in the form $y = f(x)$. (b) Find the exact coordinates of the points where $C$ meets the coordinate axes.",
    answer: "$(\\ln 2, 0)$ and $(0, -3)$ ($C$ is $y = e^{2x} - 4$)",
    accept: { kind: "coordinates", points: [["ln(2)", "0"], ["0", "-3"]] },
    check: { kind: "roots", f: "x*(exp(2x) - 4)", range: [-3, 3] },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Points of intersection",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "The curve $C$ has parametric equations $x = 3 + 2\\cos\\theta$, $y = 2\\sin\\theta - 1$, $0 \\le \\theta < 2\\pi$. Find the exact coordinates of the points where $C$ meets the $x$-axis.",
    answer: "$(3 - \\sqrt{3}, 0)$ and $(3 + \\sqrt{3}, 0)$",
    accept: { kind: "coordinates", points: [["3 - sqrt(3)", "0"], ["3 + sqrt(3)", "0"]] },
    check: { kind: "roots", f: "(x - 3)^2 + 1 - 4", range: [-1, 10] },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Points of intersection",
    set: "exam",
    marks: 6,
    calculator: false,
    question:
      "The curve $C$ has parametric equations $x = t^2$, $y = t^3 - 4t$, $t \\in \\mathbb{R}$. (a) Show that a Cartesian equation of $C$ is $y^2 = x(x - 4)^2$. (b) $C$ passes through one point twice. Find the coordinates of this point, and the values of $t$ there.",
    answer: "$(4, 0)$, where $t = -2$ and $t = 2$",
    accept: { kind: "coordinates", points: [["4", "0"]] },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Modelling with parametric equations",
    set: "exam",
    marks: 6,
    calculator: true,
    question:
      "A ball is struck from a point $O$ on horizontal ground. Its position $t$ seconds later is modelled by $x = 20t$, $y = 15t - 4.9t^2$, where $x$ m and $y$ m are its horizontal and vertical distances from $O$. (a) Find a Cartesian equation for the path of the ball. (b) Find the horizontal distance from $O$ to the point where the ball lands, to 3 significant figures.",
    answer: "$61.2$ m (the path is $y = \\dfrac{3}{4}x - \\dfrac{49}{4000}x^2$)",
    accept: { kind: "number", value: 61.224489795918366, sf: 3, units: "m" },
    check: { kind: "value", expr: "20*15/4.9" },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Using trigonometric identities",
    set: "exam",
    marks: 6,
    calculator: false,
    question:
      "The curve $C$ has parametric equations $x = \\sin t + \\cos t$, $y = \\sin t\\cos t$, $0 \\le t < 2\\pi$. (a) Find a Cartesian equation of $C$ in the form $y = f(x)$. (b) By writing $x$ in the form $R\\sin(t + \\alpha)$, find the set of possible values of $x$. Give your answer to (a) as your answer.",
    answer: "$y = \\dfrac{x^2 - 1}{2}$, for $-\\sqrt{2} \\le x \\le \\sqrt{2}$",
    accept: { kind: "equation", expr: "y - (x^2 - 1)/2" },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Modelling with parametric equations",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "A passenger on a big wheel is at the point with coordinates $(x, y)$, in metres, $t$ minutes after boarding, where $x = 60\\sin\\left(\\dfrac{\\pi t}{15}\\right)$ and $y = 65 - 60\\cos\\left(\\dfrac{\\pi t}{15}\\right)$. The $x$-axis is along the ground. (a) Find a Cartesian equation for the passenger's path, and describe it. (b) Find the greatest height of the passenger above the ground. (c) Find the first time at which the passenger is 95 m above the ground.",
    answer: "$t = 10$ minutes (the path is the circle $x^2 + (y - 65)^2 = 3600$, centre $(0, 65)$ and radius $60$ m; the greatest height is $125$ m)",
    accept: { kind: "number", value: 10, units: "minutes" },
    check: { kind: "roots", f: "65 - 60cos(pi*x/15) - 95", range: [0, 12] },
  },
];

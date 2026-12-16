import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "variable-acceleration";

// Checks are written in x, standing for the time t.
export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Functions of time",
    set: "warm-up",
    marks: 1,
    calculator: false,
    question:
      "A particle moves along a straight line. Its displacement from a fixed point $O$ at time $t$ seconds is $s$ metres, where $s = 2t^3 - 5t + 1$. Find the displacement of the particle when $t = 3$.",
    answer: "$40$ m",
    accept: { kind: "number", value: 40 },
    check: { kind: "value", expr: "2*3^3 - 5*3 + 1" },
    diagram: { type: "motion", points: [{ at: 0, label: "O" }], bodyAt: 1, bodyLabel: "P", gaps: [{ from: 0, to: 1, label: "s = 2t³ − 5t + 1" }] },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Using differentiation",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A particle moves along a straight line with velocity $v$ m s⁻¹ at time $t$ seconds, where $v = 3t^2 - 4t + 2$. Find the acceleration of the particle when $t = 2$.",
    answer: "$8$ m s⁻²",
    accept: { kind: "number", value: 8 },
    check: { kind: "gradient", f: "3x^2 - 4x + 2", at: "2" },
    diagram: { type: "motion", points: [{ at: 0, label: "O" }], bodyAt: 1, arrows: [{ at: 1, label: "v = 3t² − 4t + 2", dir: 1 }, { at: 1, label: "a", dir: 1, kind: "acceleration" }] },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Using integration",
    set: "warm-up",
    marks: 3,
    calculator: false,
    question:
      "A particle starts from a fixed point $O$ at time $t = 0$ and moves along a straight line with velocity $v$ m s⁻¹, where $v = 6t^2 + 2t$. Find its displacement from $O$ when $t = 2$.",
    answer: "$20$ m",
    accept: { kind: "number", value: 20 },
    check: { kind: "definite", f: "6x^2 + 2x", a: "0", b: "2" },
    diagram: { type: "motion", points: [{ at: 0, label: "O (t = 0)" }], bodyAt: 1, arrows: [{ at: 1, label: "v = 6t² + 2t", dir: 1 }], gaps: [{ from: 0, to: 1, label: "s" }] },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Functions of time",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A particle moves along a straight line with velocity $v$ m s⁻¹ at time $t$ seconds, where $v = t^2 - 7t + 10$. Find the times at which the particle is instantaneously at rest.",
    answer: "$t = 2$ and $t = 5$",
    accept: { kind: "set", values: ["2", "5"] },
    check: { kind: "roots", f: "x^2 - 7x + 10", range: [0, 20] },
    diagram: { type: "motion", points: [{ at: 0, label: "O" }], bodyAt: 1, arrows: [{ at: 1, label: "v = t² − 7t + 10", dir: 1 }] },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Using differentiation",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "A particle $P$ moves along a straight line. At time $t$ seconds its displacement from a fixed point $O$ is $s$ metres, where $s = t^3 - 6t^2 + 9t$. (a) Show that $P$ is instantaneously at rest when $t = 1$ and when $t = 3$. (b) Find the acceleration of $P$ when $t = 3$.",
    answer: "$6$ m s⁻²",
    accept: { kind: "number", value: 6 },
    check: { kind: "gradient", f: "3x^2 - 12x + 9", at: "3" },
    diagram: { type: "motion", points: [{ at: 0, label: "O" }], bodyAt: 1, bodyLabel: "P", gaps: [{ from: 0, to: 1, label: "s = t³ − 6t² + 9t" }] },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Using integration",
    set: "practice",
    marks: 5,
    calculator: false,
    question:
      "A particle moves along a straight line with acceleration $a$ m s⁻² at time $t$ seconds, where $a = 6t - 4$. When $t = 0$ the particle is at the fixed point $O$ and has velocity $3$ m s⁻¹. (a) Find an expression for the velocity of the particle at time $t$. (b) Find the displacement of the particle from $O$ when $t = 3$.",
    answer: "$18$ m (the velocity is $v = 3t^2 - 4t + 3$)",
    accept: { kind: "number", value: 18 },
    check: { kind: "definite", f: "3x^2 - 4x + 3", a: "0", b: "3" },
    diagram: { type: "motion", points: [{ at: 0, label: "O" }], bodyAt: 0, arrows: [{ at: 0, label: "3 m s⁻¹ at t = 0", dir: 1 }, { at: 0, label: "a = 6t − 4", dir: 1, kind: "acceleration" }] },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Maxima and minima problems",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "A particle moves along a straight line with velocity $v$ m s⁻¹ at time $t$ seconds, where $v = 1 + 8t - 2t^2$ for $0 \\leqslant t \\leqslant 5$. Use calculus to find the maximum velocity of the particle.",
    answer: "$9$ m s⁻¹, when $t = 2$",
    accept: { kind: "number", value: 9 },
    check: { kind: "value", expr: "1 + 8*2 - 2*2^2" },
    diagram: { type: "motion", points: [{ at: 0, label: "start" }], bodyAt: 1, arrows: [{ at: 1, label: "v = 1 + 8t − 2t²", dir: 1 }] },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Using integration",
    set: "practice",
    marks: 6,
    calculator: false,
    question:
      "A particle moves along a straight line with velocity $v$ m s⁻¹ at time $t$ seconds, where $v = t^2 - 4t + 3$, $t \\geqslant 0$. The particle changes direction during the first four seconds of its motion. Find the total distance travelled by the particle in the first four seconds.",
    answer: "$4$ m",
    accept: { kind: "number", value: 4 },
    check: { kind: "definite", f: "abs(x^2 - 4x + 3)", a: "0", b: "4" },
    diagram: { type: "motion", points: [{ at: 0, label: "start" }], bodyAt: 1, arrows: [{ at: 1, label: "v = t² − 4t + 3", dir: 1 }] },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Using integration",
    set: "exam",
    marks: 8,
    calculator: false,
    question:
      "A particle $P$ moves along a straight line. At time $t$ seconds, the velocity of $P$ is $v$ m s⁻¹, where $v = 2t^2 - 14t + 20$, $t \\geqslant 0$. (a) Find the times at which $P$ is instantaneously at rest. (b) Find the acceleration of $P$ when $t = 4$. (c) Find the total distance travelled by $P$ in the interval $0 \\leqslant t \\leqslant 6$.",
    answer: "$30$ m. (a) $t = 2$ and $t = 5$; (b) $2$ m s⁻²",
    accept: { kind: "number", value: 30 },
    // ∫₀² v dt − ∫₂⁵ v dt + ∫₅⁶ v dt, with F(t) = 2t³/3 − 7t² + 20t: 2F(2) − 2F(5) + F(6).
    check: { kind: "value", expr: "2*(2*2^3/3 - 7*2^2 + 20*2) - 2*(2*5^3/3 - 7*5^2 + 20*5) + (2*6^3/3 - 7*6^2 + 20*6)" },
    diagram: {
      type: "graph",
      xRange: [0, 6.5],
      yRange: [-6, 22],
      curves: [{ expr: "2x^2 - 14x + 20", domain: [0, 6] }],
      axes: { x: "t", y: "v" },
    },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Maxima and minima problems",
    set: "exam",
    marks: 7,
    calculator: false,
    question:
      "A particle $P$ moves along a straight line. At time $t$ seconds its displacement from a fixed point $O$ on the line is $s$ metres, where $s = t^3 - 9t^2 + 24t$, $0 \\leqslant t \\leqslant 5$. (a) Find the values of $t$ for which $P$ is instantaneously at rest. (b) Find the distance between the two points where $P$ is at rest. (c) Find the minimum value of the velocity of $P$.",
    answer: "$-3$ m s⁻¹, when $t = 3$. (a) $t = 2$ and $t = 4$; (b) $4$ m",
    accept: { kind: "number", value: -3 },
    check: { kind: "value", expr: "3*3^2 - 18*3 + 24" },
    diagram: {
      type: "graph",
      xRange: [0, 5.5],
      yRange: [-2, 24],
      curves: [{ expr: "x^3 - 9x^2 + 24x", domain: [0, 5] }],
      axes: { x: "t", y: "s" },
    },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Functions of time",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "Two particles $P$ and $Q$ leave a fixed point $O$ at time $t = 0$ and set off in the same direction along a straight line. At time $t$ seconds, $P$ has velocity $(6t - t^2)$ m s⁻¹ and $Q$ moves with constant velocity $5$ m s⁻¹. (a) Find expressions for the displacements of $P$ and $Q$ from $O$ at time $t$. (b) Find the times, for $t > 0$, at which $P$ and $Q$ are at the same point. Give your answers to 3 significant figures.",
    answer: "$t = 2.21$ and $t = 6.79$",
    accept: { kind: "set", values: ["(9 - sqrt(21))/2", "(9 + sqrt(21))/2"], tolerance: 0.005 },
    check: { kind: "roots", f: "3x^2 - x^3/3 - 5x", range: [0.5, 10] },
    diagram: { type: "motion", points: [{ at: 0, label: "O" }, { at: 1, label: "Q" }, { at: 1.7, label: "P" }], arrows: [{ at: 1, label: "5 m s⁻¹", dir: 1 }, { at: 1.7, label: "6t − t²", dir: 1 }] },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Using differentiation",
    set: "exam",
    marks: 7,
    calculator: false,
    question:
      "A particle $P$ moves along a straight line. At time $t$ seconds its displacement from a fixed point $O$ is $s$ metres, where $s = t^3 + pt^2 + qt$ and $p$ and $q$ are constants. Given that $P$ is instantaneously at rest when $t = 1$ and when $t = 5$, (a) find the values of $p$ and $q$, (b) find the acceleration of $P$ when $t = 4$.",
    answer: "$6$ m s⁻² ($p = -9$, $q = 15$)",
    accept: { kind: "number", value: 6 },
    check: { kind: "gradient", f: "3x^2 - 18x + 15", at: "4" },
    diagram: { type: "motion", points: [{ at: 0, label: "O" }], bodyAt: 1, bodyLabel: "P", gaps: [{ from: 0, to: 1, label: "s = t³ + pt² + qt" }] },
  },
];

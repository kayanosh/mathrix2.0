import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "binomial-distribution";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Probability distributions",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question: "The discrete random variable $X$ has probability function $P(X = x) = kx$ for $x = 1, 2, 3, 4$, where $k$ is a constant. Find the value of $k$.",
    answer: "$k = 0.1$, since $k(1 + 2 + 3 + 4) = 10k = 1$",
    accept: { kind: "number", value: 0.1 },
    check: { kind: "value", expr: "1/(1 + 2 + 3 + 4)" },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "The binomial distribution",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question: "Given that $X \\sim \\mathrm{B}(10, 0.3)$, find $P(X = 3)$. Give your answer to 4 decimal places.",
    answer: "$0.2668$, from $\\binom{10}{3}(0.3)^3(0.7)^7$",
    accept: { kind: "number", value: 0.266827932, dp: 4 },
    check: { kind: "binomial", n: 10, p: 0.3, from: 3, to: 3 },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Cumulative probabilities",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question: "Given that $X \\sim \\mathrm{B}(20, 0.4)$, find $P(X \\leqslant 9)$. Give your answer to 4 decimal places.",
    answer: "$0.7553$",
    accept: { kind: "number", value: 0.755337, dp: 4 },
    check: { kind: "binomial", n: 20, p: 0.4, from: 0, to: 9 },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Probability distributions",
    set: "warm-up",
    marks: 3,
    calculator: true,
    question:
      "The table shows the probability distribution of the discrete random variable $X$, where $k$ is a constant. Find $P(1 < X \\leqslant 3)$.",
    answer: "$0.65$. First $k = 1 - (0.2 + 0.35 + 0.15) = 0.3$, so $P(1 < X \\leqslant 3) = P(X = 2) + P(X = 3) = 0.35 + 0.3$",
    accept: { kind: "number", value: 0.65 },
    check: { kind: "value", expr: "0.35 + (1 - (0.2 + 0.35 + 0.15))" },
    diagram: {
      type: "table",
      headers: ["x", "1", "2", "3", "4"],
      rows: [["P(X = x)", "0.2", "0.35", "k", "0.15"]],
    },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "The binomial distribution",
    set: "practice",
    marks: 3,
    calculator: true,
    question: "A fair six-sided dice is rolled 12 times. Find the probability that it shows a six exactly 3 times. Give your answer to 4 decimal places.",
    answer: "$0.1974$. The number of sixes is $X \\sim \\mathrm{B}(12, \\frac{1}{6})$, and $P(X = 3) = \\binom{12}{3}\\left(\\frac{1}{6}\\right)^3\\left(\\frac{5}{6}\\right)^9$",
    accept: { kind: "number", value: 0.197396, dp: 4 },
    check: { kind: "binomial", n: 12, p: 1 / 6, from: 3, to: 3 },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Cumulative probabilities",
    set: "practice",
    marks: 3,
    calculator: true,
    question: "Given that $X \\sim \\mathrm{B}(25, 0.35)$, find $P(5 < X \\leqslant 10)$. Give your answer to 4 decimal places.",
    answer: "$0.6885$, from $P(X \\leqslant 10) - P(X \\leqslant 5)$",
    accept: { kind: "number", value: 0.688537, dp: 4 },
    check: { kind: "binomial", n: 25, p: 0.35, from: 6, to: 10 },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Cumulative probabilities",
    set: "practice",
    marks: 4,
    calculator: true,
    question:
      "20% of the visitors to a museum buy a guidebook. On one morning 30 visitors arrive, and each buys a guidebook independently of the others. Find the probability that at least 8 of them buy a guidebook. Give your answer to 4 decimal places.",
    answer: "$0.2392$. With $X \\sim \\mathrm{B}(30, 0.2)$, $P(X \\geqslant 8) = 1 - P(X \\leqslant 7)$",
    accept: { kind: "number", value: 0.239209, dp: 4 },
    check: { kind: "binomial", n: 30, p: 0.2, from: 8, to: 30 },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "The binomial distribution",
    set: "practice",
    marks: 4,
    calculator: true,
    question:
      "A gardener plants 20 seeds. Each seed fails to germinate with probability 0.15, independently of the others. Find the probability that at least 18 of the seeds germinate. Give your answer to 4 decimal places.",
    answer:
      "$0.4049$. The number that fail is $Y \\sim \\mathrm{B}(20, 0.15)$, and at least 18 germinate when $Y \\leqslant 2$: $P(Y \\leqslant 2) = 0.4049$",
    accept: { kind: "number", value: 0.404896, dp: 4 },
    check: { kind: "binomial", n: 20, p: 0.15, from: 0, to: 2 },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "The binomial distribution",
    set: "exam",
    marks: 6,
    calculator: true,
    question:
      "On any day, the probability that a particular train is late is 0.1. The random variable $X$ is the number of days on which the train is late in a period of 30 days. (a) State a suitable distribution to model $X$, and two assumptions needed for it. (b) Find $P(X = 4)$. (c) Find the probability that the train is late on more than 5 of the 30 days. Give your answer to (c) as your answer, to 4 decimal places.",
    answer:
      "$0.0732$. (a) $X \\sim \\mathrm{B}(30, 0.1)$, assuming the train is late independently on different days, and with the same probability, 0.1, every day. (b) $0.1771$. (c) $P(X > 5) = 1 - P(X \\leqslant 5) = 0.0732$",
    accept: { kind: "number", value: 0.07319, dp: 4 },
    check: { kind: "binomial", n: 30, p: 0.1, from: 6, to: 30 },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Cumulative probabilities",
    set: "exam",
    marks: 5,
    calculator: true,
    question:
      "A spinner lands on red with probability 0.25. It is spun $n$ times, and $X$ is the number of times it lands on red. (a) For $n = 20$, find $P(X \\leqslant 3)$. (b) Find the smallest value of $n$ for which the probability that the spinner lands on red at least once is greater than 0.95. Give your answer to (b) as your answer.",
    answer:
      "$n = 11$. (a) $0.2252$. (b) $P(X \\geqslant 1) = 1 - 0.75^n > 0.95$ needs $0.75^n < 0.05$, so $n > \\dfrac{\\ln 0.05}{\\ln 0.75} = 10.41$. Check: $0.75^{10} = 0.0563$ and $0.75^{11} = 0.0422$.",
    accept: { kind: "number", value: 11 },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "The binomial distribution",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "Eggs are packed in boxes of 12. Each egg is cracked with probability 0.05, independently of the others. A box is rejected if it contains more than one cracked egg. (a) Find the probability that a box is rejected. (b) 10 boxes are chosen at random. Find the probability that exactly 2 of them are rejected. Give your answer to (b) as your answer, to 3 significant figures.",
    answer:
      "$0.230$. (a) With $X \\sim \\mathrm{B}(12, 0.05)$, $P(X \\geqslant 2) = 1 - P(X \\leqslant 1) = 0.1184$. (b) The number of rejected boxes is $R \\sim \\mathrm{B}(10, 0.1184)$, so $P(R = 2) = \\binom{10}{2}(0.1184)^2(0.8816)^8 = 0.230$",
    accept: { kind: "number", value: 0.230119, sf: 3 },
    check: { kind: "value", expr: "45*(1 - 0.95^12 - 12*0.05*0.95^11)^2*(0.95^12 + 12*0.05*0.95^11)^8" },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Probability distributions",
    set: "exam",
    marks: 6,
    calculator: true,
    question:
      "The discrete random variable $X$ has probability function $P(X = x) = \\dfrac{k}{x}$ for $x = 1, 2, 3, 6$, where $k$ is a constant. (a) Show that $k = \\dfrac{1}{2}$. Two independent observations $X_1$ and $X_2$ are made of $X$. (b) Find $P(X_1 + X_2 = 4)$. Give your answer to (b) as your answer.",
    answer:
      "$\\dfrac{11}{48}$ ($0.229$ to 3 s.f.). (a) $k\\left(1 + \\frac{1}{2} + \\frac{1}{3} + \\frac{1}{6}\\right) = 2k = 1$. (b) The distribution is $\\frac{1}{2}, \\frac{1}{4}, \\frac{1}{6}, \\frac{1}{12}$. A total of 4 is $(1, 3)$, $(3, 1)$ or $(2, 2)$: $2 \\times \\frac{1}{2} \\times \\frac{1}{6} + \\left(\\frac{1}{4}\\right)^2 = \\frac{1}{6} + \\frac{1}{16} = \\frac{11}{48}$",
    accept: { kind: "number", value: 11 / 48, tolerance: 0.0005 },
    check: { kind: "value", expr: "2*(1/2)*(1/6) + (1/4)^2" },
  },
];

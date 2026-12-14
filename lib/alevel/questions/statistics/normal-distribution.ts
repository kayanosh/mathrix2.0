import type { ALevelQuestion } from "@/lib/alevel/question";
import type { Accept } from "@/lib/alevel/answer";

const topic = "normal-distribution";

/** The conclusion "reject H0": never "do not reject", "insufficient evidence" or "accept". */
const REJECT: Accept = {
  kind: "choice",
  any: [["reject", "h0"], ["reject", "h₀"], ["reject", "null"], ["sufficient", "evidence"]],
  not: ["not", "insufficient", "insignificant", "accept", "no", "cannot", "isn", "don", "doesn", "can t"],
};

/** The conclusion "do not reject H0". */
const DO_NOT_REJECT: Accept = {
  kind: "choice",
  any: [["not", "reject"], ["don t", "reject"], ["insufficient", "evidence"], ["no", "evidence"], ["not", "significant"]],
};

// e1: μ − 1.2816σ = 30 and μ + 1.6449σ = 70, unrounded.
const E1_SIGMA = 13.66864705869149;
const E1_MU = 47.51707650402102;

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Finding probabilities for normal distributions",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question: "Given that $X \\sim \\mathrm{N}(50, 4^2)$, find $P(X < 55)$, the shaded area. Give your answer to 4 decimal places.",
    answer: "$0.8944$",
    accept: { kind: "number", value: 0.89435, dp: 4 },
    check: { kind: "normal", mu: 50, sigma: 4, to: 55 },
    diagram: {
      type: "graph",
      xRange: [34, 66],
      yRange: [0, 0.12],
      curves: [{ expr: "exp(-(x-50)^2/(2*16))/(4*sqrt(2pi))" }],
      shade: { curve: 0, from: 34, toX: 55 },
      axes: { x: "x", y: "" },
    },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "The standard normal distribution",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question: "The random variable $Z$ has the standard normal distribution, $Z \\sim \\mathrm{N}(0, 1)$. Find $P(-1.2 < Z < 0.8)$. Give your answer to 4 decimal places.",
    answer: "$0.6731$, from $\\Phi(0.8) - \\Phi(-1.2) = 0.7881 - 0.1151$",
    accept: { kind: "number", value: 0.673075, dp: 4 },
    check: { kind: "normal", mu: 0, sigma: 1, from: -1.2, to: 0.8 },
    diagram: {
      type: "graph",
      xRange: [-3.5, 3.5],
      yRange: [0, 0.45],
      curves: [{ expr: "exp(-x^2/2)/sqrt(2pi)" }],
      shade: { curve: 0, from: -1.2, toX: 0.8 },
      axes: { x: "z", y: "" },
    },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "The inverse normal distribution function",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question: "Given that $X \\sim \\mathrm{N}(120, 15^2)$, find the value of $a$ for which 90% of the distribution lies below $a$. Give your answer to 1 decimal place.",
    answer: "$a = 139.2$, from $120 + 1.2816 \\times 15$",
    accept: { kind: "number", value: 139.223274, dp: 1 },
    check: { kind: "invnormal", mu: 120, sigma: 15, p: 0.9 },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "The normal distribution",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question:
      "The heights of seedlings, in cm, are modelled by $H \\sim \\mathrm{N}(24, 3^2)$. Find the probability that a seedling chosen at random is more than 27 cm tall. Give your answer to 4 decimal places.",
    answer: "$0.1587$: 27 cm is one standard deviation above the mean, so the probability is $1 - \\Phi(1)$",
    accept: { kind: "number", value: 0.158655, dp: 4 },
    check: { kind: "normal", mu: 24, sigma: 3, from: 27 },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Finding μ and σ",
    set: "practice",
    marks: 4,
    calculator: true,
    question: "The random variable $X \\sim \\mathrm{N}(\\mu, 5^2)$ has $P(X > 40) = 0.2$. Find the value of $\\mu$, giving your answer to 3 significant figures.",
    answer: "$\\mu = 35.8$. $\\dfrac{40 - \\mu}{5} = 0.8416$, so $\\mu = 40 - 4.208 = 35.79$",
    accept: { kind: "number", value: 35.791894, sf: 3 },
    // μ = 40 − 5 × 0.8416, which is the inverse normal of N(40, 5²) at 0.2.
    check: { kind: "invnormal", mu: 40, sigma: 5, p: 0.2 },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Approximating a binomial distribution",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "Given that $X \\sim \\mathrm{B}(80, 0.4)$, use a suitable normal approximation, with a continuity correction, to estimate $P(X \\leqslant 28)$. Give your answer to 4 decimal places.",
    answer: "$0.2122$. $X \\approx Y \\sim \\mathrm{N}(32, 19.2)$, since $np = 32$ and $np(1 - p) = 19.2$, and $P(Y < 28.5) = 0.2122$",
    accept: { kind: "number", value: 0.212214, dp: 4 },
    check: { kind: "normal", mu: 32, sigma: Math.sqrt(19.2), to: 28.5 },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "The inverse normal distribution function",
    set: "practice",
    marks: 4,
    calculator: true,
    question:
      "The times taken by students to finish a puzzle are normally distributed with mean 42 minutes and standard deviation 6 minutes. The slowest 15% of students are offered extra help. Find the time above which a student is offered extra help, giving your answer to 3 significant figures.",
    answer: "$48.2$ minutes: with $T \\sim \\mathrm{N}(42, 6^2)$, $P(T > t) = 0.15$ gives $t = 42 + 1.0364 \\times 6 = 48.22$",
    accept: { kind: "number", value: 48.218601, sf: 3 },
    check: { kind: "invnormal", mu: 42, sigma: 6, p: 0.85 },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Hypothesis testing with the normal distribution",
    set: "practice",
    marks: 6,
    calculator: true,
    question:
      "The masses of bags of flour filled by a machine are normally distributed with standard deviation 4 g. The mean is meant to be 250 g. A random sample of 16 bags has a mean mass of 248.1 g. Test, at the 1% significance level, whether the mean mass is less than 250 g, stating your hypotheses clearly.",
    answer:
      "Do not reject $\\text{H}_0$. $\\text{H}_0: \\mu = 250$, $\\text{H}_1: \\mu < 250$ (one-tailed). Under $\\text{H}_0$, $\\bar{X} \\sim \\mathrm{N}\\left(250, \\frac{4^2}{16}\\right) = \\mathrm{N}(250, 1)$, and $P(\\bar{X} \\leqslant 248.1) = 0.0287 > 0.01$, so the result is not significant: there is insufficient evidence that the mean mass is less than 250 g.",
    accept: DO_NOT_REJECT,
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Finding μ and σ",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "The random variable $X$ is normally distributed with mean $\\mu$ and standard deviation $\\sigma$. Given that $P(X < 30) = 0.1$ and $P(X > 70) = 0.05$, (a) find the values of $\\mu$ and $\\sigma$, and (b) find $P(40 < X < 60)$. Give your answer to (b) as your answer, to 3 significant figures.",
    answer:
      "$0.528$. (a) $\\dfrac{30 - \\mu}{\\sigma} = -1.2816$ and $\\dfrac{70 - \\mu}{\\sigma} = 1.6449$, so $2.9264\\sigma = 40$: $\\sigma = 13.67$ and $\\mu = 47.52$. (b) $P(40 < X < 60) = 0.528$",
    accept: { kind: "number", value: 0.528268, tolerance: 0.002 },
    check: { kind: "normal", mu: E1_MU, sigma: E1_SIGMA, from: 40, to: 60 },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Approximating a binomial distribution",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "30% of the people in a city travel to work by bus. A random sample of 150 people is taken, and $X$ is the number who travel to work by bus. (a) State the conditions under which a normal distribution is a suitable approximation to a binomial distribution. (b) Use a normal approximation to estimate the probability that at least 40 but fewer than 50 of the people travel to work by bus. Give your answer to (b) as your answer, to 3 significant figures.",
    answer:
      "$0.625$. (a) $n$ is large and $p$ is close to 0.5 (in practice $np > 5$ and $n(1 - p) > 5$). (b) $X \\sim \\mathrm{B}(150, 0.3) \\approx Y \\sim \\mathrm{N}(45, 31.5)$, and $P(40 \\leqslant X < 50) = P(40 \\leqslant X \\leqslant 49) \\approx P(39.5 < Y < 49.5) = 0.625$",
    accept: { kind: "number", value: 0.625108, sf: 3 },
    check: { kind: "normal", mu: 45, sigma: Math.sqrt(31.5), from: 39.5, to: 49.5 },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Hypothesis testing with the normal distribution",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "The lengths of rods made by a machine are normally distributed with standard deviation 2.5 mm. The mean length should be 80 mm. A quality controller takes a random sample of 25 rods to test whether the mean length has changed, using a 5% significance level. (a) State suitable hypotheses. (b) Find the critical region for the sample mean $\\bar{X}$. (c) The sample has a mean length of 81.1 mm. State, with a reason, the conclusion of the test in context.",
    answer:
      "Reject $\\text{H}_0$. (a) $\\text{H}_0: \\mu = 80$, $\\text{H}_1: \\mu \\neq 80$ (two-tailed). (b) Under $\\text{H}_0$, $\\bar{X} \\sim \\mathrm{N}(80, 0.5^2)$, so the critical region is $\\bar{X} < 80 - 1.96 \\times 0.5 = 79.02$ or $\\bar{X} > 80.98$. (c) 81.1 is in the critical region, so there is sufficient evidence that the mean length of the rods has changed.",
    accept: REJECT,
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Finding probabilities for normal distributions",
    set: "exam",
    marks: 6,
    calculator: true,
    question:
      "The lifetimes of a type of light bulb are normally distributed with mean 1200 hours and standard deviation 150 hours. (a) Find the probability that a bulb chosen at random lasts more than 1400 hours. (b) A bulb has already lasted 1000 hours. Find the probability that it lasts more than 1400 hours. Give your answer to (b) as your answer, to 4 decimal places.",
    answer:
      "$0.1004$. (a) $P(L > 1400) = 0.0912$. (b) $P(L > 1400 \\mid L > 1000) = \\dfrac{P(L > 1400)}{P(L > 1000)} = \\dfrac{0.0912}{0.9088} = 0.1004$",
    accept: { kind: "number", value: 0.100366, dp: 4 },
    // P(L > 1000) = Φ(4/3) = 0.9087888 and, by symmetry, P(L > 1400) = 1 − Φ(4/3).
    check: { kind: "value", expr: "(1 - 0.9087887756)/0.9087887756" },
  },
];

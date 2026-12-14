import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "regression-y13";

/** A conclusion of "do not reject H0" in any usual wording. */
const NOT_SIGNIFICANT = [["not reject"], ["fail to reject"], ["insufficient"], ["no evidence"], ["not enough evidence"], ["not significant"], ["accept h0"], ["accept h₀"]];

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Exponential models",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "A model of the form $y = ab^x$ is fitted to some data. The graph of $\\log_{10} y$ against $x$ is the straight line $\\log_{10} y = 2 + 0.3x$. Find the value of $a$.",
    answer: "$a = 100$ (since $\\log_{10} a = 2$)",
    accept: { kind: "number", value: 100 },
    check: { kind: "value", expr: "10^2" },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Measuring correlation",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question: "Use your calculator to find the product moment correlation coefficient for these six pairs $(x, y)$: (3, 12), (5, 15), (6, 19), (8, 20), (9, 24), (11, 27). Give your answer to 3 significant figures.",
    answer: "$r = 0.984$ (3 s.f.)",
    accept: { kind: "number", value: 0.9838938731971586, sf: 3 },
    check: { kind: "stat", measure: "pmcc", data: [3, 5, 6, 8, 9, 11], y: [12, 15, 19, 20, 24, 27] },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Hypothesis testing for zero correlation",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "A scientist believes that there is positive correlation between the rainfall and the growth of a plant. She will test this using the product moment correlation coefficient of a sample. State suitable null and alternative hypotheses.",
    answer: "$H_0: \\rho = 0$ and $H_1: \\rho > 0$, where $\\rho$ is the population product moment correlation coefficient",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Hypothesis testing for zero correlation",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "For a random sample of 15 pairs of data, $r = 0.41$. A test of $H_0: \\rho = 0$ against $H_1: \\rho > 0$ is carried out at the 5% significance level, where the critical value is 0.4409. State the conclusion of the test.",
    answer: "Do not reject $H_0$: $0.41 < 0.4409$, so there is insufficient evidence of positive correlation",
    accept: { kind: "choice", any: NOT_SIGNIFICANT },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Exponential models",
    set: "practice",
    marks: 4,
    calculator: true,
    question:
      "A model of the form $y = ax^n$ is proposed for some data. The graph of $\\log_{10} y$ against $\\log_{10} x$ is the straight line $\\log_{10} y = 0.48 + 2.5\\log_{10} x$. Find the values of $a$ and $n$. Give $a$, to 3 significant figures, as your answer.",
    answer: "$a = 3.02$ (3 s.f.), and $n = 2.5$, since $\\log_{10} y = \\log_{10} a + n\\log_{10} x$ and $a = 10^{0.48}$",
    accept: { kind: "number", value: 3.019951720402016, sf: 3 },
    check: { kind: "value", expr: "10^0.48" },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Exponential models",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "The population of a town, $P$, is modelled by $P = ab^t$, where $t$ is the time in years. The graph of $\\log_{10} P$ against $t$ is a straight line passing through the points $(0, 1.5)$ and $(4, 2.3)$. Find the values of $a$ and $b$, giving them to 3 significant figures. Give $b$ as your answer.",
    answer: "$b = 1.58$ (3 s.f.); the line is $\\log_{10} P = 1.5 + 0.2t$, so $b = 10^{0.2}$ and $a = 10^{1.5} = 31.6$",
    accept: { kind: "number", value: 1.5848931924611136, sf: 3 },
    check: { kind: "value", expr: "10^((2.3 - 1.5)/4)" },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Measuring correlation",
    set: "practice",
    marks: 4,
    calculator: true,
    question:
      "The arm span, $x$ cm, and height, $y$ cm, of seven adults are (152, 150), (160, 163), (165, 162), (170, 172), (174, 171), (181, 184) and (188, 186). (a) Find the product moment correlation coefficient, giving your answer to 3 significant figures. (b) Interpret your answer in context. Give the answer to (a) as your answer.",
    answer: "$r = 0.975$ (3 s.f.). (b) Strong positive correlation: adults with a longer arm span tend to be taller.",
    accept: { kind: "number", value: 0.9752520454618694, sf: 3 },
    check: { kind: "stat", measure: "pmcc", data: [152, 160, 165, 170, 174, 181, 188], y: [150, 163, 162, 172, 171, 184, 186] },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Hypothesis testing for zero correlation",
    set: "practice",
    marks: 5,
    calculator: false,
    question:
      "A doctor believes that there is negative correlation between the hours of exercise a week and the resting heart rate of adults. For a random sample of 10 adults, the product moment correlation coefficient is $-0.62$. Test, at the 5% level of significance, whether there is evidence to support the doctor's belief. The critical value is 0.5494.",
    answer:
      "$H_0: \\rho = 0$, $H_1: \\rho < 0$. Since $-0.62 < -0.5494$, reject $H_0$: there is evidence of negative correlation between hours of exercise and resting heart rate, supporting the doctor's belief.",
    accept: { kind: "choice", any: [["reject"], ["evidence"], ["significant"], ["support"]], not: ["not", "no", "insufficient", "cannot", "fail", "positive", "isn", "don", "doesn"] },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Exponential models",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "The number of bacteria, $N$, in a culture is recorded every hour for 10 hours. A model $N = ab^t$ is proposed, where $t$ is the time in hours. The regression line of $y$ on $t$, where $y = \\log_{10} N$, is $y = 2.1 + 0.15t$. (a) Show that the model gives a linear relationship between $y$ and $t$. (b) Find the values of $a$ and $b$, to 3 significant figures. (c) Use the model to estimate the number of bacteria after 6 hours. (d) Explain why the model should not be used to estimate $N$ when $t = 30$. Give the answer to (c) as your answer.",
    answer:
      "$1000$ bacteria. (a) $\\log_{10} N = \\log_{10} a + t\\log_{10} b$, which is linear in $t$. (b) $a = 10^{2.1} = 126$, $b = 10^{0.15} = 1.41$. (c) $y = 2.1 + 0.15 \\times 6 = 3$, so $N = 10^3 = 1000$. (d) $t = 30$ is far outside the range of the data (0 to 10 hours), so it is extrapolation; the growth cannot continue exponentially for ever (limited food and space).",
    accept: { kind: "number", value: 1000 },
    check: { kind: "value", expr: "10^(2.1 + 0.15*6)" },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Measuring correlation",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "On 8 randomly chosen days, a shop recorded the hours of sunshine, $x$, and the number of cold drinks sold, $y$: (2.5, 21), (4.0, 18), (5.5, 30), (6.0, 27), (7.5, 35), (8.0, 31), (9.5, 40), (11.0, 38). (a) Find the product moment correlation coefficient, giving your answer to 3 significant figures. (b) Test, at the 5% level of significance, whether there is evidence of positive correlation between hours of sunshine and cold drink sales. The critical value is 0.6215. Give the answer to (a) as your answer.",
    answer:
      "$r = 0.913$ (3 s.f.). (b) $H_0: \\rho = 0$, $H_1: \\rho > 0$. Since $0.913 > 0.6215$, reject $H_0$: there is evidence of positive correlation between hours of sunshine and the number of cold drinks sold.",
    accept: { kind: "number", value: 0.9126381430107945, sf: 3 },
    check: { kind: "stat", measure: "pmcc", data: [2.5, 4.0, 5.5, 6.0, 7.5, 8.0, 9.5, 11.0], y: [21, 18, 30, 27, 35, 31, 40, 38] },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Hypothesis testing for zero correlation",
    set: "exam",
    marks: 6,
    calculator: false,
    question:
      "A researcher wants to know whether there is any correlation between the age of a driver and their reaction time. For a random sample of 20 drivers, the product moment correlation coefficient is $-0.42$. (a) State suitable hypotheses. (b) Carry out the test at the 5% level of significance, given that the critical values are $\\pm 0.4438$. (c) State the conclusion in context.",
    answer:
      "Do not reject $H_0$. (a) $H_0: \\rho = 0$, $H_1: \\rho \\neq 0$ (a two-tailed test). (b) $|-0.42| = 0.42 < 0.4438$, so $r$ is not in the critical region. (c) There is insufficient evidence of correlation between the age of a driver and their reaction time.",
    accept: { kind: "choice", any: NOT_SIGNIFICANT },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Measuring correlation",
    set: "exam",
    marks: 6,
    calculator: true,
    question:
      "The table shows six values of $x$ and $y$. (a) Find the product moment correlation coefficient between $x$ and $y$, giving your answer to 3 significant figures. (b) The product moment correlation coefficient between $x$ and $\\log_{10} y$ is 0.9998. Explain which of the models $y = a + bx$ and $y = ab^x$ is more suitable for these data. Give the answer to (a) as your answer.",
    answer:
      "$r = 0.958$ (3 s.f.). (b) The model $y = ab^x$: since $\\log_{10} y = \\log_{10} a + x\\log_{10} b$, it predicts a linear relationship between $x$ and $\\log_{10} y$, and that correlation (0.9998) is much closer to 1 than the correlation between $x$ and $y$ (0.958). The values of $y$ also grow by a roughly constant factor (about 1.5) each time $x$ rises by 1.",
    accept: { kind: "number", value: 0.957571546297462, sf: 3 },
    check: { kind: "stat", measure: "pmcc", data: [1, 2, 3, 4, 5, 6], y: [3.1, 4.6, 7.2, 10.5, 16.0, 24.5] },
    diagram: {
      type: "table",
      headers: ["$x$", "1", "2", "3", "4", "5", "6"],
      rows: [["$y$", "3.1", "4.6", "7.2", "10.5", "16.0", "24.5"]],
    },
  },
];

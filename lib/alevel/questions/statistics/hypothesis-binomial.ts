import type { ALevelQuestion } from "@/lib/alevel/question";
import type { Accept } from "@/lib/alevel/answer";

const topic = "hypothesis-binomial";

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

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Hypothesis testing",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question:
      "Jo thinks that a coin is biased towards tails. She plans to toss it 20 times and count the number of heads, $X$, to carry out a hypothesis test at the 5% significance level. Write down suitable null and alternative hypotheses, defining the parameter you use.",
    answer:
      "$\\text{H}_0: p = 0.5$, $\\text{H}_1: p < 0.5$, where $p$ is the probability that the coin lands on heads. (The test is one-tailed: bias towards tails means fewer heads.)",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Finding critical values",
    set: "warm-up",
    marks: 3,
    calculator: true,
    question:
      "A one-tailed test at the 5% significance level uses $X \\sim \\mathrm{B}(20, p)$, with hypotheses $\\text{H}_0: p = 0.4$ and $\\text{H}_1: p < 0.4$. Find the critical region.",
    answer: "$X \\leqslant 3$, since $P(X \\leqslant 3) = 0.0160 < 0.05$ but $P(X \\leqslant 4) = 0.0510 > 0.05$",
    accept: { kind: "interval", intervals: [[-Infinity, 3, false, true]], discrete: true },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "One-tailed tests",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question:
      "A one-tailed test of $\\text{H}_0: p = 0.25$ against $\\text{H}_1: p > 0.25$, at the 5% significance level, uses a sample of size 20. The critical region is $X \\geqslant 9$. Find the actual significance level of the test. Give your answer to 4 decimal places.",
    answer: "$0.0409$, which is $P(X \\geqslant 9)$ for $X \\sim \\mathrm{B}(20, 0.25)$, i.e. $1 - P(X \\leqslant 8)$",
    accept: { kind: "number", value: 0.040925, dp: 4 },
    check: { kind: "binomial", n: 20, p: 0.25, from: 9, to: 20 },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Two-tailed tests",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question:
      "A two-tailed test at the 5% significance level, of $\\text{H}_0: p = 0.5$ against $\\text{H}_1: p \\neq 0.5$, has critical region $X \\leqslant 5$ or $X \\geqslant 15$. The observed value is $x = 14$. State the conclusion of the test.",
    answer: "Do not reject $\\text{H}_0$: 14 is not in the critical region, so there is insufficient evidence that $p \\neq 0.5$.",
    accept: DO_NOT_REJECT,
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "One-tailed tests",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "In the past, 20% of the customers at a café bought a dessert. After a new menu was introduced, a random sample of 30 customers was taken and 11 of them bought a dessert. Test, at the 5% significance level, whether the proportion of customers buying a dessert has increased. State your hypotheses clearly.",
    answer:
      "Reject $\\text{H}_0$. $\\text{H}_0: p = 0.2$, $\\text{H}_1: p > 0.2$ (one-tailed). With $X \\sim \\mathrm{B}(30, 0.2)$, $P(X \\geqslant 11) = 1 - P(X \\leqslant 10) = 0.0256 < 0.05$, so the result is significant: there is sufficient evidence that the proportion buying a dessert has increased.",
    accept: REJECT,
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Finding critical values",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "A two-tailed test of $\\text{H}_0: p = 0.3$ against $\\text{H}_1: p \\neq 0.3$ is carried out at the 5% significance level, using a random sample of size 25. The probability in each tail should be as close as possible to, but not more than, 2.5%. Find the critical region.",
    answer:
      "$X \\leqslant 2 \\text{ or } X \\geqslant 13$. For $X \\sim \\mathrm{B}(25, 0.3)$: $P(X \\leqslant 2) = 0.0090$ but $P(X \\leqslant 3) = 0.0332$; $P(X \\geqslant 13) = 0.0175$ but $P(X \\geqslant 12) = 0.0442$.",
    accept: {
      kind: "interval",
      intervals: [
        [-Infinity, 2, false, true],
        [13, Infinity, true, false],
      ],
    },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Two-tailed tests",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "Sam wants to test whether a coin is fair. He tosses it 20 times and it lands on heads 15 times. Carry out a two-tailed test at the 5% significance level, stating your hypotheses clearly.",
    answer:
      "Reject $\\text{H}_0$. $\\text{H}_0: p = 0.5$, $\\text{H}_1: p \\neq 0.5$, where $p$ is the probability of a head. With $X \\sim \\mathrm{B}(20, 0.5)$, $P(X \\geqslant 15) = 1 - P(X \\leqslant 14) = 0.0207 < 0.025$, so the result is significant: there is sufficient evidence that the coin is biased.",
    accept: REJECT,
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "One-tailed tests",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "A treatment is claimed to work for 80% of patients. A doctor suspects that it works for fewer. In a random sample of 20 patients, it works for 12. Test the doctor's suspicion at the 1% significance level, stating your hypotheses clearly.",
    answer:
      "Do not reject $\\text{H}_0$. $\\text{H}_0: p = 0.8$, $\\text{H}_1: p < 0.8$ (one-tailed). With $X \\sim \\mathrm{B}(20, 0.8)$, $P(X \\leqslant 12) = 0.0321 > 0.01$, so the result is not significant: there is insufficient evidence at the 1% level that the treatment works for fewer than 80% of patients.",
    accept: DO_NOT_REJECT,
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Finding critical values",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "Last year, 35% of the members of a gym attended at least twice a week. The manager thinks this proportion has now fallen. She takes a random sample of 40 members, and $X$ of them attend at least twice a week. (a) Write down suitable hypotheses for a test of her belief. (b) Using a 5% significance level, find the critical region for $X$. (c) State the actual significance level of the test. (d) In the sample, 9 members attend at least twice a week. State, with a reason, the conclusion of the test. Give your answer to (b) as your answer.",
    answer:
      "$X \\leqslant 8$. (a) $\\text{H}_0: p = 0.35$, $\\text{H}_1: p < 0.35$ (one-tailed). (b) For $X \\sim \\mathrm{B}(40, 0.35)$, $P(X \\leqslant 8) = 0.0303 < 0.05$ but $P(X \\leqslant 9) = 0.0644 > 0.05$. (c) $0.0303$. (d) 9 is not in the critical region, so do not reject $\\text{H}_0$: there is insufficient evidence that the proportion has fallen.",
    accept: { kind: "interval", intervals: [[-Infinity, 8, false, true]], discrete: true },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Two-tailed tests",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "A supplier states that 20% of its tulip bulbs produce red flowers. A gardener plants a random sample of 30 of the bulbs and wants to test the supplier's statement, using a two-tailed test at the 10% significance level. (a) State suitable hypotheses. (b) Find the critical region, with the probability in each tail as close as possible to, but not more than, 5%. (c) Find the actual significance level of the test. (d) 2 of the gardener's bulbs produce red flowers. State, with a reason, the conclusion of the test. Give your answer to (b) as your answer.",
    answer:
      "$X \\leqslant 2 \\text{ or } X \\geqslant 11$. (a) $\\text{H}_0: p = 0.2$, $\\text{H}_1: p \\neq 0.2$. (b) For $X \\sim \\mathrm{B}(30, 0.2)$, $P(X \\leqslant 2) = 0.0442$ but $P(X \\leqslant 3) = 0.1227$; $P(X \\geqslant 11) = 0.0256$ but $P(X \\geqslant 10) = 0.0611$. (c) $0.0442 + 0.0256 = 0.0698$. (d) 2 is in the critical region, so reject $\\text{H}_0$: there is evidence that the proportion of red flowers is not 20%.",
    accept: {
      kind: "interval",
      intervals: [
        [-Infinity, 2, false, true],
        [11, Infinity, true, false],
      ],
    },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "One-tailed tests",
    set: "exam",
    marks: 6,
    calculator: true,
    question:
      "Priya suspects that a six-sided dice is biased so that it shows a six more often than it should. She rolls the dice 30 times and gets 10 sixes. Test Priya's suspicion at the 5% significance level, stating your hypotheses clearly and giving the conclusion in context.",
    answer:
      "Reject $\\text{H}_0$. $\\text{H}_0: p = \\frac{1}{6}$, $\\text{H}_1: p > \\frac{1}{6}$ (one-tailed). With $X \\sim \\mathrm{B}(30, \\frac{1}{6})$, $P(X \\geqslant 10) = 1 - P(X \\leqslant 9) = 0.0197 < 0.05$, so the result is significant: there is sufficient evidence that the dice shows a six more often than it should.",
    accept: REJECT,
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Two-tailed tests",
    set: "exam",
    marks: 6,
    calculator: true,
    question:
      "In the past, 60% of the residents of a town supported a plan for a new park. A councillor wants to know whether the level of support has changed. In a random sample of 25 residents, 20 support the plan. Carry out a suitable test at the 5% significance level, stating your hypotheses clearly and giving the conclusion in context.",
    answer:
      "Do not reject $\\text{H}_0$. $\\text{H}_0: p = 0.6$, $\\text{H}_1: p \\neq 0.6$ (two-tailed, so 2.5% in each tail). With $X \\sim \\mathrm{B}(25, 0.6)$, $P(X \\geqslant 20) = 1 - P(X \\leqslant 19) = 0.0294 > 0.025$, so the result is not significant: there is insufficient evidence that the level of support has changed.",
    accept: DO_NOT_REJECT,
  },
];

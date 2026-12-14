import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "conditional-probability";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Set notation",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question: "The Venn diagram shows the probabilities for two events $A$ and $B$. Find $P(A \\cup B')$.",
    answer: "$0.7$, from $0.25 + 0.15 + 0.3$ (everything except $B$ only)",
    accept: { kind: "number", value: 0.7 },
    check: { kind: "value", expr: "0.25 + 0.15 + 0.3" },
    diagram: {
      type: "venn_diagram",
      sets: [{ label: "A" }, { label: "B" }],
      regions: [
        { region: "A_only", value: "0.25" },
        { region: "A_and_B", value: "0.15" },
        { region: "B_only", value: "0.3" },
        { region: "neither", value: "0.3" },
      ],
    },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Conditional probability",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question: "For two events $A$ and $B$, $P(B) = 0.25$ and $P(A \\cap B) = 0.1$. Find $P(A \\mid B)$.",
    answer: "$0.4$, since $P(A \\mid B) = \\dfrac{P(A \\cap B)}{P(B)} = \\dfrac{0.1}{0.25}$",
    accept: { kind: "number", value: 0.4 },
    check: { kind: "value", expr: "0.1/0.25" },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Conditional probability",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question:
      "The two-way table shows the 120 students in a sixth form, by year group and by whether they study Mathematics. A student is chosen at random. Given that the student studies Mathematics, find the probability that the student is in Year 13.",
    answer: "$\\dfrac{5}{11}$ ($0.455$ to 3 s.f.), from $\\dfrac{25}{30 + 25}$",
    accept: { kind: "number", value: 5 / 11, tolerance: 0.0005 },
    check: { kind: "value", expr: "25/(30 + 25)" },
    diagram: {
      type: "table",
      headers: ["", "Studies Mathematics", "Does not study Mathematics"],
      rows: [
        ["Year 12", "30", "35"],
        ["Year 13", "25", "30"],
      ],
    },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Probability formulae",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question: "For two events $A$ and $B$, $P(A) = 0.45$, $P(B) = 0.35$ and $P(A \\cup B) = 0.6$. Use the addition formula to find $P(A \\cap B)$.",
    answer: "$0.2$, from $P(A \\cap B) = P(A) + P(B) - P(A \\cup B) = 0.45 + 0.35 - 0.6$",
    accept: { kind: "number", value: 0.2 },
    check: { kind: "value", expr: "0.45 + 0.35 - 0.6" },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Conditional probabilities in Venn diagrams",
    set: "practice",
    marks: 4,
    calculator: true,
    question:
      "The Venn diagram shows how many of 50 office workers drink tea and how many drink coffee. A worker is chosen at random. Given that the worker drinks exactly one of tea and coffee, find the probability that the worker drinks coffee.",
    answer: "$\\dfrac{7}{16}$ ($0.4375$): 32 workers drink exactly one, and 14 of them drink coffee, so $\\dfrac{14}{32}$",
    accept: { kind: "number", value: 7 / 16, tolerance: 0.0005 },
    check: { kind: "value", expr: "14/(18 + 14)" },
    diagram: {
      type: "venn_diagram",
      sets: [{ label: "Tea" }, { label: "Coffee" }],
      regions: [
        { region: "A_only", value: "18" },
        { region: "A_and_B", value: "12" },
        { region: "B_only", value: "14" },
        { region: "neither", value: "6" },
      ],
      universalTotal: 50,
    },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Probability formulae",
    set: "practice",
    marks: 4,
    calculator: true,
    question:
      "For two events $A$ and $B$, $P(A) = 0.4$, $P(B) = 0.3$ and $P(A \\mid B) = 0.5$. (a) Find $P(A \\cup B)$. (b) State, with a reason, whether $A$ and $B$ are independent. Give your answer to (a) as your answer.",
    answer:
      "$0.55$. (a) $P(A \\cap B) = 0.5 \\times 0.3 = 0.15$, so $P(A \\cup B) = 0.4 + 0.3 - 0.15 = 0.55$. (b) Not independent, since $P(A \\mid B) = 0.5 \\neq 0.4 = P(A)$.",
    accept: { kind: "number", value: 0.55 },
    check: { kind: "value", expr: "0.4 + 0.3 - 0.5*0.3" },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Tree diagrams",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "2% of a population have a certain condition. A test for the condition gives a positive result for 95% of people who have the condition, and for 4% of people who do not. The tree diagram shows this information. A person chosen at random tests positive. Find the probability that they have the condition. Give your answer to 4 decimal places.",
    answer:
      "$0.3265$, from $\\dfrac{0.02 \\times 0.95}{0.02 \\times 0.95 + 0.98 \\times 0.04} = \\dfrac{0.019}{0.0582}$",
    accept: { kind: "number", value: 0.019 / 0.0582, dp: 4 },
    check: { kind: "value", expr: "(0.02*0.95)/(0.02*0.95 + 0.98*0.04)" },
    diagram: {
      type: "probability_tree",
      rootLabel: "Condition, then test",
      branches: [
        {
          event: "Condition",
          probability: "0.02",
          probabilityValue: 0.02,
          children: [
            { event: "Positive", probability: "0.95", probabilityValue: 0.95 },
            { event: "Negative", probability: "0.05", probabilityValue: 0.05 },
          ],
        },
        {
          event: "No condition",
          probability: "0.98",
          probabilityValue: 0.98,
          children: [
            { event: "Positive", probability: "0.04", probabilityValue: 0.04 },
            { event: "Negative", probability: "0.96", probabilityValue: 0.96 },
          ],
        },
      ],
    },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Set notation",
    set: "practice",
    marks: 4,
    calculator: true,
    question: "For two events $A$ and $B$, $P(A) = 0.5$, $P(B) = 0.4$ and $P(A \\mid B) = 0.6$. Find $P(A' \\cap B')$.",
    answer:
      "$0.34$. $P(A \\cap B) = 0.6 \\times 0.4 = 0.24$, so $P(A \\cup B) = 0.5 + 0.4 - 0.24 = 0.66$, and $P(A' \\cap B') = 1 - P(A \\cup B) = 0.34$",
    accept: { kind: "number", value: 0.34 },
    check: { kind: "value", expr: "1 - (0.5 + 0.4 - 0.6*0.4)" },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Tree diagrams",
    set: "exam",
    marks: 6,
    calculator: true,
    question:
      "A factory has three machines, $A$, $B$ and $C$, which make 50%, 30% and 20% of its components. Of the components made by $A$, 2% are faulty; by $B$, 3% are faulty; and by $C$, 5% are faulty. A component is chosen at random. (a) Find the probability that it is faulty. (b) Given that the component is faulty, find the probability that it was made by machine $C$. Give your answer to (b) as your answer, to 4 decimal places.",
    answer:
      "$0.3448$. (a) $0.5 \\times 0.02 + 0.3 \\times 0.03 + 0.2 \\times 0.05 = 0.01 + 0.009 + 0.01 = 0.029$. (b) $\\dfrac{0.01}{0.029} = \\dfrac{10}{29} = 0.3448$",
    accept: { kind: "number", value: 10 / 29, dp: 4 },
    check: { kind: "value", expr: "(0.2*0.05)/(0.5*0.02 + 0.3*0.03 + 0.2*0.05)" },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Conditional probabilities in Venn diagrams",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "The Venn diagram shows the probabilities for three events $A$, $B$ and $C$, where $p$, $q$ and $r$ are probabilities. The events $B$ and $C$ are mutually exclusive, the events $A$ and $B$ are independent, and $P(C) = 0.3$. (a) Find the value of $p$, explaining why only one value is possible. (b) Find the values of $q$ and $r$. (c) Find $P(A \\mid B \\cup C)$. Give your answer to (c) as your answer, to 4 decimal places.",
    answer:
      "$0.3636$. (a) $P(A) = 0.3 + p$ and $P(B) = 0.15 + p$, so $p = (0.3 + p)(0.15 + p)$, giving $p^2 - 0.55p + 0.045 = 0$ and $p = 0.1$ or $0.45$. $q = 0.3 - 0.1 = 0.2$, and $p = 0.45$ would leave only $0.1$ for $q + r$, so $p = 0.1$. (b) $q = 0.2$, $r = 1 - 0.75 = 0.25$. (c) $\\dfrac{P(A \\cap (B \\cup C))}{P(B \\cup C)} = \\dfrac{0.1 + 0.1}{0.25 + 0.3} = \\dfrac{4}{11} = 0.3636$",
    accept: { kind: "number", value: 4 / 11, dp: 4 },
    check: { kind: "value", expr: "(0.1 + 0.1)/((0.1 + 0.15) + 0.3)" },
    diagram: {
      type: "venn_diagram",
      sets: [{ label: "A" }, { label: "B" }, { label: "C" }],
      regions: [
        { region: "A_only", value: "0.2" },
        { region: "A_and_B", value: "p" },
        { region: "B_only", value: "0.15" },
        { region: "A_and_C", value: "0.1" },
        { region: "C_only", value: "q" },
        { region: "B_and_C", value: "0" },
        { region: "A_and_B_and_C", value: "0" },
        { region: "neither", value: "r" },
      ],
    },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Conditional probability",
    set: "exam",
    marks: 6,
    calculator: true,
    question:
      "A bag contains 6 red beads and 4 blue beads. Two beads are taken from the bag at random, one after the other, without replacement. (a) Find the probability that the second bead is red. (b) Given that at least one of the beads is red, find the probability that both beads are red. Give your answer to (b) as your answer.",
    answer:
      "$\\dfrac{5}{13}$ ($0.385$ to 3 s.f.). (a) $\\dfrac{6}{10} \\times \\dfrac{5}{9} + \\dfrac{4}{10} \\times \\dfrac{6}{9} = \\dfrac{3}{5}$. (b) $P(\\text{both red}) = \\dfrac{1}{3}$ and $P(\\text{at least one red}) = 1 - \\dfrac{4}{10} \\times \\dfrac{3}{9} = \\dfrac{13}{15}$, so $\\dfrac{1/3}{13/15} = \\dfrac{5}{13}$",
    accept: { kind: "number", value: 5 / 13, tolerance: 0.0005 },
    check: { kind: "value", expr: "((6/10)*(5/9))/(1 - (4/10)*(3/9))" },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Probability formulae",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "The events $A$ and $B$ are such that $P(A \\mid B) = 0.4$, $P(B \\mid A) = 0.25$ and $P(A \\cup B) = 0.55$. (a) Find $P(A \\cap B)$. (b) Determine whether $A$ and $B$ are independent. (c) Find $P(A' \\mid B')$. Give your answer to (c) as your answer.",
    answer:
      "$0.6$. (a) Let $x = P(A \\cap B)$. Then $P(A) = 4x$ and $P(B) = 2.5x$, so $4x + 2.5x - x = 0.55$, giving $x = 0.1$. (b) $P(A) = 0.4$ and $P(B) = 0.25$, and $0.4 \\times 0.25 = 0.1 = P(A \\cap B)$, so they are independent. (c) $\\dfrac{P(A' \\cap B')}{P(B')} = \\dfrac{1 - 0.55}{1 - 0.25} = \\dfrac{0.45}{0.75} = 0.6$",
    accept: { kind: "number", value: 0.6 },
    check: { kind: "value", expr: "(1 - 0.55)/(1 - 0.1/0.4)" },
  },
];

import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "probability-y12";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Calculating probabilities",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question:
      "A fair six-sided dice, numbered 1 to 6, and a fair four-sided dice, numbered 1 to 4, are rolled together and their scores are added. Find the probability that the total score is 7.",
    answer: "$\\dfrac{1}{6}$: the totals of 7 are (3, 4), (4, 3), (5, 2) and (6, 1), which is 4 of the 24 equally likely outcomes",
    accept: { kind: "number", value: 1 / 6, tolerance: 0.0005 },
    check: { kind: "value", expr: "4/24" },
  },
  {
    id: `${topic}-w5`,
    topic,
    subtopic: "Venn diagrams",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question:
      "For two events $A$ and $B$, $P(A) = 0.45$ and $P(B) = 0.3$. The probability that both $A$ and $B$ happen is $0.12$. Find the probability that $A$ or $B$ (or both) happens.",
    answer: "$0.63$: adding $P(A)$ and $P(B)$ counts the overlap twice, so take it off once: $0.45 + 0.3 - 0.12$",
    accept: { kind: "number", value: 0.63 },
    check: { kind: "value", expr: "0.45 + 0.3 - 0.12" },
  },
  {
    id: `${topic}-w6`,
    topic,
    subtopic: "Mutually exclusive and independent events",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question: "The events $A$ and $B$ are independent, with $P(A) = 0.4$ and $P(B) = 0.35$. Find the probability that $A$ happens but $B$ does not.",
    answer: "$0.26$: the probability that $B$ does not happen is $1 - 0.35 = 0.65$, and the events are independent, so multiply: $0.4 \\times 0.65$",
    accept: { kind: "number", value: 0.26 },
    check: { kind: "value", expr: "0.4 * (1 - 0.35)" },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Tree diagrams",
    set: "warm-up",
    marks: 3,
    calculator: true,
    question:
      "A bag contains 5 red counters and 3 blue counters. Two counters are taken from the bag at random, one after the other, without replacement. Find the probability that both counters are the same colour.",
    answer: "$\\dfrac{13}{28}$ ($0.464$ to 3 s.f.), from $\\dfrac{5}{8} \\times \\dfrac{4}{7} + \\dfrac{3}{8} \\times \\dfrac{2}{7} = \\dfrac{26}{56}$",
    accept: { kind: "number", value: 13 / 28, tolerance: 0.0005 },
    check: { kind: "value", expr: "(5/8)*(4/7) + (3/8)*(2/7)" },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Venn diagrams",
    set: "practice",
    marks: 4,
    calculator: true,
    question:
      "In a group of 60 students, 28 study Biology, 22 study Chemistry and 9 study both. By drawing a Venn diagram, or otherwise, find the probability that a student chosen at random from the group studies exactly one of these two subjects.",
    answer: "$\\dfrac{8}{15}$ ($0.533$ to 3 s.f.): 19 study Biology only and 13 study Chemistry only, so $\\dfrac{32}{60}$",
    accept: { kind: "number", value: 8 / 15, tolerance: 0.0005 },
    check: { kind: "value", expr: "((28 - 9) + (22 - 9))/60" },
  },
  {
    id: `${topic}-p5`,
    topic,
    subtopic: "Mutually exclusive and independent events",
    set: "practice",
    marks: 4,
    calculator: true,
    question:
      "For two events $A$ and $B$, $P(A) = 0.3$ and $P(B) = 0.5$. The probability that at least one of $A$ and $B$ happens is $0.65$. Find the probability that both $A$ and $B$ happen, and hence determine whether $A$ and $B$ are independent. Give the probability that both happen as your answer.",
    answer:
      "$0.15$, from $0.3 + 0.5 - 0.65$. Since $P(A) \\times P(B) = 0.3 \\times 0.5 = 0.15$, which is the probability that both happen, $A$ and $B$ are independent.",
    accept: { kind: "number", value: 0.15 },
    check: { kind: "value", expr: "0.3 + 0.5 - 0.65" },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Venn diagrams",
    set: "practice",
    marks: 4,
    calculator: true,
    question:
      "The Venn diagram shows the probabilities for two events $A$ and $B$, where $x$ and $y$ are probabilities. Given that $A$ and $B$ are independent, find the value of $x$.",
    answer:
      "$x = 0.15$. From the total, $x + y = 0.6 = P(B)$, so independence gives $x = (0.1 + x)(0.6)$, so $0.4x = 0.06$. (Then $y = 0.45$.)",
    accept: { kind: "number", value: 0.15 },
    check: { kind: "value", expr: "0.06/0.4" },
    diagram: {
      type: "venn_diagram",
      sets: [{ label: "A" }, { label: "B" }],
      regions: [
        { region: "A_only", value: "0.1" },
        { region: "A_and_B", value: "x" },
        { region: "B_only", value: "y" },
        { region: "neither", value: "0.3" },
      ],
    },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Tree diagrams",
    set: "practice",
    marks: 3,
    calculator: true,
    question:
      "The probability that it rains on a Monday is 0.3. If it rains on a given day, the probability that it rains on the next day is 0.6. If it does not rain on a given day, the probability that it rains on the next day is 0.25. The tree diagram shows this information for Monday and Tuesday. Find the probability that it rains on exactly one of Monday and Tuesday.",
    answer: "$0.295$, from $0.3 \\times 0.4 + 0.7 \\times 0.25 = 0.12 + 0.175$",
    accept: { kind: "number", value: 0.295 },
    check: { kind: "value", expr: "0.3*0.4 + 0.7*0.25" },
    diagram: {
      type: "probability_tree",
      rootLabel: "Monday, then Tuesday",
      branches: [
        {
          event: "Rain",
          probability: "0.3",
          probabilityValue: 0.3,
          children: [
            { event: "Rain", probability: "0.6", probabilityValue: 0.6 },
            { event: "No rain", probability: "0.4", probabilityValue: 0.4 },
          ],
        },
        {
          event: "No rain",
          probability: "0.7",
          probabilityValue: 0.7,
          children: [
            { event: "Rain", probability: "0.25", probabilityValue: 0.25 },
            { event: "No rain", probability: "0.75", probabilityValue: 0.75 },
          ],
        },
      ],
    },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Venn diagrams",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "100 people were asked which of three streaming services, $N$, $A$ and $D$, they use. 45 use $N$, 35 use $A$ and 30 use $D$. 15 use both $N$ and $A$, 13 use both $N$ and $D$, 11 use both $A$ and $D$, and 5 use all three. (a) Draw a Venn diagram to represent this information. One of the people is chosen at random. (b) Find the probability that the person uses none of the services. (c) Find the probability that the person uses exactly one of the services. Give your answer to (c) as your answer.",
    answer:
      "$0.47$. The regions are: all three 5; $N$ and $A$ only 10; $N$ and $D$ only 8; $A$ and $D$ only 6; $N$ only 22; $A$ only 14; $D$ only 11; none 24. (b) $0.24$. (c) $\\dfrac{22 + 14 + 11}{100} = 0.47$.",
    accept: { kind: "number", value: 0.47 },
    check: { kind: "value", expr: "(22 + 14 + 11)/100" },
  },
  {
    id: `${topic}-e5`,
    topic,
    subtopic: "Mutually exclusive and independent events",
    set: "exam",
    marks: 6,
    calculator: true,
    question:
      "The events $A$, $B$ and $C$ are such that $A$ and $B$ are mutually exclusive, and $A$ and $C$ are independent. $P(A) = 0.2$, $P(B) = 0.4$ and $P(C) = 0.3$, and the probability that both $B$ and $C$ happen is $0.1$. (a) Find the probability that $A$ or $C$ (or both) happens. (b) Find the probability that none of the events $A$, $B$ and $C$ happens. Give your answer to (b) as your answer.",
    answer:
      "$0.26$. (a) $A$ and $C$ both happen with probability $0.2 \\times 0.3 = 0.06$, so $A$ or $C$ happens with probability $0.2 + 0.3 - 0.06 = 0.44$. (b) $A$ and $B$ cannot both happen, so at least one of the three happens with probability $0.2 + 0.4 + 0.3 - 0.06 - 0.1 = 0.74$, and none happens with probability $1 - 0.74 = 0.26$.",
    accept: { kind: "number", value: 0.26 },
    check: { kind: "value", expr: "1 - (0.2 + 0.4 + 0.3 - 0.2*0.3 - 0.1)" },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Tree diagrams",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "Ali plays three games of chess against a computer. The probability that he wins the first game is 0.6. If he wins a game, the probability that he wins the next game is 0.7. If he does not win a game, the probability that he wins the next game is 0.4. (a) Draw a tree diagram to show the possible outcomes of the three games. (b) Find the probability that Ali wins all three games. (c) Find the probability that Ali wins exactly two of the three games. Give your answer to (c) as your answer.",
    answer:
      "$0.31$. (b) $0.6 \\times 0.7 \\times 0.7 = 0.294$. (c) WWL, WLW and LWW: $0.6 \\times 0.7 \\times 0.3 + 0.6 \\times 0.3 \\times 0.4 + 0.4 \\times 0.4 \\times 0.7 = 0.126 + 0.072 + 0.112 = 0.31$",
    accept: { kind: "number", value: 0.31 },
    check: { kind: "value", expr: "0.6*0.7*0.3 + 0.6*0.3*0.4 + 0.4*0.4*0.7" },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Calculating probabilities",
    set: "exam",
    marks: 6,
    calculator: true,
    question:
      "A box contains 4 red, 5 green and 6 yellow counters. Three counters are taken from the box at random, without replacement. (a) Find the probability that the three counters are all different colours. (b) Find the probability that at least two of the counters are the same colour. Give your answer to (b) as your answer.",
    answer:
      "$\\dfrac{67}{91}$ ($0.736$ to 3 s.f.). (a) $6 \\times \\dfrac{4}{15} \\times \\dfrac{5}{14} \\times \\dfrac{6}{13} = \\dfrac{24}{91}$, as the three colours can come in $3! = 6$ orders. (b) $1 - \\dfrac{24}{91} = \\dfrac{67}{91}$",
    accept: { kind: "number", value: 67 / 91, tolerance: 0.0005 },
    check: { kind: "value", expr: "1 - 6*(4/15)*(5/14)*(6/13)" },
  },
];

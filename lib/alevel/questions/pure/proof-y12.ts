import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "proof-y12";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Disproof by counter-example",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A student claims that $n^2 - n + 11$ is prime for every positive integer $n$. Find the smallest positive integer $n$ that shows the claim is false.",
    answer: "$n = 11$, since $11^2 - 11 + 11 = 121 = 11^2$, which is not prime",
    accept: { kind: "number", value: 11 },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Proof by deduction",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "Prove that the sum of any three consecutive integers is a multiple of $3$.",
    answer:
      "Let the integers be $n$, $n + 1$ and $n + 2$. Their sum is $3n + 3 = 3(n + 1)$, and $n + 1$ is an integer, so the sum is a multiple of $3$.",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Disproof by counter-example",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "Consider the statement: \"If $x^2 > 9$, then $x > 3$.\" Find the largest integer value of $x$ that is a counter-example to this statement.",
    answer: "$x = -4$: $(-4)^2 = 16 > 9$ but $-4 < 3$",
    accept: { kind: "number", value: -4 },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Proof by exhaustion",
    set: "warm-up",
    marks: 3,
    calculator: false,
    question: "Prove by exhaustion that $n^2 + n$ is even for every integer $n$.",
    answer:
      "$n^2 + n = n(n + 1)$. If $n$ is even, $n = 2k$ and $n(n + 1) = 2k(2k + 1)$, which is even. If $n$ is odd, $n = 2k + 1$ and $n(n + 1) = (2k + 1)(2k + 2) = 2(2k + 1)(k + 1)$, which is even. Every integer is even or odd, so $n^2 + n$ is always even.",
    accept: { kind: "self" },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Proof by deduction",
    set: "practice",
    marks: 4,
    calculator: false,
    question: "Prove that the difference between the squares of any two consecutive odd numbers is a multiple of $8$.",
    answer:
      "Let the odd numbers be $2n - 1$ and $2n + 1$, where $n$ is an integer. Then $(2n + 1)^2 - (2n - 1)^2 = (4n^2 + 4n + 1) - (4n^2 - 4n + 1) = 8n$, which is a multiple of $8$.",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Proof by deduction",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "By completing the square, prove that $x^2 - 6x + 10 > 0$ for all real values of $x$. State the least value of $x^2 - 6x + 10$.",
    answer:
      "$1$. Since $x^2 - 6x + 10 = (x - 3)^2 + 1$ and $(x - 3)^2 \\geq 0$ for all real $x$, we have $x^2 - 6x + 10 \\geq 1 > 0$, with the least value $1$ when $x = 3$.",
    accept: { kind: "number", value: 1 },
    check: { kind: "value", expr: "3^2 - 6*3 + 10" },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Proof by exhaustion",
    set: "practice",
    marks: 4,
    calculator: false,
    question: "Prove that no square number has a last digit of $7$.",
    answer:
      "The last digit of $n^2$ depends only on the last digit of $n$. Squaring the last digits $0, 1, 2, \\ldots, 9$ gives $0, 1, 4, 9, 16, 25, 36, 49, 64, 81$, whose last digits are $0, 1, 4, 9, 6, 5, 6, 9, 4, 1$. None of these is $7$, so no square number ends in $7$.",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Disproof by counter-example",
    set: "practice",
    marks: 3,
    calculator: false,
    question:
      "Find the smallest positive integer $n$ for which $n^2 + 3n + 1$ is not prime, and hence disprove the statement \"$n^2 + 3n + 1$ is prime for all positive integers $n$\".",
    answer:
      "$n = 6$: for $n = 1, 2, 3, 4, 5$ the values $5, 11, 19, 29, 41$ are prime, but $6^2 + 3(6) + 1 = 55 = 5 \\times 11$, which is not prime",
    accept: { kind: "number", value: 6 },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Proof by deduction",
    set: "exam",
    marks: 5,
    calculator: false,
    question: "Prove that $n^3 - n$ is a multiple of $6$ for every integer $n$.",
    answer:
      "$n^3 - n = n(n^2 - 1) = (n - 1)n(n + 1)$, the product of three consecutive integers. Among any two consecutive integers one is even, so the product is a multiple of $2$. Among any three consecutive integers one is a multiple of $3$, so the product is a multiple of $3$. As $2$ and $3$ are coprime, $n^3 - n$ is a multiple of $2 \\times 3 = 6$.",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Proof by exhaustion",
    set: "exam",
    marks: 6,
    calculator: false,
    question:
      "(a) Prove that the square of any integer is either a multiple of $3$ or one more than a multiple of $3$. (b) Hence prove that $n^2 + 1$ is never a multiple of $3$, for any integer $n$.",
    answer:
      "(a) Every integer is of the form $3k$, $3k + 1$ or $3k + 2$, where $k$ is an integer. $(3k)^2 = 3(3k^2)$, a multiple of $3$. $(3k + 1)^2 = 9k^2 + 6k + 1 = 3(3k^2 + 2k) + 1$. $(3k + 2)^2 = 9k^2 + 12k + 4 = 3(3k^2 + 4k + 1) + 1$. So $n^2$ is a multiple of $3$ or one more than a multiple of $3$. (b) So $n^2 + 1$ is one more or two more than a multiple of $3$, and is never a multiple of $3$.",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Proof by deduction",
    set: "exam",
    marks: 6,
    calculator: false,
    question:
      "(a) Prove that, for all positive real numbers $a$ and $b$, $\\dfrac{a + b}{2} \\geq \\sqrt{ab}$. (b) Hence find the least value of $x + \\dfrac{9}{x}$ for $x > 0$.",
    answer:
      "$6$. (a) $(\\sqrt{a} - \\sqrt{b})^2 \\geq 0$, so $a - 2\\sqrt{ab} + b \\geq 0$, so $\\dfrac{a + b}{2} \\geq \\sqrt{ab}$. (b) With $a = x$ and $b = \\dfrac{9}{x}$: $x + \\dfrac{9}{x} \\geq 2\\sqrt{9} = 6$, with equality when $x = \\dfrac{9}{x}$, that is $x = 3$.",
    accept: { kind: "number", value: 6 },
    check: { kind: "value", expr: "3 + 9/3" },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Disproof by counter-example",
    set: "exam",
    marks: 5,
    calculator: true,
    question:
      "A student claims: \"If $p$ is a prime number, then $2^p - 1$ is also prime.\" (a) Show that the claim holds for $p = 2, 3, 5$ and $7$. (b) Find the smallest prime $p$ for which the claim is false, showing clearly that $2^p - 1$ is not prime for this $p$.",
    answer:
      "$p = 11$. (a) $2^2 - 1 = 3$, $2^3 - 1 = 7$, $2^5 - 1 = 31$ and $2^7 - 1 = 127$ are all prime. (b) $2^{11} - 1 = 2047 = 23 \\times 89$, which is not prime.",
    accept: { kind: "number", value: 11 },
  },
];

import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "proof-y13";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Infinitely many primes",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "In a proof by contradiction that there are infinitely many primes, a student supposes that $2$, $3$, $5$ and $7$ are the only primes. The student forms the number $N$ by multiplying these four primes together and adding $1$. Find $N$, and state the remainder when $N$ is divided by each of the four primes.",
    answer: "$N = 211$, which leaves remainder $1$ when divided by $2$, $3$, $5$ or $7$",
    accept: { kind: "number", value: 211 },
    check: { kind: "value", expr: "2*3*5*7 + 1" },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Irrationality proofs",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A proof by contradiction is used to show that $\\sqrt{5}$ is irrational. Write down, in full, the assumption that the proof begins with.",
    answer:
      "Assume that $\\sqrt{5}$ is rational, so that $\\sqrt{5} = \\dfrac{a}{b}$ for some integers $a$ and $b$ with $b \\neq 0$, where the fraction is in its lowest terms: $a$ and $b$ have no common factor other than $1$.",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Proof by contradiction",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "Prove by contradiction that there is no greatest even integer.",
    answer:
      "Assume there is a greatest even integer, $N$. Then $N = 2k$ for some integer $k$, so $N + 2 = 2(k + 1)$ is also even. But $N + 2 > N$, which contradicts $N$ being the greatest even integer. So there is no greatest even integer.",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Proof by contradiction",
    set: "warm-up",
    marks: 3,
    calculator: false,
    question: "Prove by contradiction that, for any integer $n$, if $n^2$ is even then $n$ is even.",
    answer:
      "Assume that $n^2$ is even and $n$ is odd. Then $n = 2k + 1$ for some integer $k$, so $n^2 = 4k^2 + 4k + 1 = 2(2k^2 + 2k) + 1$, which is odd. This contradicts $n^2$ being even. So if $n^2$ is even, $n$ is even.",
    accept: { kind: "self" },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Irrationality proofs",
    set: "practice",
    marks: 5,
    calculator: false,
    question:
      "Prove by contradiction that $\\sqrt{3}$ is irrational. You may use without proof the fact that, for any integer $n$, if $n^2$ is a multiple of $3$ then $n$ is a multiple of $3$.",
    answer:
      "Assume $\\sqrt{3}$ is rational, so $\\sqrt{3} = \\dfrac{a}{b}$ where $a$ and $b$ are integers, $b \\neq 0$, with no common factor. Squaring, $a^2 = 3b^2$, so $a^2$ is a multiple of $3$ and therefore $a$ is a multiple of $3$: $a = 3k$ for some integer $k$. Then $9k^2 = 3b^2$, so $b^2 = 3k^2$. So $b^2$, and therefore $b$, is a multiple of $3$. Then $a$ and $b$ have the common factor $3$, which contradicts the assumption that they have no common factor. So $\\sqrt{3}$ is irrational.",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Proof by contradiction",
    set: "practice",
    marks: 4,
    calculator: false,
    question: "Prove by contradiction that there are no positive integers $x$ and $y$ such that $x^2 - y^2 = 1$.",
    answer:
      "Assume there are positive integers $x$ and $y$ with $x^2 - y^2 = 1$. Then $(x + y)(x - y) = 1$. Since $x \\geq 1$ and $y \\geq 1$, $x + y \\geq 2$, so $x - y = \\dfrac{1}{x + y}$ and $0 < x - y \\leq \\dfrac{1}{2}$. But $x - y$ is an integer, and there is no integer between $0$ and $\\dfrac{1}{2}$. This is a contradiction, so there are no such positive integers.",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Infinitely many primes",
    set: "practice",
    marks: 3,
    calculator: true,
    question:
      "A student claims: 'If $p_1, p_2, \\ldots, p_n$ are the first $n$ prime numbers, then $p_1 p_2 \\cdots p_n + 1$ is always prime.' Let $N = 2 \\times 3 \\times 5 \\times 7 \\times 11 \\times 13 + 1$. Find the smallest prime factor of $N$, and so show that the student's claim is false.",
    answer:
      "$59$, since $N = 30031 = 59 \\times 509$. So $N$ is not prime, and the claim is false. (As in Euclid's proof, $N$ has no prime factor in the list $2, 3, \\ldots, 13$, but it need not be prime itself.)",
    accept: { kind: "number", value: 59 },
    check: { kind: "value", expr: "(2*3*5*7*11*13 + 1)/509" },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Proof by contradiction",
    set: "practice",
    marks: 5,
    calculator: false,
    question: "Prove by contradiction that there are no integers $x$ and $y$ such that $x^2 = 4y + 2$.",
    answer:
      "Assume there are integers $x$ and $y$ with $x^2 = 4y + 2$. Then $x^2 = 2(2y + 1)$ is even, so $x$ is even: $x = 2k$ for some integer $k$. Then $4k^2 = 4y + 2$, so $2k^2 - 2y = 1$, that is $2(k^2 - y) = 1$. The left-hand side is even and $1$ is odd, a contradiction. So there are no such integers $x$ and $y$.",
    accept: { kind: "self" },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Infinitely many primes",
    set: "exam",
    marks: 6,
    calculator: false,
    question: "Prove by contradiction that there are infinitely many prime numbers.",
    answer:
      "Assume there are finitely many primes, and list them all: $p_1, p_2, \\ldots, p_n$. Let $N = p_1 p_2 \\cdots p_n + 1$. Dividing $N$ by any of the primes $p_i$ leaves remainder $1$, so none of $p_1, \\ldots, p_n$ divides $N$. But $N > 1$, so $N$ has at least one prime factor (either $N$ is itself prime, or it is a product of primes). That prime is not in the list, which contradicts the assumption that the list contains every prime. So there are infinitely many primes.",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Irrationality proofs",
    set: "exam",
    marks: 6,
    calculator: false,
    question:
      "(a) Prove that, for any integer $n$, if $n^3$ is even then $n$ is even. (b) Hence prove by contradiction that $\\sqrt[3]{2}$ is irrational.",
    answer:
      "(a) If $n$ is odd, $n = 2k + 1$ and $n^3 = 8k^3 + 12k^2 + 6k + 1 = 2(4k^3 + 6k^2 + 3k) + 1$, which is odd. So if $n^3$ is even, $n$ cannot be odd: $n$ is even. (b) Assume $\\sqrt[3]{2} = \\dfrac{a}{b}$, where $a$ and $b$ are integers, $b \\neq 0$, with no common factor. Cubing, $a^3 = 2b^3$, so $a^3$ is even and by (a) $a$ is even: $a = 2k$. Then $8k^3 = 2b^3$, so $b^3 = 4k^3 = 2(2k^3)$ is even, and by (a) $b$ is even. So $a$ and $b$ have the common factor $2$, a contradiction. So $\\sqrt[3]{2}$ is irrational.",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Irrationality proofs",
    set: "exam",
    marks: 5,
    calculator: false,
    question: "Prove by contradiction that $\\log_2 3$ is irrational.",
    answer:
      "Assume $\\log_2 3$ is rational. Since $3 > 1$, $\\log_2 3 > 0$, so $\\log_2 3 = \\dfrac{p}{q}$ for some positive integers $p$ and $q$. Then $2^{p/q} = 3$, so $2^p = 3^q$. As $p \\geq 1$, $2^p$ is even; but $3^q$ is a product of odd numbers, so it is odd. An even number cannot equal an odd number: a contradiction. So $\\log_2 3$ is irrational.",
    accept: { kind: "self" },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Proof by contradiction",
    set: "exam",
    marks: 6,
    calculator: false,
    question:
      "(a) Prove by contradiction that, for all positive real numbers $a$ and $b$, $a + b \\geq 2\\sqrt{ab}$. (b) Hence prove that $x + \\dfrac{9}{x} \\geq 6$ for all real $x > 0$.",
    answer:
      "(a) Assume there are positive reals $a$ and $b$ with $a + b < 2\\sqrt{ab}$. Both sides are positive, so squaring keeps the inequality: $a^2 + 2ab + b^2 < 4ab$, so $a^2 - 2ab + b^2 < 0$, that is $(a - b)^2 < 0$. But the square of a real number is never negative: a contradiction. So $a + b \\geq 2\\sqrt{ab}$. (b) Take $a = x$ and $b = \\dfrac{9}{x}$, both positive: $x + \\dfrac{9}{x} \\geq 2\\sqrt{x \\cdot \\dfrac{9}{x}} = 2\\sqrt{9} = 6$.",
    accept: { kind: "self" },
  },
];

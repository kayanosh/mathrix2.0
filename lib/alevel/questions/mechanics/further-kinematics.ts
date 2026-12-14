import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "further-kinematics";

// Checks are written in x, standing for the time t.
export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Vectors in kinematics",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "A particle has initial velocity $(3\\mathbf{i} + 4\\mathbf{j})$ m s⁻¹ and moves with constant acceleration $(2\\mathbf{i} - \\mathbf{j})$ m s⁻². Find the velocity of the particle after $5$ seconds.",
    answer: "$13\\mathbf{i} - \\mathbf{j}$ m s⁻¹",
    accept: { kind: "vector", components: ["13", "-1"] },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Differentiating vectors",
    set: "warm-up",
    marks: 3,
    calculator: false,
    question:
      "A particle $P$ moves in a plane so that its position vector at time $t$ seconds is $\\mathbf{r} = t^3\\mathbf{i} + 4t^2\\mathbf{j}$ metres. Find the speed of $P$ when $t = 2$.",
    answer: "$20$ m s⁻¹",
    accept: { kind: "number", value: 20 },
    check: { kind: "value", expr: "sqrt((3*2^2)^2 + (8*2)^2)" },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Integrating vectors",
    set: "warm-up",
    marks: 3,
    calculator: false,
    question:
      "A particle $P$ is at the origin $O$ when $t = 0$. At time $t$ seconds its velocity is $\\mathbf{v} = 6t\\mathbf{i} + 3t^2\\mathbf{j}$ m s⁻¹. Find the position vector of $P$ when $t = 2$.",
    answer: "$12\\mathbf{i} + 8\\mathbf{j}$ m",
    accept: { kind: "vector", components: ["12", "8"] },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Variable acceleration in one dimension",
    set: "warm-up",
    marks: 3,
    calculator: true,
    question:
      "A particle moves along a straight line with velocity $v$ m s⁻¹ at time $t$ seconds, where $v = 3e^{-0.5t}$. Find the acceleration of the particle when $t = 2$, giving your answer to 3 significant figures.",
    answer: "$-0.552$ m s⁻²",
    accept: { kind: "number", value: -0.5518191617571635, sf: 3 },
    check: { kind: "gradient", f: "3e^(-0.5x)", at: "2" },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Vectors in kinematics",
    set: "practice",
    marks: 5,
    calculator: false,
    question:
      "A particle $P$ starts from the point $A$ with velocity $(-4\\mathbf{i} + 6\\mathbf{j})$ m s⁻¹ and moves with constant acceleration $(2\\mathbf{i} - 1.5\\mathbf{j})$ m s⁻². (a) Find the time at which $P$ is moving parallel to $\\mathbf{i}$. (b) Find the distance of $P$ from $A$ at that time.",
    answer: "$12$ m, after $4$ s",
    accept: { kind: "number", value: 12 },
    check: { kind: "value", expr: "sqrt((-4*4 + 0.5*2*4^2)^2 + (6*4 - 0.5*1.5*4^2)^2)" },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Vector methods with projectiles",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "A particle is projected from a point $O$ with velocity $(7\\mathbf{i} + 14\\mathbf{j})$ m s⁻¹, where $\\mathbf{i}$ and $\\mathbf{j}$ are horizontal and vertically upward unit vectors. It moves freely under gravity, with acceleration $-9.8\\mathbf{j}$ m s⁻². (a) Find the position vector of the particle relative to $O$ after $2$ seconds. (b) Find the speed of the particle at that time, to 3 significant figures.",
    answer: "$8.96$ m s⁻¹ (3 s.f.); the position vector is $14\\mathbf{i} + 8.4\\mathbf{j}$ m",
    accept: { kind: "number", value: 8.964373932405989, sf: 3 },
    check: { kind: "value", expr: "sqrt(7^2 + (14 - 9.8*2)^2)" },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Differentiating vectors",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "A particle $P$ moves in a plane so that its position vector at time $t$ seconds, $t \\geqslant 0$, is $\\mathbf{r} = (t^3 - 3t)\\mathbf{i} + (2t^2 - t)\\mathbf{j}$ metres. (a) Find the time at which $P$ is moving parallel to $\\mathbf{j}$. (b) Find the magnitude of the acceleration of $P$ at this time, to 3 significant figures.",
    answer: "$7.21$ m s⁻² (3 s.f.), when $t = 1$",
    accept: { kind: "number", value: 7.211102550927978, sf: 3 },
    check: { kind: "value", expr: "sqrt((6*1)^2 + 4^2)" },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Integrating vectors",
    set: "practice",
    marks: 6,
    calculator: false,
    question:
      "A particle $P$ has acceleration $\\mathbf{a} = (6t\\mathbf{i} - 4\\mathbf{j})$ m s⁻² at time $t$ seconds. When $t = 0$, $P$ is at rest at the point with position vector $(-5\\mathbf{i} + 4\\mathbf{j})$ m relative to a fixed origin $O$. (a) Find the velocity of $P$ at time $t$. (b) Find the distance of $P$ from $O$ when $t = 2$.",
    answer: "$5$ m (the velocity is $3t^2\\mathbf{i} - 4t\\mathbf{j}$ and the position vector at $t = 2$ is $3\\mathbf{i} - 4\\mathbf{j}$)",
    accept: { kind: "number", value: 5 },
    check: { kind: "value", expr: "sqrt((2^3 - 5)^2 + (4 - 2*2^2)^2)" },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Vector methods with projectiles",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "A ball is struck from a point $O$ on horizontal ground with velocity $(12\\mathbf{i} + 14.7\\mathbf{j})$ m s⁻¹, where $\\mathbf{i}$ and $\\mathbf{j}$ are horizontal and vertically upward unit vectors. The ball is modelled as a particle moving freely under gravity, with $g = 9.8$ m s⁻². (a) Find the position vector of the ball at time $t$ seconds. (b) Find the greatest height of the ball. (c) Find the length of time for which the ball is at least $6.125$ m above the ground. (d) Find the distance from $O$ of the point where the ball lands.",
    answer: "$2$ s. (b) $11.0$ m (3 s.f.); (d) $36$ m",
    accept: { kind: "number", value: 2 },
    check: { kind: "value", expr: "sqrt((14.7/4.9)^2 - 4*6.125/4.9)" },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Differentiating vectors",
    set: "exam",
    marks: 7,
    calculator: false,
    question:
      "A particle $P$ moves in a plane so that its position vector at time $t$ seconds, $t \\geqslant 0$, is $\\mathbf{r} = (2t^2 - 2t)\\mathbf{i} + (\\tfrac{1}{3}t^3 + 3t)\\mathbf{j}$ metres. (a) Find the velocity of $P$ at time $t$. (b) Find the values of $t$ at which $P$ is moving in the direction of the vector $\\mathbf{i} + 2\\mathbf{j}$.",
    answer: "$t = 1$ and $t = 7$",
    accept: { kind: "set", values: ["1", "7"] },
    check: { kind: "roots", f: "(x^2 + 3) - 2(4x - 2)", range: [0, 20] },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Variable acceleration in one dimension",
    set: "exam",
    marks: 8,
    calculator: false,
    question:
      "A particle $P$ moves along a straight line. It passes through a fixed point $O$ on the line when $t = 0$, and at time $t$ seconds its velocity is $v$ m s⁻¹, where $v = 4e^{-0.5t} - 1$. (a) Find the acceleration of $P$ when $t = 0$. (b) Find the exact time at which $P$ is instantaneously at rest. (c) Find the exact distance of $P$ from $O$ at this time.",
    answer: "$6 - 4\\ln 2$ m. (a) $-2$ m s⁻²; (b) $t = 4\\ln 2$",
    accept: { kind: "exact", expr: "2(3 - 2ln(2))" },
    check: { kind: "definite", f: "4e^(-0.5x) - 1", a: "0", b: "4ln(2)" },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Integrating vectors",
    set: "exam",
    marks: 7,
    calculator: true,
    question:
      "A particle $P$ moves in a plane with acceleration $\\mathbf{a} = (6t\\mathbf{i} - 4\\mathbf{j})$ m s⁻² at time $t$ seconds. When $t = 0$, $P$ is at the origin $O$ and has velocity $(-3\\mathbf{i} + 8\\mathbf{j})$ m s⁻¹. (a) Find the velocity of $P$ at time $t$. (b) Find the time at which $P$ is moving parallel to $\\mathbf{j}$. (c) Find the distance $OP$ at this time, to 3 significant figures.",
    answer: "$6.32$ m (3 s.f.). (a) $(3t^2 - 3)\\mathbf{i} + (8 - 4t)\\mathbf{j}$; (b) $t = 1$",
    accept: { kind: "number", value: 6.324555320336759, sf: 3 },
    check: { kind: "value", expr: "sqrt((1^3 - 3*1)^2 + (8*1 - 2*1^2)^2)" },
  },
];

import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "vectors-3d";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "3D coordinates",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "Find the distance between the points $A(1, -2, 3)$ and $B(4, 2, 15)$.",
    answer: "$13$",
    accept: { kind: "number", value: 13 },
    check: { kind: "value", expr: "sqrt(3^2 + 4^2 + 12^2)" },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Vectors in 3D",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "Given $\\mathbf{a} = 2\\mathbf{i} - \\mathbf{j} + 3\\mathbf{k}$ and $\\mathbf{b} = \\mathbf{i} + 4\\mathbf{j} - 2\\mathbf{k}$, find $3\\mathbf{a} - 2\\mathbf{b}$.",
    answer: "$3\\mathbf{a} - 2\\mathbf{b} = 4\\mathbf{i} - 11\\mathbf{j} + 13\\mathbf{k}$",
    accept: { kind: "vector", components: ["4", "-11", "13"] },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Vectors in 3D",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "Find the unit vector in the direction of $2\\mathbf{i} - 3\\mathbf{j} + 6\\mathbf{k}$.",
    answer: "$\\dfrac{2}{7}\\mathbf{i} - \\dfrac{3}{7}\\mathbf{j} + \\dfrac{6}{7}\\mathbf{k}$",
    accept: { kind: "vector", components: ["2/7", "-3/7", "6/7"] },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Application to mechanics",
    set: "warm-up",
    marks: 3,
    calculator: false,
    question:
      "Two forces $\\mathbf{F}_1 = (2\\mathbf{i} + \\mathbf{j} - 3\\mathbf{k})$ N and $\\mathbf{F}_2 = (\\mathbf{i} - 5\\mathbf{j} + 7\\mathbf{k})$ N act on a particle. Find the exact magnitude of the resultant force.",
    answer: "$\\sqrt{41}$ N",
    accept: { kind: "exact", expr: "sqrt(41)" },
    check: { kind: "value", expr: "sqrt(3^2 + 4^2 + 4^2)" },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "3D coordinates",
    set: "practice",
    marks: 4,
    calculator: false,
    question: "The points $A(2, k, -1)$ and $B(5, 3, 1)$ are a distance of $7$ units apart. Find the possible values of $k$.",
    answer: "$k = 9$ or $k = -3$",
    accept: { kind: "set", values: ["9", "-3"] },
    check: { kind: "roots", f: "3^2 + (3 - x)^2 + 2^2 - 49", range: [-20, 20] },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Solving geometric problems",
    set: "practice",
    marks: 3,
    calculator: false,
    question:
      "$ABCD$ is a parallelogram. The points $A$, $B$ and $C$ have coordinates $(1, 2, 3)$, $(4, 0, 5)$ and $(6, -1, 2)$. Find the position vector of $D$.",
    answer: "$3\\mathbf{i} + \\mathbf{j}$",
    accept: { kind: "vector", components: ["3", "1", "0"] },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Solving geometric problems",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "The points $A(1, 3, -2)$, $B(3, 7, 4)$ and $C(p, q, 13)$ lie on a straight line. Find the values of $p$ and $q$, and give the position vector of $C$.",
    answer: "$6\\mathbf{i} + 13\\mathbf{j} + 13\\mathbf{k}$ ($p = 6$, $q = 13$)",
    accept: { kind: "vector", components: ["6", "13", "13"] },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Application to mechanics",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "A particle $P$ of mass $2$ kg is acted on by two forces, $\\mathbf{F}_1 = (3\\mathbf{i} - 2\\mathbf{j} + \\mathbf{k})$ N and $\\mathbf{F}_2 = (\\mathbf{i} + 6\\mathbf{j} + \\mathbf{k})$ N. Find the acceleration of $P$, and its magnitude.",
    answer: "$\\mathbf{a} = 2\\mathbf{i} + 2\\mathbf{j} + \\mathbf{k}$ m s⁻², of magnitude $3$ m s⁻²",
    accept: { kind: "vector", components: ["2", "2", "1"] },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Solving geometric problems",
    set: "exam",
    marks: 6,
    calculator: false,
    question:
      "The points $A$, $B$ and $C$ have coordinates $(2, 1, 3)$, $(5, -1, 9)$ and $(8, 4, 1)$. (a) Find $|\\overrightarrow{AB}|$, $|\\overrightarrow{AC}|$ and $|\\overrightarrow{BC}|$. (b) Hence show that triangle $ABC$ is right-angled. (c) Find the area of triangle $ABC$.",
    answer: "$24.5$ square units ($AB = AC = 7$ and $BC = \\sqrt{98}$, so $AB^2 + AC^2 = BC^2$ and the right angle is at $A$)",
    accept: { kind: "number", value: 24.5 },
    check: { kind: "value", expr: "0.5sqrt(3^2 + 2^2 + 6^2)sqrt(6^2 + 3^2 + 2^2)" },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Vectors in 3D",
    set: "exam",
    marks: 5,
    calculator: true,
    question:
      "Relative to a fixed origin $O$, the points $A$ and $B$ have position vectors $4\\mathbf{i} - 2\\mathbf{j} + 5\\mathbf{k}$ and $6\\mathbf{i} - 5\\mathbf{j} + 11\\mathbf{k}$. (a) Find $\\overrightarrow{AB}$ and $|\\overrightarrow{AB}|$. (b) Find the angle that $\\overrightarrow{AB}$ makes with the positive $x$-axis, giving your answer in degrees to $1$ decimal place.",
    answer: "$73.4$° (from $\\overrightarrow{AB} = 2\\mathbf{i} - 3\\mathbf{j} + 6\\mathbf{k}$, $|\\overrightarrow{AB}| = 7$ and $\\cos\\theta = \\frac{2}{7}$)",
    accept: { kind: "number", value: (Math.acos(2 / 7) * 180) / Math.PI, dp: 1, units: "°" },
    check: { kind: "value", expr: "acos(2/7)*180/pi" },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Application to mechanics",
    set: "exam",
    marks: 7,
    calculator: false,
    question:
      "A particle $P$ of mass $2$ kg is initially at rest at the point with position vector $(3\\mathbf{i} - \\mathbf{j} + 2\\mathbf{k})$ m relative to a fixed origin $O$. It is acted on by two constant forces, $\\mathbf{F}_1 = (4\\mathbf{i} + 2\\mathbf{j} - 6\\mathbf{k})$ N and $\\mathbf{F}_2 = (-2\\mathbf{i} + 4\\mathbf{j} + 2\\mathbf{k})$ N. (a) Find the acceleration of $P$. (b) Find the position vector of $P$ after $2$ seconds. (c) Find the exact distance of $P$ from $O$ at that time.",
    answer:
      "$3\\sqrt{6}$ m (with $\\mathbf{a} = (\\mathbf{i} + 3\\mathbf{j} - 2\\mathbf{k})$ m s⁻² and $\\mathbf{r} = (5\\mathbf{i} + 5\\mathbf{j} - 2\\mathbf{k})$ m)",
    accept: { kind: "exact", expr: "3sqrt(6)" },
    check: { kind: "value", expr: "sqrt(5^2 + 5^2 + 2^2)" },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "3D coordinates",
    set: "exam",
    marks: 6,
    calculator: false,
    question:
      "The points $A$ and $B$ have coordinates $(-1, 4, 2)$ and $(5, 1, 8)$. (a) Show that $AB = 9$. (b) The point $P$ lies on the line segment $AB$ with $AP : PB = 2 : 1$. Find the coordinates of $P$. (c) The point $C$ has coordinates $(1, 0, 5)$. Find the length of $CP$.",
    answer: "$3$ (with $P = (3, 2, 6)$)",
    accept: { kind: "number", value: 3 },
    check: { kind: "value", expr: "sqrt(2^2 + 2^2 + 1^2)" },
  },
];

import type { ALevelQuestion } from "@/lib/alevel/question";

const topic = "vectors-2d";

export const QUESTIONS: ALevelQuestion[] = [
  // ── Warm-up ──────────────────────────────────────────────────────────────
  {
    id: `${topic}-w1`,
    topic,
    subtopic: "Vector notation",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question: "Given that $\\mathbf{a} = 3\\mathbf{i} - 2\\mathbf{j}$ and $\\mathbf{b} = -\\mathbf{i} + 5\\mathbf{j}$, find $2\\mathbf{a} - 3\\mathbf{b}$ in terms of $\\mathbf{i}$ and $\\mathbf{j}$.",
    answer: "$9\\mathbf{i} - 19\\mathbf{j}$",
    accept: { kind: "vector", components: ["9", "-19"] },
  },
  {
    id: `${topic}-w2`,
    topic,
    subtopic: "Magnitude and direction",
    set: "warm-up",
    marks: 1,
    calculator: false,
    question: "Find the magnitude of the vector $5\\mathbf{i} - 12\\mathbf{j}$.",
    answer: "$13$",
    accept: { kind: "number", value: 13 },
    check: { kind: "value", expr: "sqrt(5^2 + 12^2)" },
  },
  {
    id: `${topic}-w3`,
    topic,
    subtopic: "Magnitude and direction",
    set: "warm-up",
    marks: 2,
    calculator: true,
    question: "Find the angle between the vector $2\\mathbf{i} + 5\\mathbf{j}$ and the unit vector $\\mathbf{i}$. Give your answer in degrees to 1 decimal place.",
    answer: "$68.2$°",
    accept: { kind: "number", value: 68.1986, dp: 1 },
    check: { kind: "value", expr: "atan(5/2)*180/pi" },
  },
  {
    id: `${topic}-w4`,
    topic,
    subtopic: "Position vectors",
    set: "warm-up",
    marks: 2,
    calculator: false,
    question:
      "Relative to a fixed origin $O$, $\\overrightarrow{OA} = \\begin{pmatrix} 2 \\\\ 7 \\end{pmatrix}$ and $\\overrightarrow{OB} = \\begin{pmatrix} -3 \\\\ 4 \\end{pmatrix}$. Find $\\overrightarrow{AB}$ as a column vector.",
    answer: "$\\overrightarrow{AB} = \\begin{pmatrix} -5 \\\\ -3 \\end{pmatrix}$",
    accept: { kind: "vector", components: ["-5", "-3"] },
  },

  // ── Practice ─────────────────────────────────────────────────────────────
  {
    id: `${topic}-p1`,
    topic,
    subtopic: "Magnitude and direction",
    set: "practice",
    marks: 3,
    calculator: false,
    question: "Find the unit vector in the direction of $6\\mathbf{i} - 8\\mathbf{j}$.",
    answer: "$\\dfrac{3}{5}\\mathbf{i} - \\dfrac{4}{5}\\mathbf{j}$",
    accept: { kind: "vector", components: ["3/5", "-4/5"] },
  },
  {
    id: `${topic}-p2`,
    topic,
    subtopic: "Position vectors",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "The points $A$ and $B$ have position vectors $3\\mathbf{i} - \\mathbf{j}$ and $7\\mathbf{i} + 5\\mathbf{j}$ respectively, relative to a fixed origin $O$. The point $M$ is the midpoint of $AB$. Find the exact value of $|\\overrightarrow{OM}|$.",
    answer: "$\\sqrt{29}$",
    accept: { kind: "exact", expr: "sqrt(29)" },
    check: { kind: "value", expr: "sqrt(((3 + 7)/2)^2 + ((-1 + 5)/2)^2)" },
  },
  {
    id: `${topic}-p3`,
    topic,
    subtopic: "Vector notation",
    set: "practice",
    marks: 4,
    calculator: false,
    question:
      "$\\mathbf{a} = 2\\mathbf{i} + 3\\mathbf{j}$ and $\\mathbf{b} = \\mathbf{i} - 4\\mathbf{j}$. Given that $\\mathbf{a} + \\lambda\\mathbf{b}$ is parallel to $\\mathbf{i} + \\mathbf{j}$, find the value of the scalar $\\lambda$.",
    answer: "$\\lambda = \\dfrac{1}{5}$",
    accept: { kind: "number", value: 0.2 },
    check: { kind: "roots", f: "(2 + x) - (3 - 4x)", range: [-10, 10] },
  },
  {
    id: `${topic}-p4`,
    topic,
    subtopic: "Modelling with vectors",
    set: "practice",
    marks: 5,
    calculator: true,
    question:
      "A boat starts from the point with position vector $(2\\mathbf{i} - 5\\mathbf{j})$ km relative to a harbour $O$, and moves with constant velocity $(3\\mathbf{i} + 4\\mathbf{j})$ km h$^{-1}$. Find the distance of the boat from $O$ after $3$ hours, in km to 3 significant figures.",
    answer: "$13.0$ km (the boat is at $(11\\mathbf{i} + 7\\mathbf{j})$ km)",
    accept: { kind: "number", value: Math.sqrt(170), sf: 3, units: "km" },
    check: { kind: "value", expr: "sqrt((2 + 3*3)^2 + (-5 + 4*3)^2)" },
  },

  // ── Exam-style ───────────────────────────────────────────────────────────
  {
    id: `${topic}-e1`,
    topic,
    subtopic: "Solving geometric problems",
    set: "exam",
    marks: 8,
    calculator: true,
    question:
      "$OABC$ is a parallelogram, where $O$ is the origin, $\\overrightarrow{OA} = 4\\mathbf{i} + \\mathbf{j}$ and $\\overrightarrow{OC} = \\mathbf{i} + 3\\mathbf{j}$. (a) Find $\\overrightarrow{AC}$. (b) Find the size of angle $AOC$, in degrees to 1 decimal place. (c) Find the exact area of the parallelogram $OABC$.",
    answer: "$11$ (with $\\overrightarrow{AC} = -3\\mathbf{i} + 2\\mathbf{j}$ and angle $AOC = 57.5^\\circ$)",
    accept: { kind: "number", value: 11 },
    check: { kind: "value", expr: "sqrt(17)*sqrt(10)*sin(atan(3) - atan(1/4))" },
  },
  {
    id: `${topic}-e2`,
    topic,
    subtopic: "Solving geometric problems",
    set: "exam",
    marks: 6,
    calculator: false,
    question:
      "Relative to a fixed origin $O$, the points $A$ and $B$ have position vectors $\\mathbf{i} + 5\\mathbf{j}$ and $9\\mathbf{i} + \\mathbf{j}$ respectively. (a) Find $\\overrightarrow{AB}$. (b) Find the exact value of $|\\overrightarrow{AB}|$, giving your answer as a simplified surd. The point $P$ lies on $AB$ such that $AP : PB = 3 : 1$. (c) Find the position vector of $P$.",
    answer: "$\\overrightarrow{OP} = 7\\mathbf{i} + 2\\mathbf{j}$ (with $\\overrightarrow{AB} = 8\\mathbf{i} - 4\\mathbf{j}$ and $|\\overrightarrow{AB}| = 4\\sqrt{5}$)",
    accept: { kind: "vector", components: ["7", "2"] },
  },
  {
    id: `${topic}-e3`,
    topic,
    subtopic: "Modelling with vectors",
    set: "exam",
    marks: 7,
    calculator: false,
    question:
      "At 12 noon, ship $A$ is at the point with position vector $(2\\mathbf{i} + 3\\mathbf{j})$ km and ship $B$ is at the point with position vector $(-6\\mathbf{i} + 11\\mathbf{j})$ km, relative to a fixed origin $O$. Ship $A$ moves with constant velocity $(4\\mathbf{i} - \\mathbf{j})$ km h$^{-1}$ and ship $B$ moves with constant velocity $(8\\mathbf{i} - 5\\mathbf{j})$ km h$^{-1}$. (a) Find the position vector of each ship $t$ hours after 12 noon. (b) Show that, if the ships continue on these courses, they will collide, and find the position vector of the point where they collide.",
    answer: "$10\\mathbf{i} + \\mathbf{j}$, where they collide at 2 pm ($t = 2$)",
    accept: { kind: "vector", components: ["10", "1"] },
  },
  {
    id: `${topic}-e4`,
    topic,
    subtopic: "Magnitude and direction",
    set: "exam",
    marks: 6,
    calculator: false,
    question:
      "Two forces, $(2\\mathbf{i} - 3\\mathbf{j})$ N and $(4\\mathbf{i} + k\\mathbf{j})$ N, where $k$ is a constant, act on a particle. The resultant of the two forces is parallel to the vector $3\\mathbf{i} + 2\\mathbf{j}$. (a) Find the value of $k$. (b) Find the exact magnitude of the resultant force, giving your answer as a simplified surd.",
    answer: "$2\\sqrt{13}$ N (with $k = 7$, so the resultant is $(6\\mathbf{i} + 4\\mathbf{j})$ N)",
    accept: { kind: "exact", expr: "2sqrt(13)" },
    check: { kind: "value", expr: "sqrt(6^2 + (6*2/3)^2)" },
  },
];

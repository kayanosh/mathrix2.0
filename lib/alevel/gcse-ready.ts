/**
 * "Ready for A-level?": sixteen short questions on the GCSE Higher work that
 * A-level Maths starts from, each one linked to the GCSE topic to go back to
 * (lib/grade-topics.ts, at /grades/<id>) and the A-level topics that need it.
 * Written for Mathrix; marked by the same rules as the A-level bank.
 */
import type { Accept } from "@/lib/alevel/answer";

export interface ReadyQuestion {
  id: string;
  /** The GCSE topic's id. */
  topic: string;
  /** Where A-level Maths uses it. */
  usedIn: string;
  question: string;
  answer: string;
  accept: Accept;
}

const r = (n: number, topic: string, usedIn: string, question: string, answer: string, accept: Accept): ReadyQuestion => ({ id: `gcse-ready-${n}`, topic, usedIn, question, answer, accept });

export const GCSE_READY: ReadyQuestion[] = [
  r(1, "adding-and-subtracting-fractions", "everywhere", "Work out $\\dfrac{5}{6} - \\dfrac{3}{8}$. Give an exact answer.", "$\\dfrac{11}{24}$", { kind: "exact", expr: "11/24" }),
  r(2, "expanding-double-brackets", "Quadratics", "Expand and simplify $(3x - 2)(x + 5)$.", "$3x^2 + 13x - 10$", { kind: "expression", expr: "3x^2+13x-10", form: "expanded" }),
  r(3, "factorising-quadratics", "Quadratics", "Factorise $x^2 - 3x - 28$.", "$(x - 7)(x + 4)$", { kind: "expression", expr: "(x-7)(x+4)", form: "factorised" }),
  r(4, "changing-the-subject", "Mechanics", "Make $u$ the subject of $v^2 = u^2 + 2as$, where $u > 0$.", "$u = \\sqrt{v^2 - 2as}$", { kind: "expression", expr: "sqrt(v^2-2a*s)" }),
  r(5, "solving-quadratics-by-factorising", "Quadratics", "Solve $2x^2 + 5x - 3 = 0$. Give both answers.", "$x = \\dfrac{1}{2}$ or $x = -3$", { kind: "set", values: ["1/2", "-3"] }),
  r(6, "simultaneous-equations", "Equations and inequalities", "Solve $3x + 2y = 16$ and $5x - 2y = 8$. Write your answer as $(x, y)$.", "$x = 3$, $y = \\dfrac{7}{2}$, so $(3, 3.5)$", { kind: "coordinates", points: [["3", "7/2"]] }),
  r(7, "inequalities", "Equations and inequalities", "Solve $7 - 2x < 15$.", "$x > -4$", { kind: "interval", intervals: [[-4, Infinity, false, false]] }),
  r(8, "gradient-and-equation-of-a-line", "Straight lines", "Find the equation of the straight line through $(2, 1)$ and $(6, 13)$.", "$y = 3x - 5$", { kind: "equation", expr: "y-(3x-5)" }),
  r(9, "fractional-and-negative-indices", "Indices, Differentiation", "Work out $27^{-\\frac{2}{3}}$. Give an exact answer.", "$\\dfrac{1}{9}$", { kind: "exact", expr: "1/9" }),
  r(10, "surds", "Indices and surds", "Write $\\sqrt{75} - \\sqrt{12}$ in the form $k\\sqrt{3}$, where $k$ is a whole number. What is $k$?", "$k = 3$, since $5\\sqrt{3} - 2\\sqrt{3} = 3\\sqrt{3}$", { kind: "number", value: 3 }),
  r(11, "completing-the-square", "Quadratics, Circles", "Write $x^2 - 8x + 3$ in the form $(x + a)^2 + b$.", "$(x - 4)^2 - 13$", { kind: "expression", expr: "(x-4)^2-13", form: "completed-square" }),
  r(12, "algebraic-fractions", "Algebraic methods", "Simplify $\\dfrac{x^2 - 9}{x^2 + 3x}$.", "$\\dfrac{x - 3}{x}$", { kind: "expression", expr: "(x-3)/x", form: "simplified" }),
  r(13, "trigonometry", "Trigonometry, Forces", "A right-angled triangle has a hypotenuse of 12 cm. One angle is $35^\\circ$. Find the length of the side opposite that angle, to 3 significant figures.", "$12\\sin 35^\\circ = 6.88$ cm", { kind: "number", value: 6.8829, sf: 3, units: "cm" }),
  r(14, "the-cosine-rule", "Trigonometry", "In triangle $ABC$, $AB = 5$ cm, $AC = 8$ cm and angle $BAC = 60^\\circ$. Find $BC$ in cm.", "$BC^2 = 25 + 64 - 40 = 49$, so $BC = 7$", { kind: "number", value: 7, units: "cm" }),
  r(15, "vectors", "Vectors, Mechanics", "$\\mathbf{a} = \\begin{pmatrix} 3 \\\\ -1 \\end{pmatrix}$ and $\\mathbf{b} = \\begin{pmatrix} -2 \\\\ 4 \\end{pmatrix}$. Work out $2\\mathbf{a} + \\mathbf{b}$. Write it as $(x, y)$.", "$\\begin{pmatrix} 4 \\\\ 2 \\end{pmatrix}$", { kind: "vector", components: ["4", "2"] }),
  r(16, "tree-diagrams", "Probability", "A bag has 4 red and 6 blue counters. Two are taken at random without replacement. Find the probability that both are red. Give an exact answer.", "$\\dfrac{4}{10} \\times \\dfrac{3}{9} = \\dfrac{2}{15}$", { kind: "exact", expr: "2/15" }),
];

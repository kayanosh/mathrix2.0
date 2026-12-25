/**
 * The A-level Maths syllabus.
 *
 * A-level Maths content is set nationally by the DfE, and every board teaches
 * the same content, so there is one syllabus here, with each board's papers
 * attached. Source: DfE, "Mathematics: AS and A level content", April 2016
 * (DFE-00706-2014), gov.uk/government/publications/gce-as-and-a-level-mathematics.
 * Checked topic by topic against it on 2026-12-16.
 *
 * The DfE groups the content under letters, kept on each topic as `dfe`:
 *   Pure: A proof, B algebra and functions, C coordinate geometry, D sequences
 *   and series, E trigonometry, F exponentials and logarithms,
 *   G differentiation, H integration, I numerical methods, J vectors.
 *   Statistics: K sampling, L data presentation and interpretation,
 *   M probability, N distributions, O hypothesis testing.
 *   Mechanics: P quantities and units, Q kinematics, R forces and Newton's
 *   laws, S moments.
 *
 * The DfE does not split the content by school year: it marks which of it is
 * AS. Year 12 here is the AS content, checked against Pearson Edexcel's AS
 * (8MA0, Issue 3, October 2025) too, and taught in the order of Pearson's
 * "Pure Mathematics Year 1/AS" textbook. Set notation for events and the
 * product moment correlation coefficient (O1) are taught in Year 13, as that
 * AS leaves them out. Simplifying algebraic fractions by cancelling is in
 * Year 12, as the textbook teaches it (7.1), though the DfE lists it as A
 * level only (B6); adding, dividing and solving with them is Year 13. The
 * area between a curve and a line is AS (8MA0 Paper 1, 8.3); between two
 * curves is A level. Year 13 is the rest of the A level.
 * Topics are in teaching order within each year and strand, as the common
 * textbooks teach them; that order is a convention, not the DfE's.
 *
 * Not the tutor portal's list (lib/curriculum/maths/a-level.ts): that one's
 * topic ids are saved with tutors' records, so it is left as it is.
 */

export type ALevelYear = 12 | 13;
export type ALevelStrand = "Pure" | "Statistics" | "Mechanics";
export type ALevelBoard = "AQA" | "Edexcel" | "OCR A" | "OCR B (MEI)";

export interface ALevelTopic {
  id: string;
  name: string;
  year: ALevelYear;
  strand: ALevelStrand;
  /** The DfE content letter(s). */
  dfe: string;
  subtopics: string[];
  /** One line on what the topic is for, shown on its page. */
  summary: string;
}

export interface BoardPaper {
  paper: string;
  name: string;
  minutes: number;
  marks: number;
  strands: ALevelStrand[];
}

/** Each board's A-level papers, and which strands each one examines. */
export const BOARD_PAPERS: Record<ALevelBoard, { code: string; papers: BoardPaper[] }> = {
  AQA: {
    code: "7357",
    papers: [
      { paper: "1", name: "Paper 1", minutes: 120, marks: 100, strands: ["Pure"] },
      { paper: "2", name: "Paper 2", minutes: 120, marks: 100, strands: ["Pure", "Mechanics"] },
      { paper: "3", name: "Paper 3", minutes: 120, marks: 100, strands: ["Pure", "Statistics"] },
    ],
  },
  Edexcel: {
    code: "9MA0",
    papers: [
      { paper: "1", name: "Pure Mathematics 1", minutes: 120, marks: 100, strands: ["Pure"] },
      { paper: "2", name: "Pure Mathematics 2", minutes: 120, marks: 100, strands: ["Pure"] },
      { paper: "3", name: "Statistics and Mechanics", minutes: 120, marks: 100, strands: ["Statistics", "Mechanics"] },
    ],
  },
  "OCR A": {
    code: "H240",
    papers: [
      { paper: "1", name: "Pure Mathematics", minutes: 120, marks: 100, strands: ["Pure"] },
      { paper: "2", name: "Pure Mathematics and Statistics", minutes: 120, marks: 100, strands: ["Pure", "Statistics"] },
      { paper: "3", name: "Pure Mathematics and Mechanics", minutes: 120, marks: 100, strands: ["Pure", "Mechanics"] },
    ],
  },
  "OCR B (MEI)": {
    code: "H640",
    papers: [
      { paper: "1", name: "Pure Mathematics and Mechanics", minutes: 120, marks: 100, strands: ["Pure", "Mechanics"] },
      { paper: "2", name: "Pure Mathematics and Statistics", minutes: 120, marks: 100, strands: ["Pure", "Statistics"] },
      { paper: "3", name: "Pure Mathematics and Comprehension", minutes: 120, marks: 75, strands: ["Pure"] },
    ],
  },
};

export const ALEVEL_BOARDS = Object.keys(BOARD_PAPERS) as ALevelBoard[];

const t = (id: string, year: ALevelYear, strand: ALevelStrand, dfe: string, name: string, summary: string, subtopics: string[]): ALevelTopic => ({
  id,
  name,
  year,
  strand,
  dfe,
  subtopics,
  summary,
});

export const ALEVEL_TOPICS: ALevelTopic[] = [
  // ── Year 12 · Pure ────────────────────────────────────────────────────────
  t("proof-y12", 12, "Pure", "A", "Proof", "Proving statements by deduction and exhaustion, and disproving them with a counter-example.", [
    "Proof by deduction",
    "Proof by exhaustion",
    "Disproof by counter-example",
  ]),
  t("indices-surds", 12, "Pure", "B", "Indices and surds", "The laws of indices with fractional and negative powers, and simplifying and rationalising surds.", [
    "Laws of indices",
    "Fractional and negative indices",
    "Simplifying surds",
    "Rationalising denominators",
  ]),
  t("quadratics", 12, "Pure", "B", "Quadratics", "Solving quadratics, completing the square, the discriminant and quadratic graphs.", [
    "Factorising and the quadratic formula",
    "Completing the square",
    "The discriminant",
    "Quadratic graphs and turning points",
    "Disguised quadratics",
  ]),
  t("equations-inequalities", 12, "Pure", "B", "Equations and inequalities", "Simultaneous equations with a quadratic, and linear and quadratic inequalities, including regions.", [
    "Linear simultaneous equations",
    "One linear and one quadratic equation",
    "Linear inequalities",
    "Quadratic inequalities",
    "Regions on graphs",
  ]),
  t("graphs-transformations", 12, "Pure", "B", "Graphs and transformations", "Sketching cubics, quartics and reciprocal graphs, proportion, and transforming y = f(x).", [
    "Cubic and quartic graphs",
    "Reciprocal graphs",
    "Proportional relationships",
    "Points of intersection",
    "Translations",
    "Stretches and reflections",
  ]),
  t("algebraic-methods", 12, "Pure", "B", "Algebraic methods", "Simplifying algebraic fractions, expanding and factorising polynomials, dividing them by a linear factor, and the factor theorem.", [
    "Algebraic fractions",
    "Expanding and factorising",
    "Dividing polynomials",
    "The factor theorem",
  ]),
  t("straight-lines", 12, "Pure", "C", "Straight lines", "Equations of lines, gradients, parallel and perpendicular lines, and modelling with lines.", [
    "Equations of straight lines",
    "Parallel and perpendicular lines",
    "Length and midpoint of a line segment",
    "Modelling with straight lines",
  ]),
  t("circles", 12, "Pure", "C", "Circles", "The equation of a circle, and tangents, chords and intersections.", [
    "Equation of a circle",
    "Completing the square to find centre and radius",
    "Tangents and normals to circles",
    "Intersections of lines and circles",
    "Circle properties",
  ]),
  t("binomial-y12", 12, "Pure", "D", "Binomial expansion", "Expanding (a + bx)^n for a positive whole number n, with nCr and Pascal's triangle.", [
    "Pascal's triangle",
    "Factorial notation and nCr",
    "Expanding (a + bx)^n",
    "Finding a coefficient",
    "Estimating with a binomial expansion",
  ]),
  t("trig-y12", 12, "Pure", "E", "Trigonometric ratios and graphs", "The sine and cosine rules, triangle area, and the graphs of sine, cosine and tangent.", [
    "The cosine rule",
    "The sine rule and the ambiguous case",
    "Area of a triangle",
    "Graphs of sine, cosine and tangent",
    "Transforming trigonometric graphs",
  ]),
  t("trig-identities-y12", 12, "Pure", "E", "Trigonometric identities and equations", "Using tan x = sin x / cos x and sin²x + cos²x = 1, and solving trigonometric equations in a range.", [
    "Angles in all four quadrants",
    "Exact values",
    "The two identities",
    "Solving simple equations",
    "Harder equations and quadratics in trigonometry",
  ]),
  t("vectors-2d", 12, "Pure", "J", "Vectors in two dimensions", "Vectors in i, j and column form, magnitude and direction, and position vectors.", [
    "Vector notation",
    "Magnitude and direction",
    "Position vectors",
    "Solving geometric problems",
    "Modelling with vectors",
  ]),
  t("differentiation-y12", 12, "Pure", "G", "Differentiation", "Gradients from first principles, differentiating powers of x, tangents, normals and stationary points.", [
    "Differentiating from first principles",
    "Differentiating powers of x",
    "Tangents and normals",
    "Increasing and decreasing functions",
    "Stationary points and the second derivative",
    "Sketching gradient functions",
    "Optimisation problems",
  ]),
  t("integration-y12", 12, "Pure", "H", "Integration", "Integrating powers of x, finding a curve from its gradient, definite integrals and areas.", [
    "Integrating powers of x",
    "Finding the equation of a curve",
    "Definite integrals",
    "Areas under curves",
    "Areas between curves and lines",
  ]),
  t("exponentials-logs", 12, "Pure", "F", "Exponentials and logarithms", "Exponential functions, e^x, the laws of logarithms, solving equations and exponential models.", [
    "Exponential functions and e^x",
    "Logarithms and the laws of logarithms",
    "Solving equations with exponentials",
    "Natural logarithms",
    "Logarithms to estimate parameters",
    "Exponential modelling",
  ]),

  // ── Year 12 · Statistics ──────────────────────────────────────────────────
  t("sampling", 12, "Statistics", "K", "Data collection", "Populations and samples, and the sampling methods and their strengths.", [
    "Populations and samples",
    "Random sampling",
    "Non-random sampling",
    "Types of data",
    "The large data set",
  ]),
  t("data-measures", 12, "Statistics", "L", "Measures of location and spread", "Mean, median, quartiles, variance and standard deviation, including from grouped data and coding.", [
    "Measures of central tendency",
    "Other measures of location",
    "Measures of spread",
    "Variance and standard deviation",
    "Coding",
  ]),
  t("data-presentation", 12, "Statistics", "L", "Representations of data", "Outliers, box plots, cumulative frequency, histograms and comparing data.", [
    "Outliers",
    "Cleaning data",
    "Box plots",
    "Cumulative frequency",
    "Histograms",
    "Comparing data",
  ]),
  t("correlation", 12, "Statistics", "L", "Correlation", "Scatter diagrams, correlation and interpreting a regression line.", [
    "Correlation",
    "Linear regression",
    "Interpolation and extrapolation",
  ]),
  t("probability-y12", 12, "Statistics", "M", "Probability", "Venn diagrams, mutually exclusive and independent events, and tree diagrams.", [
    "Calculating probabilities",
    "Venn diagrams",
    "Mutually exclusive and independent events",
    "Tree diagrams",
  ]),
  t("binomial-distribution", 12, "Statistics", "N", "Statistical distributions", "Discrete random variables and the binomial distribution.", [
    "Probability distributions",
    "The binomial distribution",
    "Cumulative probabilities",
  ]),
  t("hypothesis-binomial", 12, "Statistics", "O", "Hypothesis testing", "Hypotheses, significance levels and critical regions for a binomial proportion.", [
    "Hypothesis testing",
    "Finding critical values",
    "One-tailed tests",
    "Two-tailed tests",
  ]),

  // ── Year 12 · Mechanics ───────────────────────────────────────────────────
  t("modelling-units", 12, "Mechanics", "P", "Modelling in mechanics", "SI units, modelling assumptions, and scalar and vector quantities.", [
    "Constructing a model",
    "Modelling assumptions",
    "Quantities and units",
    "Working with vectors",
  ]),
  t("constant-acceleration", 12, "Mechanics", "Q", "Constant acceleration", "Displacement-time and velocity-time graphs, and the suvat equations including vertical motion under gravity.", [
    "Displacement-time graphs",
    "Velocity-time graphs",
    "The constant acceleration formulae",
    "Vertical motion under gravity",
  ]),
  t("forces-motion", 12, "Mechanics", "R", "Forces and motion", "Newton's laws, resultant forces, connected particles and pulleys.", [
    "Force diagrams",
    "Forces as vectors",
    "Forces and acceleration",
    "Motion in two dimensions",
    "Connected particles",
    "Pulleys",
  ]),
  t("variable-acceleration", 12, "Mechanics", "Q", "Variable acceleration", "Using differentiation and integration when acceleration changes with time.", [
    "Functions of time",
    "Using differentiation",
    "Maxima and minima problems",
    "Using integration",
  ]),

  // ── Year 13 · Pure ────────────────────────────────────────────────────────
  t("proof-y13", 13, "Pure", "A", "Proof by contradiction", "Proving that √2 is irrational and that there are infinitely many primes, and other proofs by contradiction.", [
    "Proof by contradiction",
    "Irrationality proofs",
    "Infinitely many primes",
  ]),
  t("partial-fractions", 13, "Pure", "B", "Algebraic fractions and partial fractions", "Adding and simplifying algebraic fractions and splitting them into partial fractions.", [
    "Simplifying algebraic fractions",
    "Adding and subtracting algebraic fractions",
    "Partial fractions",
    "Repeated factors",
    "Algebraic division",
  ]),
  t("functions", 13, "Pure", "B", "Functions and graphs", "The modulus function, composite and inverse functions, and transforming graphs of y = |f(x)|.", [
    "The modulus function",
    "Functions and mappings",
    "Composite functions",
    "Inverse functions",
    "y = |f(x)| and y = f(|x|)",
    "Combining transformations",
  ]),
  t("sequences-series", 13, "Pure", "D", "Sequences and series", "Arithmetic and geometric sequences and series, sums to infinity, sigma notation and recurrence relations.", [
    "Arithmetic sequences and series",
    "Geometric sequences and series",
    "Sum to infinity",
    "Sigma notation",
    "Recurrence relations",
    "Modelling with series",
  ]),
  t("binomial-y13", 13, "Pure", "D", "The general binomial expansion", "Expanding (1 + x)^n for fractional and negative n, and when the expansion is valid.", [
    "Expanding (1 + x)^n",
    "Expanding (a + bx)^n",
    "Validity of an expansion",
    "Using partial fractions",
  ]),
  t("radians", 13, "Pure", "E", "Radians", "Radian measure, arc length, sector and segment areas, and small-angle approximations.", [
    "Radian measure",
    "Arc length",
    "Areas of sectors and segments",
    "Small angle approximations",
  ]),
  t("trig-functions", 13, "Pure", "E", "Trigonometric functions", "Secant, cosecant and cotangent, their identities, and the inverse trigonometric functions.", [
    "Secant, cosecant and cotangent",
    "Graphs of sec, cosec and cot",
    "Using sec, cosec and cot",
    "Trigonometric identities",
    "Inverse trigonometric functions",
  ]),
  t("trig-further", 13, "Pure", "E", "Trigonometry and modelling", "Addition and double-angle formulae, R cos(θ ± α) form, and modelling with trigonometric functions.", [
    "Addition formulae",
    "Double-angle formulae",
    "Solving trigonometric equations",
    "Simplifying a cos x ± b sin x",
    "Proving trigonometric identities",
    "Modelling with trigonometric functions",
  ]),
  t("parametric", 13, "Pure", "C", "Parametric equations", "Curves given by parametric equations, converting to Cartesian form, and modelling.", [
    "Parametric equations",
    "Using trigonometric identities",
    "Curve sketching",
    "Points of intersection",
    "Modelling with parametric equations",
  ]),
  t("differentiation-y13", 13, "Pure", "G", "Further differentiation", "Differentiating trigonometric, exponential and log functions with the chain, product and quotient rules, implicitly and parametrically.", [
    "Differentiating sin x and cos x",
    "Differentiating exponentials and logarithms",
    "The chain rule",
    "The product rule",
    "The quotient rule",
    "Differentiating trigonometric functions",
    "Parametric differentiation",
    "Implicit differentiation",
    "Using second derivatives",
    "Rates of change",
  ]),
  t("numerical-methods", 13, "Pure", "I", "Numerical methods", "Locating roots by a change of sign, iteration, the Newton-Raphson method and the trapezium rule.", [
    "Locating roots",
    "Iteration",
    "The Newton-Raphson method",
    "The trapezium rule",
    "Applications to modelling",
  ]),
  t("integration-y13", 13, "Pure", "H", "Further integration", "Integrating standard functions, by substitution, by parts and with partial fractions, areas, and differential equations.", [
    "Integrating standard functions",
    "Integrating f(ax + b)",
    "Using trigonometric identities",
    "Reverse chain rule",
    "Integration by substitution",
    "Integration by parts",
    "Partial fractions",
    "Finding areas",
    "The trapezium rule",
    "Solving differential equations",
    "Modelling with differential equations",
    "Integration as the limit of a sum",
  ]),
  t("vectors-3d", 13, "Pure", "J", "Vectors in three dimensions", "Vectors in three dimensions, magnitudes, and solving geometric problems.", [
    "3D coordinates",
    "Vectors in 3D",
    "Solving geometric problems",
    "Application to mechanics",
  ]),

  // ── Year 13 · Statistics ──────────────────────────────────────────────────
  t("regression-y13", 13, "Statistics", "L, O", "Regression, correlation and hypothesis testing", "Exponential models with logarithms, the product moment correlation coefficient and testing it.", [
    "Exponential models",
    "Measuring correlation",
    "Hypothesis testing for zero correlation",
  ]),
  t("conditional-probability", 13, "Statistics", "M", "Conditional probability", "Set notation, conditional probability, and two-way tables, Venn diagrams and trees.", [
    "Set notation",
    "Conditional probability",
    "Conditional probabilities in Venn diagrams",
    "Probability formulae",
    "Tree diagrams",
    "Modelling with probability",
  ]),
  t("normal-distribution", 13, "Statistics", "N, O", "The normal distribution", "The normal distribution, the standard normal, finding μ and σ, approximating a binomial, and testing a mean.", [
    "The normal distribution",
    "Finding probabilities for normal distributions",
    "The inverse normal distribution function",
    "The standard normal distribution",
    "Finding μ and σ",
    "Approximating a binomial distribution",
    "Choosing a distribution",
    "Hypothesis testing with the normal distribution",
  ]),

  // ── Year 13 · Mechanics ───────────────────────────────────────────────────
  t("moments", 13, "Mechanics", "S", "Moments", "Moments of forces, resultant moments, equilibrium and tilting.", [
    "Moments",
    "Resultant moments",
    "Equilibrium",
    "Centres of mass",
    "Tilting",
  ]),
  t("forces-friction", 13, "Mechanics", "R", "Forces and friction", "Resolving forces, inclined planes and friction.", [
    "Resolving forces",
    "Inclined planes",
    "Friction",
  ]),
  t("projectiles", 13, "Mechanics", "Q", "Projectiles", "Horizontal and angled projection, and projectile motion formulae.", [
    "Horizontal projection",
    "Horizontal and vertical components",
    "Projection at any angle",
    "Projectile motion formulae",
  ]),
  t("applications-forces", 13, "Mechanics", "R, S", "Applications of forces", "Static particles, modelling with statics, friction and inclined planes, and connected particles in dynamics.", [
    "Static particles",
    "Modelling with statics",
    "Friction and static particles",
    "Static rigid bodies",
    "Dynamics and inclined planes",
    "Connected particles",
  ]),
  t("further-kinematics", 13, "Mechanics", "Q", "Further kinematics", "Vectors in kinematics and calculus with vectors.", [
    "Vectors in kinematics",
    "Vector methods with projectiles",
    "Variable acceleration in one dimension",
    "Differentiating vectors",
    "Integrating vectors",
  ]),
];

export function alevelTopicById(id: string): ALevelTopic | null {
  return ALEVEL_TOPICS.find((topic) => topic.id === id) ?? null;
}

export function topicsInYear(year: ALevelYear, strand?: ALevelStrand): ALevelTopic[] {
  return ALEVEL_TOPICS.filter((topic) => topic.year === year && (!strand || topic.strand === strand));
}

/** Which of a board's papers examine a strand: "Paper 1, Paper 2 and Paper 3". */
export function papersFor(board: ALevelBoard, strand: ALevelStrand): BoardPaper[] {
  return BOARD_PAPERS[board].papers.filter((p) => p.strands.includes(strand));
}

export const ALEVEL_STRANDS: ALevelStrand[] = ["Pure", "Statistics", "Mechanics"];
export const ALEVEL_YEARS: ALevelYear[] = [12, 13];

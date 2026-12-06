import type { ExamBoard, SyllabusTopic } from "@/types";

/**
 * GCSE Maths syllabus data for AQA (8300), Edexcel (1MA1), OCR (J560) and
 * Eduqas (C300), and the International GCSEs: Edexcel 4MA1 and Cambridge 0580.
 *
 * Each board maps to an array of topics. Every topic lists all subtopics and
 * marks which ones are **Higher-only**. Foundation = all subtopics minus higherOnly.
 * Higher = all subtopics including higherOnly.
 *
 * Sources: official specification documents from each exam board.
 */

/* ── AQA 8300 ──────────────────────────────────────────────────────────────── */

const AQA_TOPICS: SyllabusTopic[] = [
  {
    id: "number",
    name: "Number",
    subtopics: [
      "Integers and place value",
      "Fractions, decimals and percentages",
      "Ratio and proportion",
      "Standard form",
      "Indices and powers",
      "Surds",
      "HCF and LCM",
      "Prime factorisation",
      "Rounding and estimation",
      "Bounds and error intervals",
    ],
    higherOnly: ["Surds", "Bounds and error intervals"],
  },
  {
    id: "algebra",
    name: "Algebra",
    subtopics: [
      "Simplifying expressions",
      "Expanding brackets",
      "Factorising",
      "Solving linear equations",
      "Solving quadratic equations",
      "Simultaneous equations",
      "Inequalities on a number line",
      "Sequences (nth term)",
      "Algebraic fractions",
      "Completing the square",
      "The quadratic formula",
      "Rearranging formulae",
      "Functions and function notation",
      "Iteration",
      "Algebraic proof",
      "Inverse and composite functions",
    ],
    higherOnly: [
      "Algebraic fractions",
      "Completing the square",
      "The quadratic formula",
      "Functions and function notation",
      "Iteration",
      "Algebraic proof",
      "Inverse and composite functions",
    ],
  },
  {
    id: "ratio",
    name: "Ratio, Proportion and Rates of Change",
    subtopics: [
      "Simplifying ratios",
      "Sharing in a ratio",
      "Speed, distance, time",
      "Direct and inverse proportion",
      "Percentage change",
      "Compound interest and depreciation",
      "Growth and decay",
      "Gradients and rates of change",
    ],
    higherOnly: ["Growth and decay", "Gradients and rates of change"],
  },
  {
    id: "geometry",
    name: "Geometry and Measures",
    subtopics: [
      "Properties of 2D shapes",
      "Properties of 3D shapes",
      "Angles (parallel lines, polygons)",
      "Area and perimeter",
      "Volume and surface area",
      "Circles — area and circumference",
      "Circle theorems",
      "Pythagoras' theorem",
      "Trigonometry (SOH CAH TOA)",
      "Sine and cosine rules",
      "Vectors",
      "Transformations",
      "Congruence and similarity",
      "Bearings",
      "Constructions and loci",
      "Arc length and sector area",
    ],
    higherOnly: [
      "Circle theorems",
      "Sine and cosine rules",
      "Vectors",
      "Arc length and sector area",
    ],
  },
  {
    id: "statistics",
    name: "Statistics",
    subtopics: [
      "Mean, median, mode, range",
      "Frequency tables and grouped data",
      "Charts and diagrams (bar, pie, pictogram)",
      "Scatter graphs and correlation",
      "Cumulative frequency and box plots",
      "Histograms",
      "Sampling methods",
    ],
    higherOnly: ["Histograms"],
  },
  {
    id: "probability",
    name: "Probability",
    subtopics: [
      "Basic probability",
      "Combined events (two-way tables)",
      "Probability trees",
      "Venn diagrams",
      "Relative frequency",
      "Conditional probability",
      "Set notation for probability",
    ],
    higherOnly: ["Conditional probability", "Set notation for probability"],
  },
];

/* ── Edexcel 1MA1 ──────────────────────────────────────────────────────────── */

const EDEXCEL_TOPICS: SyllabusTopic[] = [
  {
    id: "number",
    name: "Number",
    subtopics: [
      "Integers and place value",
      "Fractions, decimals and percentages",
      "Ratio and proportion",
      "Standard form",
      "Indices and powers of 10",
      "Surds and irrational numbers",
      "HCF and LCM",
      "Prime factorisation",
      "Rounding, truncation and estimation",
      "Upper and lower bounds",
    ],
    higherOnly: ["Surds and irrational numbers", "Upper and lower bounds"],
  },
  {
    id: "algebra",
    name: "Algebra",
    subtopics: [
      "Simplifying and substituting",
      "Expanding and factorising",
      "Solving linear equations",
      "Solving quadratic equations",
      "Simultaneous equations (linear)",
      "Simultaneous equations (one linear, one quadratic)",
      "Inequalities",
      "Sequences and nth term",
      "Algebraic fractions",
      "Completing the square",
      "The quadratic formula",
      "Rearranging formulae",
      "Function notation",
      "Iteration",
      "Proof",
      "Inverse and composite functions",
    ],
    higherOnly: [
      "Simultaneous equations (one linear, one quadratic)",
      "Algebraic fractions",
      "Completing the square",
      "The quadratic formula",
      "Function notation",
      "Iteration",
      "Proof",
      "Inverse and composite functions",
    ],
  },
  {
    id: "ratio",
    name: "Ratio, Proportion and Rates of Change",
    subtopics: [
      "Simplifying and using ratios",
      "Dividing in a ratio",
      "Speed, distance, time",
      "Direct and inverse proportion",
      "Percentage change and reverse percentages",
      "Compound interest and depreciation",
      "Exponential growth and decay",
      "Rates of change and area under curves",
    ],
    higherOnly: [
      "Exponential growth and decay",
      "Rates of change and area under curves",
    ],
  },
  {
    id: "geometry",
    name: "Geometry and Measures",
    subtopics: [
      "Properties of 2D and 3D shapes",
      "Angle facts (lines, triangles, polygons)",
      "Area and perimeter",
      "Volume and surface area",
      "Circles — area and circumference",
      "Circle theorems",
      "Pythagoras' theorem",
      "Trigonometry (SOH CAH TOA)",
      "Sine rule, cosine rule, area of triangle",
      "Vectors",
      "Transformations (rotation, reflection, translation, enlargement)",
      "Congruence and similarity",
      "Bearings",
      "Constructions and loci",
      "Arc length and sector area",
    ],
    higherOnly: [
      "Circle theorems",
      "Sine rule, cosine rule, area of triangle",
      "Vectors",
      "Arc length and sector area",
    ],
  },
  {
    id: "statistics",
    name: "Statistics",
    subtopics: [
      "Averages and range",
      "Frequency tables and grouped data",
      "Charts and graphs (bar, pie, line)",
      "Scatter graphs and lines of best fit",
      "Cumulative frequency and box plots",
      "Histograms (frequency density)",
      "Sampling methods",
    ],
    higherOnly: ["Histograms (frequency density)"],
  },
  {
    id: "probability",
    name: "Probability",
    subtopics: [
      "Basic probability and sample spaces",
      "Combined events and two-way tables",
      "Probability trees",
      "Venn diagrams and set notation",
      "Relative frequency and expected outcomes",
      "Conditional probability",
    ],
    higherOnly: ["Conditional probability"],
  },
];

/* ── OCR J560 ──────────────────────────────────────────────────────────────── */

const OCR_TOPICS: SyllabusTopic[] = [
  {
    id: "number",
    name: "Number",
    subtopics: [
      "Integers and place value",
      "Fractions, decimals and percentages",
      "Ratio and proportion",
      "Standard form",
      "Indices",
      "Surds",
      "HCF, LCM, primes",
      "Rounding, estimation and accuracy",
      "Error intervals and bounds",
    ],
    higherOnly: ["Surds", "Error intervals and bounds"],
  },
  {
    id: "algebra",
    name: "Algebra",
    subtopics: [
      "Expressions, equations and formulae",
      "Expanding and factorising",
      "Solving equations (linear)",
      "Solving quadratics",
      "Simultaneous equations",
      "Inequalities",
      "Sequences",
      "Algebraic fractions",
      "Completing the square",
      "The quadratic formula",
      "Rearranging formulae",
      "Functions",
      "Iteration",
      "Algebraic proof",
      "Inverse and composite functions",
    ],
    higherOnly: [
      "Algebraic fractions",
      "Completing the square",
      "The quadratic formula",
      "Functions",
      "Iteration",
      "Algebraic proof",
      "Inverse and composite functions",
    ],
  },
  {
    id: "ratio",
    name: "Ratio, Proportion and Rates of Change",
    subtopics: [
      "Ratio (simplify, share, combine)",
      "Speed, distance, time",
      "Direct and inverse proportion",
      "Percentage change",
      "Compound interest and depreciation",
      "Growth and decay",
      "Rates of change",
    ],
    higherOnly: ["Growth and decay", "Rates of change"],
  },
  {
    id: "geometry",
    name: "Geometry and Measures",
    subtopics: [
      "2D and 3D shapes — properties",
      "Angles (parallel lines, polygons)",
      "Area and perimeter",
      "Volume and surface area",
      "Circles",
      "Circle theorems",
      "Pythagoras' theorem",
      "Trigonometry (SOH CAH TOA)",
      "Sine and cosine rules",
      "Vectors",
      "Transformations",
      "Congruence and similarity",
      "Bearings",
      "Constructions and loci",
      "Sectors and arcs",
    ],
    higherOnly: [
      "Circle theorems",
      "Sine and cosine rules",
      "Vectors",
      "Sectors and arcs",
    ],
  },
  {
    id: "statistics",
    name: "Statistics",
    subtopics: [
      "Averages and measures of spread",
      "Frequency tables and grouped data",
      "Charts and diagrams",
      "Scatter graphs and correlation",
      "Cumulative frequency and box plots",
      "Histograms",
      "Sampling",
    ],
    higherOnly: ["Histograms"],
  },
  {
    id: "probability",
    name: "Probability",
    subtopics: [
      "Basic probability",
      "Combined events",
      "Tree diagrams",
      "Venn diagrams",
      "Relative frequency",
      "Conditional probability",
    ],
    higherOnly: ["Conditional probability"],
  },
];

/* ── Eduqas C300 ───────────────────────────────────────────────────────────── */

// Eduqas teaches the same GCSE subject content as AQA, Edexcel and OCR (the
// Department for Education sets it for every board), in its own two components.
const EDUQAS_TOPICS: SyllabusTopic[] = AQA_TOPICS.map((topic) => ({ ...topic }));

/* ── Pearson Edexcel International GCSE Mathematics A, 4MA1 ─────────────────── */

const EDEXCEL_IGCSE_TOPICS: SyllabusTopic[] = [
  {
    id: "numbers",
    name: "Numbers and the Number System",
    strand: "number",
    subtopics: [
      "Integers, factors, multiples and primes",
      "Fractions",
      "Decimals and recurring decimals",
      "Powers and roots",
      "Set language and notation",
      "Percentages",
      "Ratio and proportion",
      "Direct and inverse proportion",
      "Degree of accuracy",
      "Standard form",
      "Applying number and using a calculator",
      "Surds",
      "Upper and lower bounds",
    ],
    higherOnly: ["Direct and inverse proportion", "Surds", "Upper and lower bounds"],
  },
  {
    id: "equations",
    name: "Equations, Formulae and Identities",
    strand: "algebra",
    subtopics: [
      "Use of symbols and simplifying",
      "Expanding and factorising",
      "Expressions and formulae",
      "Linear equations",
      "Simultaneous linear equations",
      "Quadratic equations",
      "Inequalities",
      "Algebraic fractions",
      "The quadratic formula and completing the square",
      "Simultaneous equations with a quadratic",
      "Quadratic inequalities",
    ],
    higherOnly: [
      "Algebraic fractions",
      "The quadratic formula and completing the square",
      "Simultaneous equations with a quadratic",
      "Quadratic inequalities",
    ],
  },
  {
    id: "functions",
    name: "Sequences, Functions and Graphs",
    strand: "algebra",
    subtopics: [
      "Sequences and the nth term",
      "Straight line graphs",
      "Quadratic and other graphs",
      "Function notation, composite and inverse functions",
      "Arithmetic series",
      "Differentiation and turning points",
    ],
    higherOnly: ["Function notation, composite and inverse functions", "Arithmetic series", "Differentiation and turning points"],
  },
  {
    id: "geometry",
    name: "Geometry and Trigonometry",
    subtopics: [
      "Angles, lines and triangles",
      "Polygons",
      "Measures and bearings",
      "Constructions",
      "Circle properties",
      "Pythagoras' theorem and trigonometry",
      "Perimeter and area of 2D shapes",
      "Surface area and volume",
      "Similarity",
      "Circle theorems",
      "Sine and cosine rules",
      "Trigonometry in 3D",
    ],
    higherOnly: ["Circle theorems", "Sine and cosine rules", "Trigonometry in 3D"],
  },
  {
    id: "vectors",
    name: "Vectors and Transformation Geometry",
    strand: "geometry",
    subtopics: ["Transformations", "Combined transformations", "Vectors", "Vector geometry"],
    higherOnly: ["Vectors", "Vector geometry"],
  },
  {
    id: "statistics",
    name: "Statistics",
    subtopics: ["Charts and diagrams", "Averages and range", "Histograms", "Cumulative frequency and quartiles"],
    higherOnly: ["Histograms", "Cumulative frequency and quartiles"],
  },
  {
    id: "probability",
    name: "Probability",
    subtopics: ["Probability", "Combined events and tree diagrams", "Conditional probability"],
    higherOnly: ["Conditional probability"],
  },
];

/* ── Cambridge IGCSE Mathematics 0580 ───────────────────────────────────────── */

// Cambridge's tiers are Core and Extended: higherOnly here means Extended only.
const CAMBRIDGE_IGCSE_TOPICS: SyllabusTopic[] = [
  {
    id: "number",
    name: "Number",
    subtopics: [
      "Types of number and sets",
      "Powers, roots and indices",
      "Fractions, decimals and percentages",
      "Standard form",
      "Estimation and limits of accuracy",
      "Ratio, proportion and rates",
      "Percentages and money",
      "Time and using a calculator",
      "Direct and inverse proportion",
      "Exponential growth and decay",
      "Surds",
    ],
    higherOnly: ["Direct and inverse proportion", "Exponential growth and decay", "Surds"],
  },
  {
    id: "algebra",
    name: "Algebra and Graphs",
    subtopics: [
      "Algebraic manipulation",
      "Equations and inequalities",
      "Sequences",
      "Graphs in practical situations",
      "Graphs of functions",
      "Algebraic fractions",
      "Sketching curves",
      "Functions",
      "Differentiation",
    ],
    higherOnly: ["Algebraic fractions", "Sketching curves", "Functions", "Differentiation"],
  },
  {
    id: "coordinate",
    name: "Coordinate Geometry",
    strand: "algebra",
    subtopics: [
      "Coordinates and drawing linear graphs",
      "Gradient",
      "Equation of a straight line",
      "Parallel lines",
      "Length and midpoint",
      "Perpendicular lines",
    ],
    higherOnly: ["Length and midpoint", "Perpendicular lines"],
  },
  {
    id: "geometry",
    name: "Geometry",
    subtopics: ["Geometrical terms and constructions", "Scale drawings", "Similarity", "Symmetry", "Angles", "Circle theorems"],
    higherOnly: [],
  },
  {
    id: "mensuration",
    name: "Mensuration",
    strand: "geometry",
    subtopics: ["Units of measure", "Area and perimeter", "Circles, arcs and sectors", "Surface area and volume", "Compound shapes"],
    higherOnly: [],
  },
  {
    id: "trigonometry",
    name: "Trigonometry",
    strand: "geometry",
    subtopics: [
      "Pythagoras' theorem",
      "Right-angled triangles",
      "Exact trigonometric values",
      "Trigonometric functions",
      "Sine and cosine rules",
      "Pythagoras and trigonometry in 3D",
    ],
    higherOnly: ["Exact trigonometric values", "Trigonometric functions", "Sine and cosine rules", "Pythagoras and trigonometry in 3D"],
  },
  {
    id: "transformations",
    name: "Transformations and Vectors",
    strand: "geometry",
    subtopics: ["Transformations", "Vectors in two dimensions", "Magnitude of a vector", "Vector geometry"],
    higherOnly: ["Magnitude of a vector", "Vector geometry"],
  },
  {
    id: "probability",
    name: "Probability",
    subtopics: ["Introduction to probability", "Relative and expected frequencies", "Combined events", "Conditional probability"],
    higherOnly: ["Conditional probability"],
  },
  {
    id: "statistics",
    name: "Statistics",
    subtopics: [
      "Classifying and interpreting data",
      "Averages and range",
      "Charts and diagrams",
      "Scatter diagrams",
      "Cumulative frequency and histograms",
    ],
    higherOnly: ["Cumulative frequency and histograms"],
  },
];

/* ── Exported syllabus map ─────────────────────────────────────────────────── */

/** The boards whose syllabus Mathrix follows: GCSE and International GCSE. */
export type SyllabusBoard = Extract<ExamBoard, "AQA" | "Edexcel" | "OCR"> | "Eduqas" | "Edexcel IGCSE" | "Cambridge IGCSE";

export type GCSESyllabusMap = Record<SyllabusBoard, SyllabusTopic[]>;

export const GCSE_SYLLABUS: GCSESyllabusMap = {
  AQA: AQA_TOPICS,
  Edexcel: EDEXCEL_TOPICS,
  OCR: OCR_TOPICS,
  Eduqas: EDUQAS_TOPICS,
  "Edexcel IGCSE": EDEXCEL_IGCSE_TOPICS,
  "Cambridge IGCSE": CAMBRIDGE_IGCSE_TOPICS,
};

/** The International GCSE boards, which have their own syllabuses and wording. */
export const IGCSE_BOARDS: SyllabusBoard[] = ["Edexcel IGCSE", "Cambridge IGCSE"];

/** "GCSE" or "International GCSE", for a board. */
export function qualificationFor(board: string): string {
  return (IGCSE_BOARDS as string[]).includes(board) ? "International GCSE" : "GCSE";
}

/** Cambridge calls its tiers Core and Extended. */
export function tierLabel(board: string, tier: "foundation" | "higher"): string {
  if (board === "Cambridge IGCSE") return tier === "higher" ? "Extended" : "Core";
  return tier === "higher" ? "Higher" : "Foundation";
}

/* ── Helpers ───────────────────────────────────────────────────────────────── */

/** Returns only Foundation-tier subtopics (excludes higherOnly) */
export function getFoundationSubtopics(topic: SyllabusTopic): string[] {
  const higherSet = new Set(topic.higherOnly);
  return topic.subtopics.filter((s) => !higherSet.has(s));
}

/** Returns all subtopics (Foundation + Higher) */
export function getHigherSubtopics(topic: SyllabusTopic): string[] {
  return topic.subtopics;
}

/** Returns subtopics for a given tier */
export function getSubtopicsForTier(
  topic: SyllabusTopic,
  tier: "foundation" | "higher"
): string[] {
  return tier === "higher"
    ? getHigherSubtopics(topic)
    : getFoundationSubtopics(topic);
}

/** Check if a subtopic is Higher-only */
export function isHigherOnly(topic: SyllabusTopic, subtopic: string): boolean {
  return topic.higherOnly.includes(subtopic);
}

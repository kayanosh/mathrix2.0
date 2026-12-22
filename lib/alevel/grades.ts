/**
 * A-level topics by grade, for /a-level/grades: like the GCSE "Topics by grade"
 * page (lib/grade-topics.ts).
 *
 * Each year has its own scale, as the site shows one year at a time:
 *   Year 12 – the AS scale, E to A. AS is a qualification of its own, sat at
 *             the end of Year 12 on the Year 12 content, and its top grade is A.
 *   Year 13 – the A-level scale from B to A*. Year 13 builds on Year 12, so its
 *             own topics start at B.
 *
 * No board publishes topics by grade: a grade comes from total marks across
 * the papers. Each topic sits at the grade where a student is expected to be
 * secure in it (an E-grade student can do the E topics, a C-grade student the
 * E to C topics), judged from how hard its exam questions usually are, not when
 * it's taught: on AS, proof, hypothesis testing, logarithms and trigonometric
 * equations carry the marks that separate an A; on the A level, integration by
 * parts and substitution, differential equations and proof by contradiction are
 * A*. It's a guide to study order, for a teacher to review. Every topic is in
 * exactly one grade, on its own year's scale (checked by the tests).
 */
export const ALEVEL_GRADES = ["E", "D", "C", "B", "A", "A*"] as const;
export type ALevelGrade = (typeof ALEVEL_GRADES)[number];

/** The grades each year's topics run over. */
export const YEAR_GRADES: Record<12 | 13, ALevelGrade[]> = {
  12: ["E", "D", "C", "B", "A"],
  13: ["B", "A", "A*"],
};

export const GRADE_TOPICS: Record<ALevelGrade, string[]> = {
  // E to C are all Year 12 topics (AS scale); B and A hold both years', each on its own scale; A* is Year 13.
  E: ["indices-surds", "quadratics", "straight-lines", "sampling", "modelling-units", "data-presentation"],
  D: ["equations-inequalities", "data-measures", "constant-acceleration", "probability-y12", "trig-y12", "vectors-2d"],
  C: ["differentiation-y12", "graphs-transformations", "circles", "binomial-y12", "correlation", "forces-motion"],
  B: [
    // Year 12 (AS)
    "integration-y12",
    "algebraic-methods",
    "binomial-distribution",
    "variable-acceleration",
    // Year 13
    "sequences-series",
    "radians",
    "functions",
    "partial-fractions",
    "normal-distribution",
    "moments",
    "projectiles",
    "conditional-probability",
    "binomial-y13",
    "vectors-3d",
  ],
  A: [
    // Year 12 (AS)
    "proof-y12",
    "hypothesis-binomial",
    "exponentials-logs",
    "trig-identities-y12",
    // Year 13
    "trig-functions",
    "trig-further",
    "differentiation-y13",
    "numerical-methods",
    "parametric",
    "regression-y13",
    "forces-friction",
    "applications-forces",
    "further-kinematics",
  ],
  "A*": ["integration-y13", "proof-y13"],
};

/** What each grade means, in a line, on each year's scale. */
export const GRADE_BLURB: Record<12 | 13, Partial<Record<ALevelGrade, string>>> = {
  12: {
    E: "The foundations from GCSE, taken further: get these secure first.",
    D: "The core of Year 12: equations, trigonometry, vectors, probability and the first mechanics.",
    C: "The first calculus, and the topics most AS questions are built on.",
    B: "Integration, algebraic division and the binomial distribution: longer exam questions.",
    A: "Proof, hypothesis tests, logarithms and trig equations: where an AS A is won.",
  },
  13: {
    B: "The first Year 13 topics, and longer exam questions.",
    A: "Harder Year 13 topics, where marks are won by careful method.",
    "A*": "The longest, least routine questions on the papers.",
  },
};

/** Each grade's badge colours (Tailwind classes), the same on every A-level page. */
export const GRADE_COLOUR: Record<ALevelGrade, string> = {
  E: "bg-slate-100 text-slate-700",
  D: "bg-sky-100 text-sky-700",
  C: "bg-emerald-100 text-emerald-700",
  B: "bg-amber-100 text-amber-800",
  A: "bg-orange-100 text-orange-800",
  "A*": "bg-rose-100 text-rose-700",
};

/** A topic's grade on its own year's scale (AS for Year 12). */
export function gradeOfTopic(topicId: string): ALevelGrade | null {
  return ALEVEL_GRADES.find((g) => GRADE_TOPICS[g].includes(topicId)) ?? null;
}

/** "AS grade A" for a Year 12 topic, "Grade A" for a Year 13 one: which scale it's on. */
export function gradeName(grade: ALevelGrade, year: 12 | 13): string {
  return year === 12 ? `AS grade ${grade}` : `Grade ${grade}`;
}

/**
 * A-level topics by grade, for /a-level/grades: like the GCSE "Topics by grade"
 * page (lib/grade-topics.ts), but on the A-level scale E to A*.
 *
 * Each topic sits at the grade where a student is expected to be secure in it:
 * an E-grade student can do the E topics, a C-grade student the E to C topics,
 * and so on. It follows how hard the topic's exam questions usually are, not
 * when it is taught: Year 12 topics are mostly E to C, and the Year 13 ones
 * that carry the hardest marks (integration by parts and substitution,
 * differential equations, proof by contradiction) are A*. Every topic is in
 * exactly one grade (checked by the tests).
 */
export const ALEVEL_GRADES = ["E", "D", "C", "B", "A", "A*"] as const;
export type ALevelGrade = (typeof ALEVEL_GRADES)[number];

export const GRADE_TOPICS: Record<ALevelGrade, string[]> = {
  E: ["indices-surds", "quadratics", "straight-lines", "sampling", "modelling-units", "data-presentation"],
  D: ["equations-inequalities", "differentiation-y12", "integration-y12", "data-measures", "constant-acceleration", "probability-y12", "trig-y12", "vectors-2d"],
  C: [
    "graphs-transformations",
    "algebraic-methods",
    "circles",
    "binomial-y12",
    "trig-identities-y12",
    "exponentials-logs",
    "correlation",
    "binomial-distribution",
    "forces-motion",
    "variable-acceleration",
    "proof-y12",
  ],
  B: [
    "hypothesis-binomial",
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
  A: ["trig-functions", "trig-further", "differentiation-y13", "numerical-methods", "parametric", "regression-y13", "forces-friction", "applications-forces", "further-kinematics"],
  "A*": ["integration-y13", "proof-y13"],
};

/** What each grade means, in a line. */
export const GRADE_BLURB: Record<ALevelGrade, string> = {
  E: "The foundations from GCSE, taken further: get these secure first.",
  D: "The first calculus, and the core of Statistics and Mechanics.",
  C: "The rest of the Year 12 course, and its exam questions.",
  B: "The first Year 13 topics, and longer exam questions.",
  A: "Harder Year 13 topics, where marks are won by careful method.",
  "A*": "The longest, least routine questions on the papers.",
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

export function gradeOfTopic(topicId: string): ALevelGrade | null {
  return ALEVEL_GRADES.find((g) => GRADE_TOPICS[g].includes(topicId)) ?? null;
}

/**
 * The A-level grades a paper's marks can come out at, their colours, and the
 * order to study a year's topics in.
 *
 * A topic has no grade of its own: how demanding a question is, and the band
 * it belongs to, is in lib/alevel/bands.ts.
 */
export const ALEVEL_GRADES = ["E", "D", "C", "B", "A", "A*"] as const;
export type ALevelGrade = (typeof ALEVEL_GRADES)[number];

/**
 * Each year's topics in a good order to start them: the ones others build on
 * first, with Pure, Statistics and Mechanics mixed. Every topic is here once
 * (checked by the tests). "Study next" follows it.
 */
export const STUDY_ORDER: Record<12 | 13, string[]> = {
  12: [
    "indices-surds", "quadratics", "straight-lines", "sampling", "modelling-units", "data-presentation", "equations-inequalities",
    "data-measures", "constant-acceleration", "probability-y12", "trig-y12", "vectors-2d", "differentiation-y12",
    "graphs-transformations", "circles", "binomial-y12", "correlation", "forces-motion", "integration-y12", "algebraic-methods",
    "binomial-distribution", "variable-acceleration", "proof-y12", "hypothesis-binomial", "exponentials-logs",
    "trig-identities-y12",
  ],
  13: [
    "sequences-series", "radians", "functions", "partial-fractions", "normal-distribution", "moments", "projectiles",
    "conditional-probability", "binomial-y13", "vectors-3d", "trig-functions", "trig-further", "differentiation-y13",
    "numerical-methods", "parametric", "regression-y13", "forces-friction", "applications-forces", "further-kinematics",
    "integration-y13", "proof-y13",
  ],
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

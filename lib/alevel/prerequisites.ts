/**
 * What a student needs before each A-level topic: earlier A-level topics, and
 * GCSE topics (the ids of lib/grade-topics.ts, taught at /grades/<id>). Shown on
 * the lesson and practice pages, and told to Mr Mathrix so he can send a
 * student who is stuck back to the right place.
 *
 * Only what the topic really leans on, not everything taught before it.
 */
import { alevelTopicById, type ALevelTopic } from "@/lib/alevel/syllabus";
import { gradeTopicById, type GradeTopic } from "@/lib/grade-topics";

const needs = (alevel: string[], gcse: string[] = []) => ({ alevel, gcse });

export const PREREQUISITES: Record<string, { alevel: string[]; gcse: string[] }> = {
  // Year 12 Pure
  "proof-y12": needs([], ["algebraic-proof", "expanding-and-factorising", "factors-multiples-and-primes"]),
  "indices-surds": needs([], ["index-laws", "fractional-and-negative-indices", "surds"]),
  quadratics: needs(["indices-surds"], ["factorising-quadratics", "the-quadratic-formula", "completing-the-square"]),
  "equations-inequalities": needs(["quadratics"], ["simultaneous-equations", "inequalities", "quadratic-inequalities"]),
  "graphs-transformations": needs(["quadratics"], ["graph-transformations", "direct-and-inverse-proportion"]),
  "algebraic-methods": needs(["quadratics"], ["harder-factorising", "algebraic-fractions"]),
  "straight-lines": needs([], ["gradient-and-equation-of-a-line", "parallel-and-perpendicular-lines"]),
  circles: needs(["straight-lines", "quadratics"], ["equation-of-a-tangent-to-a-circle", "circle-theorems"]),
  "binomial-y12": needs(["indices-surds"], ["expanding-triple-brackets"]),
  "trig-y12": needs(["graphs-transformations"], ["trigonometry", "the-sine-rule", "the-cosine-rule"]),
  "trig-identities-y12": needs(["trig-y12", "quadratics"], ["exact-trig-values"]),
  "vectors-2d": needs(["trig-y12"], ["vectors", "pythagoras-theorem", "vector-proof"]),
  "differentiation-y12": needs(["indices-surds", "straight-lines", "quadratics"], ["gradients-and-areas-under-graphs"]),
  "integration-y12": needs(["differentiation-y12", "graphs-transformations"], ["gradients-and-areas-under-graphs"]),
  "exponentials-logs": needs(["indices-surds", "straight-lines", "graphs-transformations"], ["compound-interest-and-depreciation"]),
  // Year 12 Statistics and Mechanics
  sampling: needs([], ["capture-recapture"]),
  "data-measures": needs(["sampling"], ["averages-from-frequency-tables", "cumulative-frequency"]),
  "data-presentation": needs(["data-measures"], ["box-plots", "histograms", "cumulative-frequency"]),
  correlation: needs(["straight-lines"], ["scatter-graphs"]),
  "probability-y12": needs([], ["venn-diagrams", "tree-diagrams", "harder-probability"]),
  "binomial-distribution": needs(["probability-y12", "binomial-y12"], ["tree-diagrams"]),
  "hypothesis-binomial": needs(["binomial-distribution"], ["inequalities"]),
  "modelling-units": needs([], ["metric-units", "speed-distance-and-time", "vectors"]),
  "constant-acceleration": needs(["modelling-units", "quadratics"], ["distance-time-graphs", "changing-the-subject"]),
  "forces-motion": needs(["constant-acceleration", "vectors-2d"], ["simultaneous-equations"]),
  "variable-acceleration": needs(["constant-acceleration", "differentiation-y12", "integration-y12"]),
  // Year 13 Pure
  "proof-y13": needs(["proof-y12", "indices-surds"], ["factors-multiples-and-primes"]),
  "partial-fractions": needs(["algebraic-methods"], ["algebraic-fractions"]),
  functions: needs(["graphs-transformations", "quadratics"], ["functions"]),
  "sequences-series": needs(["exponentials-logs", "equations-inequalities"], ["sequences-and-the-nth-term"]),
  "binomial-y13": needs(["binomial-y12", "partial-fractions"], ["fractional-and-negative-indices"]),
  radians: needs(["trig-y12", "trig-identities-y12"], ["arcs-and-sectors"]),
  "trig-functions": needs(["radians", "trig-identities-y12", "functions"]),
  "trig-further": needs(["trig-functions", "radians"], ["exact-trig-values"]),
  parametric: needs(["trig-further", "functions"]),
  "differentiation-y13": needs(["differentiation-y12", "trig-further", "exponentials-logs", "parametric"]),
  "numerical-methods": needs(["differentiation-y13", "graphs-transformations"], ["iteration"]),
  "integration-y13": needs(["integration-y12", "differentiation-y13", "partial-fractions", "trig-further"]),
  "vectors-3d": needs(["vectors-2d"], ["3d-pythagoras-and-trigonometry"]),
  // Year 13 Statistics and Mechanics
  "regression-y13": needs(["correlation", "hypothesis-binomial", "exponentials-logs"]),
  "conditional-probability": needs(["probability-y12"], ["conditional-probability"]),
  "normal-distribution": needs(["binomial-distribution", "hypothesis-binomial", "data-measures"]),
  moments: needs(["forces-motion"]),
  "forces-friction": needs(["forces-motion", "trig-y12"]),
  projectiles: needs(["constant-acceleration", "vectors-2d", "trig-y12"]),
  "applications-forces": needs(["forces-friction", "moments", "constant-acceleration"]),
  "further-kinematics": needs(["variable-acceleration", "vectors-2d", "differentiation-y13", "integration-y13"]),
};

export interface Prerequisites {
  alevel: ALevelTopic[];
  gcse: GradeTopic[];
}

export function prerequisitesOf(topicId: string): Prerequisites {
  const p = PREREQUISITES[topicId];
  return {
    alevel: (p?.alevel ?? []).flatMap((id) => alevelTopicById(id) ?? []),
    gcse: (p?.gcse ?? []).flatMap((id) => gradeTopicById(id) ?? []),
  };
}

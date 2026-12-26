/**
 * The A-level question bank, topic by topic (lib/alevel/question.ts): written
 * by hand, and drafted by Claude then checked (./generated).
 */
import type { ALevelQuestion } from "@/lib/alevel/question";
import { QUESTIONS as proofY12 } from "./pure/proof-y12";
import { QUESTIONS as indicesSurds } from "./pure/indices-surds";
import { QUESTIONS as quadratics } from "./pure/quadratics";
import { QUESTIONS as equationsInequalities } from "./pure/equations-inequalities";
import { QUESTIONS as graphsTransformations } from "./pure/graphs-transformations";
import { QUESTIONS as algebraicMethods } from "./pure/algebraic-methods";
import { QUESTIONS as straightLines } from "./pure/straight-lines";
import { QUESTIONS as circles } from "./pure/circles";
import { QUESTIONS as binomialY12 } from "./pure/binomial-y12";
import { QUESTIONS as trigY12 } from "./pure/trig-y12";
import { QUESTIONS as trigIdentitiesY12 } from "./pure/trig-identities-y12";
import { QUESTIONS as vectors2d } from "./pure/vectors-2d";
import { QUESTIONS as differentiationY12 } from "./pure/differentiation-y12";
import { QUESTIONS as integrationY12 } from "./pure/integration-y12";
import { QUESTIONS as exponentialsLogs } from "./pure/exponentials-logs";
import { QUESTIONS as sampling } from "./statistics/sampling";
import { QUESTIONS as dataMeasures } from "./statistics/data-measures";
import { QUESTIONS as dataPresentation } from "./statistics/data-presentation";
import { QUESTIONS as correlation } from "./statistics/correlation";
import { QUESTIONS as probabilityY12 } from "./statistics/probability-y12";
import { QUESTIONS as binomialDistribution } from "./statistics/binomial-distribution";
import { QUESTIONS as hypothesisBinomial } from "./statistics/hypothesis-binomial";
import { QUESTIONS as modellingUnits } from "./mechanics/modelling-units";
import { QUESTIONS as constantAcceleration } from "./mechanics/constant-acceleration";
import { QUESTIONS as forcesMotion } from "./mechanics/forces-motion";
import { QUESTIONS as variableAcceleration } from "./mechanics/variable-acceleration";
import { QUESTIONS as proofY13 } from "./pure/proof-y13";
import { QUESTIONS as partialFractions } from "./pure/partial-fractions";
import { QUESTIONS as functions } from "./pure/functions";
import { QUESTIONS as sequencesSeries } from "./pure/sequences-series";
import { QUESTIONS as binomialY13 } from "./pure/binomial-y13";
import { QUESTIONS as radians } from "./pure/radians";
import { QUESTIONS as trigFunctions } from "./pure/trig-functions";
import { QUESTIONS as trigFurther } from "./pure/trig-further";
import { QUESTIONS as parametric } from "./pure/parametric";
import { QUESTIONS as differentiationY13 } from "./pure/differentiation-y13";
import { QUESTIONS as numericalMethods } from "./pure/numerical-methods";
import { QUESTIONS as integrationY13 } from "./pure/integration-y13";
import { QUESTIONS as vectors3d } from "./pure/vectors-3d";
import { QUESTIONS as regressionY13 } from "./statistics/regression-y13";
import { QUESTIONS as conditionalProbability } from "./statistics/conditional-probability";
import { QUESTIONS as normalDistribution } from "./statistics/normal-distribution";
import { QUESTIONS as moments } from "./mechanics/moments";
import { QUESTIONS as forcesFriction } from "./mechanics/forces-friction";
import { QUESTIONS as projectiles } from "./mechanics/projectiles";
import { QUESTIONS as applicationsForces } from "./mechanics/applications-forces";
import { QUESTIONS as furtherKinematics } from "./mechanics/further-kinematics";
import { GENERATED } from "./generated";
import { levelOf } from "@/lib/alevel/question-levels";

const WRITTEN: ALevelQuestion[] = [
  ...proofY12,
  ...indicesSurds,
  ...quadratics,
  ...equationsInequalities,
  ...graphsTransformations,
  ...algebraicMethods,
  ...straightLines,
  ...circles,
  ...binomialY12,
  ...trigY12,
  ...trigIdentitiesY12,
  ...vectors2d,
  ...differentiationY12,
  ...integrationY12,
  ...exponentialsLogs,
  ...sampling,
  ...dataMeasures,
  ...dataPresentation,
  ...correlation,
  ...probabilityY12,
  ...binomialDistribution,
  ...hypothesisBinomial,
  ...modellingUnits,
  ...constantAcceleration,
  ...forcesMotion,
  ...variableAcceleration,
  ...proofY13,
  ...partialFractions,
  ...functions,
  ...sequencesSeries,
  ...binomialY13,
  ...radians,
  ...trigFunctions,
  ...trigFurther,
  ...parametric,
  ...differentiationY13,
  ...numericalMethods,
  ...integrationY13,
  ...vectors3d,
  ...regressionY13,
  ...conditionalProbability,
  ...normalDistribution,
  ...moments,
  ...forcesFriction,
  ...projectiles,
  ...applicationsForces,
  ...furtherKinematics,
  ...GENERATED,
];

export const ALEVEL_QUESTIONS: ALevelQuestion[] = WRITTEN.map((q) => ({ ...q, level: levelOf(q.id) }));

export function questionsForTopic(topicId: string): ALevelQuestion[] {
  return ALEVEL_QUESTIONS.filter((q) => q.topic === topicId);
}

/** A topic's questions for practice, revision and worksheets: everything but the ones kept for online exams. */
export function practiceQuestions(topicId: string): ALevelQuestion[] {
  return ALEVEL_QUESTIONS.filter((q) => q.topic === topicId && !q.examOnly);
}

export function alevelQuestionById(id: string): ALevelQuestion | null {
  return ALEVEL_QUESTIONS.find((q) => q.id === id) ?? null;
}

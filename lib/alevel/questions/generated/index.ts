/**
 * The questions drafted by AI (scripts/draft-alevel-questions.ts and
 * scripts/keep-alevel-drafts.ts), one JSON file a topic, each kept only after
 * it passed every gate and an independent solve. This file is written by those
 * scripts: edit the JSON, not the list here.
 */
import type { ALevelQuestion } from "@/lib/alevel/question";
import { fromJson } from "./from-json";
import algebraicMethods from "./algebraic-methods.json";
import applicationsForces from "./applications-forces.json";
import binomialDistribution from "./binomial-distribution.json";
import binomialY12 from "./binomial-y12.json";
import binomialY13 from "./binomial-y13.json";
import circles from "./circles.json";
import conditionalProbability from "./conditional-probability.json";
import constantAcceleration from "./constant-acceleration.json";
import correlation from "./correlation.json";
import dataMeasures from "./data-measures.json";
import dataPresentation from "./data-presentation.json";
import differentiationY12 from "./differentiation-y12.json";
import differentiationY13 from "./differentiation-y13.json";
import equationsInequalities from "./equations-inequalities.json";
import exponentialsLogs from "./exponentials-logs.json";
import forcesFriction from "./forces-friction.json";
import forcesMotion from "./forces-motion.json";
import functions from "./functions.json";
import furtherKinematics from "./further-kinematics.json";
import graphsTransformations from "./graphs-transformations.json";
import hypothesisBinomial from "./hypothesis-binomial.json";
import indicesSurds from "./indices-surds.json";
import integrationY12 from "./integration-y12.json";
import integrationY13 from "./integration-y13.json";
import modellingUnits from "./modelling-units.json";
import moments from "./moments.json";
import normalDistribution from "./normal-distribution.json";
import numericalMethods from "./numerical-methods.json";
import parametric from "./parametric.json";
import partialFractions from "./partial-fractions.json";
import probabilityY12 from "./probability-y12.json";
import projectiles from "./projectiles.json";
import proofY12 from "./proof-y12.json";
import proofY13 from "./proof-y13.json";
import quadratics from "./quadratics.json";
import radians from "./radians.json";
import regressionY13 from "./regression-y13.json";
import sampling from "./sampling.json";
import sequencesSeries from "./sequences-series.json";
import straightLines from "./straight-lines.json";
import trigFunctions from "./trig-functions.json";
import trigFurther from "./trig-further.json";
import trigIdentitiesY12 from "./trig-identities-y12.json";
import trigY12 from "./trig-y12.json";
import variableAcceleration from "./variable-acceleration.json";
import vectors2d from "./vectors-2d.json";
import vectors3d from "./vectors-3d.json";

export const GENERATED: ALevelQuestion[] = [...fromJson(algebraicMethods), ...fromJson(applicationsForces), ...fromJson(binomialDistribution), ...fromJson(binomialY12), ...fromJson(binomialY13), ...fromJson(circles), ...fromJson(conditionalProbability), ...fromJson(constantAcceleration), ...fromJson(correlation), ...fromJson(dataMeasures), ...fromJson(dataPresentation), ...fromJson(differentiationY12), ...fromJson(differentiationY13), ...fromJson(equationsInequalities), ...fromJson(exponentialsLogs), ...fromJson(forcesFriction), ...fromJson(forcesMotion), ...fromJson(functions), ...fromJson(furtherKinematics), ...fromJson(graphsTransformations), ...fromJson(hypothesisBinomial), ...fromJson(indicesSurds), ...fromJson(integrationY12), ...fromJson(integrationY13), ...fromJson(modellingUnits), ...fromJson(moments), ...fromJson(normalDistribution), ...fromJson(numericalMethods), ...fromJson(parametric), ...fromJson(partialFractions), ...fromJson(probabilityY12), ...fromJson(projectiles), ...fromJson(proofY12), ...fromJson(proofY13), ...fromJson(quadratics), ...fromJson(radians), ...fromJson(regressionY13), ...fromJson(sampling), ...fromJson(sequencesSeries), ...fromJson(straightLines), ...fromJson(trigFunctions), ...fromJson(trigFurther), ...fromJson(trigIdentitiesY12), ...fromJson(trigY12), ...fromJson(variableAcceleration), ...fromJson(vectors2d), ...fromJson(vectors3d)];

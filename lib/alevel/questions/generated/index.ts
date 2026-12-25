/**
 * The questions drafted by AI (scripts/draft-alevel-questions.ts and
 * scripts/keep-alevel-drafts.ts), one JSON file a topic, each kept only after
 * it passed every gate and an independent solve. This file is written by those
 * scripts: edit the JSON, not the list here.
 */
import type { ALevelQuestion } from "@/lib/alevel/question";
import { fromJson } from "./from-json";
import algebraicMethods from "./algebraic-methods.json";
import binomialY12 from "./binomial-y12.json";
import circles from "./circles.json";
import differentiationY12 from "./differentiation-y12.json";
import differentiationY13 from "./differentiation-y13.json";
import equationsInequalities from "./equations-inequalities.json";
import exponentialsLogs from "./exponentials-logs.json";
import graphsTransformations from "./graphs-transformations.json";
import indicesSurds from "./indices-surds.json";
import integrationY12 from "./integration-y12.json";
import integrationY13 from "./integration-y13.json";
import proofY12 from "./proof-y12.json";
import quadratics from "./quadratics.json";
import straightLines from "./straight-lines.json";
import trigIdentitiesY12 from "./trig-identities-y12.json";
import trigY12 from "./trig-y12.json";
import vectors2d from "./vectors-2d.json";

export const GENERATED: ALevelQuestion[] = [...fromJson(algebraicMethods), ...fromJson(binomialY12), ...fromJson(circles), ...fromJson(differentiationY12), ...fromJson(differentiationY13), ...fromJson(equationsInequalities), ...fromJson(exponentialsLogs), ...fromJson(graphsTransformations), ...fromJson(indicesSurds), ...fromJson(integrationY12), ...fromJson(integrationY13), ...fromJson(proofY12), ...fromJson(quadratics), ...fromJson(straightLines), ...fromJson(trigIdentitiesY12), ...fromJson(trigY12), ...fromJson(vectors2d)];

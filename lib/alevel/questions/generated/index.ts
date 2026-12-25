/**
 * The questions drafted by AI (scripts/draft-alevel-questions.ts and
 * scripts/keep-alevel-drafts.ts), one JSON file a topic, each kept only after
 * it passed every gate and an independent solve. This file is written by those
 * scripts: edit the JSON, not the list here.
 */
import type { ALevelQuestion } from "@/lib/alevel/question";
import { fromJson } from "./from-json";
import differentiationY12 from "./differentiation-y12.json";
import differentiationY13 from "./differentiation-y13.json";
import integrationY12 from "./integration-y12.json";
import integrationY13 from "./integration-y13.json";

export const GENERATED: ALevelQuestion[] = [...fromJson(differentiationY12), ...fromJson(differentiationY13), ...fromJson(integrationY12), ...fromJson(integrationY13)];

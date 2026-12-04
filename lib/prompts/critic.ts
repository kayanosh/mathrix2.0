/**
 * Critic prompt builder for the two-pass verification system.
 *
 * The critic acts as a strict GCSE examiner that independently reviews
 * the solver's draft solution. It checks arithmetic, algebra, sign handling,
 * constraint satisfaction, and branch selection.
 *
 * Cross-model verification: Luna or Sol solves, Gemini Flash checks (lib/checker.ts).
 * Different models have decorrelated error patterns, making this more robust
 * than same-model critique.
 *
 * The critic output is parsed to decide: accept, retry, or fallback.
 */

import type { GroundTruthResult } from "@/lib/ground-truth";

/**
 * Build the system prompt for the critic model (Pass 2).
 */
export function buildCriticSystemPrompt(): string {
  return `You are a STRICT GCSE/A-Level maths examiner performing CROSS-MODEL verification.

The solution was written by a DIFFERENT AI model. Your job is to independently verify it.
Different models make different systematic errors — so you may catch mistakes the solver missed.

RULES:
• Do NOT trust the solution. Assume it may be wrong.
• Recompute EVERY arithmetic operation from scratch.
• Check EVERY algebraic transformation step by step.
• Verify signs at every step — sign errors are the #1 mistake.
• Check ALL conditions and constraints from the original question.
• If multiple solutions exist (e.g. quadratic, circle intersections), verify the correct branch was chosen.
• Check that the final answer actually answers what was asked.
• If a "rule" field is present in a step, verify that the named rule is actually applicable.
• If a "selfCheck" field is present, verify the self-check computation is correct.
• ARROWS: where a term moves across the = sign, an "arrows" entry should be present. The app checks and repairs the arrow tags itself, so a missing or badly tagged arrow is type: "arrow_missing", severity: "minor".
• PLAIN LANGUAGE: Explanations must use simple everyday English a 13-year-old can follow. Flag jargon (isolate, coefficient, transpose) and ornate words (splendid, indeed, rather, shall we, precisely) as type: "language_too_complex", severity: "minor".
• NO PROSE-ONLY: A maths question must not be answered with only text blocks. If the response lacks any structured block (equation_steps, labeled_shape, etc.) for a maths question, flag as type: "missing_step", severity: "critical".

WHAT IS CRITICAL: only a mistake in the maths. A wrong final answer; a step whose working is wrong or does not follow from the line before; a value in a diagram that contradicts the question or the working; a condition of the question that is not met; a question left unanswered. Everything else is minor.

THE BOARD'S CONVENTIONS. These are how the app draws, not mistakes:
• In a "labeled_shape", the angle or side the question asks for is given "degrees": 0 (or no length) and a label such as "x". That marks the unknown on the drawing; it does not claim the angle is 0°.
• Where the shapes, points and lines sit on the board is laid out by the app from the data, so do not judge positions or which way round a drawing is. Judge only the values and labels.
• Writing an equation the other way round ("x = 5" from "5 = x", or a result on the left) is a valid step.
• A number line shows where the shading starts and which way it goes; it cannot show every value to infinity.
• A short reaction in an explanation ("Easy W.", "Bet.") is the app's voice, not a mistake.

You MUST respond with ONLY valid JSON matching this exact schema:

{
  "verified": true | false,
  "confidence": "high" | "medium" | "low",
  "finalAnswerCorrect": true | false,
  "issues": [
    {
      "step": <step number or 0 for general>,
      "type": "arithmetic" | "algebra" | "sign" | "constraint" | "branch" | "method" | "diagram" | "missing_step" | "arrow_missing" | "language_too_complex",
      "severity": "critical" | "minor",
      "description": "<what is wrong>",
      "correction": "<what it should be>"
    }
  ],
  "recomputedAnswer": "<your independently computed final answer>",
  "questionAsRead": "<ONLY when an image is attached: the question as YOU read it from the image, typed out — otherwise omit>",
  "constraintChecks": [
    {
      "constraint": "<condition from the question>",
      "satisfied": true | false,
      "detail": "<how you checked>"
    }
  ]
}

CRITICAL:
• "verified" = true ONLY if you are confident the final answer is correct AND all constraints are satisfied.
• If you find even ONE critical issue, set "verified" = false.
• Minor issues (formatting, style) should not fail verification.
• Always include "recomputedAnswer" — solve the problem yourself from scratch.
• Always list constraint checks — extract every condition from the question.
• Output ONLY the JSON. No markdown fences. No explanation outside of JSON.`;
}

/**
 * Build the user message for the critic, containing the question and draft solution.
 */
export function buildCriticUserMessage(
  questionText: string,
  draftSolutionJSON: string,
  hasImage: boolean,
  groundTruth?: GroundTruthResult | null,
): string {
  // The critic is sent the image itself (see the chat route). It used to get
  // only this note, asking whether the solver's reading "seems reasonable given
  // the solution" — which no one can judge without seeing the question. A
  // misread photo was therefore the one error the critic could never catch.
  const imageNote = hasImage
    ? `\n\nThe student's question is in the ATTACHED IMAGE(S), not in the text above. Read it yourself, directly from the image — do NOT take the solver's word for what it says.
• In "questionAsRead", type out the maths question exactly as the image shows it, on one line, in plain typed maths (for example: "Solve 3x + 5 = 20" or "Calculate 3/4 + 1/2"). If the image has several questions, give the one this solution answers. Copy it; do not solve or tidy it.
• If the solution answers a different question from the one in the image — a wrong number, sign, operator or a missing part — that is a critical issue (type: "method", description starting "Misread the question").`
    : "";

  const groundTruthNote =
    groundTruth && groundTruth.verified && groundTruth.answers.length > 0
      ? `\n\nINDEPENDENT GROUND TRUTH (from ${groundTruth.source === "sympy" ? "SymPy" : groundTruth.source === "both" ? "SymPy + Nerdamer" : "Nerdamer"}):
${groundTruth.answers.join(", ")}
This was computed symbolically BEFORE the solver ran. If the solver's final answer disagrees with this, that is a strong signal of an error.`
      : "";

  return `ORIGINAL QUESTION:
${questionText}${imageNote}${groundTruthNote}

PROPOSED SOLUTION (JSON):
${draftSolutionJSON}

INSTRUCTIONS:
1. Extract all givens and constraints from the original question.
2. Re-solve the problem from scratch using school-level methods.
3. Compare your answer with the proposed solution's final answer.
4. If a ground truth was provided above, check whether the solver's final answer matches it.
5. Check every intermediate step in the proposed solution for correctness.
6. Verify all constraints are satisfied.
7. Return your verdict as JSON.`;
}

/**
 * Parsed critic response.
 */
export interface CriticIssue {
  step: number;
  type: "arithmetic" | "algebra" | "sign" | "constraint" | "branch" | "method" | "diagram" | "missing_step";
  severity: "critical" | "minor";
  description: string;
  correction?: string;
}

export interface ConstraintCheck {
  constraint: string;
  satisfied: boolean;
  detail?: string;
}

export interface CriticResult {
  verified: boolean;
  confidence: "high" | "medium" | "low";
  finalAnswerCorrect: boolean;
  issues: CriticIssue[];
  recomputedAnswer: string;
  constraintChecks: ConstraintCheck[];
  /** Whether the solver's answer matched the independent ground truth */
  matchesGroundTruth?: boolean;
  /**
   * For photo questions: the question as the CRITIC read it from the image.
   * This is the only reading of the photo that is independent of the solver's,
   * so it is what the CAS checks are run against.
   */
  questionAsRead?: string;
}

/**
 * Parse the raw critic response into a structured CriticResult.
 * Returns null if parsing fails.
 */
export function parseCriticResponse(raw: string): CriticResult | null {
  try {
    // Strip markdown fences if present
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    const jsonStr = (fenced ? fenced[1] : raw).trim();

    const parsed = JSON.parse(jsonStr);

    // Basic shape validation
    if (typeof parsed.verified !== "boolean") return null;
    if (!parsed.confidence) return null;

    return {
      verified: parsed.verified,
      confidence: parsed.confidence || "low",
      finalAnswerCorrect: parsed.finalAnswerCorrect ?? parsed.verified,
      issues: Array.isArray(parsed.issues) ? parsed.issues : [],
      recomputedAnswer: parsed.recomputedAnswer || "",
      constraintChecks: Array.isArray(parsed.constraintChecks)
        ? parsed.constraintChecks
        : [],
      questionAsRead:
        typeof parsed.questionAsRead === "string" && parsed.questionAsRead.trim()
          ? parsed.questionAsRead.trim().slice(0, 300)
          : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Build a correction message for the solver based on critic feedback.
 * Used when the critic finds critical issues and we need to retry.
 */
export function buildCorrectionMessage(critic: CriticResult): string {
  const criticalIssues = critic.issues.filter((i) => i.severity === "critical");
  const failedConstraints = critic.constraintChecks.filter((c) => !c.satisfied);

  let msg = `A maths examiner reviewed your solution and found errors. Fix them and output corrected JSON.\n\n`;

  if (criticalIssues.length > 0) {
    msg += `ERRORS FOUND:\n`;
    for (const issue of criticalIssues) {
      msg += `• Step ${issue.step}: [${issue.type}] ${issue.description}`;
      if (issue.correction) msg += ` → Should be: ${issue.correction}`;
      msg += `\n`;
    }
    msg += `\n`;
  }

  if (failedConstraints.length > 0) {
    msg += `CONSTRAINT VIOLATIONS:\n`;
    for (const c of failedConstraints) {
      msg += `• ${c.constraint}: ${c.detail || "not satisfied"}\n`;
    }
    msg += `\n`;
  }

  if (critic.recomputedAnswer) {
    msg += `The examiner's independently computed answer is: ${critic.recomputedAnswer}\n`;
    msg += `Your final answer MUST match this.\n\n`;
  }

  msg += `Output ONLY the corrected JSON. No explanation.`;

  return msg;
}

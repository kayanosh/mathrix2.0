/**
 * Validates Claude's response against the whiteboard schema.
 * Runs structural (Zod) + semantic checks + required visuals checks.
 */
import { WhiteboardResponseSchema } from "./schemas";
import type {
  WhiteboardResponse,
  ProbabilityTreeBlock,
  TreeBranch,
  EquationStep,
  EquationStepBlock,
} from "@/types/whiteboard";

export interface ValidationResult {
  ok: boolean;
  data?: WhiteboardResponse;
  errors?: string[];
}

// ── LaTeX repair ────────────────────────────────────────────────────────────

/**
 * Fix strings mangled by JSON backslash escaping.
 *
 * When a model outputs  \frac  inside a JSON string value (instead of \\frac),
 * JSON.parse interprets  \f  as U+000C (form-feed),  \t  as U+0009 (tab), etc.
 * This reverses those common manglings so LaTeX renders correctly.
 */
/** Fix strings mangled by JSON backslash escaping (e.g. \\times → tab + "imes"). */
export function repairMangledBackslashes(s: string): string {
  return s
    .replace(/\f/g, "\\f")              // form-feed  → \f  (fixes \frac, \forall, \flat)
    .replace(/\t/g, "\\t")              // tab        → \t  (fixes \times, \text, \theta, \tan, \to)
    .replace(/\r/g, "\\r")              // CR         → \r  (fixes \rightarrow, \rho, \Rightarrow)
    .replace(/\x08/g, "\\b")            // backspace  → \b  (fixes \binom, \boxed, \begin, \beta)
    .replace(/(?<!\\)htmlId/g, "\\htmlId"); // bare htmlId (invalid \h escape stripped backslash)
}

/**
 * Recursively walk a parsed object and repair every string value.
 */
export function deepRepairStrings<T>(obj: T): T {
  if (typeof obj === "string") return repairMangledBackslashes(obj) as T;
  if (Array.isArray(obj)) return obj.map(deepRepairStrings) as T;
  if (obj && typeof obj === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      out[k] = deepRepairStrings(v);
    }
    return out as T;
  }
  return obj;
}

/**
 * Sanitise a WhiteboardResponse, repairing any LaTeX that was mangled during
 * JSON serialisation / parsing.  Safe to call on any WhiteboardResponse.
 */
export function sanitizeWhiteboardResponse(
  data: WhiteboardResponse,
): WhiteboardResponse {
  return deepRepairStrings(data);
}

/**
 * Parse raw JSON text from Claude, stripping markdown fences if present.
 */
function extractJSON(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  return (fenced ? fenced[1] : raw).trim();
}

/**
 * Check that probability branches at each level sum to ~1.
 */
function validateProbabilityBranches(branches: TreeBranch[], path: string): string[] {
  const errors: string[] = [];
  const sum = branches.reduce((s, b) => s + b.probabilityValue, 0);
  if (Math.abs(sum - 1) > 0.01) {
    errors.push(`Probability branches at ${path} sum to ${sum}, expected 1`);
  }
  branches.forEach((b, i) => {
    if (b.children && b.children.length > 0) {
      errors.push(...validateProbabilityBranches(b.children as TreeBranch[], `${path}[${i}]`));
    }
  });
  return errors;
}

/**
 * Run semantic checks beyond what Zod can validate.
 */
function semanticChecks(
  data: WhiteboardResponse,
  requireAlgebraArrows: boolean,
): string[] {
  const errors: string[] = [];

  for (const block of data.blocks) {
    switch (block.type) {
      case "probability_tree": {
        const ptb = block as ProbabilityTreeBlock;
        errors.push(...validateProbabilityBranches(ptb.branches, "root"));
        break;
      }
      case "labeled_shape": {
        if (
          block.symmetryLines !== undefined &&
          (!Number.isInteger(block.symmetryLines) ||
            block.symmetryLines < 0 ||
            block.symmetryLines > 4)
        ) {
          errors.push("labeled_shape symmetryLines must be an integer 0–4");
        }
        if (block.shape === "rectilinear") {
          const r = block.rectilinear;
          if (
            !r ||
            !(
              Number(r.width) > Number(r.notchWidth) &&
              Number(r.height) > Number(r.notchHeight) &&
              Number(r.notchWidth) > 0 &&
              Number(r.notchHeight) > 0
            )
          ) {
            errors.push(
              "labeled_shape rectilinear requires width > notchWidth > 0 and height > notchHeight > 0",
            );
          }
        }
        if (block.shape === "triangle" && block.angles) {
          const total = block.angles.reduce((s, a) => s + a.degrees, 0);
          // Only when all three are known. The angle a question asks for is
          // drawn too, as "x" or "?" with no size, and a triangle with two
          // given angles and one to find does not add up to 180 yet.
          const allKnown = block.angles.every(
            (a) => a.degrees > 0 && !/[a-z?]/i.test(String(a.label ?? "").replace(/°|deg(?:rees)?/gi, "")),
          );
          if (block.angles.length === 3 && allKnown && Math.abs(total - 180) > 1) {
            errors.push(`Triangle angles sum to ${total}°, expected 180°`);
          }
        }
        break;
      }
      case "equation_steps": {
        if (block.steps.length === 0) {
          errors.push("equation_steps block has no steps");
        }
        if (requireAlgebraArrows) {
          errors.push(...validateAlgebraArrows(block as EquationStepBlock));
        }
        break;
      }
    }
  }

  return errors;
}

// ── Algebra arrow / step-block / language checks ──────────────────────────────

/**
 * Replace each `\name{first}{second}` with its second argument, braces matched
 * properly. The old pattern stopped at the first "}", so a tagged fraction,
 * `\htmlId{a-to}{\frac{15}{3}}`, kept its tag and a line that only added an
 * arrow looked different from the line it continues.
 */
function unwrapTwoArgCommand(s: string, name: string): string {
  const open = `\\${name}{`;
  let out = s;
  let at = out.indexOf(open);
  while (at >= 0) {
    // Skip the first argument.
    let i = at + open.length;
    let depth = 1;
    while (i < out.length && depth > 0) {
      if (out[i] === "{") depth++;
      else if (out[i] === "}") depth--;
      i++;
    }
    if (out[i] !== "{") break;
    // Take the second.
    const start = i + 1;
    let j = start;
    depth = 1;
    while (j < out.length && depth > 0) {
      if (out[j] === "{") depth++;
      else if (out[j] === "}") depth--;
      j++;
    }
    if (depth !== 0) break;
    out = out.slice(0, at) + out.slice(start, j - 1) + out.slice(j);
    at = out.indexOf(open, at);
  }
  return out;
}

/** Strip \htmlId{id}{...} wrappers so we can compare bare LaTeX strings. */
function stripHtmlIds(s: string): string {
  return unwrapTwoArgCommand(s, "htmlId");
}

/** Split a LaTeX equation on the FIRST `=` into [lhs, rhs]. */
function splitOnEquals(latex: string): [string, string] | null {
  const cleaned = stripHtmlIds(latex);
  const idx = cleaned.indexOf("=");
  if (idx < 0) return null;
  return [cleaned.slice(0, idx), cleaned.slice(idx + 1)];
}

/**
 * Extract additive/subtractive constant tokens like "+5", "-12" from a side.
 * Returns absolute values (numbers) regardless of sign.
 */
function extractConstantMagnitudes(side: string): number[] {
  // Look for ±NN appearing at term boundaries (after start, +, -, *, /, =, {, (, space)
  const out: number[] = [];
  const re = /(?:^|[\s+\-*/=({,])\s*([+\-]?\d+(?:\.\d+)?)\b(?!\s*x)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(side)) !== null) {
    const n = Math.abs(parseFloat(m[1]));
    if (Number.isFinite(n)) out.push(n);
  }
  return out;
}

/**
 * Heuristic: does a step look like a term has crossed the = sign?
 *
 * We compare the *constants* on each side of latexBefore vs latexAfter.
 * If a number magnitude that was on the LHS in latexBefore now appears on the
 * RHS in latexAfter (or vice versa), we treat that as a term-crossing.
 */
function stepHasTermCrossing(step: EquationStep): boolean {
  if (!step.latexBefore || !step.latexAfter) return false;

  // A step that yields MORE THAN ONE equation is a split, not a rearrangement,
  // and nothing crosses the = sign. The null factor law is the common case:
  //
  //   (x + 2)(x + 3) = 0   ->   x + 2 = 0  or  x + 3 = 0
  //
  // splitOnEquals only splits on the FIRST "=", so the second equation's
  // constants landed in "after RHS" and looked like they had crossed. That
  // reported a missing arrow on a step where an arrow would be actively
  // misleading — there is no term transfer to draw. Note "x^2 - 9 = 0" escaped
  // by luck, because both of its factor constants are 3 and the magnitudes
  // matched on both sides.
  const equalsCount = (latex: string) =>
    (stripHtmlIds(latex).match(/=/g) ?? []).length;
  if (equalsCount(step.latexAfter) > 1 || equalsCount(step.latexBefore) > 1) {
    return false;
  }

  const before = splitOnEquals(step.latexBefore);
  const after = splitOnEquals(step.latexAfter);
  if (!before || !after) return false;

  const beforeL = extractConstantMagnitudes(before[0]);
  const beforeR = extractConstantMagnitudes(before[1]);
  const afterL = extractConstantMagnitudes(after[0]);
  const afterR = extractConstantMagnitudes(after[1]);

  // A constant on LHS in before that is now on RHS in after (and wasn't on RHS before)
  for (const n of beforeL) {
    if (!beforeR.includes(n) && afterR.includes(n) && !afterL.includes(n)) {
      return true;
    }
  }
  for (const n of beforeR) {
    if (!beforeL.includes(n) && afterL.includes(n) && !afterR.includes(n)) {
      return true;
    }
  }
  return false;
}

/**
 * Enforce the algebra-arrow contract on an equation_steps block:
 *   1. Every step where a term physically crosses the = sign MUST declare an
 *      `arrows` entry with a non-empty fromTerm/toTerm.
 *   2. Every declared arrow MUST be anchored with matching `\htmlId{<id>-from}`
 *      in latexBefore and `\htmlId{<id>-to}` in latexAfter.
 */
export function validateAlgebraArrows(block: EquationStepBlock): string[] {
  const errors: string[] = [];

  block.steps.forEach((step) => {
    const hasArrows = !!(step.arrows && step.arrows.length > 0);

    // (1) Term-crossing requires arrows
    if (!hasArrows && stepHasTermCrossing(step)) {
      errors.push(
        `Step ${step.stepNumber}: a term appears to cross the = sign but no \`arrows\` entry is declared. Add an arrow with fromTerm/toTerm and \\htmlId tags.`,
      );
    }

    // (2) Every declared arrow needs matching \htmlId pair
    if (hasArrows && step.arrows) {
      for (const arrow of step.arrows) {
        const fromTag = `\\htmlId{${arrow.id}-from}`;
        const toTag = `\\htmlId{${arrow.id}-to}`;
        if (!step.latexBefore || !step.latexBefore.includes(fromTag)) {
          errors.push(
            `Step ${step.stepNumber}, arrow "${arrow.id}": latexBefore is missing \`${fromTag}\` tag.`,
          );
        }
        if (!step.latexAfter.includes(toTag)) {
          errors.push(
            `Step ${step.stepNumber}, arrow "${arrow.id}": latexAfter is missing \`${toTag}\` tag.`,
          );
        }
      }
    }
  });

  return errors;
}

/**
 * Where a term sits in a line, when it sits in exactly one place. The term is
 * what an arrow names ("+4", "-4", "\\times 2", "\\div 2"): its sign or operator
 * is optional in the line, spaces are ignored, and a number never matches part
 * of a longer number. Tags and colours already in the line are not searched.
 */
function onlyPlaceOf(latex: string, term: string): { start: number; end: number } | null {
  const bare = term
    .trim()
    .replace(/^\\(times|div|cdot)\s*/, "")
    .replace(/^[×÷]\s*/, "")
    .replace(/^\+\s*/, "")
    .trim();
  if (!bare) return null;
  // Hide the first argument of \htmlId{...} and \textcolor{...}: ids and colours hold digits.
  const masked = latex.replace(/\\(htmlId|textcolor)\{[^}]*\}/g, (m) => "#".repeat(m.length));
  const body = bare
    .split("")
    .map((ch) => (/\s/.test(ch) ? "" : ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
    .filter(Boolean)
    .join("\\s*");
  const re = new RegExp(`(?<![0-9.A-Za-z])${body}(?![0-9.])`, "g");
  const hits = [...masked.matchAll(re)];
  if (hits.length !== 1) return null;
  const start = hits[0].index ?? 0;
  return { start, end: start + hits[0][0].length };
}

/**
 * Add an arrow's missing \htmlId anchors when its term can only be one place
 * in the line: "2x + 4 = 10" has one 4, so the arrow for "+4" starts there.
 * Models often declare the arrow and leave the anchors out, which used to send
 * the whole answer back to be written again. Where the term is not found, or
 * found more than once, nothing is guessed and the check below still applies.
 */
export function anchorArrows(data: WhiteboardResponse): WhiteboardResponse {
  let changed = false;
  const blocks = data.blocks.map((block) => {
    if (block.type !== "equation_steps") return block;
    const steps = block.steps.map((step) => {
      if (!step.arrows?.length) return step;
      let before = step.latexBefore ?? "";
      let after = step.latexAfter;
      for (const arrow of step.arrows) {
        const fromTag = `\\htmlId{${arrow.id}-from}`;
        const toTag = `\\htmlId{${arrow.id}-to}`;
        if (before && !before.includes(fromTag)) {
          const at = onlyPlaceOf(before, arrow.fromTerm);
          if (at) before = `${before.slice(0, at.start)}${fromTag}{${before.slice(at.start, at.end)}}${before.slice(at.end)}`;
        }
        if (!after.includes(toTag)) {
          const at = onlyPlaceOf(after, arrow.toTerm);
          if (at) after = `${after.slice(0, at.start)}${toTag}{${after.slice(at.start, at.end)}}${after.slice(at.end)}`;
        }
      }
      if (before === (step.latexBefore ?? "") && after === step.latexAfter) return step;
      changed = true;
      return { ...step, latexBefore: before, latexAfter: after };
    });
    return { ...block, steps };
  });
  return changed ? { ...data, blocks } : data;
}

// ── Step continuity ("no missing steps") ──────────────────────────────────────

/** Normalise a LaTeX expression so two "identical" steps compare equal. */
function normalizeLatexForCompare(s: string): string {
  // Arrow tags and highlight colours mark a line up; they do not change it.
  return unwrapTwoArgCommand(stripHtmlIds(s), "textcolor")
    .replace(/\\left|\\right/g, "")
    .replace(/\\,|\\;|\\!|\\quad|\\qquad|~/g, "")
    .replace(/\\cdot/g, "*")
    .replace(/\\times/g, "*")
    .replace(/\$/g, "")
    .replace(/\s+/g, "")
    .trim();
}

/**
 * Enforce "no unexplained jumps" across an equation_steps block:
 *   1. Every non-first step should have a written reason (`explanation`).
 *   2. When a step provides `latexBefore`, it must match the previous step's
 *      `latexAfter` — otherwise the working jumped over a step.
 *
 * These are returned as non-blocking warnings so the critic/retry loop can
 * nudge the model without hard-failing an otherwise-correct solution.
 */
/** A line with its \\text{} labels unwrapped and "≈" or ":" read as "=". */
function lineForMatching(latex: string): string {
  return normalizeLatexForCompare(latex)
    .replace(/\\(?:text|mathrm)\{(?:or|and)\}/g, "|")
    .replace(/\\(?:text|mathrm|textbf)\{([^{}]*)\}/g, "$1")
    .replace(/\\approx|≈/g, "=")
    .replace(/:/g, "=");
}

/** The parts of a line that says two things: "x - 6 = 0 \\text{or} x + 1 = 0", "4, 7". */
function partsOf(line: string): string[] {
  return line.split(/[|;,]/).map((p) => p.trim()).filter(Boolean);
}

/**
 * What a later line may start from without a missing step, given the lines
 * written so far: any whole line, any part of one, and the result of one
 * (its last "=" part, alone or with its label).
 */
function startingPoints(lines: string[]): Set<string> {
  const known = new Set<string>();
  for (const raw of lines) {
    const line = lineForMatching(raw);
    for (const piece of [line, ...partsOf(line)]) {
      known.add(piece);
      const segs = piece.split("=").filter(Boolean);
      if (segs.length >= 2) {
        known.add(segs[segs.length - 1]);
        known.add(`${segs[0]}=${segs[segs.length - 1]}`);
      }
    }
  }
  return known;
}

/** The result a line ends on, when it is a plain value (a number, a fraction, an angle). */
function resultOf(line: string): string | null {
  const segs = lineForMatching(line).split("=").filter(Boolean);
  const last = segs[segs.length - 1] ?? "";
  if (!/^-?(\d+(\.\d+)?|\\frac\{\d+\}\{\d+\})(\^\{?\\?circ\}?|\^\{°\}|°|cm|m|kg|g)?$/.test(last)) return null;
  if (/^-?0(\.0+)?$/.test(last)) return null; // "= 0" is where equations end, not a result to build on
  return last;
}

/**
 * Whether a step's first line follows from the working above it.
 *
 * It does when it is the line above, or a part or the result of any earlier
 * line: the second bracket of a quadratic picked up after the first is solved,
 * "Total = 23/20" carried on as "23/20". It also does when it builds on the
 * line above: starts with it ("0.15" then "0.15 × 240"), uses its result
 * ("4 + 7 + 9 + 12 = 32" then "Mean = 32/4"), or substitutes into the same
 * labelled formula ("Speed = Distance/Time" then "Speed = 150/2.5"). And a bare
 * number starts a new piece of working ("2 × 2 × 3 × 3" for 36, then "60").
 *
 * What it still catches is the jump that matters: a line in x that the line
 * above does not lead to ("2x + 4 = 10" then "2x = 6").
 */
function followsFrom(before: string, earlier: string[]): boolean {
  const line = lineForMatching(before);
  if (!line) return true;
  const known = startingPoints(earlier);
  if (known.has(line)) return true;
  const parts = partsOf(line);
  if (parts.length > 1 && parts.every((p) => known.has(p))) return true;

  const prev = lineForMatching(earlier[earlier.length - 1] ?? "");
  if (prev && line.startsWith(prev)) return true;

  const result = resultOf(earlier[earlier.length - 1] ?? "");
  if (result) {
    const escaped = result.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(^|[^0-9.])${escaped}([^0-9.]|$)`).test(line)) return true;
  }

  // The same labelled quantity, worked on: "Speed = ...", then "Speed = ...".
  const label = (l: string) => l.split("=")[0];
  if (line.includes("=") && prev.includes("=") && label(line) === label(prev) && /[A-Za-z]{2,}/.test(label(line))) return true;

  // A bare number: the start of a new piece of working.
  if (/^-?\d+(\.\d+)?$/.test(line)) return true;

  // A formula being stated, in words: "Density = Mass/Volume". It has no
  // numbers in it, so it cannot have skipped a calculation.
  if (line.includes("=") && /[A-Za-z]{3,}/.test(line) && !/\d/.test(line.replace(/_\{?[A-Za-z0-9]+\}?/g, ""))) return true;

  // A part of an earlier line, worked on by itself: "\\sqrt{49}" out of
  // "2^5 + \\sqrt{49}", "3a - a" out of "(3a - a) + (4b + 2b)". It has to stand
  // whole in that line, so "x = 3" is not found inside "2x = 36".
  if (line.length >= 3) {
    const escaped = line.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const whole = new RegExp(`(^|[^A-Za-z0-9.])${escaped}($|[^A-Za-z0-9.])`);
    if (earlier.some((l) => whole.test(lineForMatching(l)))) return true;
  }
  return false;
}

export function validateStepContinuity(block: EquationStepBlock): string[] {
  const warnings: string[] = [];
  const written: string[] = [];

  block.steps.forEach((step, i) => {
    const isFirst = i === 0;

    // (1) Every step past the first needs a reason.
    if (!isFirst && (!step.explanation || step.explanation.trim().length === 0)) {
      warnings.push(
        `Step ${step.stepNumber}: no explanation given — every step needs a one-line reason (no unexplained jumps).`,
      );
    }

    // (2) latexBefore must follow from the working above it.
    if (!isFirst) {
      const prev = block.steps[i - 1];
      if (
        step.latexBefore &&
        step.latexBefore.trim().length > 0 &&
        prev.latexAfter &&
        prev.latexAfter.trim().length > 0 &&
        !followsFrom(step.latexBefore, written)
      ) {
        warnings.push(
          `Step ${step.stepNumber}: jumps from the previous line. Its latexBefore ("${step.latexBefore}") should match Step ${prev.stepNumber}'s latexAfter ("${prev.latexAfter}") — show the missing step in between.`,
        );
      }
    }

    if (isFirst && step.latexBefore) written.push(step.latexBefore);
    if (step.latexAfter) written.push(step.latexAfter);
  });

  return warnings;
}

/**
 * Run step-continuity checks across every equation_steps block in a response.
 */
export function validateNoMissingSteps(data: WhiteboardResponse): string[] {
  const warnings: string[] = [];
  for (const block of data.blocks) {
    if (block.type === "equation_steps") {
      warnings.push(...validateStepContinuity(block as EquationStepBlock));
    }
  }
  return warnings;
}

/**
 * Build a targeted correction message for the solver when its worked solution
 * contains unexplained jumps (see validateStepContinuity). Fed back to the LLM
 * for a single regeneration pass so detection becomes correction.
 */
export function buildContinuityRetryMessage(warnings: string[]): string {
  const list = warnings.map((w) => `• ${w}`).join("\n");
  return `Your worked solution skips steps that a student needs to see. Specifically:\n${list}\n\nRegenerate the FULL solution as valid WhiteboardResponse JSON. In every equation_steps block:\n• Change only ONE thing per step, and make each step's latexBefore exactly equal to the previous step's latexAfter (no jumps).\n• Give every step a short one-line explanation of what you did and why.\n• Insert the missing intermediate steps rather than combining several operations into one line.\nKeep everything else the same. Output ONLY valid JSON.`;
}

/**
 * Hard rule: a maths question (response contains any `=` in equation_steps,
 * or any block at all besides `text`) must NOT consist only of `text` blocks.
 */
export function validateExplanationsAreSteps(data: WhiteboardResponse): string[] {
  if (data.blocks.length === 0) return [];

  const allText = data.blocks.every((b) => b.type === "text");
  if (!allText) return [];

  // Detect maths intent from text content: any `=` in intro/conclusion/text body.
  const combined = [
    data.intro,
    data.conclusion,
    ...data.blocks.map((b) => (b.type === "text" ? b.content : "")),
  ]
    .join(" ");
  const looksLikeMaths =
    /=|\\frac|\\sqrt|\bx\s*[+\-*/=]/.test(combined) ||
    /\bsolve\b|\bequation\b|\bcalculate\b|\bsimplify\b/i.test(combined);

  if (looksLikeMaths) {
    return [
      "Response uses only text blocks for a maths question. Add a structured block (equation_steps, labeled_shape, coordinate_graph, etc.) — never answer maths with prose only.",
    ];
  }
  return [];
}

/** Ornate vocabulary that violates the "plain English" rule. Warnings only. */
const FORBIDDEN_ORNATE_WORDS = [
  "splendid",
  "indeed",
  "shall we",
  "precisely",
  "remarkably",
  "rather neat",
  "rather elegant",
  "jolly",
  "alas",
  "quite manageable",
  "let us",
];

export function validateSimpleLanguage(data: WhiteboardResponse): string[] {
  const warnings: string[] = [];
  const sources: { label: string; text: string }[] = [
    { label: "intro", text: data.intro || "" },
    { label: "conclusion", text: data.conclusion || "" },
    { label: "hint", text: data.hint || "" },
  ];
  for (const block of data.blocks) {
    if (block.type === "equation_steps") {
      block.steps.forEach((s) => {
        sources.push({
          label: `equation_steps step ${s.stepNumber} explanation`,
          text: s.explanation || "",
        });
      });
    }
  }
  for (const { label, text } of sources) {
    if (!text) continue;
    const lower = text.toLowerCase();
    for (const word of FORBIDDEN_ORNATE_WORDS) {
      if (lower.includes(word)) {
        warnings.push(
          `Language: "${label}" uses ornate word/phrase "${word}" — rewrite in plain everyday English.`,
        );
      }
    }
  }
  return warnings;
}

/**
 * Check that all required visual block types are present in the response.
 * Returns error messages for missing blocks.
 */
function validateRequiredVisuals(
  data: WhiteboardResponse,
  requiredBlockTypes: string[]
): string[] {
  if (!requiredBlockTypes || requiredBlockTypes.length === 0) return [];

  const presentTypes = new Set<string>(data.blocks.map((b) => b.type));
  const errors: string[] = [];

  for (const required of requiredBlockTypes) {
    if (!presentTypes.has(required)) {
      errors.push(
        `Missing required visual block: "${required}". This topic requires a ${required} diagram. Add a "${required}" block to your response.`
      );
    }
  }

  return errors;
}

/**
 * Language models write `null` where a schema wants the key simply absent —
 * "no LaTeX here", "this angle is the unknown". Zod reads that as a type error,
 * and because one bad leaf fails the whole parse, a single stray null threw away
 * an ENTIRE lesson and the pupil got "I need to rebuild this lesson before
 * teaching it". Measured on a real generation for "circle theorem": three nulls
 * (`blocks.11.latex`, `blocks.13.latex`, `blocks.10.angles.1.degrees`) discarded
 * every one of the lesson's blocks.
 *
 * So drop null-valued keys before validating: an optional field is then
 * correctly absent, and a genuinely required one produces "required" — a message
 * the retry loop can act on — instead of a type mismatch.
 */
function dropNullFields(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.filter((entry) => entry !== null).map(dropNullFields);
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (entry === null) continue;
      out[key] = dropNullFields(entry);
    }
    return out;
  }
  return value;
}

/**
 * An angle arc with no measure is the UNKNOWN one — the "x" the lesson exists to
 * find. `degrees` is required by the schema, so a model that nulls it (entirely
 * reasonably) would fail validation and lose the whole lesson.
 *
 * Zero is already this codebase's idiom for "no numeric measure": the renderer
 * skips such arcs when positioning vertices (LabeledShapeRenderer guards on
 * `degrees > 0`) and then INFERS the missing angle from the other two. So coerce
 * to 0 rather than dropping the entry, which keeps the "x" label on the diagram.
 * The triangle angle-sum check only runs when all three angles are present, so
 * it is unaffected.
 */
function repairAngleArcs(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(repairAngleArcs);
  if (!value || typeof value !== "object") return value;
  const record = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(record)) {
    if (key === "angles" && Array.isArray(entry)) {
      out[key] = entry.map((angle) => {
        if (!angle || typeof angle !== "object") return angle;
        const arc = angle as Record<string, unknown>;
        return typeof arc.degrees === "number" && Number.isFinite(arc.degrees)
          ? arc
          : { ...arc, degrees: 0 };
      });
      continue;
    }
    out[key] = repairAngleArcs(entry);
  }
  return out;
}

const SHAPE_NAMES = new Set([
  "triangle", "circle", "rectangle", "square", "parallelogram", "trapezium",
  "polygon", "rectilinear", "straight_line", "around_point", "parallel_lines",
]);

/**
 * Two slips models make that cost the pupil the whole drawing: naming a shape
 * the board does not have by name ("hexagon", "pentagon"), which it draws as a
 * "polygon", and writing a bar model's numbers as text ("45"). Both are put
 * right here; anything else unknown is left for the schema to reject.
 */
function repairShapesAndNumbers(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(repairShapesAndNumbers);
  if (!value || typeof value !== "object") return value;
  const record = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(record)) out[key] = repairShapesAndNumbers(entry);
  if (out.type === "labeled_shape" && typeof out.shape === "string" && !SHAPE_NAMES.has(out.shape)) {
    if (/gon$|^(?:hexagon|pentagon|octagon|heptagon|nonagon|decagon|kite|rhombus|quadrilateral)$/i.test(out.shape)) {
      out.shape = "polygon";
    }
  }
  if (out.type === "bar_model" && Array.isArray(out.parts)) {
    out.parts = (out.parts as unknown[]).map((part) => {
      if (!part || typeof part !== "object") return part;
      const p = part as Record<string, unknown>;
      const fix = (v: unknown) => (typeof v === "string" && /^-?\d+(?:\.\d+)?$/.test(v.replace(/[£,\s]/g, "")) ? Number(v.replace(/[£,\s]/g, "")) : v);
      return { ...p, value: fix(p.value), weight: fix(p.weight) };
    });
  }
  return out;
}

/**
 * Validate Claude's raw text response into a typed WhiteboardResponse.
 *
 * @param rawText - The raw text from the LLM
 * @param requiredBlockTypes - Optional list of block types that must be present
 */
export function validateResponse(
  rawText: string,
  requiredBlockTypes?: string[],
  options: { requireAlgebraArrows?: boolean } = {},
): ValidationResult {
  // 1. Extract JSON
  let jsonStr: string;
  try {
    jsonStr = extractJSON(rawText);
  } catch {
    return { ok: false, errors: ["Could not extract JSON from response"] };
  }

  // 2. Parse JSON
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonStr);
  } catch (e) {
    return { ok: false, errors: [`JSON parse error: ${String(e)}`] };
  }

  // 2a. A LaTeX command written with one backslash. In JSON, "\pi" and
  // "\approx" are not legal escapes, and a model held to valid JSON writes an
  // unprintable character in their place: π and ≈ arrived as U+001F and
  // U+001A, and were then shown as nothing. The symbols cannot be recovered,
  // so the answer is sent back to be written again.
  if (/\\u00(?:0[0-8be-f]|1[0-9a-f])/i.test(jsonStr)) {
    return {
      ok: false,
      errors: [
        'Some LaTeX commands were written with a single backslash and were lost (for example \\pi or \\approx). Inside a JSON string every LaTeX command needs TWO backslashes: write "\\\\pi", "\\\\approx", "\\\\sqrt". Write the whole answer again.',
      ],
    };
  }

  // 2b. Repair the two things models reliably get wrong about the schema, so a
  // cosmetic mismatch cannot cost the pupil the whole lesson.
  parsed = repairShapesAndNumbers(repairAngleArcs(dropNullFields(parsed)));

  // 3. Zod validation
  const result = WhiteboardResponseSchema.safeParse(parsed);
  if (!result.success) {
    const zodErrors = result.error.issues.map(
      (e) => `${(e.path as (string | number)[]).join(".")}: ${e.message}`
    );
    return { ok: false, errors: zodErrors };
  }

  // 4. Repair mangled LaTeX, and anchor arrows whose term can only be one place
  const data = anchorArrows(sanitizeWhiteboardResponse(result.data as WhiteboardResponse));

  // 5. Semantic validation
  const semanticErrors = semanticChecks(
    data,
    options.requireAlgebraArrows !== false,
  );

  // 6. Required visuals validation
  const visualErrors = validateRequiredVisuals(
    data,
    requiredBlockTypes || []
  );

  // 7. Structure check: never reply to a maths question with prose only
  const structureErrors = validateExplanationsAreSteps(data);

  // 8. Simple-language warnings (do NOT block — surface to critic/retry loop)
  const languageWarnings = validateSimpleLanguage(data);

  // 8b. Step-continuity warnings ("no missing steps" / no unexplained jumps)
  const continuityWarnings = validateNoMissingSteps(data);

  // Arrow contract violations (term crossings without arrows, missing \htmlId
  // pairs) live inside semanticErrors and are hard failures. Differentiate
  // them so we know whether to fail or just warn.
  const arrowFailures = semanticErrors.filter(
    (e) => e.startsWith("Step ") && (e.includes("cross") || e.includes("\\htmlId")),
  );
  const otherSemantic = semanticErrors.filter((e) => !arrowFailures.includes(e));

  const hardErrors = [...visualErrors, ...structureErrors, ...arrowFailures];
  if (hardErrors.length > 0) {
    return {
      ok: false,
      data,
      errors: [...hardErrors, ...otherSemantic, ...languageWarnings, ...continuityWarnings],
    };
  }

  if (otherSemantic.length > 0 || languageWarnings.length > 0 || continuityWarnings.length > 0) {
    // Non-blocking warnings — still return data but flag them.
    return {
      ok: true,
      data,
      errors: [...otherSemantic, ...languageWarnings, ...continuityWarnings],
    };
  }

  return { ok: true, data };
}

/**
 * The same answer without the arrows that cannot be drawn.
 *
 * An arrow is drawn between two anchors in the working, `\htmlId{id-from}` on
 * the line before and `\htmlId{id-to}` on the line after. A model often
 * declares the arrow and forgets one anchor. That is a missing decoration, not
 * a wrong answer, so the arrow is dropped and the working is kept.
 */
export function withoutBrokenArrows(data: WhiteboardResponse): WhiteboardResponse {
  return {
    ...data,
    blocks: data.blocks.map((block) => {
      if (block.type !== "equation_steps") return block;
      return {
        ...block,
        steps: block.steps.map((step) => {
          if (!step.arrows || step.arrows.length === 0) return step;
          const drawable = step.arrows.filter(
            (arrow) =>
              (step.latexBefore ?? "").includes(`\\htmlId{${arrow.id}-from}`) &&
              step.latexAfter.includes(`\\htmlId{${arrow.id}-to}`),
          );
          if (drawable.length === step.arrows.length) return step;
          return { ...step, arrows: drawable.length > 0 ? drawable : undefined };
        }),
      };
    }),
  };
}

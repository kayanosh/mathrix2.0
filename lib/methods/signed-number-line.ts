/**
 * Signed number line for negative-number questions (difference / order).
 */

import type { NumberLineBlock } from "@/types/whiteboard";
import type { MethodBuildResult, TeachingStep } from "@/lib/methods/types";
import { normalizeMathText } from "@/lib/methods/normalize-math-text";

export function parseSignedNumberLine(
  text: string,
): { a: number; b: number } | null {
  const t = normalizeMathText(text);
  // Coordinates own plot prompts — don't steal negatives from (x,y) pairs.
  if (/\b(coordinate|plot|grid|quadrant|translate|reflect)\b/i.test(t)) {
    return null;
  }
  // Plain column subtraction / arithmetic — leave for column builders.
  if (
    /\d+\s*[−\-]\s*\d+/.test(t) &&
    !/\b(negative|below zero|temperature|count through zero)\b/i.test(t) &&
    !/(?:^|[^\d])-\d+/.test(t)
  ) {
    return null;
  }
  if (
    !/\b(negative|below zero|temperature|difference|count through zero|which is (?:greater|smaller))\b/i.test(
      t,
    ) &&
    !/(?:^|[^\d])-\d+/.test(t)
  ) {
    return null;
  }
  // Its answer is "difference 5; greater 2", so it only takes a question that
  // asks for a difference or a comparison. Any question with a negative number
  // used to reach it: "Count forwards from −3 to 2", "It falls by 4°C. What is
  // the new temperature?", even a square's lines of symmetry, all answered
  // "difference …; greater …" over a right answer.
  if (
    !/\bdifference\b|\bwhich (?:is|number is) (?:greater|smaller|larger|bigger|higher|lower|warmer|colder)\b|\bhow (?:many|much) (?:degrees )?(?:higher|lower|warmer|colder|greater|smaller)\b|\bcompare\b|\bgreater\b|\bsmaller\b|\bwarmer\b|\bcolder\b/i.test(t)
  ) {
    return null;
  }
  const nums = [...t.matchAll(/(?:^|[^\d])(-?\d+)/g)].map((m) =>
    parseInt(m[1], 10),
  );
  // Also catch leading negative
  const nums2 = [...t.matchAll(/-?\d+/g)].map((m) => parseInt(m[0], 10));
  const values = nums.length >= 2 ? nums : nums2;
  if (values.length < 2) return null;
  // Prefer cases that involve a signed/negative value or explicit negatives topic
  const a = values[0];
  const b = values[1];
  if (a >= 0 && b >= 0 && !/\b(negative|below zero|temperature)\b/i.test(t)) {
    return null;
  }
  return { a, b };
}

export function buildSignedNumberLine(a: number, b: number): MethodBuildResult {
  const lo = Math.min(a, b, 0) - 1;
  const hi = Math.max(a, b, 0) + 1;
  const line: NumberLineBlock = {
    type: "number_line",
    range: [lo, hi],
    tickInterval: 1,
    markers: [
      { value: a, label: String(a), style: "filled" },
      { value: b, label: String(b), style: "filled" },
      { value: 0, label: "0", style: "open" },
    ],
  };
  const diff = Math.abs(a - b);
  const greater = a > b ? a : b;
  const teachingSteps: TeachingStep[] = [
    {
      title: "Mark both numbers",
      explanation: `Place ${a} and ${b} on the number line (0 is the middle reference).`,
      why: "Further right is always greater on a number line.",
      narration: `Let's mark ${a} and ${b} on a number line through zero.`,
      cellKeys: [],
      carryKeys: [],
      noteKeys: [],
    },
    {
      title: "Compare / difference",
      explanation: `${greater} is greater. The difference is ${diff}.`,
      why: "Count the jumps between the two markers.",
      narration: `The difference between ${a} and ${b} is ${diff}.`,
      cellKeys: [],
      carryKeys: [],
      noteKeys: [],
      showAnswer: true,
    },
  ];
  return {
    builderId: "signed_number_line",
    block: line,
    teachingSteps,
    captions: teachingSteps.map((s) => `${s.title}: ${s.explanation}`),
    answer: `difference ${diff}; greater ${greater}`,
    intro: `Use a number line through zero to compare ${a} and ${b}.`,
  };
}

/**
 * "Count forwards from −3 to 2" / "Count back from 3 to −3": the numbers in
 * order, through zero. Only when the count crosses or reaches below zero.
 */
export function parseSignedCount(text: string): { from: number; to: number } | null {
  const t = normalizeMathText(text).replace(/[−–]/g, "-");
  const m = t.match(/\bcount\w*\s+(?:(?:forwards?|backwards?|back|on|up|down)\s+)?(?:in (?:1s|ones)\s+)?from\s+(-?\d+)\s+to\s+(-?\d+)/i);
  if (!m) return null;
  const from = parseInt(m[1], 10);
  const to = parseInt(m[2], 10);
  if (from === to || Math.min(from, to) >= 0 || Math.abs(from - to) > 20) return null;
  // "Count back from 2 to 5" says one thing and asks another: leave it.
  if (/\b(?:back|backwards?|down)\b/i.test(m[0]) && to > from) return null;
  if (/\b(?:forwards?|on|up)\b/i.test(m[0]) && to < from) return null;
  return { from, to };
}

export function buildSignedCount(from: number, to: number): MethodBuildResult {
  const step = to > from ? 1 : -1;
  const numbers: number[] = [];
  for (let n = from; n !== to + step; n += step) numbers.push(n);
  const line: NumberLineBlock = {
    type: "number_line",
    range: [Math.min(from, to, 0) - 1, Math.max(from, to, 0) + 1],
    tickInterval: 1,
    markers: numbers.map((n, i) => ({
      value: n,
      label: String(n),
      style: i === 0 || i === numbers.length - 1 ? ("filled" as const) : ("open" as const),
    })),
  };
  const direction = step > 0 ? "forwards (to the right)" : "backwards (to the left)";
  const answer = numbers.join(", ");
  const teachingSteps: TeachingStep[] = [
    {
      title: "Start on the line",
      explanation: `Start at ${from} and count ${direction}, one jump at a time.`,
      why: step > 0 ? "Counting forwards moves right, towards bigger numbers." : "Counting backwards moves left, towards smaller numbers.",
      narration: `Start at ${from} and count ${step > 0 ? "forwards" : "backwards"}.`,
      cellKeys: [],
      carryKeys: [],
      noteKeys: [],
    },
    {
      title: "Through zero",
      explanation: `${answer}.`,
      why: "Zero is counted like any other number; below it the numbers are negative.",
      narration: `The numbers are ${answer}.`,
      cellKeys: [],
      carryKeys: [],
      noteKeys: [],
      showAnswer: true,
    },
  ];
  return {
    builderId: "signed_number_line",
    block: line,
    teachingSteps,
    captions: teachingSteps.map((s) => `${s.title}: ${s.explanation}`),
    answer,
    intro: `Count from ${from} to ${to} on a number line through zero.`,
  };
}

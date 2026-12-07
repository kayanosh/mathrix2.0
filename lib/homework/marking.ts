/**
 * Marking a pupil's typed answer against the answer a teacher set.
 *
 * The mastery quiz marks in the pupil's browser, by comparing text. Typing
 * "7 thousand" for 7,000 was marked wrong, and a bare number was marked right
 * if it appeared anywhere in the answer's wording. Neither is good enough for
 * work a teacher sets and reads a score from, so homework is marked here, on
 * the server, by what the answer is worth and not how it is typed.
 *
 * It is deliberately on the kind side: 7000, 7,000, £7000 and "seven thousand"
 * are the same answer, and a missing unit is not held against a child. Where
 * it cannot tell, it says wrong, and the teacher can overrule any mark.
 */

export interface HomeworkQuestion {
  id: string;
  question: string;
  /** The answer as it is shown to a pupil after they hand in. */
  answer: string;
  /** Other ways of writing the answer that are also right. */
  accept?: string[];
  /** The skill it practises, from the topic's list. */
  skill?: string;
}

export interface MarkedAnswer {
  id: string;
  response: string;
  correct: boolean;
  /** A teacher changed this mark by hand. */
  overridden?: boolean;
}

const ONES: Record<string, number> = {
  zero: 0, nought: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const SCALES: Record<string, number> = { hundred: 100, thousand: 1_000, million: 1_000_000 };
const FRACTION_WORDS: Record<string, number> = {
  half: 1 / 2, "a half": 1 / 2, "one half": 1 / 2, quarter: 1 / 4, "a quarter": 1 / 4,
  "one quarter": 1 / 4, "three quarters": 3 / 4, third: 1 / 3, "a third": 1 / 3, "one third": 1 / 3,
  "two thirds": 2 / 3,
};

/** Units a child may or may not write after a number. Longest first. */
const UNITS =
  /\s*(?:degrees?|°c|°|percent|per cent|%|millimetres?|centimetres?|kilometres?|metres?|millilitres?|litres?|kilograms?|grams?|minutes?|mins?|seconds?|secs?|hours?|hrs?|days?|weeks?|pence|pounds?|mm|cm|km|ml|kg|m|l|g|p)\.?$/;

/** One name for each unit, so "300 centimetres" and "300 cm" are the same answer. */
const UNIT_NAMES: Record<string, string> = {
  millimetre: "mm", centimetre: "cm", kilometre: "km", metre: "m", millilitre: "ml", litre: "l",
  kilogram: "kg", gram: "g", minute: "min", second: "sec", hour: "hr", degree: "°", "°c": "°",
  percent: "%", "per cent": "%", pence: "p",
};

/** A number written in words, or digits with a scale word ("7 thousand"). Null if it is not one. */
export function wordsToNumber(text: string): number | null {
  const words = text
    .toLowerCase()
    .replace(/-/g, " ")
    .replace(/\band\b/g, " ")
    .replace(/,/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return null;

  let total = 0;
  let current = 0;
  let sawSomething = false;
  for (const word of words) {
    if (word in ONES) current += ONES[word];
    else if (word in TENS) current += TENS[word];
    else if (/^\d+(?:\.\d+)?$/.test(word)) current += Number(word);
    else if (word === "hundred") current = (current || 1) * 100;
    else if (word in SCALES) {
      total += (current || 1) * SCALES[word];
      current = 0;
    } else return null;
    sawSomething = true;
  }
  return sawSomething ? total + current : null;
}

interface Value {
  value: number;
  /** "%", "cm" and so on, when one was written. */
  unit: string | null;
  /** Written as a fraction, with this denominator. */
  denominator: number | null;
}

/** What an answer is worth as a number, or null when it is not a number. */
export function valueOf(raw: string): Value | null {
  let text = raw
    .toLowerCase()
    .replace(/[£$€]/g, "")
    .replace(/(\d)[, ](?=\d{3}\b)/g, "$1")
    .replace(/[−–]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!?]+$/, "");
  if (!text) return null;

  let unit: string | null = null;
  const withUnit = text.match(UNITS);
  if (withUnit && withUnit.index !== undefined && withUnit.index > 0) {
    const written = withUnit[0].trim().replace(/\.$/, "").replace(/s$/, "");
    unit = UNIT_NAMES[written] ?? written;
    text = text.slice(0, withUnit.index).trim();
  }

  if (text in FRACTION_WORDS) return { value: FRACTION_WORDS[text], unit, denominator: null };

  const mixed = text.match(/^(-?\d+) (\d+)\s*\/\s*(\d+)$/);
  if (mixed && Number(mixed[3]) !== 0) {
    const whole = Number(mixed[1]);
    const part = Number(mixed[2]) / Number(mixed[3]);
    return { value: whole < 0 ? whole - part : whole + part, unit, denominator: Number(mixed[3]) };
  }
  const fraction = text.match(/^(-?\d+)\s*\/\s*(\d+)$/);
  if (fraction && Number(fraction[2]) !== 0) {
    return { value: Number(fraction[1]) / Number(fraction[2]), unit, denominator: Number(fraction[2]) };
  }
  if (/^-?\d+(?:\.\d+)?$/.test(text)) return { value: Number(text), unit, denominator: null };
  if (/^-?\.\d+$/.test(text)) return { value: Number(text), unit, denominator: null };

  const fromWords = wordsToNumber(text);
  return fromWords === null ? null : { value: fromWords, unit, denominator: null };
}

/** "The answer is 7000" is the answer 7000. */
function withoutLeadIn(raw: string): string {
  return raw.replace(/^\s*(?:the answer is|it is|it's|its|answer|=)\s*[:=]?\s*/i, "");
}

/** An answer as plain words: no capitals, no punctuation, no "the answer is". */
export function plainAnswer(raw: string): string {
  return withoutLeadIn(raw)
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/&/g, " and ")
    .replace(/[.,;:!?"()]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(?:the|a|an) /, "");
}

/** "x = 4" is the answer 4, when the answer is a number. */
function withoutVariable(raw: string): string {
  return raw.replace(/^\s*[a-z]\s*=\s*(?=[-−–.\d])/i, "");
}

/** Letters and symbols together, as in "3x+2" or "x^2 - 4": an expression, not words or a number. */
function isExpression(plain: string): boolean {
  return /[a-z]/.test(plain) && /[\d+\-*/^=×÷]/.test(plain) && !/\b[a-z]{4,}\b/.test(plain);
}

const squash = (text: string) => text.replace(/\s+/g, "").replace(/\*/g, "");

const YES = new Set(["yes", "y", "true", "t", "correct"]);
const NO = new Set(["no", "n", "false", "f", "incorrect"]);

/** The separate items of an answer such as "3 and 5" or "A, C, D". */
function partsOf(raw: string): string[] | null {
  const parts = raw
    .split(/,|;|\band\b|&/i)
    .map((part) => plainAnswer(part))
    .filter(Boolean);
  return parts.length >= 2 && parts.every((part) => part.length <= 24) ? parts.sort() : null;
}

function sameValue(response: Value, expected: Value, question: string): boolean {
  if (Math.abs(response.value - expected.value) > 1e-9 * Math.max(1, Math.abs(expected.value))) return false;
  // "cm" for an answer in "m" is a different answer. No unit at all is let go.
  if (response.unit && expected.unit && response.unit !== expected.unit) return false;
  // 6/8 is not the answer to "simplify 6/8".
  if (
    expected.denominator !== null &&
    response.denominator !== null &&
    response.denominator !== expected.denominator &&
    /simpl|lowest terms/i.test(question)
  ) {
    return false;
  }
  return true;
}

/**
 * Whether a response is right. `question` is read for how the answer must be
 * written: "in words" is not answered by digits, and the other way about.
 */
export function isCorrect(response: string, question: Pick<HomeworkQuestion, "question" | "answer" | "accept">): boolean {
  const typed = (response ?? "").trim();
  if (!typed) return false;

  const wantsWords = /\bin words\b/i.test(question.question);
  const wantsDigits = /\b(?:in|using) (?:digits|figures|numerals)\b|\bas a number\b/i.test(question.question);
  if (wantsWords && /\d/.test(typed)) return false;
  if (wantsDigits && !/\d/.test(typed)) return false;

  const expected = [question.answer, ...(question.accept ?? [])].filter((a) => (a ?? "").trim() !== "");
  const plain = plainAnswer(typed);
  const typedValue = valueOf(withoutVariable(withoutLeadIn(typed)));
  const typedParts = partsOf(typed);

  for (const answer of expected) {
    const plainExpected = plainAnswer(answer);
    if (plain === plainExpected) return true;
    if (YES.has(plain) && YES.has(plainExpected)) return true;
    if (NO.has(plain) && NO.has(plainExpected)) return true;

    // Algebra written with or without spaces: "3x(x + 2)" is "3x(x+2)".
    if (isExpression(plainExpected) && squash(plain) === squash(plainExpected)) return true;

    const expectedValue = valueOf(withoutVariable(answer));
    if (typedValue && expectedValue && sameValue(typedValue, expectedValue, question.question)) return true;

    const expectedParts = partsOf(answer);
    if (typedParts && expectedParts && typedParts.length === expectedParts.length) {
      const all = expectedParts.every((part, i) => {
        if (part === typedParts[i]) return true;
        const a = valueOf(part);
        const b = valueOf(typedParts[i]);
        return !!a && !!b && sameValue(b, a, question.question);
      });
      if (all) return true;
    }
  }
  return false;
}

/** Mark a whole attempt, in question order. A question left out counts as blank. */
export function markAttempt(
  questions: HomeworkQuestion[],
  responses: Array<{ id: string; response: string }>,
): { answers: MarkedAnswer[]; score: number; total: number } {
  const given = new Map(responses.map((r) => [r.id, String(r.response ?? "").slice(0, 400)]));
  const answers = questions.map((q) => {
    const response = given.get(q.id) ?? "";
    return { id: q.id, response, correct: isCorrect(response, q) };
  });
  return { answers, score: answers.filter((a) => a.correct).length, total: questions.length };
}

/** What a pupil may be sent before handing in: the questions, never the answers. */
export function forPupil(questions: HomeworkQuestion[]): Array<Pick<HomeworkQuestion, "id" | "question">> {
  return questions.map(({ id, question }) => ({ id, question }));
}

/**
 * Questions as written by the model or edited by a teacher, made safe to store:
 * numbered, trimmed, and without any that has no question or no answer.
 */
export function cleanQuestions(raw: unknown, max = 20): HomeworkQuestion[] {
  if (!Array.isArray(raw)) return [];
  const out: HomeworkQuestion[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const q = item as Record<string, unknown>;
    const question = typeof q.question === "string" ? q.question.trim().slice(0, 600) : "";
    const answer = typeof q.answer === "string" || typeof q.answer === "number" ? String(q.answer).trim().slice(0, 200) : "";
    if (!question || !answer) continue;
    const accept = Array.isArray(q.accept)
      ? [...new Set(q.accept.map((a) => String(a ?? "").trim().slice(0, 200)).filter((a) => a && a !== answer))].slice(0, 8)
      : [];
    const skill = typeof q.skill === "string" ? q.skill.trim().slice(0, 160) : "";
    out.push({
      id: `q${out.length + 1}`,
      question,
      answer,
      ...(accept.length ? { accept } : {}),
      ...(skill ? { skill } : {}),
    });
    if (out.length >= max) break;
  }
  return out;
}

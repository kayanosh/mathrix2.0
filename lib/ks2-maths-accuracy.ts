/** Deterministic answer checks shared by KS2 Learn, Guided and audits. */

import { buildMethodForQuestion } from "@/lib/methods";
import { normalizeMathText } from "@/lib/methods/normalize-math-text";
import { mathsValuesEquivalent, parseMathsValue } from "@/lib/maths-value";

export interface MathsAnswerIssue {
  location: string;
  question: string;
  supplied: string;
  expected: string;
  builderId: string;
}

interface PracticeItemLike {
  question?: string;
  answer?: string;
}

export interface MathsPracticeLessonLike {
  guidedPractice?: PracticeItemLike[];
  independentPractice?: PracticeItemLike[];
  quickCheck?: PracticeItemLike;
  tryThis?: PracticeItemLike;
}

/**
 * Numeric value of an answer string, via the exact-rational canonicaliser
 * (lib/maths-value). Mixed numbers, LaTeX fractions, unicode vulgar
 * fractions, money and decimals all reduce to one structural value.
 */
function numericValue(text: string): number | null {
  const parsed = parseMathsValue(text);
  if (!parsed) return null;
  return Number(parsed.value.num) / Number(parsed.value.den);
}

function coordinateTuple(text: string): [number, number] | null {
  const match = normalizeMathText(text).match(
    /\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/,
  );
  return match ? [Number(match[1]), Number(match[2])] : null;
}

export function mathsAnswersEquivalent(
  supplied: string,
  expected: string,
): boolean {
  const actualText = normalizeMathText(supplied || "").toLowerCase();
  const expectedText = normalizeMathText(expected || "").toLowerCase();
  if (!expectedText) return true;

  const expectedCoordinate = coordinateTuple(expectedText);
  if (expectedCoordinate) {
    const suppliedCoordinate = coordinateTuple(actualText);
    return Boolean(
      suppliedCoordinate &&
      suppliedCoordinate[0] === expectedCoordinate[0] &&
      suppliedCoordinate[1] === expectedCoordinate[1],
    );
  }

  const expectedNumber = numericValue(expected || "");
  const suppliedNumber = numericValue(supplied || "");
  if (expectedNumber !== null && suppliedNumber !== null) {
    // Lists of values (for example common multiples) must contain every value.
    const expectedNumbers: string[] =
      expectedText.match(/-?\d+(?:\.\d+)?/g) ?? [];
    if (expectedNumbers.length > 1 && /,/.test(expectedText)) {
      const actualNumbers: string[] =
        actualText.match(/-?\d+(?:\.\d+)?/g) ?? [];
      return expectedNumbers.every((value) => actualNumbers.includes(value));
    }
    // Exact rational comparison — no float tolerance.
    return mathsValuesEquivalent(supplied || "", expected || "");
  }

  const compactActual = actualText.replace(/[^a-z0-9]/g, "");
  const compactExpected = expectedText.replace(/[^a-z0-9]/g, "");
  return Boolean(compactExpected) && compactActual.includes(compactExpected);
}

/**
 * Why a question's answer must NOT be replaced by a builder's numeric result,
 * or null when a bare computed value is genuinely what the question asks for.
 *
 * Every rule here was derived from a real cached question that would otherwise
 * have been corrupted — see DEF-026. Returning a reason (rather than a boolean)
 * keeps the tests and any future audit output self-explanatory.
 *
 * The governing principle, learned the hard way across DEF-008/020/023/024/025:
 * a builder must DECLINE rather than guess. Declining leaves the model's
 * answer, which for these question forms is usually right; guessing replaces
 * correct prose or a correct sub-step value with an unrelated total.
 */
export function reasonToDeclineNumericAnswer(
  question: string,
  builderId = "",
): string | null {
  const t = normalizeMathText(question);
  // Builders that cannot represent a fraction operand. decimal_column belongs
  // here too: it reads "0.3 + 2/5" as 0.3 + 2 and answers 2.3 (correct 0.7),
  // and unlike the integer builders it DOES populate a top-level answer, so
  // that wrong value would overwrite a correct stored one (DEF-030).
  const isNonFractionBuilder =
    /^(?:column_addition|column_subtraction|column_multiplication|long_division|decimal_column)$/.test(
      builderId,
    );
  const isIntegerArithmeticBuilder =
    /^(?:column_addition|column_subtraction|column_multiplication|long_division)$/.test(
      builderId,
    );

  // "In 268 + 157, what digit is carried?" / "When calculating 326 x 54, why..."
  // The expression is CONTEXT; the question is about a step inside it.
  if (/^\s*(?:in|for|when|from)\b[^,?]{0,60},/i.test(t)) {
    return "sub-step question: the expression is context, not the task";
  }
  // Asks about a digit, a place value, or a named part of the method.
  if (
    /\bwhat\s+(?:digit|number|does|do\s+you\s+write)\b|\brepresent\b|\bstand\s+for\b|\bmean\b|\bcarried\b|\bpartial\s+product\b|\bexchang\w*\b/i.test(
      t,
    )
  ) {
    return "asks about a digit/place value/step, not the result";
  }
  // Wants reasoning in prose. A bare number cannot be an explanation.
  if (/\b(?:why|explain|justify|describe|how\s+do\s+you\s+know|reason)\b/i.test(t)) {
    return "reasoning question: the answer is prose";
  }
  // "Use 46 + 23 = 69 to work out 460 + 230" — the stated fact is a GIVEN, and a
  // builder reading left-to-right answers the given instead of the target.
  if (/\buse\b[^.?]*\bto\s+(?:work\s+out|find|calculate|solve)\b/i.test(t)) {
    return "derived-fact question: the stated calculation is a given, not the task";
  }
  // Fill-in-the-blank: the answer is the completed statement, not one value.
  if (/complete\s*:|\\+square|\\+Box|□|\?\s*=/i.test(t)) {
    return "fill-in-the-blank: the answer is the completed statement";
  }
  // Verify/check questions want the checking calculation or a yes/no with a why.
  if (
    /\bis\b[^?]*\bcorrect\b|\btrue\?|\bcheck\b[^?]*\b(?:using|by)\b|\bwhich\s+calculation\b|\bsensible\b|\binverse\s+operation\b/i.test(
      t,
    )
  ) {
    return "verification question: the answer is a check, not the total";
  }
  // Estimation asks for a ROUNDED value; a builder returns the exact one.
  if (/\bestimat\w*\b|\bround\w*\s+to\s+the\s+nearest\b|\bapproximat\w*\b/i.test(t)) {
    return "estimation question: an exact total is the wrong answer";
  }
  // Function machines / sequences ask for a rule or several outputs.
  if (/\bthe\s+rule\s+is\b|\bfunction\s+machine\b|\boutput\s+values?\b|\bnth\s+term\b/i.test(t)) {
    return "rule/sequence question: the answer is not a single total";
  }
  // Multi-part questions have more than one required answer.
  if (/\band\s+what\s+is\b/i.test(t) || (t.match(/\?/g) ?? []).length > 1) {
    return "multi-part question: more than one answer is required";
  }
  // Answered by a choice, a yes or no, or a name, not a computed value:
  // "Which is smaller: -4 or -1?" was answered "greater -1", "An angle shown as
  // 73°: classify it" was answered "107°", and "Which operation is done first
  // in 7 + 24 ÷ 6 × 5?" was answered "27".
  // The question itself is the last sentence, after any setting-up clause:
  // "A table shows 10 pupils chose oranges. On a bar chart …, which scale line …?"
  const asked = (t.split(/(?<=[.!])\s+/).pop() ?? t).split(",").pop() ?? t;
  const choiceWord = /^\s*(?:which|is|are|does|do|can|could|will|would|should|has|have)\b/i;
  if (
    ((choiceWord.test(t) || choiceWord.test(asked)) && !/^\s*which\s+quadrant\b/i.test(asked) && !/^\s*which\s+quadrant\b/i.test(t)) ||
    /\bclassif\w*|\bwhat\s+(?:type|kind)\s+of\b|\bhow\s+should\b|\bfirst\s+(?:calculation|step|operation)\b|\bwhich\s+operation\b/i.test(t)
  ) {
    return "choice, yes/no or classification question: the answer is not a computed value";
  }
  const cannot = builderCannotAnswer(t, builderId);
  if (cannot) return cannot;
  // No numbers to work with: a builder answering it has made its own up. That
  // includes the L-shape builder, which draws its own standard 10 by 8 shape.
  // Here a saved item is only checked, and it keeps its own picture, so the
  // builder's 36 cm replaced a right 34 cm for a 10 by 7 L-shape, under working
  // that still added up to 34.
  if (!/\d/.test(t)) return "the question gives no numbers";
  // Asks for two things at once ("as a decimal and a percentage").
  if (/\bas\s+an?\s+\w+\s+and\s+(?:as\s+)?an?\s+\w+/i.test(t)) {
    return "asks for two forms of the answer; a builder gives one";
  }
  // Counting cubes in layers or stacks: the volume builder read one layer only
  // ("2 layers with 4 cubes in each layer" was answered 4).
  if (builderId === "cuboid_volume" && /\blayers?\b|\bon\s+the\s+bottom\b|\bdirectly\s+above\b|\bstack\w*\b/i.test(t)) {
    return "counts cubes in layers, which the volume builder does not read";
  }
  // Reading a protractor: the angle builder answered with the angle beside it.
  // Drawing an angle is not finding a missing one: "Draw an angle of 60°" was answered 120°.
  if (builderId === "angle_diagram" && /\b(?:arm|reads?|reaches|protractor|measure\w*|shown\s+as|draw\w*|degree mark|dot)\b/i.test(t)) {
    return "a protractor reading, not an angle fact";
  }
  // The integer column/division builders cannot do decimals or fractions, and
  // silently return a wrong integer for them (e.g. "8.4 ÷ 4" -> 1, not 2.1).
  if (isIntegerArithmeticBuilder && /\d\.\d/.test(t)) {
    return "decimal question routed to an integer-only builder";
  }
  // Fraction notation must be checked in BOTH forms: normalizeMathText rewrites
  // "\frac{8}{12}" to "8/12", so testing only for the LaTeX macro silently
  // missed every normalised fraction and let long_division answer "What is
  // \frac{8}{12} simplified?" with "0 r 8".
  const hasFractionNotation =
    /\\+frac/i.test(question) ||
    /\d\s*\/\s*\d/.test(t) ||
    /[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/.test(t);
  if (isNonFractionBuilder && (hasFractionNotation || /%|\bpercent/i.test(t))) {
    return "fraction/percentage question routed to a builder that cannot represent fractions";
  }
  return null;
}

export function deterministicMathsAnswer(
  question: string,
): { answer: string; builderId: string } | null {
  const built = buildMethodForQuestion(question);
  if (!built) return null;

  // Column/division builders put their result on the block, not on the result
  // object. Without this fallback, deterministicMathsAnswer() returned null for
  // ALL column arithmetic — so hardenKS2MathsPracticeAnswers() silently
  // verified nothing there, which is why DEF-008's wrong practice answers
  // (e.g. "47,586 + 28,749 = 614") survived long after its parser was fixed and
  // its worked examples had self-healed (DEF-026).
  const blockAnswer =
    built.block?.type === "column_method" ? String(built.block.answer ?? "") : "";
  const answer = built.answer || blockAnswer;
  if (!answer) return null;

  // Only trust a computed value when the question actually asks for one.
  if (reasonToDeclineNumericAnswer(question, built.builderId)) return null;
  if (!answersTheOrderAsked(question, answer)) return null;
  // "Find all …" wants every value: one value is an incomplete answer
  // ("all shared multiples of 4 and 9 less than 80" was answered 36, not 36, 72).
  if (/\b(?:all|every|possible)\b/i.test(normalizeMathText(question)) && (answer.match(/-?\d+(?:\.\d+)?/g) ?? []).length < 2) return null;

  return { answer, builderId: built.builderId };
}

/**
 * True when an answer already states the computed value, in its own words:
 * "$5 \times 3 \times 4 = 60\text{ cm}^3$" says 60, and "Point B is 2 right
 * and 5 up" says (2, 5). Replacing those with the bare value threw away the
 * units and the working.
 */
export function answerAlreadySays(supplied: string, computed: string): boolean {
  const plain = (text: string) =>
    normalizeMathText(text || "")
      .replace(/(\d),(?=\d{3}\b)/g, "$1")
      // Units' powers are not values: "60 cm^3" states 60, not 3.
      .replace(/\^\s*\{?\s*[23]\s*\}?|[²³]/g, "")
      .replace(/\s+/g, "");
  const said = plain(supplied);
  const value = plain(computed);
  if (!said || !value) return false;
  // A coordinate is its pair in order: "(4,2)" does not say (2,4).
  if (/^\(-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?\)$/.test(value)) return said.includes(value);
  // A list (an order, or several values) is its parts in that order.
  const parts = value.split(/[,;]/).map((part) => part.replace(/[()]/g, "")).filter(Boolean);
  if (parts.length > 1) {
    let from = 0;
    for (const part of parts) {
      const at = said.indexOf(part, from);
      if (at < 0) return false;
      from = at + part.length;
    }
    return true;
  }
  // A fraction must be written as that fraction.
  if (/\d\/\d/.test(value)) return said.includes(value);
  // One value: it must be what the answer ends on, or what it says something equals.
  const wanted = value.match(/-?\d+(?:\.\d+)?/g) ?? [];
  if (wanted.length !== 1) return false;
  const numbers = said.match(/-?\d+(?:\.\d+)?/g) ?? [];
  const last = numbers[numbers.length - 1];
  const equalled = [...said.matchAll(/=(-?\d+(?:\.\d+)?)/g)].map((m) => m[1]);
  return [last, ...equalled].some((n) => n !== undefined && Number(n) === Number(wanted[0]));
}

function hardenItem<T extends PracticeItemLike>(item: T | undefined): T | undefined {
  if (!item?.question) return item;
  const solved = deterministicMathsAnswer(String(item.question));
  const answer = solved && !answerAlreadySays(String(item.answer ?? ""), solved.answer) ? solved.answer : String(item.answer ?? "");
  // "Is it acute, right or obtuse?" answered "110°" gets its class.
  const classed = withAngleClass(String(item.question), answer);
  return classed === String(item.answer ?? "") ? item : ({ ...item, answer: classed } as T);
}

/** Repair every answer-bearing pupil task, not only the main worked example. */
export function hardenKS2MathsPracticeAnswers<T extends MathsPracticeLessonLike>(
  lesson: T,
): T {
  return {
    ...lesson,
    guidedPractice: Array.isArray(lesson.guidedPractice)
      ? lesson.guidedPractice.map((item) => hardenItem(item)!)
      : lesson.guidedPractice,
    independentPractice: Array.isArray(lesson.independentPractice)
      ? lesson.independentPractice.map((item) => hardenItem(item)!)
      : lesson.independentPractice,
    quickCheck: hardenItem(lesson.quickCheck),
    tryThis: hardenItem(lesson.tryThis),
  } as T;
}

/** Find any deterministically solvable practice answer that disagrees. */
export function auditKS2MathsPracticeAnswers(
  lesson: MathsPracticeLessonLike,
): MathsAnswerIssue[] {
  const issues: MathsAnswerIssue[] = [];
  const check = (location: string, item: PracticeItemLike | undefined) => {
    if (!item?.question || !item.answer) return;
    const solved = deterministicMathsAnswer(String(item.question));
    if (!solved || mathsAnswersEquivalent(String(item.answer), solved.answer)) return;
    issues.push({
      location,
      question: String(item.question),
      supplied: String(item.answer),
      expected: solved.answer,
      builderId: solved.builderId,
    });
  };

  (lesson.guidedPractice || []).forEach((item, index) =>
    check(`guidedPractice[${index}]`, item),
  );
  (lesson.independentPractice || []).forEach((item, index) =>
    check(`independentPractice[${index}]`, item),
  );
  check("quickCheck", lesson.quickCheck);
  check("tryThis", lesson.tryThis);
  return issues;
}

/**
 * An angle answer to a question that asks to classify it, with its class:
 * "Measure and classify angle CBA" answered "120°" becomes "120°, obtuse". The
 * writer kept leaving the class out, and the answer check rightly refused
 * every such lesson, so "Measure and classify angles" was never saved. The
 * class follows from the size, so it is added here rather than asked for.
 */
export function withAngleClass(question: string, answer: string): string {
  if (!/\bclassif\w*|\bacute\b[^?]*\bobtuse\b|\bwhat (?:type|kind) of angle\b/i.test(question)) return answer;
  if (/\b(?:acute|obtuse|reflex|right|straight)\b/i.test(answer)) return answer;
  const m = normalizeMathText(answer).match(/^\s*\$?\s*(\d+(?:\.\d+)?)\s*(?:°|\^\s*\{?\\circ\}?|degrees?)\s*\$?\s*$/i);
  if (!m) return answer;
  const degrees = Number(m[1]);
  const kind = degrees < 90 ? "acute" : degrees === 90 ? "a right angle" : degrees < 180 ? "obtuse" : degrees === 180 ? "a straight line" : "reflex";
  return `${degrees}°, ${kind}`;
}

/**
 * For a question that asks for numbers in order, whether a built-in method's
 * answer is that: a list, in the direction asked. A number-line method served
 * "difference 5; greater 3" for "Put −2, 3, −5, 0 in order from smallest to
 * greatest", and an ordering method served "greatest to smallest" smallest
 * first, each over a stored answer that was right. Any other question passes.
 */
export function answersTheOrderAsked(question: string, answer: string): boolean {
  const q = normalizeMathText(question).toLowerCase();
  if (!/\bin order\b|\border\b/.test(q)) return true;
  const values = (normalizeMathText(answer).replace(/(\d),(?=\d{3}\b)/g, "$1").match(/-?\d+(?:\.\d+)?(?:\/\d+)?/g) ?? []).map((v) => {
    const [n, d] = v.split("/");
    return d ? Number(n) / Number(d) : Number(n);
  });
  if (values.length < 2 || /\b(?:difference|greater|smaller)\b/i.test(answer)) return false;
  const descending = /(?:greatest|largest|biggest|highest)\s+to\s+(?:smallest|least|lowest)|descending/.test(q);
  for (let i = 1; i < values.length; i++) {
    if (descending ? values[i] > values[i - 1] : values[i] < values[i - 1]) return false;
  }
  return true;
}

/**
 * A question a built-in method cannot answer, whatever numbers it holds, as
 * the reason, or null. Used when a method's answer would replace a stored one
 * and when it would rewrite a whole worked example (lib/methods/apply-builder.ts).
 */
export function builderCannotAnswer(question: string, builderId = ""): string | null {
  const t = normalizeMathText(question);
  // Drawing an angle is not finding a missing one: "Draw an angle of 60°" was answered 120°.
  if (builderId === "angle_diagram" && /\b(?:draw\w*|degree mark|dot)\b/i.test(t)) return "drawing an angle";
  // Lines of symmetry are counted on a shape; no arithmetic builder reads them
  // (a coordinates builder answered with the square's corners).
  if (/\blines? of symmetry\b/i.test(t) && !/symmetry/.test(builderId)) return "lines of symmetry";
  // Vertically opposite angles are equal; the angle builder found the angle beside it (68° → 112°).
  if (builderId === "angle_diagram" && /\bvertically opposite\b/i.test(t)) return "a vertically opposite angle";
  // Roman numerals only for a question about them ("What number is marked by the star?" was answered 1000).
  if (builderId === "roman_numerals" && !/\broman\b/i.test(t) && !/\b[MDCLXVI]{2,}\b/.test(t)) return "not a Roman numeral question";
  // "Which cuboid has the greater volume?" wants a choice; a builder answered with one volume, 12.
  if (/^\W*which\b[^?]*\b(?:greater|greatest|larger|largest|bigger|biggest|more|most|smaller|smallest|less|least|fewer|fewest|heavier|lighter|longer|shorter)\b/i.test(t.trim()) && !/compare|order|number_line|signed/.test(builderId)) return "asks which, not how much";
  // A check or a comparison wants a judgement: "Use rounding to check 347 + 286 = 633"
  // was answered 633, "Compare their volumes" 12.
  if (/\b(?:check|sensible|reasonable|compare)\b/i.test(t) && !/compare|order|number_line|signed|estimat|round/.test(builderId)) return "asks for a judgement";
  // A yes/no question ("Is 29 a prime number?") wants yes or no and a reason,
  // and a builder answers with a number: "29" replaced "Yes. Its only factors are 1 and 29".
  if (/^\W*(?:is|are|does|do|can|could|will|would|has|have|was|were)\b[^?]*\?\s*$/i.test(t.trim())) return "a yes or no question";
  return null;
}

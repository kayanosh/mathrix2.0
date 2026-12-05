/**
 * Whether a pupil's typed answer matches a sheet's answer. Generous about
 * form, strict about value: "4", "x = 4" and "x=4" all match "$x = 4$"; "£92"
 * matches "£92.00"; "1/2" matches "0.5". When it cannot be sure, it says no,
 * and the pupil can still open the working and mark themselves.
 */
import { mathsAnswersEquivalent } from "./ks2-maths-accuracy";

// Units after a number (spaces are already gone: "13cm"), and degree signs anywhere.
// A one-letter unit (m, g, l, s, h) only at the very end, so "3m + 2" keeps its m.
const UNITS =
  /(?<=[\d)])(?:km\/h|m\/s|g\/cm\^?3|cm\^?[23]|m\^?[23]|cm|mm|km|kg|ml|mph|litres?|metres?|seconds?|minutes?|mins?|hours?|hrs?|degrees?|units?|pupils?|people)(?![a-z])|(?<=[\d)])[mglsh]$|°|\^\\?circ|\^°/gi;

/** "1 5/12" or "1\frac{5}{12}" as "17/12": once spaces go, a mixed number would read as 15/12. */
function improper(_: string, sign: string, whole: string, num: string, den: string): string {
  return `${sign}${Number(whole) * Number(den) + Number(num)}/${den}`;
}

/** An answer as plain text: no $...$, no \text{}, \frac{a}{b} as a/b, no spaces. */
export function plainAnswer(text: string): string {
  return String(text ?? "")
    .replace(/\$/g, "")
    .replace(/(-?)(\d+)\s*\\[dt]?frac\{(\d+)\}\{(\d+)\}/g, improper)
    .replace(/(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)/g, improper)
    .replace(/\\(?:text|mathrm|textbf)\{([^{}]*)\}/g, "$1")
    .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)")
    .replace(/\\sqrt\{([^{}]*)\}/g, "√($1)")
    .replace(/\\sqrt|sqrt|root/gi, "√")
    .replace(/\\times|×|\\cdot|·/g, "*")
    .replace(/\\div|÷/g, "/")
    .replace(/\\leq?|≤/g, "<=")
    .replace(/\\geq?|≥/g, ">=")
    .replace(/\\pi/g, "π")
    .replace(/\\left|\\right|\\,|\;|\\!|\\quad/g, "")
    .replace(/\^\{([^{}]*)\}/g, "^$1")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

/** "(1)/(2)" as "1/2", for a fraction of plain numbers; "√(3)" as "√3". */
const simpleFractions = (s: string) =>
  s.replace(/\((-?\d+(?:\.\d+)?)\)\/\((\d+(?:\.\d+)?)\)/g, "$1/$2").replace(/√\((\d+)\)/g, "√$1");

/** What follows the last "=", for answers like "x = 4". */
function afterEquals(s: string): string {
  const i = s.lastIndexOf("=");
  return i >= 0 && !/[<>]$/.test(s.slice(0, i)) ? s.slice(i + 1) : s;
}

function numbersIn(s: string): string[] {
  return (s.match(/-?\d+(?:\.\d+)?/g) ?? []).map((n) => String(Number(n)));
}

export function answerMatches(supplied: string, expected: string): boolean {
  const said = simpleFractions(plainAnswer(supplied));
  const want = simpleFractions(plainAnswer(expected));
  if (!said || !want) return false;
  if (said === want) return true;

  const noUnits = (s: string) => s.replace(UNITS, "");
  const a = noUnits(said);
  const b = noUnits(want);
  if (a === b) return true;
  if (afterEquals(a) === afterEquals(b) && afterEquals(b)) return true;

  // Two or more answers ("x = 6 or x = -1", "(2, -5)"): the same numbers, in any order.
  if (/or|,|and/.test(b) && numbersIn(b).length > 1) {
    const need = numbersIn(b).sort();
    const got = numbersIn(a).sort();
    return need.length === got.length && need.every((n, i) => n === got[i]);
  }

  // A word answer ("positive" for "Positive correlation").
  if (!/\d/.test(a) && !/\d/.test(b) && a.length >= 4 && b.includes(a)) return true;

  // One value: compare it exactly (fractions, decimals, money).
  const left = afterEquals(a);
  const right = afterEquals(b);
  if (/^[-+]?[\d./£%]+$/.test(right) && /^[-+]?[\d./£%]+$/.test(left)) {
    try {
      return mathsAnswersEquivalent(left, right);
    } catch {
      return false;
    }
  }
  return false;
}

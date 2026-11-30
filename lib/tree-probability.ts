/**
 * The probability at the end of a path through a tree diagram, worked out
 * exactly from the fractions written on its branches.
 *
 * The diagram used to multiply the rounded decimals that travel with each
 * branch (0.4615 for 6/13) and then look for the smallest fraction close to
 * the product. For 6/13 × 6/13 that is 13/61. The answer is 36/169, and the
 * pupil was shown 13/61 at the end of the branch.
 */

/** A probability written as a fraction or a decimal, as [top, bottom]. Null if it is neither. */
export function exactProbability(written: string): [number, number] | null {
  const text = (written || "")
    .replace(/\$/g, "")
    .replace(/\\[dt]?frac\s*\{\s*(\d+)\s*\}\s*\{\s*(\d+)\s*\}/, "$1/$2")
    .replace(/\s+/g, "");

  const fraction = text.match(/^(\d+)\/(\d+)$/);
  if (fraction) {
    const top = Number(fraction[1]);
    const bottom = Number(fraction[2]);
    return bottom > 0 && top <= bottom ? [top, bottom] : null;
  }

  const decimal = text.match(/^(?:0|1)?\.(\d{1,6})$|^([01])$/);
  if (decimal) {
    if (decimal[2]) return [Number(decimal[2]), 1];
    const digits = decimal[1];
    const whole = text.startsWith("1") ? 1 : 0;
    const bottom = 10 ** digits.length;
    const top = whole * bottom + Number(digits);
    return top <= bottom ? [top, bottom] : null;
  }
  return null;
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

/**
 * The product of the probabilities along a path, as the fraction a pupil would
 * write, in its lowest terms. Null when any branch is not an exact fraction or
 * decimal (an algebraic one, say), so the caller can fall back.
 */
export function pathProbability(branches: string[]): string | null {
  if (branches.length === 0) return null;
  let top = 1;
  let bottom = 1;
  for (const branch of branches) {
    const exact = exactProbability(branch);
    if (!exact) return null;
    top *= exact[0];
    bottom *= exact[1];
    if (!Number.isSafeInteger(top) || !Number.isSafeInteger(bottom)) return null;
  }
  if (top === 0) return "0";
  const shared = gcd(top, bottom);
  top /= shared;
  bottom /= shared;
  return bottom === 1 ? String(top) : `${top}/${bottom}`;
}

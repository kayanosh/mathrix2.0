/**
 * The statistics the A-level machine checks recompute answers with
 * (lib/alevel/question.ts): binomial and normal probabilities, the inverse
 * normal, and summary statistics. Accurate well beyond the 4 significant
 * figures A-level answers are given to.
 */

/** nCr, exactly for the sizes A-level uses. */
export function choose(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  const k = Math.min(r, n - r);
  let out = 1;
  for (let i = 1; i <= k; i++) out = (out * (n - k + i)) / i;
  return out < 1e15 ? Math.round(out) : out;
}

export function binomialPmf(n: number, p: number, k: number): number {
  if (k < 0 || k > n || !Number.isInteger(k)) return 0;
  return choose(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
}

/** P(from ≤ X ≤ to) for X ~ B(n, p). */
export function binomialBetween(n: number, p: number, from: number, to: number): number {
  let sum = 0;
  for (let k = Math.max(0, Math.ceil(from)); k <= Math.min(n, Math.floor(to)); k++) sum += binomialPmf(n, p, k);
  return sum;
}

/** erfc(x), Numerical Recipes' Chebyshev fit: fractional error below 1.2e-7. */
function erfc(x: number): number {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const r =
    t *
    Math.exp(
      -z * z -
        1.26551223 +
        t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))),
    );
  return x >= 0 ? r : 2 - r;
}

/** Φ(z): P(Z < z) for the standard normal. */
export function phi(z: number): number {
  if (z === Infinity) return 1;
  if (z === -Infinity) return 0;
  return 0.5 * erfc(-z / Math.SQRT2);
}

/** P(from < X < to) for X ~ N(μ, σ²). */
export function normalBetween(mu: number, sigma: number, from = -Infinity, to = Infinity): number {
  return phi((to - mu) / sigma) - phi((from - mu) / sigma);
}

/** The x with P(X < x) = p, for X ~ N(μ, σ²). */
export function inverseNormal(mu: number, sigma: number, p: number): number {
  let lo = -40;
  let hi = 40;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (phi(mid) < p) lo = mid;
    else hi = mid;
  }
  return mu + sigma * ((lo + hi) / 2);
}

/** Expand a frequency table into its values. */
function values(data: number[], freq?: number[]): number[] {
  if (!freq) return data;
  return data.flatMap((x, i) => Array.from({ length: freq[i] ?? 0 }, () => x));
}

export function mean(data: number[], freq?: number[]): number {
  const v = values(data, freq);
  return v.reduce((a, b) => a + b, 0) / v.length;
}

/**
 * Variance: σ² = Σx²/n − x̄² by default, as A-level boards define it; `sample`
 * gives s² with n − 1.
 */
export function variance(data: number[], freq?: number[], sample = false): number {
  const v = values(data, freq);
  const m = mean(v);
  const ss = v.reduce((a, x) => a + (x - m) ** 2, 0);
  return ss / (sample ? v.length - 1 : v.length);
}

/** The product moment correlation coefficient. */
export function pmcc(x: number[], y: number[]): number {
  const mx = mean(x);
  const my = mean(y);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < x.length; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
    syy += (y[i] - my) ** 2;
  }
  return sxy / Math.sqrt(sxx * syy);
}

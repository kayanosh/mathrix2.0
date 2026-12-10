/**
 * What a step did to both sides of an equation ("-4", "\div 2"), or null when
 * there is nothing to show. The writer fills it in for every step, so a step
 * that only tidies an expression ("x^2 - 8x + 16 - 13") came back with "0",
 * and the board printed "Done to both sides: 0" under each one.
 */
export function bothSidesOperation(step: { balanceNotation?: string; latexBefore?: string; latexAfter?: string }): string | null {
  const op = (step.balanceNotation ?? "").trim();
  if (!op) return null;
  // Nothing done: 0, +0, ×1, ÷1, "none", "n/a".
  const bare = op.replace(/\\(?:times|div|cdot)|[\s{}×÷*/·]/g, "");
  const multiplies = /\\times|\\div|\\cdot|[×÷*/·]/.test(op);
  if (/^[+-]?0$/.test(bare) || (multiplies && /^[+-]?1$/.test(bare)) || /^(?:none|n\/?a|-)$/i.test(bare)) return null;
  // Both sides only exist in an equation or inequality.
  const sides = `${step.latexBefore ?? ""} ${step.latexAfter ?? ""}`;
  if (!/=|<|>|\\le|\\ge|≤|≥/.test(sides)) return null;
  return op;
}

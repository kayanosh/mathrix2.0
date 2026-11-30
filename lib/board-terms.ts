/**
 * Mark the individual terms of a rendered equation so the pen can point at them.
 *
 * KaTeX output is a forest of spans with no notion of "the 7" or "the x". The
 * only parts of a line the pen could find were terms a step had wrapped in an
 * id for one of its arrows; for everything else it pointed at the line as a
 * whole. This tags each number and each single-letter unknown with what it
 * says, which is what lets the pen land on "25" when the teacher says "25".
 *
 * Browser-only, and safe to run repeatedly on the same element.
 */
import { isPointableTerm, normaliseTermLabel, type TermDetail } from "@/lib/spoken-terms";

export const TERM_ATTRIBUTE = "data-teacher-term";

export function tagMathTerms(root: HTMLElement | null): void {
  if (!root) return;

  root.querySelectorAll<HTMLElement>(".katex-html").forEach((html) => {
    // A term a step wrapped in an id ("− 7") is one thing to point at, sign and
    // all — so claim those first and leave their insides alone.
    html.querySelectorAll<HTMLElement>("[id]").forEach((wrapper) => {
      const label = normaliseTermLabel(wrapper.textContent || "");
      if (isPointableTerm(label)) wrapper.setAttribute(TERM_ATTRIBUTE, label);
    });

    html.querySelectorAll<HTMLElement>("*").forEach((node) => {
      if (node.childElementCount > 0 || node.closest("svg")) return;
      // A power or a subscript is part of the term it is written on. Tagged on
      // its own, the 2 of 6² was the first "2" on the line, so "divide by 2"
      // or "6 and 8" could send the pen to a small raised 2.
      if (node.closest(".msupsub")) return;
      const owner = node.closest(`[${TERM_ATTRIBUTE}]`);
      if (owner && owner !== node) return;
      const label = normaliseTermLabel(node.textContent || "");
      if (isPointableTerm(label)) node.setAttribute(TERM_ATTRIBUTE, label);
    });
  });
}

/** The part of a fraction that is written under the bar, or null if `frac` is not one. */
function bottomOf(frac: Element): Element | null {
  // KaTeX stacks a fraction from the bottom up: the first row of its first
  // vlist is the denominator, the last is the numerator.
  return frac.querySelector(".vlist")?.firstElementChild ?? null;
}

/** Whether a term is the bottom of the fraction it is written in ("the x under the 3"). */
export function isUnderFractionBar(el: Element): boolean {
  const frac = el.closest(".mfrac");
  return !!frac && !!bottomOf(frac)?.contains(el);
}

/**
 * The tagged terms inside `root` that are actually on screen, in the order
 * they are read.
 *
 * That is not the order they come in the page. A fraction is built bottom
 * first, so 3/x arrived as "x, 3" and (10 ± √40)/10 as "x, 10, 10, 40". The
 * pen matches what is said against this order, and "3 over x" then matched a 3
 * and whichever x came after it: the x of 5x, further along the line. Each
 * fraction's terms are put top first, as they are read.
 */
export function visibleTerms(root: HTMLElement | null): HTMLElement[] {
  if (!root) return [];
  let terms = Array.from(root.querySelectorAll<HTMLElement>(`[${TERM_ATTRIBUTE}]`)).filter((el) => {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
  root.querySelectorAll(".mfrac").forEach((frac) => {
    const bottom = bottomOf(frac);
    if (!bottom) return;
    const inside = terms.filter((el) => frac.contains(el));
    if (inside.length < 2) return;
    const reordered = [...inside.filter((el) => !bottom.contains(el)), ...inside.filter((el) => bottom.contains(el))];
    const at = terms.indexOf(inside[0]);
    terms = [...terms.slice(0, at), ...reordered, ...terms.slice(at + inside.length)];
  });
  return terms;
}

/** The row a piece of maths is written on: a fraction's top or bottom, or the line itself. */
function rowOf(el: Element): Element | null {
  return el.closest(".vlist > span") ?? el.closest(".katex-html");
}

/**
 * What the page shows about a term: the sign in front of it, whether a letter
 * is written straight after it, and whether it is under a fraction bar.
 *
 * This is what lets "minus 3" land on the 3 of "− 3" and not on the 3 of 3x.
 */
export function termDetail(el: HTMLElement, line: number): TermDetail {
  const detail: TermDetail = { line, under: isUnderFractionBar(el) };
  const html = el.closest(".katex-html");
  const row = rowOf(el);
  if (!html || !row) return detail;

  // A term a step wrapped whole ("+ 3") carries its own sign.
  const own = (el.textContent || "").trim();
  if (/^[+]/.test(own)) detail.sign = "+";
  else if (/^[-−–]/.test(own)) detail.sign = "-";

  const leaves = Array.from(html.querySelectorAll<HTMLElement>("*")).filter(
    (node) => node.childElementCount === 0 && (node.textContent || "").trim() !== "" && !node.closest("svg"),
  );
  const mine = leaves.filter((leaf) => el === leaf || el.contains(leaf));
  if (mine.length === 0) return detail;
  const first = leaves.indexOf(mine[0]);
  const last = leaves.indexOf(mine[mine.length - 1]);

  const before = leaves[first - 1];
  if (!detail.sign && before && rowOf(before) === row) {
    const text = (before.textContent || "").trim();
    if (text === "+") detail.sign = "+";
    else if (/^[-−–]$/.test(text)) detail.sign = "-";
  }
  const after = leaves[last + 1];
  if (after && rowOf(after) === row && !after.closest(".msupsub")) {
    detail.coefficient = /^[a-zA-Z]$/.test((after.textContent || "").trim()) && /\d$/.test(own);
  }
  return detail;
}

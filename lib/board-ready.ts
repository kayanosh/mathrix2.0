/**
 * The last tidy-up before an answer is drawn on the board.
 *
 * Everything here fixes something a pupil could see was wrong on the board
 * while the answer itself was right. Each fix is mechanical: it rearranges
 * what the answer already says and never changes a number. It is applied on
 * the server before an answer is sent, and again by the board itself, so that
 * an answer saved before a fix existed is drawn correctly too. Applying it
 * twice changes nothing.
 */
import type {
  EquationStep,
  ProbabilityTreeBlock,
  TableBlock,
  VisualBlock,
  WhiteboardResponse,
} from "@/types/whiteboard";

/** A line of working with the pen-mark wrappers and spacing taken off, for comparing. */
function bare(latex: string | undefined): string {
  let s = String(latex ?? "");
  for (let i = 0; i < 3; i++) {
    s = s.replace(/\\(?:htmlId|textcolor|htmlClass)\{[^{}]*\}\{((?:[^{}]|\{[^{}]*\})*)\}/g, "$1");
  }
  return s.replace(/\\[,;:! ]|\\(?:left|right|displaystyle)(?![a-zA-Z])/g, "").replace(/\s+/g, "");
}

const isJustANumber = (latex: string) => /^[-−+]?[£$]?\d[\d.,]*%?$/.test(bare(latex));

/**
 * The first line of working keeps its result.
 *
 * A block of working opens with the line as given, and each step after that
 * shows what the line becomes. That is how the board draws it: step 1 shows
 * where we start, every later step shows its result. But the model often does
 * real work in step 1 ("x² + 6x + 2" becomes "(x + 3)² − 9 + 2"), and the board
 * then showed only where step 1 started. Its result was never written:
 *
 *   Write x² + 6x + 2 in the form (x + a)² + b
 *     board:  x² + 6x + 2
 *     board:  (x + 3)² − 7              where did the −7 come from?
 *
 * The line "(x + 3)² − 9 + 2" was said aloud and never seen. In one run of 64
 * questions this dropped a line of working from 19 of them, among them the
 * factorised fraction before cancelling, the multiplier 1.05, the scale factor
 * 2.5 and the total of the angles in a hexagon.
 *
 * So when step 1 changes its line, the starting line is given a step of its
 * own, and step 1 then shows its result like every other step.
 */
function withStartingLine(steps: EquationStep[]): EquationStep[] {
  const first = steps[0];
  if (!first) return steps;
  const before = bare(first.latexBefore);
  const after = bare(first.latexAfter);
  if (!before || !after || before === after) return steps;
  // "36" then "36 = 2 × 2 × 3 × 3": the result already shows the start.
  if (isJustANumber(first.latexBefore) || after.includes(before)) {
    return [{ ...first, latexBefore: first.latexAfter }, ...steps.slice(1)];
  }

  const start: EquationStep = {
    stepNumber: 1,
    operationLabel: "Start here",
    explanation: "This is what we start with.",
    latexBefore: first.latexBefore,
    latexAfter: first.latexBefore,
    arrowDirection: "down",
  };
  return [start, ...steps].map((step, i) => ({ ...step, stepNumber: i + 1 }));
}

/**
 * A tree too big to read becomes a table of outcomes.
 *
 * Two dice were drawn as a tree with 36 ends, each a few pixels tall. Nobody
 * draws that tree; a teacher draws a grid, one die across and one die down.
 * When both stages of a tree have four or more branches, and every first
 * branch leads to the same second set, the tree is redrawn as that grid.
 * If the events are numbers the cells hold their totals, and the total the
 * question asks about is highlighted.
 */
function asOutcomeGrid(tree: ProbabilityTreeBlock, askedTotal: number | null): TableBlock | null {
  const first = tree.branches ?? [];
  if (first.length < 4) return null;
  const second = first[0]?.children ?? [];
  if (second.length < 4) return null;
  const sameSecondSet = first.every(
    (branch) =>
      (branch.children ?? []).length === second.length &&
      (branch.children ?? []).every((child, i) => child.event === second[i].event),
  );
  if (!sameSecondSet) return null;
  // A third stage cannot be shown on a grid.
  if (first.some((branch) => (branch.children ?? []).some((child) => (child.children ?? []).length > 0))) return null;

  const number = (text: string) => (/^-?\d+(?:\.\d+)?$/.test(text.trim()) ? Number(text) : null);
  const allNumbers = [...first, ...second].every((b) => number(b.event) !== null);

  const rows = first.map((a) => [
    a.event,
    ...second.map((b) => (allNumbers ? String(number(a.event)! + number(b.event)!) : `${a.event}, ${b.event}`)),
  ]);
  const highlightCells: [number, number][] = [];
  if (allNumbers && askedTotal !== null) {
    rows.forEach((row, r) =>
      row.forEach((cell, c) => {
        if (c > 0 && Number(cell) === askedTotal) highlightCells.push([r, c]);
      }),
    );
  }
  return {
    type: "table",
    headers: [allNumbers ? "+" : "", ...second.map((b) => b.event)],
    rows,
    // Read out as "Here's the sample space grid: …", so it has to work as the
    // end of that sentence.
    caption: allNumbers
      ? `Sample space grid: the first number is down the side, the second is along the top, and each total is inside. There are ${first.length * second.length} outcomes`
      : `Sample space grid: the first is down the side and the second is along the top. There are ${first.length * second.length} outcomes`,
    ...(highlightCells.length > 0 ? { highlightCells } : {}),
  };
}

/** "the total is 7", "a sum of 7", "a score of 9": the total a question asks about. */
function askedTotalIn(text: string): number | null {
  const found = text.match(/\b(?:total|sum|score)\b[^.\d]{0,24}?(\d{1,3})\b/i);
  return found ? Number(found[1]) : null;
}

/**
 * The warning about the common mistake, without its headings.
 *
 * The plan sets it out as "What goes wrong: … What to do: …" for the model,
 * which is told to write two plain sentences. Sometimes it copies the headings,
 * and the pupil was read "What goes wrong: Writing the upper bound… What to
 * do: The upper bound is 3.55."
 */
export function withoutMistakeHeadings(hint: string): string {
  const parts = hint.match(/^\s*what goes wrong\s*:\s*([\s\S]+?)\s*what to do(?: instead)?\s*:\s*([\s\S]+)$/i);
  if (!parts) return hint.replace(/^\s*(?:what goes wrong|what to do(?: instead)?|wrong|right)\s*:\s*/i, "");
  const wrong = parts[1].trim().replace(/[.;,]+$/, "");
  const right = parts[2].trim();
  // "Writing the upper bound as 3.54" → "A common mistake is writing the upper bound as 3.54."
  const mistake = /^[A-Z][a-z]+ing\b/.test(wrong)
    ? `A common mistake is ${wrong.charAt(0).toLowerCase()}${wrong.slice(1)}.`
    : `${wrong}.`;
  return `${mistake} ${right}`;
}

/**
 * A picture that should not be drawn, because it is wrong or says nothing.
 *
 * A bar model shows the parts that make up a whole. For "after a 20% increase a
 * coat costs £144" the bar was drawn as two parts, "120% of original (144)" and
 * "Original cost (120)", under the total £144: the whole listed as one of its
 * own parts. A part cannot be as big as the whole while another part has a
 * size too, so a bar like that is wrong whatever it was meant to show. (The
 * parts are not required to add up to the total: in a ratio bar they are 3
 * and 5 and the total is £40.)
 *
 * A long division whose answer is 0 remainder something is a smaller number
 * divided by a larger one. It was drawn as "6)5 = 0 r 5" beside a question
 * about the fraction 5/6.
 *
 * The working beside the picture is left as it is. Only the picture goes.
 */
export function isBrokenPicture(block: VisualBlock): boolean {
  if (block.type === "bar_model") {
    const values = (block.parts ?? []).map((part) => part.value);
    if (values.length < 2 || values.some((v) => typeof v !== "number" || !Number.isFinite(v))) return false;
    // "Current cost = £144": the total is the last number written in the label
    // that is not a percentage.
    const written = (block.totalLabel ?? "")
      .replace(/,(?=\d{3}\b)/g, "")
      .match(/\d+(?:\.\d+)?(?![\d.]|\s*%)/g);
    if (!written) return false;
    const total = Number(written[written.length - 1]);
    const numbers = values as number[];
    const same = (v: number) => Math.abs(v - total) <= 1e-9 * Math.max(1, Math.abs(total));
    return total > 0 && numbers.some(same) && numbers.filter((v) => v > 0).length >= 2;
  }
  if (block.type === "column_method" && block.method === "long_division") {
    return /^\s*0(?:\s*(?:r|rem|remainder)\b.*)?\s*$/i.test(String(block.answer ?? ""));
  }
  return false;
}

/** An answer, ready to be drawn. Returns the same object when nothing needed changing. */
/**
 * "The answer" circled round the whole of what the last line equals, not just
 * its last term. A writer marking "(x+3)^2 + \htmlId{mark-1}{-4}" had the
 * board ring only "−4", which reads as though −4 were the answer. Only the
 * answer mark on a block's last line is widened, and only within what follows
 * its last "=".
 */
export function widenAnswerMark(latex: string, id: string): string {
  const open = `\\htmlId{${id}}{`;
  const start = latex.indexOf(open);
  if (start < 0) return latex;
  let depth = 1;
  let end = start + open.length;
  for (; end < latex.length && depth > 0; end++) {
    if (latex[end] === "{") depth++;
    else if (latex[end] === "}") depth--;
  }
  if (depth !== 0) return latex;
  const inner = latex.slice(start + open.length, end - 1);
  const eq = latex.lastIndexOf("=", start);
  const prefix = latex.slice(eq + 1, start);
  const suffix = latex.slice(end);
  if (suffix.includes("=") || (!prefix.trim() && !suffix.trim())) return latex;
  const whole = `${prefix}${inner}${suffix}`.trim().replace(/\+\s*-/g, "-");
  return `${latex.slice(0, eq + 1)}${eq >= 0 ? " " : ""}${open}${whole}}`;
}

function withWholeAnswerMark(steps: EquationStep[]): EquationStep[] {
  const last = steps[steps.length - 1];
  const mark = last?.marks?.find((m) => /answer/i.test(m.label ?? "") && m.targetId);
  if (!last || !mark || !last.latexAfter) return steps;
  const latexAfter = widenAnswerMark(last.latexAfter, mark.targetId);
  return latexAfter === last.latexAfter ? steps : [...steps.slice(0, -1), { ...last, latexAfter }];
}

export function boardReady<T extends WhiteboardResponse>(data: T): T {
  if (!data || !Array.isArray(data.blocks)) return data;
  let changed = false;
  const askedTotal = askedTotalIn(`${data.intro ?? ""} ${data.conclusion ?? ""}`);

  // A built-in method's own script points at its lines by number, so its
  // working is left exactly as the method wrote it.
  const scripted = (data.teachingSteps?.length ?? 0) > 0;

  const blocks: VisualBlock[] = data.blocks.map((block) => {
    if (!scripted && block.type === "equation_steps" && Array.isArray(block.steps)) {
      const steps = withWholeAnswerMark(withStartingLine(block.steps));
      if (steps !== block.steps) {
        changed = true;
        return { ...block, steps };
      }
    }
    if (block.type === "probability_tree") {
      const grid = asOutcomeGrid(block, askedTotal);
      if (grid) {
        changed = true;
        return grid;
      }
    }
    return block;
  });

  const hint = typeof data.hint === "string" ? withoutMistakeHeadings(data.hint) : data.hint;
  if (hint !== data.hint) changed = true;

  // Never down to nothing: a board with only a doubtful picture keeps it.
  const sound = scripted ? blocks : blocks.filter((block) => !isBrokenPicture(block));
  if (sound.length > 0 && sound.length < blocks.length) {
    return { ...data, blocks: sound, hint };
  }

  return changed ? { ...data, blocks, hint } : data;
}

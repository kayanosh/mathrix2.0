/**
 * Where each worked solution goes on the printed exam paper.
 *
 * The question paper's own text, read with pdf.js, says where everything is:
 * every part starts with its question number and "(a)", "(b)" at the left
 * margin, and every answer has a line to write it on: a dotted line
 * (Edexcel, OCR) or an "Answer" label (AQA). So for each solution:
 *
 *   - its part is found by its reference ("7", "12(a)", "3(b)(ii)");
 *   - its answer goes on the last answer line before the next part;
 *   - its working goes in the space between the part's own text and that line.
 *
 * That space can hold a diagram, which the text cannot show. The page
 * (components/exam/HandwrittenPaper.tsx) looks at the drawn page within this
 * space for the largest blank area before writing in it.
 *
 * Positions are in PDF points from the top left of the page (595 × 842 for A4).
 */

export interface PdfText {
  str: string;
  x: number;
  /** The text's baseline, from the top of the page. */
  y: number;
  w: number;
  h: number;
}

export interface PdfPage {
  width: number;
  height: number;
  items: PdfText[];
}

export interface Box {
  page: number;
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/** One of several answers on labelled lines: "x = ____   y = ____". */
export interface AnswerSlot {
  /** "x" for "x = ....."; empty for one of a row of lines filled in order ("smallest ... largest"). */
  label: string;
  x: number;
  y: number;
  maxRight: number;
}

export interface AnswerSpot {
  page: number;
  /** Where the writing starts, and the furthest right it may go. */
  x: number;
  maxRight: number;
  /** The line it is written on (its baseline), and any lines below it to carry on. */
  lines: number[];
  /** AQA's "Answer (    ,    )": the brackets are printed, so the answer's own are left off. */
  insideBrackets: boolean;
  /** Labelled lines, when the answer is given in parts ("x =", "y ="). */
  slots?: AnswerSlot[];
  /** Words and symbols printed on the line itself ("£", "pence", "cm"), not to be written again. */
  printed?: string[];
}

export interface Placement {
  ref: string;
  /** "Circle your answer": the printed option to draw a ring round. */
  circle?: { page: number; x: number; y: number; w: number; h: number };
  /** "Tick one box": where the tick goes, in the box beside the right statement. */
  tick?: { page: number; x: number; y: number };
  /** Where the working may go, before looking at the drawn page. Null: the part was not found, or has no room of its own. */
  working: Box | null;
  /** Where the part is printed (its page, and where its space would start), when it was found. */
  at?: { page: number; y: number };
  /** The blank space below the answer line, for working that does not fit above it. */
  spare?: Box;
  /** Where the answer goes. Null: there is no line for it (complete a diagram, say). */
  answer: AnswerSpot | null;
}

interface Start {
  ref: string;
  page: number;
  y: number;
}

interface Anchor {
  kind: "dots" | "answer" | "slot";
  label?: string;
  page: number;
  x: number;
  y: number;
  w: number;
  maxRight: number;
  insideBrackets: boolean;
  printed: string[];
}

const DOTS = /\.{8,}/;
const ANSWER_LABEL = /^Answer\b/;

export interface DotLine {
  /** Printed before the dots on the same piece of text: "$", "£", "=". */
  prefix: string;
  /** Printed after them: units and the marks, "hectares [3]", "km". */
  suffix: string;
  /** Where the dots start and end, as a share of the text's width. */
  from: number;
  to: number;
  /** "( ...... , ...... )": coordinates, written inside the printed brackets. */
  brackets?: boolean;
}

/**
 * A line of dots to write an answer on, as the boards print it: "........",
 * Eduqas's "… … … . . . .", or with something on the same piece of text, as
 * Cambridge and Pearson's International GCSE print it: "$........",
 * "= ........" (a labelled line), "........ km [3]". Null when it is not one.
 */
export function dotLine(text: string): DotLine | null {
  const m = text.match(/[.…](?:\s*[.…]){7,}/);
  if (!m || m.index === undefined) return null;
  const prefix = text.slice(0, m.index).trim();
  const suffix = text.slice(m.index + m[0].length).trim();
  // A sentence that happens to have dots in it is not an answer line.
  if (prefix.length > 3 || suffix.length > 30) return null;
  const length = Math.max(1, text.length);
  // Coordinates: "( ...... , ...... ) [2]" is one line, from the first dots to the last.
  const pair = prefix === "(" && suffix.match(/^,\s*(?:[.…]\s*){4,}\)/);
  if (pair) {
    const close = text.indexOf(")", m.index + m[0].length) + 1;
    return { prefix: "", suffix: text.slice(close).trim(), from: m.index / length, to: (close - 1) / length, brackets: true };
  }
  return { prefix, suffix, from: m.index / length, to: (m.index + m[0].length) / length };
}

/** The words of a dot line's suffix that are printed on the line: its units, not its marks. */
function printedAfter(suffix: string): string[] {
  return suffix
    .split(/\s+/)
    .filter((t) => t && !/^\[\d+\]$|^\(\d+\)$/.test(t));
}
/**
 * Marks and margin notes: not the part's own words. Nor a writing line printed
 * as underscores, as AQA's A-level papers print theirs: that is the space to
 * write in.
 */
const NOT_QUESTION_TEXT =
  /^\(\d+\)$|^\[\d+(?: marks?)?\]$|^\(Total for Question|^Do not write|^outside the$|^box$|^Turn over|^Total for|^DO NOT WRITE|^_{5,}$/i;

/** Page furniture at the very top and bottom: page numbers, barcodes, codes. */
function inBody(page: PdfPage, item: PdfText): boolean {
  return item.y > page.height * 0.035 && item.y < page.height * 0.925 && item.str.trim().length > 0;
}

/** Items in reading order: by line, then left to right. */
function readingOrder(items: PdfText[]): PdfText[] {
  return [...items].sort((a, b) => (Math.abs(a.y - b.y) < 3 ? a.x - b.x : a.y - b.y));
}

/** Where "(a)" labels sit on this paper, from the left of the page. */
export function partLabelColumn(pages: PdfPage[]): number {
  const xs = pages
    .flatMap((p) => p.items.filter((i) => /^\([a-h]\)(?:\s|$)/.test(i.str.trim()) && i.x < p.width * 0.25).map((i) => i.x))
    .sort((a, b) => a - b);
  return xs.length ? xs[Math.floor(xs.length / 2)] : 80;
}

/** Every question and part, where it starts. */
export function findStarts(pages: PdfPage[]): Start[] {
  const partX = partLabelColumn(pages);
  const starts: Start[] = [];
  let q = 0;
  let part: string | null = null;
  pages.forEach((page, p) => {
    for (const item of readingOrder(page.items.filter((i) => inBody(page, i)))) {
      const s = item.str.trim();
      // "7", or "7." as Eduqas prints it.
      if (/^\d{1,2}\.?$/.test(s) && item.x < partX - 6 && item.x < page.width * 0.2) {
        const n = Number(s.replace(".", ""));
        // The first question seen, then the next one or close to it (a
        // question can be left off a list), so a stray number is not taken.
        if (q === 0 || (n > q && n <= q + 3)) {
          q = n;
          part = null;
          starts.push({ ref: String(q), page: p, y: item.y });
        }
        continue;
      }
      // AQA prints a later part as one piece: "11 (b)".
      const both = s.match(/^(\d{1,2})\s*\(([a-h])\)$/);
      if (both && item.x < page.width * 0.2 && (q === 0 || (Number(both[1]) >= q && Number(both[1]) <= q + 3))) {
        if (Number(both[1]) !== q) {
          q = Number(both[1]);
          starts.push({ ref: String(q), page: p, y: item.y });
        }
        part = both[2];
        starts.push({ ref: `${q}(${part})`, page: p, y: item.y });
        continue;
      }
      // "(b)", or "(b) Work out …" printed as one piece (older International GCSE papers).
      const letter = s.match(/^\(([a-h])\)(?:\s|$)/);
      if (letter && q && Math.abs(item.x - partX) < 12) {
        part = letter[1];
        starts.push({ ref: `${q}(${part})`, page: p, y: item.y });
        continue;
      }
      const roman = s.match(/^\((i{1,3}|iv|vi{0,3})\)(?:\s|$)/);
      if (roman && q && part && item.x > partX - 2 && item.x < partX + 45) {
        starts.push({ ref: `${q}(${part})(${roman[1]})`, page: p, y: item.y });
      }
    }
  });
  return starts;
}

/** Every line an answer is written on. */
export function findAnchors(pages: PdfPage[]): Anchor[] {
  const anchors: Anchor[] = [];
  pages.forEach((page, p) => {
    const body = page.items.filter((i) => inBody(page, i));
    for (const item of body) {
      const s = item.str.trim();
      const dots = dotLine(s);
      if (dots) {
        const x = item.x + item.w * dots.from;
        const w = item.w * (dots.to - dots.from);
        // "e = ......" as one piece, with the "e" just before it: a labelled line.
        const label =
          dots.prefix === "=" &&
          body.find((o) => /^[a-z]$/i.test(o.str.trim()) && Math.abs(o.y - item.y) < 4 && item.x - (o.x + o.w) < 15 && item.x >= o.x);
        if (label) {
          anchors.push({ kind: "slot", label: label.str.trim(), page: p, x: x + 4, y: item.y, w, maxRight: x + w, insideBrackets: false, printed: [] });
          continue;
        }
        const printed = [
          ...(dots.prefix && dots.prefix !== "=" ? [dots.prefix] : []),
          ...printedAfter(dots.suffix),
          ...body
            .filter((o) => o !== item && Math.abs(o.y - item.y) < 4 && !dotLine(o.str.trim()) && Math.abs(o.x - (item.x + item.w / 2)) < item.w)
            .map((o) => o.str.trim())
            .filter((t) => t && !/^\(?[a-z]\)$|^\[\d+\]$|^\(\d+\)$/i.test(t)),
        ];
        anchors.push({ kind: "dots", page: p, x, y: item.y, w, maxRight: x + w, insideBrackets: Boolean(dots.brackets), printed });
      } else if (/^[a-z]$/i.test(s) && item.x > page.width * 0.25) {
        // "x =" with nothing else on the line but other "y =" labels: a labelled answer line.
        const eq = body.find((o) => o.str.trim() === "=" && Math.abs(o.y - item.y) < 3 && o.x > item.x && o.x - item.x < 20);
        const line = body.filter((o) => Math.abs(o.y - item.y) < 3);
        const onlyLabels = line.every((o) => /^[a-z]$|^=$/i.test(o.str.trim()));
        const nextLabel = eq && line.filter((o) => /^[a-z]$/i.test(o.str.trim()) && o.x > item.x).sort((a, b) => a.x - b.x)[0];
        // Room to write after the "=": a printed equation, "y = aˣ", has its
        // right-hand side straight after it.
        const room = eq && (!nextLabel || nextLabel.x - (eq.x + eq.w) > 40);
        if (eq && onlyLabels && room) {
          const start = eq.x + eq.w + 6;
          const maxRight = nextLabel ? nextLabel.x - 10 : page.width * 0.82;
          anchors.push({ kind: "slot", label: s, page: p, x: start, y: item.y, w: maxRight - start, maxRight, insideBrackets: false, printed: [] });
        }
      } else if (ANSWER_LABEL.test(s)) {
        // The line runs right from the label, up to any units printed on it ("cm²", "°").
        const start = item.x + item.w + 8;
        const onLine = body.filter((o) => o !== item && Math.abs(o.y - item.y) < 4 && o.x > start + 10);
        const units = onLine.filter((o) => !/^[,()]$/.test(o.str.trim()));
        const maxRight = Math.min(page.width * 0.82, ...units.map((o) => o.x - 6));
        const printed = [
          // "Answer £" is printed as one piece: the "£" is on the line.
          s.replace(ANSWER_LABEL, "").replace(/[(\s]/g, ""),
          ...body.filter((o) => o !== item && Math.abs(o.y - item.y) < 4 && o.x > item.x).map((o) => o.str.trim()),
        ].filter((t) => t && !/^[,()]$/.test(t));
        anchors.push({ kind: "answer", page: p, x: start, y: item.y, w: maxRight - start, maxRight, insideBrackets: /\($/.test(s), printed });
      }
    }
  });
  return anchors.sort((a, b) => a.page - b.page || a.y - b.y || a.x - b.x);
}

const before = (a: { page: number; y: number }, b: { page: number; y: number }) =>
  a.page < b.page || (a.page === b.page && a.y < b.y - 1);

/** "Q 12 (b)(ii)" → "12(b)(ii)", "02" → "2", "12b" → "12(b)". */
export function normaliseRef(ref: string): string {
  return ref
    .replace(/^q(?:uestion)?\s*/i, "")
    .replace(/\s+/g, "")
    .toLowerCase()
    .replace(/^0+(?=\d)/, "")
    .replace(/^(\d{1,2})\.?([a-h])(?![a-z])/, "$1($2)");
}

/** Where every solution goes. */
export function planPlacements(pages: PdfPage[], refs: string[]): Placement[] {
  const starts = findStarts(pages);
  const anchors = findAnchors(pages);
  const partX = partLabelColumn(pages);
  const totals = pages.flatMap((pg, p) =>
    pg.items.filter((i) => /^\(Total for Question/i.test(i.str.trim())).map((i) => ({ page: p, y: i.y - 4 })),
  );
  const end = { page: pages.length - 1, y: pages.length ? pages[pages.length - 1].height : 0 };

  return refs.map((rawRef) => {
    // The part itself, or the nearest part it belongs to ("12(b)(ii)" → "12(b)" → "12").
    let ref = normaliseRef(rawRef);
    let startIndex = -1;
    while (startIndex < 0 && ref) {
      startIndex = starts.findIndex((s) => s.ref === ref);
      if (startIndex < 0) ref = ref.replace(/\([^()]*\)$/, "") === ref ? "" : ref.replace(/\([^()]*\)$/, "");
    }
    if (startIndex < 0) return { ref: rawRef, working: null, answer: null };

    const start = starts[startIndex];
    // A question's own start and its "(a)" are on one line; the region runs to
    // the next part below it, or to the question's "(Total for Question …)" line.
    const nextStart = starts.slice(startIndex + 1).find((s) => before(start, s)) ?? end;
    const total = totals.find((t) => before(start, t) && before(t, nextStart));
    const next = total ?? nextStart;
    const inRegion = (a: { page: number; y: number }) => before(start, a) && before(a, next);
    const own = anchors.filter(inRegion);

    // The answer line: the last one in the part, with any lines straight below it.
    let answer: AnswerSpot | null = null;
    let lineTop: { page: number; y: number } | null = null;
    const slots = own.filter((a) => a.kind === "slot");
    const lastAnchor = own[own.length - 1];
    // Two or more dotted lines side by side on the part's last line: one value
    // on each, in order ("smallest .... .... .... largest", "( .... , .... )").
    const row = lastAnchor
      ? own.filter((a) => a.kind === "dots" && lastAnchor.kind === "dots" && a.page === lastAnchor.page && Math.abs(a.y - lastAnchor.y) < 4)
      : [];
    if (row.length >= 2 && row.length <= 6) {
      const sorted = [...row].sort((a, b) => a.x - b.x);
      answer = {
        page: lastAnchor.page,
        x: sorted[0].x,
        maxRight: sorted[sorted.length - 1].maxRight,
        lines: [lastAnchor.y],
        insideBrackets: false,
        slots: sorted.map((a) => ({ label: "", x: a.x + 2, y: a.y, maxRight: a.maxRight })),
      };
      lineTop = { page: lastAnchor.page, y: lastAnchor.y };
    } else if (slots.length && slots[slots.length - 1] === own[own.length - 1]) {
      // The labelled lines at the end of the part, together.
      const lastY = slots[slots.length - 1].y;
      const group = slots.filter((a) => a.page === slots[slots.length - 1].page && lastY - a.y < 60);
      answer = {
        page: group[0].page,
        x: group[0].x,
        maxRight: Math.max(...group.map((g) => g.maxRight)),
        lines: [group[0].y],
        insideBrackets: false,
        slots: group.map((g) => ({ label: g.label ?? "", x: g.x, y: g.y, maxRight: g.maxRight })),
      };
      lineTop = { page: group[0].page, y: Math.min(...group.map((g) => g.y)) };
    } else if (own.length >= 3 && new Set(own.map((a) => Math.round(a.x / 40))).size >= 2 && own.every((a) => a.kind === "dots")) {
      // Dotted lines scattered over a diagram (a tree diagram to complete):
      // no one line for the answer, so it is written with the working, below.
      lineTop = null;
      const lastLine = own[own.length - 1];
      const pg = pages[lastLine.page];
      const bottom = next.page === lastLine.page ? next.y - 8 : pg.height * 0.92;
      if (bottom - lastLine.y > 30) {
        return {
          ref: rawRef,
          working: { page: lastLine.page, top: lastLine.y + 14, bottom, left: Math.max(partX + 18, pg.width * 0.15), right: pg.width * 0.88 },
          answer: null,
        };
      }
    } else if (own.length) {
      const last = own[own.length - 1];
      const group = [last];
      for (let i = own.length - 2; i >= 0; i--) {
        const a = own[i];
        if (a.page === last.page && a.kind === "dots" && last.kind === "dots" && group[0].y - a.y < 36 && Math.abs(a.x - last.x) < 30) group.unshift(a);
        else break;
      }
      const first = group[0];
      answer = {
        page: first.page,
        x: first.x + 2,
        maxRight: Math.max(...group.map((g) => g.maxRight)),
        lines: group.map((g) => g.y),
        insideBrackets: first.insideBrackets,
        printed: first.printed,
      };
      lineTop = { page: first.page, y: first.y };
    }

    // The working: below the part's own words, above its answer line. With no
    // line, in the part's own page, down to the next part or the page's foot.
    const page = lineTop ? lineTop.page : start.page;
    const pg = pages[page];
    const regionTop = page === start.page ? start.y : 0;
    const regionBottom = lineTop ? lineTop.y : next.page === page ? next.y : pg.height * 0.92;
    const words = pg.items.filter(
      (i) =>
        inBody(pg, i) &&
        i.y >= regionTop - 1 &&
        i.y < regionBottom - 2 &&
        !NOT_QUESTION_TEXT.test(i.str.trim()) &&
        !dotLine(i.str.trim()) &&
        i.x < pg.width * 0.88 &&
        // Printed just above the answer line on the right: part of the line
        // itself (a vector's big brackets, a units label), not the question.
        !(lineTop && i.x > pg.width * 0.5 && i.y > regionBottom - 45),
    );
    const top = Math.max(regionTop + 6, ...words.map((w) => w.y + 8));
    // Room above the line for the answer itself.
    const bottom = regionBottom - (lineTop ? 22 : 8);
    const working: Box | null =
      bottom - top >= 10
        ? { page, top, bottom, left: Math.max(partX + 18, pg.width * 0.15), right: pg.width * 0.88 }
        : null;
    // Below the answer line, down to the next part: often empty.
    let spare: Box | undefined;
    if (answer) {
      const ap = pages[answer.page];
      const spareTop = answer.lines[answer.lines.length - 1] + 12;
      const spareBottom = next.page === answer.page ? next.y - 14 : ap.height * 0.9;
      if (spareBottom - spareTop >= 24) {
        spare = { page: answer.page, top: spareTop, bottom: spareBottom, left: Math.max(partX + 18, ap.width * 0.15), right: ap.width * 0.88 };
      }
    }
    return { ref: rawRef, working, answer, at: { page, y: top }, ...(spare ? { spare } : {}) };
  });
}

/**
 * The answer without what the line already prints: "£154" on "Answer £ ____"
 * is written "154"; "38 pence" on "____ pence" is written "38".
 */
export function withoutPrinted(answer: string, printed: string[] = []): string {
  let out = answer.trim();
  for (const word of printed) {
    const w = word.trim();
    if (!w) continue;
    const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // A unit printed without its power ("cm", with the "2" set apart above it) also
    // takes the power off the answer: "12 cm²" on ".... cm²" is written "12".
    out = out.replace(new RegExp(`^${escaped}\\s*`), "").replace(new RegExp(`\\s*${escaped}(?:\\^?\\{?[23]\\}?|[²³])?$`), "");
  }
  return out.trim() || answer.trim();
}

/** Text compared loosely: "Turn right" and "turn right", "£3.55" and "3.55". */
function loose(text: string): string {
  return text
    .replace(/\$|\\text\{([^{}]*)\}/g, "$1")
    .replace(/[£\s]/g, "")
    .toLowerCase();
}

/** The items of a region joined into whole printed lines. */
function asLines(region: PdfText[]): PdfText[] {
  const lines: PdfText[] = [];
  for (const it of readingOrder(region)) {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - it.y) < 3) lines[lines.length - 1] = { ...last, str: `${last.str} ${it.str}`, w: it.x + it.w - last.x };
    else lines.push({ ...it });
  }
  return lines;
}

/**
 * For a "Tick one box" part: the box beside the statement that is the answer.
 * The box is printed just left of the statement's words. Null when the part is
 * not one, or no statement matches.
 */
export function findTick(pages: PdfPage[], placement: Placement, answer: string): Placement["tick"] {
  const starts = findStarts(pages);
  const i = starts.findIndex((s) => s.ref === normaliseRef(placement.ref));
  if (i < 0) return undefined;
  const start = starts[i];
  const next = starts.slice(i + 1).find((s) => before(start, s));
  const page = pages[start.page];
  const region = page.items.filter((it) => inBody(page, it) && it.y >= start.y - 1 && (!next || next.page !== start.page || it.y < next.y));
  // Each printed line as one piece: "Tick one box" is printed with "one" in bold, apart.
  const lines = asLines(region);
  if (!lines.some((l) => /tick (?:one|a|the correct) box/i.test(l.str))) return undefined;
  const want = loose(answer);
  if (want.length < 3) return undefined;
  const statement = lines.find((l) => !/tick/i.test(l.str) && (loose(l.str).includes(want) || (loose(l.str).length > 5 && want.includes(loose(l.str)))));
  if (!statement) return undefined;
  // The box sits just left of the words; the tick is drawn inside it.
  return { page: start.page, x: statement.x - 33, y: statement.y - 12 };
}

/**
 * For a "Circle your answer" part: the printed option that is the answer, to
 * ring in pen as a pupil would. Null when the part is not one, or the option
 * cannot be found exactly.
 */
export function findCircle(pages: PdfPage[], placement: Placement, answer: string, startRef?: string): Placement["circle"] {
  const starts = findStarts(pages);
  const ref = normaliseRef(startRef ?? placement.ref);
  const i = starts.findIndex((s) => s.ref === ref);
  if (i < 0) return undefined;
  const start = starts[i];
  const next = starts.slice(i + 1).find((s) => before(start, s));
  const page = pages[start.page];
  const region = page.items.filter((it) => inBody(page, it) && it.y >= start.y - 1 && (!next || next.page !== start.page || it.y < next.y));
  if (!asLines(region).some((l) => /circle (?:your|the) answer/i.test(l.str))) return undefined;
  const want = loose(answer).replace(/[–−]/g, "-");
  if (!want) return undefined;
  // An option can be printed in pieces ("–" then "2"): join pieces that touch.
  const tokens: PdfText[] = [];
  for (const it of readingOrder(region)) {
    const last = tokens[tokens.length - 1];
    if (last && Math.abs(last.y - it.y) < 3 && it.x - (last.x + last.w) < 2.5) {
      tokens[tokens.length - 1] = { ...last, str: last.str + it.str, w: it.x + it.w - last.x };
    } else tokens.push({ ...it });
  }
  const option = tokens.find((t) => loose(t.str).replace(/[–−]/g, "-") === want && !/circle/i.test(t.str));
  if (!option) return undefined;
  return { page: start.page, x: option.x, y: option.y, w: option.w, h: Math.max(option.h, 10) };
}

// ── Tree diagrams ───────────────────────────────────────────────────────────

/** A probability written on one of a diagram's dotted lines. */
export interface Fill {
  page: number;
  /** The dotted line: where it starts, how long it is, its baseline. */
  x: number;
  w: number;
  y: number;
  text: string;
}

interface Prob {
  num: number;
  den: number;
  /** Decimal places, when it was printed as a decimal; null for a fraction. */
  places: number | null;
}

const DECIMAL = /^(?:0?\.\d+|0|1)$/;

function parseProb(text: string): Prob | null {
  const t = text.trim();
  if (DECIMAL.test(t)) {
    const places = (t.split(".")[1] ?? "").length;
    const den = 10 ** places;
    return { num: Math.round(Number(t) * den), den, places };
  }
  const f = t.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (f && Number(f[2]) > 0 && Number(f[1]) <= Number(f[2])) return { num: Number(f[1]), den: Number(f[2]), places: null };
  return null;
}

const value = (p: Prob) => p.num / p.den;

function formatProb(p: Prob): string {
  if (p.places === null) return `${p.num}/${p.den}`;
  return (p.num / p.den).toFixed(Math.max(1, p.places)).replace(/(\.\d*?[1-9])0+$/, "$1");
}

/** The other branch of a pair: they add up to 1. */
function complement(p: Prob): Prob {
  return { num: p.den - p.num, den: p.den, places: p.places };
}

/** Every probability a solution's text mentions, as numbers. */
function mentioned(text: string): number[] {
  const out: number[] = [];
  for (const m of text.matchAll(/(\d+)\s*\/\s*(\d+)/g)) if (Number(m[2]) > 0) out.push(Number(m[1]) / Number(m[2]));
  for (const m of text.matchAll(/(?<![\d/])(0?\.\d+|[01])(?![\d/])/g)) out.push(Number(m[1]));
  return out;
}

/**
 * The probabilities for a "complete the tree diagram" part's dotted lines.
 *
 * A tree's branches come in pairs from each fork, and each pair adds up to 1.
 * The dotted lines and the probabilities already printed are grouped into
 * columns (one per stage), and into pairs down each column. A blank whose
 * partner is known is 1 minus the partner. A pair with both blank takes the
 * values of a known pair: in its own column, or, for independent events (the
 * question does not say "without replacement"), the stage before.
 *
 * Only a value that the worked solution itself arrives at is written, so
 * the diagram never shows a number the solution does not.
 */
export function findTreeFills(pages: PdfPage[], ref: string, solutionText: string): Fill[] {
  const starts = findStarts(pages);
  const i = starts.findIndex((s) => s.ref === normaliseRef(ref));
  if (i < 0) return [];
  const start = starts[i];
  const next = starts.slice(i + 1).find((s) => before(start, s));
  const page = pages[start.page];
  const region = page.items.filter((it) => inBody(page, it) && it.y >= start.y - 1 && (!next || next.page !== start.page || it.y < next.y));
  // The question's opening words too, where "without replacement" is said.
  const qStart = starts.filter((s) => s.ref === String(Number.parseInt(start.ref, 10)))[0] ?? start;
  const stem = pages[qStart.page].items
    .filter((it) => qStart.page !== start.page || (it.y >= qStart.y - 1 && it.y <= start.y + 30))
    .map((it) => it.str)
    .join(" ");
  if (!/tree diagram/i.test(stem + region.map((r) => r.str).join(" "))) return [];
  const dependent = /without replacement|not replaced|does not (?:put|replace)|doesn'?t (?:put|replace)|not put back/i.test(stem);

  const blanks = region.filter((it) => DOTS.test(it.str) && it.str.replace(/[.\s]/g, "") === "");
  if (blanks.length < 2) return [];

  // Probabilities printed on the diagram: a number on its own (not in a
  // sentence), or a fraction printed as a number above another.
  const onItsOwn = (it: PdfText) =>
    !region.some((o) => o !== it && Math.abs(o.y - it.y) < 3 && Math.abs(o.x - it.x) < 140 && /[a-z]{2,}/i.test(o.str));
  const ints = region.filter((it) => /^\d+$/.test(it.str.trim()) && onItsOwn(it));
  const used = new Set<PdfText>();
  const printed: Array<{ x: number; y: number; p: Prob }> = [];
  for (const top of ints) {
    const bottom = ints.find((b) => b !== top && !used.has(b) && b.y - top.y > 6 && b.y - top.y < 18 && Math.abs(b.x + b.w / 2 - (top.x + top.w / 2)) < 6);
    if (bottom && !used.has(top)) {
      const p = parseProb(`${top.str}/${bottom.str}`);
      if (p) {
        used.add(top).add(bottom);
        printed.push({ x: top.x + top.w / 2, y: (top.y + bottom.y) / 2, p });
      }
    }
  }
  for (const it of region) {
    if (used.has(it) || !onItsOwn(it)) continue;
    const p = DECIMAL.test(it.str.trim()) && it.str.trim() !== "0" && it.str.trim() !== "1" ? parseProb(it.str) : null;
    if (p) printed.push({ x: it.x + it.w / 2, y: it.y, p });
  }

  type Entry = { x: number; y: number; p: Prob | null; blank?: PdfText };
  const entries: Entry[] = [...printed, ...blanks.map((b) => ({ x: b.x + b.w / 2, y: b.y, p: null, blank: b }))];
  // Columns: one per stage of the tree.
  entries.sort((a, b) => a.x - b.x);
  const columns: Entry[][] = [];
  for (const e of entries) {
    const col = columns[columns.length - 1];
    if (col && e.x - col[col.length - 1].x < 60) col.push(e);
    else columns.push([e]);
  }
  if (columns.some((c) => c.length % 2 !== 0)) return [];
  const pairs = columns.map((c) => {
    c.sort((a, b) => a.y - b.y);
    const out: Entry[][] = [];
    for (let k = 0; k < c.length; k += 2) out.push([c[k], c[k + 1]]);
    return out;
  });

  // Fill in until nothing more can be worked out.
  for (let changed = true; changed; ) {
    changed = false;
    pairs.forEach((col, ci) => {
      for (const [a, b] of col) {
        if (a.p && !b.p) {
          b.p = complement(a.p);
          changed = true;
        } else if (b.p && !a.p) {
          a.p = complement(b.p);
          changed = true;
        } else if (!a.p && !b.p) {
          const model =
            col.find(([c, d]) => c.p && d.p) ?? (!dependent && ci > 0 && pairs[ci - 1].length === 1 ? pairs[ci - 1][0] : undefined);
          if (model && model[0].p && model[1].p) {
            a.p = { ...model[0].p };
            b.p = { ...model[1].p };
            changed = true;
          }
        }
      }
    });
  }

  const said = mentioned(solutionText);
  return entries
    .filter((e) => e.blank && e.p && said.some((v) => Math.abs(v - value(e.p as Prob)) < 1e-9))
    .map((e) => ({ page: start.page, x: e.blank!.x, w: e.blank!.w, y: e.blank!.y, text: formatProb(e.p as Prob) }));
}

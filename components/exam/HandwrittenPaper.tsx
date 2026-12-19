"use client";

/**
 * A past paper with its worked solutions written on it by hand: the exam
 * board's own pages, with the working in the blank space under each question
 * and the answer on its answer line, in a handwriting font.
 *
 * Where each solution goes comes from the paper's own text (lib/paper-layout.ts).
 * The space it is written in is then checked on the drawn page itself: the
 * largest blank area within it is used, so the writing never covers a diagram.
 * A solution that cannot be placed, or does not fit, is shown below the paper.
 */
import { useEffect, useState } from "react";
import { Kalam } from "next/font/google";
import { Loader2 } from "lucide-react";
import InlineMath from "@/components/InlineMath";
import type { SolutionItem } from "@/lib/paper-solutions";
import { findCircle, findTick, findTreeFills, planPlacements, withoutPrinted, type Box, type Fill, type PdfPage, type Placement } from "@/lib/paper-layout";
import { handwritingText } from "@/lib/handwriting-text";

const hand = Kalam({ weight: ["400"], subsets: ["latin"], display: "swap" });

/** Pen colour: near-black with a little blue, as a ballpoint looks on a scan. */
const INK = "#1b2340";
/** Width in pixels the pages are drawn at: sharp on a laptop, small enough to keep 30 pages in memory. */
const RENDER_WIDTH = 1240;
/** Handwriting size in points, largest to smallest tried. Below 9 it is hard to read. */
const WORK_SIZES = [13, 12, 11, 10, 9];
const LINE_HEIGHT = 1.3;

type Note =
  | { kind: "text"; x: number; y: number; size: number; text: string }
  | { kind: "tick"; x: number; y: number }
  | { kind: "circle"; x: number; y: number; w: number; h: number };

interface PageView {
  width: number;
  height: number;
  image: string;
  notes: Note[];
}

interface Leftover {
  item: SolutionItem;
  why: string;
}

/** An answer withheld at the check: nothing to write. */
const withheld = (item: SolutionItem) => item.working.length === 0 && /official mark scheme/i.test(item.answer);

/** A blank area, and the ruled lines across it (their y, in points) when it is lined. */
type Space = Box & { rules: number[] };

/**
 * The largest blank part of a box on the drawn page: blank rows across the
 * whole width, or only the right or left half where a diagram fills the other.
 * A thin line across nearly the whole width is a ruled line to write on, not
 * something in the way: AQA's working space is lined paper.
 */
function blankPart(img: ImageData, scale: number, box: Box): Space | null {
  const run = (left: number, right: number) => {
    const top = Math.max(0, Math.ceil(box.top * scale));
    const bottom = Math.min(img.height - 1, Math.floor(box.bottom * scale));
    const l = Math.max(0, Math.floor(left * scale));
    const r = Math.min(img.width - 1, Math.ceil(right * scale));
    const samples = Math.max(1, Math.floor((r - l) / 2));
    const dark = (y: number) => {
      let n = 0;
      for (let x = l; x <= r; x += 2) {
        const i = (y * img.width + x) * 4;
        if (img.data[i] + img.data[i + 1] + img.data[i + 2] < 640) n++;
      }
      return n / samples;
    };
    const fraction: number[] = [];
    for (let y = top; y <= bottom; y++) fraction.push(dark(y));
    // A ruled line: a row across most of the width, with rows clear of ink
    // just above and below it. A dotted line, as Eduqas draws its writing
    // lines, inks under half the row, so a third is enough.
    const isRule = (i: number) =>
      fraction[i] > 0.33 &&
      (fraction[i - 3] ?? 0) < 0.02 &&
      (fraction[i + 3] ?? 0) < 0.02;
    let best: [number, number] = [0, -1];
    let from = -1;
    for (let i = 0; i < fraction.length; i++) {
      const clear = fraction[i] === 0 || isRule(i) || (fraction[i] > 0.1 && (isRule(i - 1) || isRule(i + 1)));
      if (!clear) from = -1;
      else {
        if (from < 0) from = i;
        if (i - from > best[1] - best[0]) best = [from, i];
      }
    }
    if (best[1] < 0) return null;
    const rules: number[] = [];
    for (let i = best[0]; i <= best[1]; i++) {
      if (isRule(i) && (!rules.length || (top + i) / scale - rules[rules.length - 1] > 6)) rules.push((top + i) / scale);
    }
    return { top: (top + best[0]) / scale + 3, bottom: (top + best[1]) / scale - 3, left: left + 4, right: right - 4, rules };
  };
  const mid = (box.left + box.right) / 2;
  const tries = [run(box.left, box.right), run(mid, box.right), run(box.left, mid)].filter(
    (b): b is NonNullable<typeof b> => b !== null && b.bottom - b.top > 9,
  );
  if (!tries.length) return null;
  // The most room, counting width less than height: lines of working are short.
  const best = tries.reduce((a, b) => ((b.bottom - b.top) * Math.sqrt(b.right - b.left) > (a.bottom - a.top) * Math.sqrt(a.right - a.left) ? b : a));
  return { page: box.page, ...best };
}

/** Lines wrapped to a width, measured in the handwriting font. */
function wrap(text: string, width: number, ctx: CanvasRenderingContext2D): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const tryLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(tryLine).width <= width || !line) line = tryLine;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * The working at the largest size that fits the space, each line's top given.
 * On lined paper the writing sits on the lines; otherwise it is spaced evenly.
 */
function fitWorking(lines: string[], space: Space, family: string, ctx: CanvasRenderingContext2D) {
  const width = space.right - space.left;
  if (space.rules.length >= 2) {
    const gaps = space.rules.slice(1).map((y, i) => y - space.rules[i]).sort((a, b) => a - b);
    const gap = gaps[Math.floor(gaps.length / 2)];
    const size = Math.min(13, Math.max(9, gap * 0.62));
    ctx.font = `${size}px ${family}`;
    const wrapped = lines.flatMap((l) => wrap(l, width, ctx));
    // The writing lines are evenly spaced: a line well past them is the
    // border of the answer box, not one to write on.
    const rules = [space.rules[0]];
    for (const y of space.rules.slice(1)) {
      if (y - rules[rules.length - 1] > gap * 1.5) break;
      rules.push(y);
    }
    // More to write than lines: carry on below them, as a pupil would.
    while (rules.length < wrapped.length && rules[rules.length - 1] + gap <= space.bottom) rules.push(rules[rules.length - 1] + gap);
    if (wrapped.length <= rules.length) {
      return { size, complete: true, placed: wrapped.map((text, i) => ({ text, top: rules[i] - size * 1.12 })) };
    }
  }
  const height = space.bottom - space.top;
  for (const size of WORK_SIZES) {
    ctx.font = `${size}px ${family}`;
    const wrapped = lines.flatMap((l) => wrap(l, width, ctx));
    if (wrapped.length * size * LINE_HEIGHT <= height) {
      return { size, complete: true, placed: wrapped.map((text, i) => ({ text, top: space.top + i * size * LINE_HEIGHT })) };
    }
  }
  const size = WORK_SIZES[WORK_SIZES.length - 1];
  ctx.font = `${size}px ${family}`;
  const wrapped = lines.flatMap((l) => wrap(l, width, ctx));
  const room = Math.max(1, Math.floor(height / (size * LINE_HEIGHT)));
  return {
    size,
    complete: room >= wrapped.length,
    placed: wrapped.slice(0, room).map((text, i) => ({ text, top: space.top + i * size * LINE_HEIGHT })),
  };
}

/**
 * An answer split into the values for a row of lines, in order: "2.07, 2.174,
 * 2.45, 2.6" over four lines, "(3, -2)" over the two inside a bracket. When the
 * count does not match, the whole answer goes on the first line.
 */
function inOrder(answer: string, count: number): string[] {
  const parts = answer
    .replace(/^\((.*)\)$/, "$1")
    .split(/\s*(?:,|;|\band\b)\s*/)
    .map((v) => v.trim())
    .filter(Boolean);
  return parts.length === count ? parts : [answer];
}

/** "x = -2, y = -3" → the value after "x =". */
function slotValue(answer: string, label: string): string | null {
  const m = handwritingText(answer).match(new RegExp(`(?:^|[^a-z])${label}\\s*=\\s*([^,;]+)`, "i"));
  return m ? m[1].trim() : null;
}

/** "(a)" of "1(a)", "(b)(ii)" of "3(b)(ii)"; empty for a whole question. */
const partLabel = (ref: string) => ref.replace(/^\d+/, "");
const questionOf = (ref: string) => ref.match(/^\d+/)?.[0] ?? ref;

/**
 * The writing space of the later parts of the same question, for a part with
 * no answer line and too little room of its own. Edexcel's and AQA's A-level
 * papers print a question's parts together, then leave one space for all of
 * them: a student writes "(a) …", "(b) …" one under another in it. A part
 * with its own answer line (every GCSE part) keeps to its own space.
 */
function sharedBoxes(plan: Placement[], k: number): Box[] {
  const p = plan[k];
  const page = p.working?.page ?? p.at?.page;
  if (p.answer || page === undefined || !partLabel(p.ref)) return [];
  const boxes: Box[] = [];
  for (const later of plan.slice(k + 1)) {
    if (questionOf(later.ref) !== questionOf(p.ref)) break;
    if (later.answer) break;
    if (later.working && later.working.page === page) boxes.push(later.working);
  }
  return boxes;
}

function notesFor(
  pageIndex: number,
  page: PdfPage,
  img: ImageData,
  scale: number,
  items: SolutionItem[],
  plan: Array<Placement & { fills: Fill[] }>,
  family: string,
  ctx: CanvasRenderingContext2D,
  leftovers: Map<number, Leftover>,
  /** How far down each writing space has been written, so parts sharing one stack in order. */
  used: Map<Box, number>,
): Note[] {
  const notes: Note[] = [];
  plan.forEach((p, k) => {
    const item = items[k];
    if (withheld(item)) return;
    const answerText = handwritingText(item.answer);

    if (p.tick && p.tick.page === pageIndex) notes.push({ kind: "tick", x: p.tick.x, y: p.tick.y });
    // A tree diagram's probabilities, each on its own dotted line, centred.
    for (const fill of p.fills.filter((f) => f.page === pageIndex)) {
      let size = 14;
      ctx.font = `${size}px ${family}`;
      while (ctx.measureText(fill.text).width > fill.w + 16 && size > 9) {
        size -= 0.5;
        ctx.font = `${size}px ${family}`;
      }
      const width = ctx.measureText(fill.text).width;
      notes.push({ kind: "text", x: fill.x + (fill.w - width) / 2, y: fill.y - size * 1.05, size, text: fill.text });
    }
    if (p.circle && p.circle.page === pageIndex) {
      notes.push({ kind: "circle", x: p.circle.x - 7, y: p.circle.y - p.circle.h - 4, w: p.circle.w + 14, h: p.circle.h + 10 });
    }

    // The working, and the answer with it when there is no line for the answer:
    // above the answer line, or below it where there is more room.
    // A filled-in tree diagram is its own answer, as on a pupil's paper; the
    // reasoning is under "Written out".
    const lines = p.fills.length >= 2 ? [] : item.working.map(handwritingText).filter(Boolean);
    if (!p.answer && !p.circle && !p.tick && !p.fills.length && answerText) lines.push(`Answer: ${answerText}`);
    const own = [p.working, p.spare].filter((b): b is Box => !!b && b.page === pageIndex);
    const shared = sharedBoxes(plan, k).filter((b) => b.page === pageIndex);
    if ((own.length || shared.length) && lines.length) {
      // Below anything already written in the space by an earlier part.
      const fitsIn = (boxes: Box[], label: string) =>
        boxes
          .map((box) => {
            const top = Math.max(box.top, used.get(box) ?? -Infinity);
            const space = box.bottom - top > 10 ? blankPart(img, scale, { ...box, top }) : null;
            const written = label && (used.has(box) || !own.includes(box)) ? [`${label} ${lines[0]}`, ...lines.slice(1)] : lines;
            return space ? { box, space, ...fitWorking(written, space, family, ctx) } : null;
          })
          .filter((f): f is NonNullable<typeof f> => f !== null);
      const mine = fitsIn(own, partLabel(item.ref));
      const others = fitsIn(shared, partLabel(item.ref));
      // A box of its own it fits in whole, at the largest size; then a later
      // part's space; failing both, the one that shows most.
      const best =
        mine.filter((f) => f.complete).sort((a, b) => b.size - a.size)[0] ??
        others.find((f) => f.complete) ??
        [...mine, ...others].sort((a, b) => b.placed.length - a.placed.length)[0];
      if (!best) leftovers.set(k, { item, why: "no room on the paper" });
      else {
        best.placed.forEach(({ text, top }) => notes.push({ kind: "text", x: best.space.left, y: top, size: best.size, text }));
        const last = best.placed[best.placed.length - 1];
        if (last) used.set(best.box, last.top + best.size * LINE_HEIGHT + 4);
        if (!best.complete) leftovers.set(k, { item, why: "more working than room" });
      }
    }

    // The answer, on its line.
    if (p.answer && p.answer.page === pageIndex && answerText) {
      const values = p.answer.slots?.length && p.answer.slots.every((s) => !s.label) ? inOrder(answerText, p.answer.slots.length) : null;
      const spots = p.answer.slots?.length
        ? p.answer.slots
            .map((s, i) => ({ ...s, text: (values ? values[i] : slotValue(item.answer, s.label)) ?? "" }))
            .filter((s) => s.text)
        : [
            {
              x: p.answer.x,
              y: p.answer.lines[0],
              maxRight: p.answer.maxRight,
              text: withoutPrinted(p.answer.insideBrackets ? answerText.replace(/^\((.*)\)$/, "$1") : answerText, p.answer.printed),
            },
          ];
      for (const spot of spots) {
        let size = 17;
        ctx.font = `${size}px ${family}`;
        while (ctx.measureText(spot.text).width > spot.maxRight - spot.x && size > 9) {
          size -= 0.5;
          ctx.font = `${size}px ${family}`;
        }
        const width = ctx.measureText(spot.text).width;
        // Still too long: start further left, keeping clear of the margin.
        const x = width > spot.maxRight - spot.x ? Math.max(page.width * 0.12, spot.maxRight - width) : spot.x;
        notes.push({ kind: "text", x, y: spot.y - size * 1.05, size, text: spot.text });
      }
    }
  });
  return notes;
}

export default function HandwrittenPaper({ paperId, items }: { paperId: string; items: SolutionItem[] }) {
  const [pages, setPages] = useState<PageView[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [leftovers, setLeftovers] = useState<Leftover[]>([]);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];
    const start = setTimeout(async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        const doc = await pdfjs.getDocument({ url: `/api/paper-pdf?paper=${encodeURIComponent(paperId)}` }).promise;
        if (cancelled) return;
        setTotal(doc.numPages);

        // The text of every page first: a part can end on a later page.
        const text: PdfPage[] = [];
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n);
          const vp = page.getViewport({ scale: 1 });
          const content = await page.getTextContent();
          text.push({
            width: vp.width,
            height: vp.height,
            // Through the viewport, which allows for a page whose area does not
            // start at 0 (many Edexcel papers): read directly, everything on
            // such a page landed about 30 points too high.
            items: content.items.flatMap((it) => {
              if (!("str" in it)) return [];
              const [x, y] = vp.convertToViewportPoint(it.transform[4], it.transform[5]);
              return [{ str: it.str, x, y, w: it.width, h: it.height }];
            }),
          });
        }
        const plan = planPlacements(text, items.map((i) => i.ref)).map((p, k) => ({
          ...p,
          circle: findCircle(text, p, items[k].answer.replace(/\$/g, "")),
          tick: findTick(text, p, items[k].answer.replace(/\$/g, "")),
          fills: findTreeFills(text, p.ref, handwritingText([items[k].answer, ...items[k].working].join(" "))),
        }));

        const family = hand.style.fontFamily;
        await document.fonts.load(`16px ${family}`);
        const ctx = document.createElement("canvas").getContext("2d")!;
        const left = new Map<number, Leftover>();
        const used = new Map<Box, number>();
        plan.forEach((p, k) => {
          if (!withheld(items[k]) && !p.working && !p.answer && !p.circle && !p.tick && !p.fills.length && !sharedBoxes(plan, k).length) {
            left.set(k, { item: items[k], why: p.at ? "no room on the paper" : "not found on the paper" });
          }
        });

        for (let n = 1; n <= doc.numPages; n++) {
          if (cancelled) return;
          const page = await doc.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const scale = RENDER_WIDTH / base.width;
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          const c = canvas.getContext("2d", { willReadFrequently: true })!;
          c.fillStyle = "#ffffff";
          c.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: c, viewport, canvas }).promise;
          const img = c.getImageData(0, 0, canvas.width, canvas.height);
          const notes = notesFor(n - 1, text[n - 1], img, scale, items, plan, family, ctx, left, used);
          const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
          if (!blob || cancelled) return;
          const url = URL.createObjectURL(blob);
          urls.push(url);
          setPages((prev) => [...prev, { width: base.width, height: base.height, image: url, notes }]);
        }
        if (!cancelled) {
          setLeftovers([...left.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v));
          setDone(true);
        }
      } catch (err) {
        if (!cancelled) setError((err as Error).message || "The paper could not be shown.");
      }
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(start);
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [paperId, items]);

  if (error) {
    return (
      <p role="alert" className="text-center py-12 text-gray-700">
        The paper could not be shown here ({error}). The written-out solutions are under &ldquo;Written out&rdquo;.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {pages.map((p, i) => (
        <div
          key={i}
          className="handwritten-page relative mx-auto w-full max-w-[860px] shadow-md bg-white print-avoid"
          style={{ aspectRatio: `${p.width} / ${p.height}`, containerType: "inline-size" }}
          data-page={i + 1}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.image} alt={`Page ${i + 1} of the question paper`} className="absolute inset-0 w-full h-full" />
          {p.notes.map((note, j) =>
            note.kind === "tick" ? (
              <svg
                key={j}
                className="absolute overflow-visible"
                style={{ left: `${(note.x / p.width) * 100}%`, top: `${(note.y / p.height) * 100}%`, width: `${(16 / p.width) * 100}%`, height: `${(14 / p.height) * 100}%` }}
                viewBox="0 0 16 14"
                aria-label="ticked"
              >
                <path d="M1.5 7.5 L6 12 L14.5 1.5" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : note.kind === "text" ? (
              <span
                key={j}
                className={`${hand.className} absolute whitespace-nowrap leading-none`}
                style={{
                  left: `${(note.x / p.width) * 100}%`,
                  top: `${(note.y / p.height) * 100}%`,
                  fontSize: `${(note.size / p.width) * 100}cqw`,
                  color: INK,
                }}
              >
                {note.text}
              </span>
            ) : (
              <svg
                key={j}
                className="absolute overflow-visible"
                style={{
                  left: `${(note.x / p.width) * 100}%`,
                  top: `${(note.y / p.height) * 100}%`,
                  width: `${(note.w / p.width) * 100}%`,
                  height: `${(note.h / p.height) * 100}%`,
                }}
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-label="circled answer"
              >
                <ellipse cx="50" cy="50" rx="49" ry="47" fill="none" stroke={INK} strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
              </svg>
            ),
          )}
        </div>
      ))}

      {!done && (
        <div className="print-hide flex items-center justify-center gap-2 py-6 text-sm text-gray-500" role="status">
          <Loader2 size={16} className="animate-spin" />
          {total ? `Writing on page ${Math.min(pages.length + 1, total)} of ${total}…` : "Opening the question paper…"}
        </div>
      )}

      {done && leftovers.length > 0 && (
        <section className="mx-auto max-w-[860px] rounded-xl border border-gray-200 p-5">
          <h2 className="font-bold text-gray-900">More working</h2>
          <p className="text-sm text-gray-600 mt-1">These did not fit on the paper, or have no space for writing on it.</p>
          <ol className="mt-4 space-y-4">
            {leftovers.map(({ item }) => (
              <li key={item.ref}>
                <p className="font-semibold text-gray-900">Question {item.ref}</p>
                <ol className="mt-1 space-y-0.5 text-sm text-gray-800 list-decimal list-inside">
                  {item.working.map((step, i) => (
                    <li key={i}>
                      <InlineMath text={step} />
                    </li>
                  ))}
                </ol>
                <p className="mt-1 text-sm font-semibold">
                  Answer: <InlineMath text={item.answer} />
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

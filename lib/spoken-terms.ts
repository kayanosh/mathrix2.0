/**
 * Which term on the board the teacher is talking about right now.
 *
 * A teacher explaining "that 7 is in the way, so subtract 7 from both sides"
 * touches the 7 as they say it — first the one in the line above, then the one
 * they have just written. That is what this decides: given the terms visible on
 * the board (in reading order) and the word being spoken, which term the pen
 * should be on.
 *
 * It differs from teacherTargetIndex in lib/teacher-pointer.ts on purpose. That
 * one walks a fixed, authored list of anchors in order and must visit all of
 * them, which suits a column method where every cell is written in turn. A line
 * of algebra has no such order: most of its terms are never mentioned, and
 * sweeping the pen across the ones that are not would point at things the
 * teacher is not talking about. So here a term is only ever chosen because its
 * own value was spoken.
 */
import { normalizedWords } from "@/lib/teacher-pointer";

/** Words that are also single letters, and so cannot be taken as an unknown. */
const NOT_A_VARIABLE = new Set(["a", "i"]);

/** How far ahead the pen may move to a term that is about to be mentioned. */
const ANTICIPATION_WORDS = 5;

/**
 * "−7", "+ 7" and "7" are the same term. Lower-cased because the narration's
 * words are, so a board that writes X is still found when the teacher says "x".
 */
export function normaliseTermLabel(text: string): string {
  return String(text || "")
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/^[+\-−–]+/, "")
    .replace(/[.,;:]+$/, "");
}

/** A label the pen can meaningfully point at: a number or a single unknown. */
export function isPointableTerm(label: string): boolean {
  return /^\d+(?:\.\d+)?$/.test(label) || /^[a-zA-Z]$/.test(label);
}

/** What is known about a term on the board, beyond what it says. */
export interface TermDetail {
  /** Which line it is on. Any numbers; equal means the same line. */
  line?: number;
  /** Written under a fraction bar. */
  under?: boolean;
  /** The sign written in front of it: the 3 of "− 3". */
  sign?: "+" | "-";
  /** A number with a letter written straight after it: the 3 of 3x. */
  coefficient?: boolean;
}

interface Mention {
  /** Index into the narration's whitespace-separated words. */
  word: number;
  /** Index into the term list. */
  term: number;
}

/**
 * Words that sit between the terms of one piece of maths when it is read out:
 * "3 over x", "5 x squared minus 10 x plus 3, equals 0", "10 plus or minus the
 * square root of 40, all over 10". While only these separate two spoken terms,
 * the teacher is still reading the same expression.
 */
const MATHS_WORDS = new Set([
  "over", "plus", "minus", "times", "equals", "equal", "squared", "cubed", "the", "square",
  "cube", "root", "of", "all", "bracket", "brackets", "divided", "multiplied", "by", "power",
  "open", "close", "or", "negative", "point", "a", "+", "-", "=", "×", "÷", "/",
]);

/**
 * A term spoken more than this many words after the last is a new thought.
 * Long enough for "x equals minus b plus or minus the square root of b squared
 * minus 4 a c", which is thirteen words from the x to the 4.
 */
const MAX_WORDS_BETWEEN = 18;

/** How many written terms may go unsaid between two spoken ones ("x equals … 4 a c"). */
const MAX_TERMS_SKIPPED = 2;

interface Spoken {
  word: number;
  label: string;
  /** Said as what something is divided by: "dividing by 10", "over 5". */
  divisor: boolean;
  /** Said with a sign or as something added or taken away: "minus 3", "adding 3". */
  sign: "+" | "-" | null;
}

/**
 * The narration cut into phrases of maths: each is the terms of one expression,
 * in the order they are said. A term said on its own is a phrase of one.
 */
function spokenPhrases(known: Set<string>, narration: string): Spoken[][] {
  const tokens = narration.split(/\s+/).filter(Boolean);
  const phrases: Spoken[][] = [];
  let open: Spoken[] | null = null;
  let since = 0;
  // A number has been read that is written nowhere on the board, so what is
  // being read is not what is written. "The square root of 40 equals the square
  // root of 4 times 10": there is no 4, and the 10 that followed sent the pen
  // to an unrelated 10. The rest of the expression is not pointed at.
  let offBoard = false;

  tokens.forEach((token, word) => {
    const cleaned = normalizedWords(token).map(normaliseTermLabel).filter(Boolean);
    const label = cleaned.find((w) => !NOT_A_VARIABLE.has(w) && known.has(w));
    const endsSentence = /[.!?:;]["')\]]*$/.test(token);

    // An expression can begin with a number that is not on the board: "both
    // sides of 5 x minus 3, equals 2 x plus 9", read out beside x = 12/3. It is
    // then not what is written, and none of it is pointed at. That one sent the
    // pen to the x and the 3 of 12/3.
    const strayNumber = !label && cleaned.some((w) => /^\d/.test(w));
    if (!open && strayNumber) {
      open = [];
      offBoard = true;
      since = 0;
    } else if (label && open && offBoard) {
      since = 0;
    } else if (label) {
      const before = tokens.slice(Math.max(0, word - 4), word).map((t) => t.toLowerCase().replace(/[^a-z]/g, ""));
      const previous = before[before.length - 1] ?? "";
      const divisor = previous === "over" || (previous === "by" && before.some((w) => w.startsWith("divid")));
      const sign = /^(?:minus|subtract\w*|negative|away)$/.test(previous)
        ? "-"
        : /^(?:plus|add\w*)$/.test(previous)
          ? "+"
          : null;
      const spoken: Spoken = { word, label, divisor, sign };
      if (open) open.push(spoken);
      else {
        open = [spoken];
        phrases.push(open);
      }
      since = 0;
    } else if (open) {
      // A number or letter that is not on the board ("b", "4 a c") is still
      // maths being read; any other word ends the expression.
      const stillMaths =
        cleaned.length > 0 && cleaned.every((w) => MATHS_WORDS.has(w) || isPointableTerm(w));
      if (cleaned.some((w) => /^\d/.test(w))) offBoard = true;
      since += 1;
      if (!stillMaths || since > MAX_WORDS_BETWEEN) open = null;
    }
    if (endsSentence) open = null;
    if (!open) offBoard = false;
  });
  return phrases.filter((phrase) => phrase.length > 0);
}

interface Placement {
  /** For each spoken term of the phrase, the board term it lands on, or -1. */
  terms: number[];
  matched: number;
  score: number;
}

/**
 * Every place on the board where a phrase is written, best first.
 *
 * A place is a run of terms on ONE line that carries the phrase's terms in the
 * order they are said. The more of the phrase it carries, and the closer
 * together, the better: "3 over x" is the 3 with the x under it, not a 3 here
 * and an x somewhere else.
 */
function placements(labels: string[], lines: number[], phrase: Spoken[]): Placement[] {
  const found: Placement[] = [];
  const seen = new Set<string>();
  for (let start = 0; start < labels.length; start++) {
    const terms = new Array<number>(phrase.length).fill(-1);
    let at = start;
    let first = -1;
    let last = -1;
    let matched = 0;
    for (let i = 0; i < phrase.length; i++) {
      for (let j = at; j < labels.length && j <= at + MAX_TERMS_SKIPPED; j++) {
        if (lines[j] !== lines[start]) break;
        // The first term of a place must be the one it starts on.
        if (first === -1 && j !== start) break;
        if (labels[j] === phrase[i].label) {
          terms[i] = j;
          if (first === -1) first = j;
          last = j;
          at = j + 1;
          matched += 1;
          break;
        }
      }
    }
    if (matched < 2) continue;
    const key = terms.join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    const unsaid = last - first + 1 - matched;
    found.push({ terms, matched, score: matched * 100 - unsaid * 3 });
  }
  return found.sort((a, b) => b.score - a.score || a.terms.find((t) => t >= 0)! - b.terms.find((t) => t >= 0)!);
}

/**
 * Every place the narration names a term, in spoken order.
 *
 * Maths read out as a phrase goes, whole, to where that phrase is written.
 * This is what keeps the pen on the right x when a line has several. With
 * 3/x + 5x = 10 above and 3 + 5x² = 10x being written:
 *
 *   "…to remove 3 over x"                      the 3 and the x under it
 *   "5 x squared minus 10 x plus 3, equals 0"  along the new line, in order
 *
 * Matching each spoken term to "the next one like it on the board", which is
 * what this used to do, sent the first to the x of 5x and read the second out
 * along the line above.
 *
 * A phrase said a second time moves on only if it is written again just as
 * fully somewhere else ("subtract 2 x … subtracting 2 x": the 2x above, then
 * the 2x just written). "x equals 10 plus the square root of 40, all over 10
 * and x equals 10 minus the square root of 40, all over 10" is one line read
 * twice, and the pen stays on it.
 *
 * A term said on its own:
 *   an unknown goes to where the pen last touched it, or its first appearance.
 *   It does not move on from x to x: said alone, "x" is the unknown, not one
 *   particular x, and walking along them pointed at a different x each time.
 *   A number goes by what is said with it. "Minus 3" is a 3 with a minus sign
 *   in front, not the 3 of 3x; "adding 3" is the "+ 3"; "dividing by 10" is
 *   the 10 under the bar. Said with a sign it moves on each time ("that 7 …
 *   subtract 7": the 7 above, then the 7 just written). Said bare it stays
 *   where the pen last touched it, or goes to the first one that is not the
 *   number in front of a letter.
 *
 * `details` says what is known about each term: its line, whether it is under
 * a fraction bar, its sign, whether a letter follows it. A phrase is never
 * matched across two lines. Left out, the terms are taken as one line and
 * nothing more is known about them.
 */
export function termMentions(labels: string[], narration: string, details?: TermDetail[]): Mention[] {
  const clean = labels.map((raw) => {
    const label = normaliseTermLabel(raw);
    return isPointableTerm(label) ? label : "";
  });
  const about = details && details.length === labels.length ? details : labels.map(() => ({}) as TermDetail);
  const lineOf = about.map((d) => d.line ?? 0);
  const byLabel = new Map<string, number[]>();
  clean.forEach((label, index) => {
    if (label) byLabel.set(label, [...(byLabel.get(label) || []), index]);
  });
  if (byLabel.size === 0) return [];

  const saidAlone = new Map<string, number>();
  const lastTouched = new Map<string, number>();
  const phraseSaid = new Map<string, number>();
  const mentions: Mention[] = [];
  // The furthest line the explanation has reached. Once the teacher is reading
  // the line just written, a number said again is the one on that line: "the
  // pair minus 6 and 1", said after reading (x − 6)(x + 1), went back up to the
  // −6 of x² − 5x − 6 on the line above. Watched, not supposed.
  let reached = -Infinity;

  const touch = (word: number, label: string, term: number) => {
    lastTouched.set(label, term);
    reached = Math.max(reached, lineOf[term]);
    mentions.push({ word, term });
  };

  /** The candidates on the line reached or after it; all of them if none are. */
  const onward = (list: number[]) => {
    const ahead = list.filter((c) => lineOf[c] >= reached);
    return ahead.length > 0 ? ahead : list;
  };

  const alone = ({ word, label, divisor, sign }: Spoken) => {
    const candidates = onward(byLabel.get(label)!);
    if (/^[a-z]$/.test(label)) {
      touch(word, label, lastTouched.get(label) ?? candidates[0]);
      return;
    }
    const underneath = divisor ? candidates.find((c) => about[c].under) : undefined;
    if (underneath !== undefined) {
      touch(word, label, underneath);
      return;
    }
    if (sign) {
      // The ones written with that sign, if any are; otherwise whichever comes
      // next, as when nothing is known about signs at all.
      const signed = candidates.filter((c) => about[c].sign === sign);
      const pool = signed.length > 0 ? signed : candidates;
      const nth = saidAlone.get(label) ?? 0;
      saidAlone.set(label, nth + 1);
      touch(word, label, pool[Math.min(signed.length > 0 ? 0 : nth, pool.length - 1)]);
      return;
    }
    const before = lastTouched.get(label);
    if (before !== undefined && candidates.includes(before)) {
      touch(word, label, before);
      return;
    }
    saidAlone.set(label, (saidAlone.get(label) ?? 0) + 1);
    touch(word, label, candidates.find((c) => !about[c].coefficient) ?? candidates[0]);
  };

  for (const phrase of spokenPhrases(new Set(byLabel.keys()), narration)) {
    const places = phrase.length > 1 ? placements(clean, lineOf, phrase) : [];
    if (places.length === 0) {
      phrase.forEach(alone);
      continue;
    }
    const key = phrase.map((s) => s.label).join(" ");
    const nth = phraseSaid.get(key) ?? 0;
    phraseSaid.set(key, nth + 1);
    const asGood = places.filter((p) => p.score === places[0].score);
    const place = asGood[Math.min(nth, asGood.length - 1)];
    phrase.forEach((spoken, i) => {
      if (place.terms[i] >= 0) touch(spoken.word, spoken.label, place.terms[i]);
      else alone(spoken);
    });
  }
  return mentions.sort((a, b) => a.word - b.word);
}

/**
 * The term the pen should be on while word `activeWord` is spoken, or -1 when
 * the narration is not (and is not about to be) talking about any term — in
 * which case the caller falls back to pointing at the line as a whole.
 */
export function spokenTermIndex(
  labels: string[],
  narration: string,
  activeWord: number,
  details?: TermDetail[],
): number {
  const mentions = termMentions(labels, narration, details);
  if (mentions.length === 0) return -1;
  const current = Math.max(0, activeWord);

  let chosen = -1;
  for (const mention of mentions) {
    if (mention.word <= current) chosen = mention.term;
  }
  if (chosen !== -1) return chosen;

  // Nothing mentioned yet. Move early to the first term if it is coming up, as
  // a teacher's hand arrives just before the word does.
  const first = mentions[0];
  return first.word - current <= ANTICIPATION_WORDS ? first.term : -1;
}

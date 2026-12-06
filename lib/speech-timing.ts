/**
 * When each word of a narration is spoken, from the voice's own timings.
 *
 * ElevenLabs returns, with the audio, the time at which every character of the
 * text is spoken. The whiteboard used to guess instead: it spread a sentence's
 * time evenly over its words (from a separate transcription), and when that
 * transcription split the text differently it spread the whole clip evenly. A
 * long word, a pause or a number read out as several words then put the
 * highlight, and the pen that follows it, on the wrong word. With the
 * character times the word is known exactly.
 *
 * Shared by the server (which turns the timings into word start times and
 * caches them with the clip) and the browser (which plays them back). Pure.
 */
import { forVoice } from "./speech-text";

/** A narration's words, as the caption, the highlight and the pen count them. */
export function narrationWords(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

/**
 * The start time, in milliseconds, of every word of `text`, from the
 * character times of the text the voice was given (forVoice(text)).
 *
 * The voice's characters are matched to the text's in order, skipping any it
 * left out or changed, so a small difference (a normalised symbol, a dropped
 * space) shifts nothing after it. A word none of whose characters could be
 * matched takes the time halfway between its neighbours.
 */
export function wordStartTimes(text: string, chars: string[], startsSec: number[]): number[] {
  const spoken = forVoice(text);
  const words = narrationWords(text);
  if (words.length === 0) return [];

  // Where each word of the spoken text starts and ends.
  const spans: Array<[number, number]> = [];
  const re = /\S+/g;
  for (let m = re.exec(spoken); m; m = re.exec(spoken)) spans.push([m.index, m.index + m[0].length]);

  // Time of each spoken character, found by walking both in order.
  const charTime = new Array<number | undefined>(spoken.length);
  let a = 0;
  for (let s = 0; s < spoken.length && a < chars.length; s++) {
    // Look a little ahead in the voice's characters for this one.
    let found = -1;
    for (let k = a; k < Math.min(chars.length, a + 4); k++) {
      if (chars[k] === spoken[s]) {
        found = k;
        break;
      }
    }
    if (found >= 0) {
      charTime[s] = startsSec[found] * 1000;
      a = found + 1;
    }
  }

  const starts: Array<number | undefined> = spans.map(([from, to]) => {
    for (let i = from; i < to; i++) if (charTime[i] !== undefined) return charTime[i];
    return undefined;
  });
  // Spoken and caption have the same words (forVoice only removes an invisible
  // marker), but never trust that blindly.
  return fillWordTimes(words.map((_, i) => starts[i]));
}

/** Fill the words with no time between their neighbours, and keep the times in order (ms). */
export function fillWordTimes(out: Array<number | undefined>): number[] {
  for (let i = 0; i < out.length; i++) {
    if (out[i] !== undefined) continue;
    let next = i + 1;
    while (next < out.length && out[next] === undefined) next++;
    const before = i > 0 ? out[i - 1]! : 0;
    const after = next < out.length ? out[next]! : before + (next - i + 1) * 300;
    for (let k = i; k < next; k++) out[k] = before + ((after - before) * (k - i + 1)) / (next - i + 1);
    i = next - 1;
  }
  const times = out as number[];
  for (let i = 1; i < times.length; i++) if (times[i] < times[i - 1]) times[i] = times[i - 1];
  return times.map((t) => Math.round(t));
}

const DIGIT_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
export const plainToken = (word: string) => {
  const t = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  const n = DIGIT_WORDS.indexOf(t);
  return n >= 0 ? String(n) : t;
};

/**
 * The start time (ms) of each word of `text`, from a transcription's word
 * times (Whisper), for clips whose voice gave no timings of its own.
 *
 * A transcription does not always split the text the same way: "62,403" comes
 * back as "62" and "403", and a word can be misheard. So its words are matched
 * to the text's in order, a few ahead at most; a number split into pieces
 * takes the time of its first piece; and a word with no match takes a time
 * between its neighbours. Nothing after a mismatch is thrown out of step.
 */
export function wordTimesFromTranscript(text: string, heard: Array<{ word: string; start: number }>): number[] {
  const words = narrationWords(text);
  const tokens = heard.map((h) => ({ token: plainToken(h.word), ms: h.start * 1000 }));
  const out: Array<number | undefined> = [];
  let j = 0;
  for (const word of words) {
    const want = plainToken(word);
    let found = -1;
    if (want) {
      for (let k = j; k < Math.min(tokens.length, j + 4); k++) {
        const got = tokens[k].token;
        if (got && (got === want || (want.startsWith(got) && /^\d+$/.test(got)))) {
          found = k;
          break;
        }
      }
    }
    if (found < 0) {
      out.push(undefined);
      continue;
    }
    out.push(tokens[found].ms);
    // The rest of a number heard in pieces ("62" then "403").
    let rest = want.slice(tokens[found].token.length);
    j = found + 1;
    while (rest && j < tokens.length && tokens[j].token && rest.startsWith(tokens[j].token)) {
      rest = rest.slice(tokens[j].token.length);
      j++;
    }
  }
  return fillWordTimes(out);
}

/**
 * The word being spoken at `elapsedMs`: the last whose start has passed.
 * `leadMs` moves it a little early, so the pen, which takes a moment to glide
 * across, arrives as the word is said rather than after.
 */
export function wordAtTime(starts: number[], elapsedMs: number, leadMs = 0): number {
  if (starts.length === 0) return -1;
  const t = elapsedMs + leadMs;
  let lo = 0;
  let hi = starts.length - 1;
  if (t < starts[0]) return 0;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= t) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

export interface CharacterAlignment {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds?: number[];
}

/**
 * Character timings collected across a streamed clip. Each chunk brings the
 * characters spoken in it. Whether a chunk's times count from the start of the
 * clip or from the start of the chunk is not documented, so both are handled:
 * a chunk whose first time is earlier than where the last one ended is taken
 * to count from its own start, and is moved along by the time spoken so far.
 */
export class AlignmentCollector {
  readonly chars: string[] = [];
  readonly starts: number[] = [];
  private end = 0;

  add(alignment: CharacterAlignment | null | undefined): void {
    if (!alignment || !Array.isArray(alignment.characters) || alignment.characters.length === 0) return;
    const starts = alignment.character_start_times_seconds ?? [];
    const ends = alignment.character_end_times_seconds ?? starts;
    const relative = this.chars.length > 0 && (starts[0] ?? 0) + 0.02 < this.end;
    const offset = relative ? this.end : 0;
    alignment.characters.forEach((c, i) => {
      this.chars.push(c);
      this.starts.push((starts[i] ?? starts[starts.length - 1] ?? 0) + offset);
    });
    const last = ends[ends.length - 1] ?? starts[starts.length - 1] ?? 0;
    this.end = Math.max(this.end, last + offset);
  }
}

/**
 * Splits a stream of JSON objects into whole objects, whether they come one
 * per line or run together, and however the network cut them up.
 */
export class JsonObjectSplitter {
  private buffer = "";

  push(text: string): unknown[] {
    this.buffer += text;
    const out: unknown[] = [];
    let depth = 0;
    let inString = false;
    let escaped = false;
    let start = -1;
    let consumed = 0;
    for (let i = 0; i < this.buffer.length; i++) {
      const c = this.buffer[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (c === "\\") escaped = true;
        else if (c === '"') inString = false;
        continue;
      }
      if (c === '"') inString = true;
      else if (c === "{") {
        if (depth === 0) start = i;
        depth++;
      } else if (c === "}") {
        depth--;
        if (depth === 0 && start >= 0) {
          try {
            out.push(JSON.parse(this.buffer.slice(start, i + 1)));
          } catch {
            /* a malformed object is skipped */
          }
          consumed = i + 1;
          start = -1;
        }
      }
    }
    this.buffer = this.buffer.slice(consumed);
    return out;
  }
}

/**
 * Which written word (on the board) each spoken word is, matched in order:
 * the narration and the board's sentence are usually the same words, but the
 * narration can add some ("This is called…") or say a symbol as words. A
 * spoken word with no written match within a few words is null.
 */
export function matchSpokenToShown(spoken: string[], shown: string[]): Array<number | null> {
  const want = shown.map(plainToken);
  const out: Array<number | null> = [];
  let j = 0;
  for (const word of spoken) {
    const token = plainToken(word);
    let found: number | null = null;
    if (token) {
      for (let k = j; k < Math.min(want.length, j + 6); k++) {
        if (want[k] === token) {
          found = k;
          break;
        }
      }
    }
    out.push(found);
    if (found !== null) j = found + 1;
  }
  return out;
}

/** The written word to point at for spoken word `index`: its own match, or the last one before it. */
export function shownWordFor(matches: Array<number | null>, index: number): number | null {
  for (let i = Math.min(index, matches.length - 1); i >= 0; i--) if (matches[i] !== null) return matches[i];
  return null;
}

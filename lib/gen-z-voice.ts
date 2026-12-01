/**
 * Mr Mathrix talks the way a teenager's favourite young tutor would: relaxed,
 * a little playful, on their side. This is where that voice is described and
 * where it is added.
 *
 * Two things carry it:
 *
 *   1. GEN_Z_VOICE_RULES is given to the model with the plain-English rules,
 *      so what it writes has the voice in it.
 *   2. genZBoard gives an opener and a closer to any answer that has none.
 *      Many lessons are not written by the model at all: the step builders
 *      write them from templates, and saved answers were written before this.
 *
 * The maths is never touched. The slang goes in the reactions around it, the
 * way a tutor says "bet" before, not instead of, "take 7 from both sides".
 *
 * It is for secondary pupils. The primary levels and the school (KS2) lessons
 * keep plain wording: those are read by nine-year-olds, often with a teacher.
 */

/** The levels that get the voice. Nothing chosen means GCSE. */
export function usesGenZVoice(level?: string | null, options: { teacherMode?: boolean } = {}): boolean {
  if (options.teacherMode) return false;
  return level !== "KS1" && level !== "KS2";
}

export const GEN_Z_VOICE_RULES = `GEN-Z VOICE — HOW YOU SOUND (this sits on top of the plain English rules; it never replaces them):
You talk like a young tutor a teenager actually wants to listen to: relaxed, a bit playful, always on their side.
• Slang goes in the reactions, never in the maths. The sentence that says what to do stays plain and exact: "Take $7$ from both sides." The reaction beside it carries the flavour: "Bet. That $+7$ is in the way."
• Use it lightly: in the intro, in the conclusion, and in about one step in three. Most sentences have none. Never two slang words in one sentence. These short reactions are allowed even though filler is not.
• Words you can use: bet, say less, lock in, let's cook, we cooked, lowkey, no cap, for real, not gonna lie, big brain, clutch, that's fire, vibe check (when checking an answer), sus (something that looks wrong), glow-up (simplifying), main character (the thing we want on its own), ghosted (a term that cancels out), easy W, that's a W.
• Write every word in full so it can be read aloud: "for real" and "not gonna lie", never "fr", "ngl", "tbh". No emoji.
• "W" and "L" only in the conclusion, never in a step: in a step a lone letter looks like part of the maths.
• Never: swearing, anything crude, "skibidi", "rizz", "gyatt", "sigma", put-downs, or telling the pupil they are "cooked". Stay kind: a mistake is "easy to do", never embarrassing.
• Every maths word, number and symbol is exactly what a teacher would write. Slang never stands in for a maths word and never goes inside $...$.
• Sentences are still under 15 words, still one idea each, and still say the numbers.
In this voice:
  intro: "Bet. We need $x$ on its own, so let's lock in."
  a step: "That $+7$ is in the way. Take $7$ from both sides."
  a step: "Lowkey the hard part is done. Now divide both sides by $3$."
  a check: "Vibe check: $3 \\times 6 + 7 = 25$. It works."
  conclusion: "So $x = 6$. Easy W."
Any EXAMPLE further down was written before this voice. Copy its structure and its maths, not its wording.`;

/** Words that show a line already has the voice, so nothing is added to it. */
const SLANG =
  /\b(?:bet|say less|lock(?:ed)? in|let'?s cook|we cooked|cooked that|lowkey|no cap|for real|not gonna lie|big brain|clutch|that'?s fire|vibe check|sus|glow-?up|main character|ghosted|easy w|that'?s a w)\b/i;

export function hasSlang(text: string): boolean {
  return SLANG.test(text);
}

const OPENERS = ["Bet.", "Say less.", "Okay, let's lock in.", "Alright, let's cook.", "Bet, let's lock in."];
const CLOSERS = ["Easy W.", "That's a W.", "No cap, you cooked that.", "Big brain energy, for real.", "Lowkey easy once you see it."];

/** Said before the middle step of a lesson. True of any step, so it fits wherever it lands. */
const REACTIONS = ["Stay locked in for this one.", "This step is clutch.", "Not gonna lie, this is the key step.", "Lowkey this is the big one."];

/** The same seed always picks the same line, so an answer reads the same each time it is sent. */
function pick(lines: string[], seed: string, salt: string): string {
  let h = 2166136261;
  for (const ch of `${salt}|${seed}`) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 16777619);
  }
  return lines[(h >>> 0) % lines.length];
}

const endsSentence = (text: string) => /[.!?]["')\]]?$/.test(text.trim());

type Step = Record<string, unknown>;

/**
 * A lesson's steps with one reaction before the middle one, in each of the
 * named fields that step has. Short lessons, and ones that already have the
 * voice somewhere, are returned as they are.
 */
function reactInTheMiddle<S extends Step>(steps: S[], fields: string[], reaction: string): S[] {
  if (steps.length < 3) return steps;
  const said = (step: Step) => fields.some((f) => typeof step[f] === "string" && hasSlang(step[f] as string));
  if (steps.some(said)) return steps;
  const middle = Math.floor(steps.length / 2);
  return steps.map((step, i) => {
    if (i !== middle) return step;
    const out: Step = { ...step };
    for (const f of fields) {
      if (typeof step[f] === "string" && (step[f] as string).trim()) out[f] = `${reaction} ${(step[f] as string).trim()}`;
    }
    return out as S;
  });
}

/**
 * An answer with the voice in its first and last lines, and once in the middle
 * of its steps.
 *
 * A line that already has slang in it is left as it is, as is an empty one.
 * Only words are added, and only in front of or after what is there: no
 * number, symbol or line of working is changed.
 */
export function genZBoard<T extends { intro?: unknown; conclusion?: unknown; blocks?: unknown; teachingSteps?: unknown }>(
  board: T,
  seed: string,
): T {
  if (!board || typeof board !== "object") return board;
  const out: T = { ...board };

  if (typeof board.intro === "string" && board.intro.trim() && !hasSlang(board.intro)) {
    out.intro = `${pick(OPENERS, seed, "open")} ${board.intro.trim()}`;
  }
  if (typeof board.conclusion === "string" && board.conclusion.trim() && !hasSlang(board.conclusion)) {
    const text = board.conclusion.trim();
    out.conclusion = `${text}${endsSentence(text) ? "" : "."} ${pick(CLOSERS, seed, "close")}`;
  }

  const reaction = pick(REACTIONS, seed, "middle");
  // What is spoken in the lesson…
  if (Array.isArray(board.teachingSteps)) {
    out.teachingSteps = reactInTheMiddle(board.teachingSteps as Step[], ["narration", "explanation"], reaction) as T["teachingSteps"];
  }
  // … and what is read on the page, when the two are not the same steps.
  if (Array.isArray(board.blocks)) {
    let done = false;
    out.blocks = (board.blocks as Step[]).map((block) => {
      if (done || block?.type !== "equation_steps" || !Array.isArray(block.steps)) return block;
      done = true;
      const steps = reactInTheMiddle(block.steps as Step[], ["explanation"], reaction);
      return steps === block.steps ? block : { ...block, steps };
    }) as T["blocks"];
    if ((out.blocks as Step[]).every((b, i) => b === (board.blocks as Step[])[i])) out.blocks = board.blocks as T["blocks"];
  }
  return out;
}

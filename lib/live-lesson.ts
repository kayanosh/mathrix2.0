/**
 * The daily live lesson: an hour with Mr Mathrix on one topic, every day, for
 * the Unlimited plan.
 *
 *   6pm to 7pm, UK time. Four parts of 15 minutes, one subtopic each. A part is
 *   a full narrated whiteboard lesson (about ten minutes: what you'll learn, the
 *   main idea, worked examples, a question done together, questions to try, the
 *   usual mistakes and a recap), then time to try its questions and ask
 *   Mr Mathrix about anything that wasn't clear.
 *
 * Everyone watching is in the same part at the same time; someone who joins
 * late joins the part that is on, and can go back to the earlier ones. After
 * 7pm the whole hour can be watched again until midnight.
 *
 * The day's topic comes from a two-week rotation of GCSE topics. Every part is
 * a subtopic that has a teaching plan (lib/topic-plans), and every lesson is
 * built and checked by lib/topic-lesson.ts, the same as "Teach me a topic".
 * They are prepared ahead, in the afternoon (vercel.json runs
 * /api/live/prepare), so the lesson is ready at six.
 */

export const LIVE_TIME_ZONE = "Europe/London";
/** Minutes after midnight, UK time. */
export const LIVE_START_MINUTE = 18 * 60;
export const LIVE_PART_MINUTES = 15;
export const LIVE_PARTS = 4;
export const LIVE_END_MINUTE = LIVE_START_MINUTE + LIVE_PART_MINUTES * LIVE_PARTS;

export interface LiveTopic {
  title: string;
  /** One subtopic for each part, in teaching order. */
  parts: [string, string, string, string];
}

/** Fourteen days, then it starts again. */
export const LIVE_TOPICS: LiveTopic[] = [
  { title: "Fractions, decimals and percentages", parts: ["Fractions", "Decimals", "Percentages", "Rounding and estimation"] },
  { title: "Brackets and equations", parts: ["Expanding brackets", "Factorising", "Solving equations", "Inequalities"] },
  { title: "Ratio and proportion", parts: ["Ratio", "Sharing in a ratio", "Direct proportion", "Inverse proportion"] },
  { title: "Right-angled triangles", parts: ["Angles", "Pythagoras' theorem", "Trigonometry (SOH CAH TOA)", "Bearings"] },
  { title: "Probability", parts: ["Probability scale", "Relative frequency", "Tree diagrams", "Venn diagrams"] },
  { title: "Working with numbers", parts: ["BIDMAS", "Prime factorisation", "HCF and LCM", "Standard form"] },
  { title: "Sequences and graphs", parts: ["Sequences", "Straight line graphs", "Functions", "Simultaneous equations"] },
  { title: "Shape and space", parts: ["Polygons", "Area and perimeter", "Volume", "Similarity and congruence"] },
  { title: "Averages and charts", parts: ["Averages (mean, median, mode)", "Scatter graphs", "Cumulative frequency", "Box plots"] },
  { title: "Rates and scale", parts: ["Speed, distance, time", "Density and pressure", "Scale factors", "Transformations"] },
  { title: "Quadratics", parts: ["Quadratics", "Completing the square", "The quadratic formula", "Algebraic fractions"] },
  { title: "Circles, constructions and vectors", parts: ["Circle theorems", "Loci and constructions", "Vectors", "Transformations"] },
  { title: "Accuracy and surds", parts: ["Rounding and estimation", "Bounds", "Surds", "Standard form"] },
  { title: "Statistics and chance", parts: ["Sampling", "Histograms", "Conditional probability", "Tree diagrams"] },
];

/** The date and the minute of the day in the UK. */
export function ukClock(now: Date): { date: string; minute: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: LIVE_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "0";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minute: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

/** The topic on a UK date ("2026-12-02"). */
export function topicOn(date: string): LiveTopic {
  const days = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
  const i = ((days % LIVE_TOPICS.length) + LIVE_TOPICS.length) % LIVE_TOPICS.length;
  return LIVE_TOPICS[i];
}

export type LiveState =
  /** Before 6pm: today's lesson is coming. */
  | { kind: "soon"; startsInMinutes: number }
  /** 6pm to 7pm: `part` (0 to 3) is on, `minuteOfPart` minutes in. */
  | { kind: "live"; part: number; minuteOfPart: number; nextPartInMinutes: number | null }
  /** 7pm to midnight: watch it again. */
  | { kind: "replay"; minutesLeft: number };

/** Where the day's lesson is at a UK minute of the day. */
export function liveStateAt(minute: number): LiveState {
  if (minute < LIVE_START_MINUTE) return { kind: "soon", startsInMinutes: LIVE_START_MINUTE - minute };
  if (minute < LIVE_END_MINUTE) {
    const into = minute - LIVE_START_MINUTE;
    const part = Math.floor(into / LIVE_PART_MINUTES);
    const minuteOfPart = into - part * LIVE_PART_MINUTES;
    return {
      kind: "live",
      part,
      minuteOfPart,
      nextPartInMinutes: part < LIVE_PARTS - 1 ? LIVE_PART_MINUTES - minuteOfPart : null,
    };
  }
  return { kind: "replay", minutesLeft: 24 * 60 - minute };
}

/** "6:15pm" for the start of a part. */
export function partStartLabel(part: number): string {
  const minute = LIVE_START_MINUTE + part * LIVE_PART_MINUTES;
  const h = Math.floor(minute / 60);
  const m = minute % 60;
  return `${h > 12 ? h - 12 : h}:${String(m).padStart(2, "0")}${h >= 12 ? "pm" : "am"}`;
}

/** Which parts may be opened: none before six, the ones started during the hour, all after. */
export function partsOpen(state: LiveState): number {
  if (state.kind === "soon") return 0;
  if (state.kind === "live") return state.part + 1;
  return LIVE_PARTS;
}

/** "in 2 hours 5 minutes" */
export function waitLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hours = h ? `${h} hour${h === 1 ? "" : "s"}` : "";
  const mins = m ? `${m} minute${m === 1 ? "" : "s"}` : "";
  return [hours, mins].filter(Boolean).join(" ") || "less than a minute";
}

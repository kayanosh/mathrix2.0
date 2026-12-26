/**
 * Mathrix's teaching bands: how demanding a question is, and which bands a
 * student has shown they can do on a topic.
 *
 * No board gives a topic or a question a grade: a grade comes from the marks
 * across the papers, and every topic runs from routine questions to top-grade
 * ones. So a band belongs to a question, not a topic. Each question's level is
 * in question-levels.json, from the audit in audit/ALEVEL_GRADE_AUDIT.md:
 *
 *   1  one familiar method            AS E–D   A level E–D
 *   2  a standard exam question       AS C–B   A level C–B
 *   3  the student has to plan it     AS A     A level B–A
 *   4  unfamiliar: it needs an idea   AS A     A level A–A*
 *
 * AS (Year 12) stops at A: there is no A* at AS.
 *
 * Pure: the pages, the API and the tests share it.
 */
import type { ALevelProgress } from "@/lib/alevel/progress";

export type QuestionLevel = 1 | 2 | 3 | 4;
export type BandId = "e-d" | "c-b" | "a" | "b-a" | "a-star";

export interface Band {
  id: BandId;
  /** As shown: "C–B". */
  name: string;
  about: string;
  blurb: string;
  levels: QuestionLevel[];
  /** Different questions, at this band or above, to get right on a topic. */
  need: number;
  /** Share of the band's questions to get right; null at the top, where wrong answers never count against a student. */
  target: number | null;
  /** Badge colours (Tailwind classes). */
  colour: string;
}

const FOUNDATION: Band = {
  id: "e-d",
  name: "E–D",
  about: "Foundation",
  blurb: "One familiar method at a time. Get these solid on every topic first.",
  levels: [1],
  need: 5,
  target: 0.7,
  colour: "bg-sky-100 text-sky-800",
};
const STANDARD: Band = {
  id: "c-b",
  name: "C–B",
  about: "Standard application",
  blurb: "Standard exam questions: choosing the method, and carrying it through several steps.",
  levels: [2],
  need: 5,
  target: 0.75,
  colour: "bg-emerald-100 text-emerald-800",
};

/** Each year's bands, lowest first: Year 12 on the AS scale, Year 13 on the A-level scale. */
export const YEAR_BANDS: Record<12 | 13, Band[]> = {
  12: [
    FOUNDATION,
    STANDARD,
    {
      id: "a",
      name: "A",
      about: "Problem-solving",
      blurb: "You plan the method yourself: longer chains, less help, and ideas from more than one place.",
      levels: [3, 4],
      need: 5,
      target: 0.7,
      colour: "bg-orange-100 text-orange-800",
    },
  ],
  13: [
    FOUNDATION,
    STANDARD,
    {
      id: "b-a",
      name: "B–A",
      about: "Problem-solving",
      blurb: "You plan the method yourself: longer chains, less help, and unfamiliar settings.",
      levels: [3],
      need: 5,
      target: 0.7,
      colour: "bg-orange-100 text-orange-800",
    },
    {
      id: "a-star",
      name: "A–A*",
      about: "Advanced reasoning",
      blurb: "Unfamiliar problems that need an idea of your own and join topics up.",
      levels: [4],
      need: 2,
      target: null,
      colour: "bg-rose-100 text-rose-800",
    },
  ],
};

export function bandOf(year: 12 | 13, level: QuestionLevel): Band {
  return YEAR_BANDS[year].find((b) => b.levels.includes(level))!;
}

/** "AS grade C–B" for Year 12, "Grade C–B" for Year 13. */
export function bandName(band: Band, year: 12 | 13): string {
  return year === 12 ? `AS grade ${band.name}` : `Grade ${band.name}`;
}

/** A band's anchor on the By grade page, which says its year too: "as-c-b", "a2-c-b". */
export const bandHash = (band: Band, year: 12 | 13): string => `${year === 12 ? "as" : "a2"}-${band.id}`;

export function bandFromHash(hash: string): { year: 12 | 13; band: Band } | null {
  const year = hash.startsWith("as-") ? 12 : hash.startsWith("a2-") ? 13 : null;
  const band = year && YEAR_BANDS[year].find((b) => b.id === hash.slice(3));
  return year && band ? { year, band } : null;
}

/** A topic's questions by level: levels[0] holds the ids of the level 1 ones. */
export type TopicLevels = [string[], string[], string[], string[]];

export interface BandStanding {
  band: Band;
  /** Different questions got right at this band or above, up to `need`. */
  right: number;
  met: boolean;
}

/**
 * Which bands a student has shown on one topic.
 *
 * A band is met by getting enough different questions right at that band or
 * above: a harder question right shows the easier skill too, but an easier one
 * never counts for a harder band, and the same question twice counts once.
 * Of the ones counted, the band's target share must be right. A wrong answer
 * counts only against its own band, and a level 4 one against none.
 */
export function topicBands(year: 12 | 13, levels: TopicLevels, progress: ALevelProgress): BandStanding[] {
  const rightSet = new Set(progress.right);
  const triedSet = new Set(progress.tried);
  const right = levels.map((ids) => ids.filter((id) => rightSet.has(id)).length);
  const wrong = levels.map((ids) => ids.filter((id) => triedSet.has(id) && !rightSet.has(id)).length);
  return YEAR_BANDS[year].map((band) => {
    const from = Math.min(...band.levels);
    const got = right.slice(from - 1).reduce((a, b) => a + b, 0);
    const missed = band.levels.reduce((n, l) => n + (l === 4 ? 0 : wrong[l - 1]), 0);
    return { band, right: Math.min(got, band.need), met: got >= band.need && (band.target === null || got / (got + missed) >= band.target) };
  });
}

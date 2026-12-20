import type { SectionNotes, TopicNotes } from "./types";
import { NOTES as PURE_Y12 } from "./pure-y12";
import { NOTES as PURE_Y13 } from "./pure-y13";
import { NOTES as APPLIED } from "./applied";
import { SECTIONS as PURE_Y12A } from "./sections/pure-y12a";
import { SECTIONS as PURE_Y12B } from "./sections/pure-y12b";
import { SECTIONS as PURE_Y13A } from "./sections/pure-y13a";
import { SECTIONS as PURE_Y13B } from "./sections/pure-y13b";
import { SECTIONS as STATISTICS } from "./sections/statistics";
import { SECTIONS as MECHANICS } from "./sections/mechanics";

export type { TopicNotes, RevisionPicture, SubtopicNotes, SectionNotes } from "./types";

/** Every A-level topic's revision notes, by topic id. */
export const REVISION_NOTES: Record<string, TopicNotes> = { ...PURE_Y12, ...PURE_Y13, ...APPLIED };

/** Every A-level subtopic's lesson: topic id → subtopic → notes. */
export const REVISION_SECTIONS: SectionNotes = { ...PURE_Y12A, ...PURE_Y12B, ...PURE_Y13A, ...PURE_Y13B, ...STATISTICS, ...MECHANICS };

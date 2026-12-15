import type { TopicNotes } from "./types";
import { NOTES as PURE_Y12 } from "./pure-y12";
import { NOTES as PURE_Y13 } from "./pure-y13";
import { NOTES as APPLIED } from "./applied";

export type { TopicNotes, RevisionPicture } from "./types";

/** Every A-level topic's revision notes, by topic id. */
export const REVISION_NOTES: Record<string, TopicNotes> = { ...PURE_Y12, ...PURE_Y13, ...APPLIED };

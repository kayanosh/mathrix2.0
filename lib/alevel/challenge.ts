/**
 * Challenge questions (A/A*) are for stretching, so getting one wrong never
 * counts against a topic being secure, or the grade worked out from it. Told by
 * the question's id, as that is all the learning record keeps: "circles-c1".
 */
export const isChallengeRef = (ref: string | null | undefined): boolean => !!ref && /-c\d+$/.test(ref);

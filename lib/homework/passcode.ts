/**
 * A pupil's sign-in: a class code, their name picked from the class list, and
 * a passcode their teacher hands them.
 *
 * Primary pupils do not have email addresses, and a school will not want to
 * collect them. The only way into a class used to be a teacher typing the
 * email of an account that already existed.
 *
 * Server only: it uses Node's crypto. The passcode is never stored. What is
 * stored is a salted scrypt hash, and five wrong tries lock the login for ten
 * minutes, because a passcode a nine-year-old can remember is short.
 */
import { randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";

const COLOURS = [
  "red", "blue", "green", "pink", "gold", "grey", "teal", "lime", "navy", "plum",
  "amber", "coral", "ivory", "jade", "olive", "peach", "ruby", "sand", "sky", "mint",
];
const ANIMALS = [
  "fox", "owl", "cat", "dog", "bee", "bat", "cow", "hen", "pig", "ant",
  "bear", "deer", "duck", "frog", "goat", "hare", "lion", "mole", "newt", "seal",
  "swan", "wolf", "crab", "dove", "fish", "kiwi", "lamb", "moth", "pony", "toad",
];

export const MAX_WRONG_PASSCODES = 5;
export const LOCK_MINUTES = 10;

/** "blue-fox-27": two short words and a number. 54,000 possibilities. */
export function generatePasscode(pick: (max: number) => number = (max) => randomInt(max)): string {
  return `${COLOURS[pick(COLOURS.length)]}-${ANIMALS[pick(ANIMALS.length)]}-${10 + pick(90)}`;
}

/** How a pupil types it does not matter: "Blue Fox 27" is "blue-fox-27". */
export function normalisePasscode(raw: string): string {
  return String(raw ?? "")
    .toLowerCase()
    .trim()
    .replace(/[\s_.]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function hashPasscode(passcode: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(normalisePasscode(passcode), salt, 32);
  return `s1$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifyPasscode(passcode: string, stored: string): boolean {
  const [scheme, saltHex, hashHex] = String(stored ?? "").split("$");
  if (scheme !== "s1" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(normalisePasscode(passcode), Buffer.from(saltHex, "hex"), expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** Whether the login is locked at `now`. */
export function isLocked(lockedUntil: string | null | undefined, now = new Date()): boolean {
  return !!lockedUntil && new Date(lockedUntil).getTime() > now.getTime();
}

/** What to store after a wrong passcode: one more failure, and a lock on the fifth. */
export function afterWrongPasscode(
  failedAttempts: number,
  now = new Date(),
): { failed_attempts: number; locked_until: string | null } {
  const failed = (failedAttempts || 0) + 1;
  if (failed < MAX_WRONG_PASSCODES) return { failed_attempts: failed, locked_until: null };
  // The count starts again once the lock has been served.
  return { failed_attempts: 0, locked_until: new Date(now.getTime() + LOCK_MINUTES * 60_000).toISOString() };
}

/** A class code as it is stored: capitals, no spaces. */
export function normaliseClassCode(raw: string): string {
  return String(raw ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
}

/**
 * The names a teacher typed, one to a line, as the names pupils will pick from.
 * Blank lines go, long names are cut, and a name already in the class (or
 * typed twice) gets a number after it so two pupils never share one.
 */
export function pupilNames(typed: string, alreadyInClass: string[] = [], max = 40): string[] {
  const taken = new Set(alreadyInClass.map((n) => n.trim().toLowerCase()));
  const out: string[] = [];
  for (const line of String(typed ?? "").split(/\r?\n|,/)) {
    const name = line.replace(/\s+/g, " ").trim().slice(0, 40);
    if (!name) continue;
    let unique = name;
    for (let n = 2; taken.has(unique.toLowerCase()); n++) unique = `${name} ${n}`;
    taken.add(unique.toLowerCase());
    out.push(unique);
    if (out.length >= max) break;
  }
  return out;
}

/**
 * The address a pupil's account is filed under. Nothing is ever sent to it: it
 * exists because the sign-in system needs every account to have one.
 */
export function pupilAccountEmail(): string {
  return `p-${randomBytes(9).toString("hex")}@pupil.mathrix.co.uk`;
}

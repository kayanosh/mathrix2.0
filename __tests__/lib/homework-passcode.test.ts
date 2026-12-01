import {
  afterWrongPasscode,
  generatePasscode,
  hashPasscode,
  isLocked,
  normaliseClassCode,
  normalisePasscode,
  pupilAccountEmail,
  pupilNames,
  verifyPasscode,
} from "@/lib/homework/passcode";

describe("a pupil's passcode", () => {
  it("is two short words and a number", () => {
    expect(generatePasscode(() => 0)).toBe("red-fox-10");
    for (let i = 0; i < 50; i++) expect(generatePasscode()).toMatch(/^[a-z]+-[a-z]+-\d{2}$/);
  });

  it("is checked however it is typed, and is never stored as it is", () => {
    const stored = hashPasscode("blue-fox-27");
    expect(stored).not.toContain("blue");
    expect(verifyPasscode("blue-fox-27", stored)).toBe(true);
    expect(verifyPasscode(" Blue Fox 27 ", stored)).toBe(true);
    expect(verifyPasscode("blue-fox-28", stored)).toBe(false);
    expect(verifyPasscode("", stored)).toBe(false);
    expect(verifyPasscode("blue-fox-27", "not a hash")).toBe(false);
    // Salted: the same passcode does not hash the same way twice.
    expect(hashPasscode("blue-fox-27")).not.toBe(stored);
    expect(normalisePasscode("Blue_Fox  27")).toBe("blue-fox-27");
  });

  it("locks for ten minutes on the fifth wrong try", () => {
    const now = new Date("2026-12-01T09:00:00Z");
    expect(afterWrongPasscode(0, now)).toEqual({ failed_attempts: 1, locked_until: null });
    expect(afterWrongPasscode(3, now)).toEqual({ failed_attempts: 4, locked_until: null });
    const locked = afterWrongPasscode(4, now);
    expect(locked).toEqual({ failed_attempts: 0, locked_until: "2026-12-01T09:10:00.000Z" });
    expect(isLocked(locked.locked_until, new Date("2026-12-01T09:05:00Z"))).toBe(true);
    expect(isLocked(locked.locked_until, new Date("2026-12-01T09:10:01Z"))).toBe(false);
    expect(isLocked(null, now)).toBe(false);
  });
});

describe("a class list typed by a teacher", () => {
  it("is one pupil to a line, with no two the same", () => {
    expect(pupilNames("Amara K\n\n  Ben  T \nAmara K\nAmara K")).toEqual(["Amara K", "Ben T", "Amara K 2", "Amara K 3"]);
    // Someone already in the class with that name.
    expect(pupilNames("ben t", ["Ben T"])).toEqual(["ben t 2"]);
    expect(pupilNames("")).toEqual([]);
    expect(pupilNames(Array.from({ length: 60 }, (_, i) => `Pupil ${i}`).join("\n"))).toHaveLength(40);
  });

  it("reads a class code however it is typed", () => {
    expect(normaliseClassCode(" ab3 k9z ")).toBe("AB3K9Z");
  });

  it("files a pupil under an address that says nothing about them", () => {
    const email = pupilAccountEmail();
    expect(email).toMatch(/^p-[0-9a-f]{18}@pupil\.mathrix\.co\.uk$/);
    expect(pupilAccountEmail()).not.toBe(email);
  });
});

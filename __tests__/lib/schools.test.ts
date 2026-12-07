/**
 * @jest-environment node
 */
jest.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: {} }));
jest.mock("@/lib/supabase/server", () => ({ createClient: jest.fn() }));

import {
  cleanJoinCode,
  cleanPostcode,
  cleanUrn,
  daysLeft,
  escapeHtml,
  hashToken,
  isPupilLoginEmail,
  licenceActive,
  licenceLabel,
  newInviteToken,
  parseEmails,
  parsePupilLines,
} from "@/lib/schools";
import { gcseTopicId, resolveHomeworkTopic, stageOf } from "@/lib/homework/topics";
import { buildQuestionPrompt } from "@/lib/homework/generate";
import { isCorrect } from "@/lib/homework/marking";
import { dueText, ukToday } from "@/lib/homework/alerts";

const now = new Date("2026-12-07T10:00:00Z");
const inDays = (n: number) => new Date(now.getTime() + n * 86_400_000).toISOString();

describe("a school's licence", () => {
  it("gives access during a trial, and not after it", () => {
    expect(licenceActive({ status: "trial", trialEndsAt: inDays(12), licenceEndsAt: null }, now)).toBe(true);
    expect(licenceActive({ status: "trial", trialEndsAt: inDays(-1), licenceEndsAt: null }, now)).toBe(false);
    expect(licenceActive({ status: "trial", trialEndsAt: null, licenceEndsAt: null }, now)).toBe(false);
  });

  it("gives access on a paid licence until its end, or for good when it has none", () => {
    expect(licenceActive({ status: "active", trialEndsAt: null, licenceEndsAt: null }, now)).toBe(true);
    expect(licenceActive({ status: "active", trialEndsAt: null, licenceEndsAt: inDays(200) }, now)).toBe(true);
    expect(licenceActive({ status: "active", trialEndsAt: null, licenceEndsAt: inDays(-3) }, now)).toBe(false);
  });

  it("gives no access while waiting, suspended or declined, whatever the dates", () => {
    for (const status of ["pending", "suspended", "declined"] as const) {
      expect(licenceActive({ status, trialEndsAt: inDays(20), licenceEndsAt: inDays(200) }, now)).toBe(false);
    }
  });

  it("says in a few words where the school stands", () => {
    expect(licenceLabel({ status: "pending", trialEndsAt: null, licenceEndsAt: null }, now)).toBe("Waiting for approval");
    expect(licenceLabel({ status: "trial", trialEndsAt: inDays(12), licenceEndsAt: null }, now)).toBe("Free trial: 12 days left");
    expect(licenceLabel({ status: "trial", trialEndsAt: inDays(1), licenceEndsAt: null }, now)).toBe("Free trial: 1 day left");
    expect(licenceLabel({ status: "trial", trialEndsAt: inDays(-1), licenceEndsAt: null }, now)).toBe("Free trial ended");
    expect(licenceLabel({ status: "active", trialEndsAt: null, licenceEndsAt: "2027-08-31T23:59:59Z" }, now)).toBe("Licence until 31 August 2027");
    expect(licenceLabel({ status: "active", trialEndsAt: null, licenceEndsAt: null }, now)).toBe("Licence active");
    expect(licenceLabel({ status: "suspended", trialEndsAt: null, licenceEndsAt: null }, now)).toBe("Suspended");
  });

  it("counts whole days left, never below none", () => {
    expect(daysLeft(inDays(2.2), now)).toBe(3);
    expect(daysLeft(inDays(-5), now)).toBe(0);
    expect(daysLeft(null, now)).toBe(0);
  });
});

describe("what a school types in", () => {
  it("finds each email in a list, once, and leaves out pupil logins", () => {
    expect(parseEmails("J.Smith@School.org.uk, a.khan@school.org.uk\nj.smith@school.org.uk; not-an-email p-abc@pupil.mathrix.co.uk")).toEqual([
      "j.smith@school.org.uk",
      "a.khan@school.org.uk",
    ]);
    expect(parseEmails("<head@school.org.uk>")).toEqual(["head@school.org.uk"]);
  });

  it("reads pupils a teacher typed: a name and an email on each line", () => {
    expect(
      parsePupilLines("Amara Khan, Amara.Parent@Example.com\nBen Taylor <ben@example.com>\nchloe@example.com\nno email here\nAmara again, amara.parent@example.com\np-1@pupil.mathrix.co.uk"),
    ).toEqual([
      { name: "Amara Khan", email: "amara.parent@example.com" },
      { name: "Ben Taylor", email: "ben@example.com" },
      { name: "", email: "chloe@example.com" },
    ]);
    expect(parsePupilLines("a@x.com\nb@x.com\nc@x.com", 2)).toHaveLength(2);
  });

  it("keeps a URN only when it is six or seven digits", () => {
    expect(cleanUrn(" 123456 ")).toBe("123456");
    expect(cleanUrn("URN 1234567")).toBe("1234567");
    expect(cleanUrn("12345")).toBeNull();
    expect(cleanUrn("")).toBeNull();
  });

  it("tidies a UK postcode and refuses what is not one", () => {
    expect(cleanPostcode("sw1a1aa")).toBe("SW1A 1AA");
    expect(cleanPostcode(" en5 1ab ")).toBe("EN5 1AB");
    expect(cleanPostcode("M1 1AE")).toBe("M1 1AE");
    expect(cleanPostcode("hello")).toBeNull();
  });

  it("reads a class code however it is typed", () => {
    expect(cleanJoinCode(" k7r m3q ")).toBe("K7RM3Q");
    expect(cleanJoinCode("k7-rm3q")).toBe("K7RM3Q");
  });

  it("tells pupil logins from real inboxes", () => {
    expect(isPupilLoginEmail("p-1a2b@pupil.mathrix.co.uk")).toBe(true);
    expect(isPupilLoginEmail("pupil@gmail.com")).toBe(false);
    expect(isPupilLoginEmail(null)).toBe(false);
  });

  it("escapes a name before it goes into an email", () => {
    expect(escapeHtml(`<b>"O'Neil" & Co</b>`)).toBe("&lt;b&gt;&quot;O&#39;Neil&quot; &amp; Co&lt;/b&gt;");
  });
});

describe("invitation links", () => {
  it("keeps only a hash of the token, which matches the token and nothing else", () => {
    const { token, hash } = newInviteToken();
    expect(token.length).toBeGreaterThanOrEqual(30);
    expect(hash).toBe(hashToken(token));
    expect(hash).not.toContain(token);
    expect(hashToken(`${token}x`)).not.toBe(hash);
    expect(newInviteToken().token).not.toBe(token);
  });
});

describe("homework topics", () => {
  it("reads a GCSE topic at a tier, with Higher-only skills left out of Foundation", () => {
    const higher = resolveHomeworkTopic(gcseTopicId("AQA", "number"), "higher")!;
    const foundation = resolveHomeworkTopic(gcseTopicId("AQA", "number"), "foundation")!;
    expect(higher).toMatchObject({ stage: "gcse", name: "Number", target: "gcse", tier: "higher", board: "AQA", tierName: "AQA Higher" });
    expect(higher.skills).toContain("Surds");
    expect(foundation.skills).not.toContain("Surds");
    expect(foundation.tierName).toBe("AQA Foundation");
  });

  it("uses Cambridge's own names for its tiers, and boards with spaces in their names", () => {
    const topic = resolveHomeworkTopic(gcseTopicId("Cambridge IGCSE", "number"), "higher");
    if (topic) expect(topic.tierName).toBe("Cambridge IGCSE Extended");
    expect(topic?.year ?? "International GCSE").toBe("International GCSE");
  });

  it("refuses ids that are not topics", () => {
    expect(resolveHomeworkTopic("gcse:AQA:nope")).toBeNull();
    expect(resolveHomeworkTopic("gcse:Nobody:number")).toBeNull();
    expect(resolveHomeworkTopic("gcse:")).toBeNull();
    expect(resolveHomeworkTopic("not-a-topic")).toBeNull();
  });

  it("knows a homework's stage from what was saved", () => {
    expect(stageOf("gcse")).toBe("gcse");
    expect(stageOf("curriculum")).toBe("ks2");
    expect(stageOf(null)).toBe("ks2");
  });

  it("writes GCSE questions with the board, tier and marking rules", () => {
    const prompt = buildQuestionPrompt({ subject: "Maths", topic: "Algebra", year: "GCSE", skills: ["Factorising"], tier: "higher", count: 8, stage: "gcse", board: "Edexcel" });
    expect(prompt).toContain("Edexcel");
    expect(prompt).toContain("Higher tier");
    expect(prompt).toContain("- Factorising");
    expect(prompt).toContain("Find the value of x");
    expect(prompt).not.toContain("primary school");
  });
});

describe("marking GCSE answers", () => {
  const q = (answer: string, question = "Solve 2x + 3 = 11", accept?: string[]) => ({ question, answer, accept });

  it("takes x = 4 for 4, and 4 for x = 4", () => {
    expect(isCorrect("x = 4", q("4"))).toBe(true);
    expect(isCorrect("x=4", q("4"))).toBe(true);
    expect(isCorrect("4", q("x = 4"))).toBe(true);
    expect(isCorrect("x = 5", q("4"))).toBe(false);
  });

  it("does not mind spaces in an expression, but does mind what it says", () => {
    const factorise = q("3x(x + 2)", "Factorise 3x^2 + 6x");
    expect(isCorrect("3x(x+2)", factorise)).toBe(true);
    expect(isCorrect("3x (x + 2)", factorise)).toBe(true);
    expect(isCorrect("3x(x+3)", factorise)).toBe(false);
    expect(isCorrect("x^2 + 5x + 6", q("x^2+5x+6", "Expand (x + 2)(x + 3)"))).toBe(true);
  });

  it("still marks words by their words", () => {
    expect(isCorrect("isosceles", q("isosceles", "What type of triangle has two equal sides?"))).toBe(true);
    expect(isCorrect("is osceles", q("isosceles", "What type of triangle has two equal sides?"))).toBe(false);
  });
});

describe("homework reminders", () => {
  it("names the due day the way a pupil reads it", () => {
    expect(dueText("2026-12-11")).toBe("Friday 11 December");
  });

  it("takes today's date in the UK, not in UTC", () => {
    expect(ukToday(new Date("2026-07-01T23:30:00Z"))).toBe("2026-07-02");
    expect(ukToday(new Date("2026-12-07T23:30:00Z"))).toBe("2026-12-07");
  });
});

/**
 * @jest-environment node
 */
jest.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: {} }));

import { lessonCalendarFile, lessonGoogleCalendarUrl, youtubeWatchUrl } from "@/lib/live-stream";
import { practiceForLesson } from "@/lib/live-practice";
import { lessonsLaterToday, reminderToken, reminderTokenValid, remindersOn, ukDay } from "@/lib/live-reminders";

const lesson = { id: "11111111-2222-3333-4444-555555555555", topic: "Simultaneous equations, part 1", startsAt: "2026-12-11T18:00:00.000Z" };

describe("adding a live lesson to a calendar", () => {
  it("writes an hour-long event that points to /live, never to YouTube", () => {
    const ics = lessonCalendarFile(lesson, "https://www.mathrix.co.uk/");
    expect(ics).toContain("DTSTART:20261211T180000Z");
    expect(ics).toContain("DTEND:20261211T190000Z");
    expect(ics).toContain("SUMMARY:Mathrix live lesson: Simultaneous equations\\, part 1");
    expect(ics).toContain("URL:https://www.mathrix.co.uk/live");
    expect(ics).toContain("TRIGGER:-PT15M");
    expect(ics).not.toMatch(/youtube/i);
    expect(ics.split("\r\n")[0]).toBe("BEGIN:VCALENDAR");
  });

  it("builds a Google Calendar link for the same hour", () => {
    const url = new URL(lessonGoogleCalendarUrl(lesson, "https://www.mathrix.co.uk"));
    expect(url.hostname).toBe("calendar.google.com");
    expect(url.searchParams.get("dates")).toBe("20261211T180000Z/20261211T190000Z");
    expect(url.searchParams.get("details")).toContain("https://www.mathrix.co.uk/live");
    expect(url.toString()).not.toMatch(/youtube/i);
  });

  it("opens a stream on YouTube itself", () => {
    expect(youtubeWatchUrl("dQw4w9WgXcQ")).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  });
});

describe("the practice that goes with a lesson", () => {
  it("finds the grade topic a lesson is about", () => {
    expect(practiceForLesson("Simultaneous equations")?.href).toMatch(/^\/grades\/simultaneous-equations/);
    expect(practiceForLesson("Pythagoras' theorem")?.name).toMatch(/Pythagoras/);
    expect(practiceForLesson("Negative numbers")?.href).toBe("/grades/negative-numbers");
  });
  it("offers nothing when no topic matches", () => {
    expect(practiceForLesson("Q&A and exam tips")).toBeNull();
    expect(practiceForLesson("")).toBeNull();
  });
});

describe("live lesson reminders", () => {
  const OLD = process.env.CRON_SECRET;
  beforeAll(() => {
    process.env.CRON_SECRET = "test-secret";
  });
  afterAll(() => {
    process.env.CRON_SECRET = OLD;
  });

  it("signs each account's stop link so it only works for that account", () => {
    const a = "aaaaaaaa-0000-0000-0000-000000000001";
    const b = "bbbbbbbb-0000-0000-0000-000000000002";
    const token = reminderToken(a)!;
    expect(reminderTokenValid(a, token)).toBe(true);
    expect(reminderTokenValid(b, token)).toBe(false);
    expect(reminderTokenValid(a, "nope")).toBe(false);
  });

  it("keeps reminders on unless the account turned them off", () => {
    expect(remindersOn(undefined)).toBe(true);
    expect(remindersOn({})).toBe(true);
    expect(remindersOn({ live_reminders: true })).toBe(true);
    expect(remindersOn({ live_reminders: false })).toBe(false);
  });

  it("picks today's lessons that haven't started, by the UK day", () => {
    // 7am UTC on 11 June 2026 is 8am in the UK (summer time).
    const now = new Date("2026-06-11T07:00:00Z");
    const rows = [
      { starts_at: "2026-06-11T17:00:00Z" }, // 6pm UK today
      { starts_at: "2026-06-11T06:00:00Z" }, // already started
      { starts_at: "2026-06-11T23:30:00Z" }, // 00:30 UK tomorrow
      { starts_at: "2026-06-12T17:00:00Z" }, // tomorrow
    ];
    expect(lessonsLaterToday(rows, now)).toEqual([{ starts_at: "2026-06-11T17:00:00Z" }]);
    expect(ukDay(Date.parse("2026-06-11T23:30:00Z"))).toBe("2026-06-12");
  });
});

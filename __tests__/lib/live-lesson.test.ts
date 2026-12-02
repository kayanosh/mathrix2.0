import {
  LIVE_TOPICS,
  liveStateAt,
  partStartLabel,
  partsOpen,
  topicOn,
  ukClock,
  waitLabel,
} from "@/lib/live-lesson";
import { planForTopic } from "@/lib/topic-plans";

describe("the live lesson's day", () => {
  it("runs from 6pm to 7pm in four parts of 15 minutes", () => {
    expect([0, 1, 2, 3].map(partStartLabel)).toEqual(["6:00pm", "6:15pm", "6:30pm", "6:45pm"]);
    expect(liveStateAt(17 * 60 + 59)).toEqual({ kind: "soon", startsInMinutes: 1 });
    expect(liveStateAt(18 * 60)).toEqual({ kind: "live", part: 0, minuteOfPart: 0, nextPartInMinutes: 15 });
    expect(liveStateAt(18 * 60 + 31)).toEqual({ kind: "live", part: 2, minuteOfPart: 1, nextPartInMinutes: 14 });
    expect(liveStateAt(18 * 60 + 59)).toEqual({ kind: "live", part: 3, minuteOfPart: 14, nextPartInMinutes: null });
    expect(liveStateAt(19 * 60)).toEqual({ kind: "replay", minutesLeft: 300 });
  });

  it("opens nothing before six, each part as it starts, and everything after seven", () => {
    expect(partsOpen(liveStateAt(9 * 60))).toBe(0);
    expect(partsOpen(liveStateAt(18 * 60 + 14))).toBe(1);
    expect(partsOpen(liveStateAt(18 * 60 + 15))).toBe(2);
    expect(partsOpen(liveStateAt(18 * 60 + 50))).toBe(4);
    expect(partsOpen(liveStateAt(23 * 60 + 59))).toBe(4);
  });

  it("keeps UK time, summer and winter", () => {
    // 17:30 UTC is 6:30pm in summer (BST) and 5:30pm in winter (GMT).
    expect(ukClock(new Date("2026-07-01T17:30:00Z"))).toEqual({ date: "2026-07-01", minute: 18 * 60 + 30 });
    expect(ukClock(new Date("2026-12-02T17:30:00Z"))).toEqual({ date: "2026-12-02", minute: 17 * 60 + 30 });
    // Just after midnight in the UK is still the day before in UTC during summer.
    expect(ukClock(new Date("2026-07-01T23:30:00Z")).date).toBe("2026-07-02");
  });

  it("has a different topic each day for two weeks, then starts again", () => {
    const days = Array.from({ length: 14 }, (_, i) => topicOn(new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10)).title);
    expect(new Set(days).size).toBe(14);
    expect(topicOn("2026-12-01")).toBe(topicOn("2026-12-15"));
  });

  it("only teaches parts that have a teaching plan, four different ones a day", () => {
    for (const day of LIVE_TOPICS) {
      expect(new Set(day.parts).size).toBe(4);
      for (const part of day.parts) expect([day.title, part, !!planForTopic(part)]).toEqual([day.title, part, true]);
    }
  });

  it("says how long to wait in words", () => {
    expect(waitLabel(125)).toBe("2 hours 5 minutes");
    expect(waitLabel(60)).toBe("1 hour");
    expect(waitLabel(1)).toBe("1 minute");
    expect(waitLabel(0)).toBe("less than a minute");
  });
});

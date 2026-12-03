import { arrangeStreams, streamState, streamTimeLabel, waitLabel, youtubeId } from "@/lib/live-stream";

describe("reading a YouTube link", () => {
  const id = "dQw4w9WgXcQ";
  it.each([
    `https://www.youtube.com/live/${id}?feature=share`,
    `https://youtube.com/live/${id}`,
    `https://www.youtube.com/watch?v=${id}&t=30s`,
    `https://m.youtube.com/watch?v=${id}`,
    `https://youtu.be/${id}?si=abc`,
    `https://www.youtube.com/embed/${id}`,
    `https://www.youtube-nocookie.com/embed/${id}`,
    `https://studio.youtube.com/video/${id}/livestreaming`,
    `youtube.com/live/${id}`,
    id,
  ])("finds the video in %s", (link) => {
    expect(youtubeId(link)).toBe(id);
  });

  it.each(["", "hello", "https://vimeo.com/123456", "https://www.youtube.com/@mathrix", "https://evil.com/watch?v=dQw4w9WgXcQ"])(
    "refuses %s",
    (link) => {
      expect(youtubeId(link)).toBeNull();
    },
  );
});

describe("where a stream is", () => {
  const start = "2026-12-03T18:00:00Z";
  it("is upcoming before its start, live for 90 minutes, then a recording", () => {
    expect(streamState(start, new Date("2026-12-03T17:59:00Z"))).toBe("upcoming");
    expect(streamState(start, new Date("2026-12-03T18:00:00Z"))).toBe("live");
    expect(streamState(start, new Date("2026-12-03T19:29:00Z"))).toBe("live");
    expect(streamState(start, new Date("2026-12-03T19:30:00Z"))).toBe("recorded");
  });

  it("puts the one on now (or next) at the top and the recordings newest first", () => {
    const rows = [
      { id: "a", starts_at: "2026-12-01T18:00:00Z" },
      { id: "d", starts_at: "2026-12-05T18:00:00Z" },
      { id: "b", starts_at: "2026-12-02T18:00:00Z" },
      { id: "c", starts_at: "2026-12-04T18:00:00Z" },
    ];
    const { current, recorded } = arrangeStreams(rows, new Date("2026-12-03T12:00:00Z"));
    expect(current?.id).toBe("c");
    expect(recorded.map((r) => r.id)).toEqual(["b", "a"]);
    expect(arrangeStreams(rows, new Date("2026-12-04T18:30:00Z")).current?.id).toBe("c");
    expect(arrangeStreams(rows, new Date("2026-12-09T00:00:00Z")).current).toBeNull();
  });

  it("says the time in UK time, summer and winter", () => {
    expect(streamTimeLabel("2026-12-03T18:00:00Z")).toBe("Thursday 3 December, 6:00pm");
    expect(streamTimeLabel("2026-07-01T17:00:00Z")).toBe("Wednesday 1 July, 6:00pm");
  });

  it("says how long to wait in words", () => {
    expect(waitLabel(125)).toBe("2 hours 5 minutes");
    expect(waitLabel(60)).toBe("1 hour");
    expect(waitLabel(0.4)).toBe("less than a minute");
  });
});

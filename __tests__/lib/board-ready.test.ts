import { widenAnswerMark } from "@/lib/board-ready";

describe("the answer circle", () => {
  it("rings the whole of what the last line equals, not only its last term", () => {
    expect(widenAnswerMark("x^2+6x+5=(x+3)^2+\\htmlId{mark-1}{-4}", "mark-1")).toBe("x^2+6x+5= \\htmlId{mark-1}{(x+3)^2-4}");
    // Already the whole right-hand side: unchanged.
    expect(widenAnswerMark("x = \\htmlId{mark-1}{6}", "mark-1")).toBe("x = \\htmlId{mark-1}{6}");
    // Nothing to widen without the mark.
    expect(widenAnswerMark("x = 6", "mark-1")).toBe("x = 6");
  });
});

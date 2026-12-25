import { markALevelAnswer } from "@/lib/alevel/answer";
import { questionProblems } from "@/lib/alevel/question-gates";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { GENERATED } from "@/lib/alevel/questions/generated";
import { fromJson } from "@/lib/alevel/questions/generated/from-json";

describe("the questions drafted by AI", () => {
  it("each still passes every gate, against the whole bank", () => {
    expect(GENERATED.length).toBeGreaterThan(0);
    for (const q of GENERATED) {
      expect(q.source).toBe("ai-checked");
      expect([q.id, questionProblems(q, ALEVEL_QUESTIONS.filter((x) => x.topic === q.topic))]).toEqual([q.id, []]);
    }
  });
  it("keep an open-ended interval through JSON", () => {
    const q = GENERATED.find((x) => x.accept.kind === "interval" && x.answer === "$x > 5$")!;
    for (const back of [q, fromJson(JSON.parse(JSON.stringify([q])))[0]]) {
      expect(markALevelAnswer("x > 5", back.accept)).toBe(true);
      expect(markALevelAnswer("x < 5", back.accept)).toBe(false);
    }
  });
});

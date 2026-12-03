import { anchorArrows, validateResponse } from "@/lib/validate";
import type { WhiteboardResponse } from "@/types/whiteboard";

const answer = (step: Record<string, unknown>) =>
  ({
    intro: "We need x.",
    blocks: [{ type: "equation_steps", steps: [{ stepNumber: 1, operationLabel: "Take 4", explanation: "Take 4 from both sides.", arrowDirection: "both_sides", ...step }] }],
    conclusion: "So x = 3.",
  }) as unknown as WhiteboardResponse;

const lines = (data: WhiteboardResponse) => {
  const step = (data.blocks[0] as { steps: { latexBefore: string; latexAfter: string }[] }).steps[0];
  return [step.latexBefore, step.latexAfter];
};

describe("anchoring an arrow the model left untagged", () => {
  it("tags the term where it appears once", () => {
    const data = anchorArrows(
      answer({
        latexBefore: "2x + 4 = 10",
        latexAfter: "2x = 10 - 4",
        arrows: [{ id: "a1", label: "Take 4", fromTerm: "+4", toTerm: "-4", style: "curly" }],
      }),
    );
    expect(lines(data)).toEqual(["2x + \\htmlId{a1-from}{4} = 10", "2x = 10 \\htmlId{a1-to}{- 4}"]);
  });

  it("tags a multiplier and the division it becomes", () => {
    const data = anchorArrows(
      answer({
        latexBefore: "3x = 15",
        latexAfter: "x = \\frac{15}{3}",
        arrows: [{ id: "d", label: "Divide by 3", fromTerm: "\\times 3", toTerm: "\\div 3", style: "curly" }],
      }),
    );
    expect(lines(data)).toEqual(["\\htmlId{d-from}{3}x = 15", "x = \\frac{15}{\\htmlId{d-to}{3}}"]);
  });

  it("guesses nothing when the term is in two places or none", () => {
    const step = {
      latexBefore: "4x + 4 = 24",
      latexAfter: "4x = 20",
      arrows: [{ id: "a1", label: "Take 4", fromTerm: "+4", toTerm: "-4", style: "curly" }],
    };
    expect(lines(anchorArrows(answer(step)))).toEqual(["4x + 4 = 24", "4x = 20"]);
  });

  it("never matches part of a longer number, a tag id or a colour", () => {
    const data = anchorArrows(
      answer({
        latexBefore: "x + 1 = 14",
        latexAfter: "x = \\textcolor{#dc2626}{14} - 1",
        arrows: [{ id: "arrow-1", label: "Take 1", fromTerm: "+1", toTerm: "-1", style: "curly" }],
      }),
    );
    expect(lines(data)).toEqual(["x + \\htmlId{arrow-1-from}{1} = 14", "x = \\textcolor{#dc2626}{14} \\htmlId{arrow-1-to}{- 1}"]);
  });

  it("lets an answer that only lacked its anchors pass first time", () => {
    const raw = JSON.stringify(
      answer({
        latexBefore: "2x + 4 = 10",
        latexAfter: "2x = 10 - 4",
        arrows: [{ id: "a1", label: "Take 4", fromTerm: "+4", toTerm: "-4", style: "curly" }],
      }),
    );
    const result = validateResponse(raw, []);
    expect(result.errors?.filter((e) => e.includes("htmlId")) ?? []).toEqual([]);
  });
});

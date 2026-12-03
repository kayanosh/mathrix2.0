/**
 * @jest-environment node
 *
 * Mr Mathrix's gen-z voice: who gets it, what it may and may not do, and that
 * it never touches the maths.
 */
import { GEN_Z_VOICE_RULES, genZBoard, hasSlang, usesGenZVoice } from "@/lib/gen-z-voice";
import { buildFollowUpPrompt, buildSystemPrompt } from "@/lib/prompts/system";
import { plainLanguage } from "@/lib/plain-language";
import { proseToSpeech } from "@/lib/speech-text";
import { termMentions } from "@/lib/spoken-terms";

describe("who hears the voice", () => {
  it("is for secondary pupils, and for a visitor who has chosen no level", () => {
    for (const level of ["KS3", "GCSE", "A-Level", undefined, null, ""]) expect(usesGenZVoice(level)).toBe(true);
  });

  it("is not for the primary levels", () => {
    expect(usesGenZVoice("KS1")).toBe(false);
    expect(usesGenZVoice("KS2")).toBe(false);
  });

  it("is not for a teacher presenting to a class", () => {
    expect(usesGenZVoice("GCSE", { teacherMode: true })).toBe(false);
  });
});

describe("what the model is told", () => {
  const gcse = buildSystemPrompt("algebra", null, undefined, undefined, "GCSE");
  const ks2 = buildSystemPrompt("algebra", null, undefined, undefined, "KS2");

  it("gives the voice to a GCSE answer and not to a KS2 one", () => {
    expect(gcse).toContain("GEN-Z VOICE");
    // Its examples, from GEN_Z_VOICE_RULES (the voice is described once).
    expect(gcse).toContain("so let's lock in.");
    expect(ks2).not.toContain("GEN-Z VOICE");
    expect(ks2).toContain("Nice question.");
    expect(ks2).not.toMatch(/lowkey|no cap/i);
  });

  it("still gives the plain English rules first", () => {
    expect(gcse.indexOf("PLAIN ENGLISH")).toBeGreaterThan(-1);
    expect(gcse.indexOf("PLAIN ENGLISH")).toBeLessThan(gcse.indexOf("GEN-Z VOICE"));
  });

  it("keeps slang out of the maths and off the steps' letters", () => {
    expect(GEN_Z_VOICE_RULES).toMatch(/never in the maths/);
    expect(GEN_Z_VOICE_RULES).toMatch(/never goes inside \$\.\.\.\$/);
    expect(GEN_Z_VOICE_RULES).toMatch(/"W" and "L" only in the conclusion/);
  });

  it("asks for words a voice can read, and bars the crude ones", () => {
    expect(GEN_Z_VOICE_RULES).toMatch(/never "fr", "ngl", "tbh"/);
    expect(GEN_Z_VOICE_RULES).toMatch(/No emoji/);
    expect(GEN_Z_VOICE_RULES).toMatch(/Never: swearing/);
  });

  it("writes its example maths the way the rest of the prompt does", () => {
    expect(GEN_Z_VOICE_RULES).toContain("$3 \\times 6 + 7 = 25$");
  });

  it("reaches follow-up answers only when asked for", () => {
    expect(buildFollowUpPrompt(true)).toContain("GEN-Z VOICE");
    expect(buildFollowUpPrompt()).not.toContain("GEN-Z VOICE");
    expect(buildFollowUpPrompt()).toContain("Great question!");
  });
});

describe("the voice on an answer that has none", () => {
  const board = {
    intro: "We need to get $x$ on its own. Let's go through it one step at a time.",
    blocks: [{ type: "equation_steps", steps: [{ latexBefore: "3x + 7 = 25", latexAfter: "3x = 18", explanation: "Take $7$ from both sides." }] }],
    conclusion: "So $x = 6$",
  };
  const out = genZBoard(board, "Solve 3x + 7 = 25");

  it("opens and closes with it", () => {
    expect(hasSlang(out.intro)).toBe(true);
    expect(hasSlang(out.conclusion)).toBe(true);
    expect(out.intro.endsWith(board.intro)).toBe(true);
    expect(out.conclusion.startsWith("So $x = 6$. ")).toBe(true);
  });

  it("leaves every step, number and symbol alone", () => {
    // One step is too few for a reaction in the middle.
    expect(out.blocks).toBe(board.blocks);
    expect(out.intro).toContain("$x$");
    expect(out.conclusion).toContain("$x = 6$");
  });

  it("does not change the answer it was given", () => {
    expect(board.intro.startsWith("We need")).toBe(true);
    expect(board.conclusion).toBe("So $x = 6$");
  });

  it("says the same thing each time the same answer is sent", () => {
    expect(genZBoard(board, "Solve 3x + 7 = 25")).toEqual(out);
  });

  it("varies between questions", () => {
    const intros = new Set(
      ["Solve 3x + 7 = 25", "Factorise x^2 - 5x - 6", "Find the area of a circle of radius 4", "Simplify 12/18", "Expand (x+2)(x+3)", "What is 15% of 80?"].map(
        (q) => genZBoard(board, q).intro,
      ),
    );
    expect(intros.size).toBeGreaterThan(1);
  });

  it("adds nothing to a line that already has the voice", () => {
    const voiced = { intro: "Bet. We need $x$ on its own, so let's lock in.", conclusion: "So $x = 6$. Easy W." };
    expect(genZBoard(voiced, "q")).toEqual(voiced);
  });

  it("adds nothing to an empty line, or to something that is not an answer", () => {
    expect(genZBoard({ intro: "", conclusion: "  " }, "q")).toEqual({ intro: "", conclusion: "  " });
    expect(genZBoard(null as never, "q")).toBeNull();
  });

  it("does not double the full stop", () => {
    expect(genZBoard({ conclusion: "The answer is $12$ cm." }, "q").conclusion).toMatch(/^The answer is \$12\$ cm\. [A-Z]/);
  });
});

describe("one reaction in the middle of a lesson", () => {
  const steps = [
    { latexBefore: "3x + 7 = 25", latexAfter: "3x + 7 = 25", explanation: "Here is the equation." },
    { latexBefore: "3x + 7 = 25", latexAfter: "3x = 25 - 7", explanation: "Take $7$ from both sides." },
    { latexBefore: "3x = 25 - 7", latexAfter: "3x = 18", explanation: "$25 - 7 = 18$." },
    { latexBefore: "3x = 18", latexAfter: "x = 6", explanation: "Divide both sides by $3$." },
  ];
  const teachingSteps = [
    { title: "Start", narration: "Let's solve 3x + 7 = 25.", explanation: "We need x on its own." },
    { title: "Subtract", narration: "Subtract 7 from both sides.", explanation: "Take 7 from both sides." },
    { title: "Divide", narration: "Divide both sides by 3.", explanation: "Divide by 3." },
  ];
  const lesson = { intro: "We need $x$ on its own.", blocks: [{ type: "equation_steps", steps }, { type: "text", content: "Done." }], teachingSteps, conclusion: "So $x = 6$." };
  const out = genZBoard(lesson, "Solve 3x + 7 = 25") as typeof lesson;

  it("goes before the middle step that is read, and nowhere else", () => {
    const changed = out.blocks[0].steps!.map((s, i) => s.explanation !== steps[i].explanation);
    expect(changed).toEqual([false, false, true, false]);
    expect(hasSlang(out.blocks[0].steps![2].explanation)).toBe(true);
    expect(out.blocks[0].steps![2].explanation.endsWith("$25 - 7 = 18$.")).toBe(true);
  });

  it("goes before the middle step that is spoken, in what is said and what is shown", () => {
    expect(out.teachingSteps.map((t, i) => t.narration !== teachingSteps[i].narration)).toEqual([false, true, false]);
    expect(out.teachingSteps[1].narration.endsWith("Subtract 7 from both sides.")).toBe(true);
    expect(out.teachingSteps[1].explanation.endsWith("Take 7 from both sides.")).toBe(true);
  });

  it("never changes a line of working", () => {
    out.blocks[0].steps!.forEach((s, i) => {
      expect(s.latexBefore).toBe(steps[i].latexBefore);
      expect(s.latexAfter).toBe(steps[i].latexAfter);
    });
    expect(out.blocks[1]).toBe(lesson.blocks[1]);
  });

  it("is left out when a step already has the voice", () => {
    const voiced = { ...lesson, teachingSteps: teachingSteps.map((t, i) => (i === 0 ? { ...t, narration: "Bet. Let's solve it." } : t)) };
    expect(genZBoard(voiced, "q").teachingSteps).toBe(voiced.teachingSteps);
  });

  it("is left out of a lesson of two steps", () => {
    const short = { ...lesson, teachingSteps: teachingSteps.slice(0, 2) };
    expect(genZBoard(short, "q").teachingSteps).toBe(short.teachingSteps);
  });
});

describe("the voice survives the rest of the pipeline", () => {
  const lines = ["Bet. That $+7$ is in the way.", "Lowkey the hard part is done.", "So $x = 6$. Easy W.", "No cap, you cooked that.", "Vibe check: it works.", "Stay locked in for this one.", "This step is clutch.", "Not gonna lie, this is the key step."];

  it("is not rewritten by the plain-words pass", () => {
    for (const line of lines) expect(plainLanguage(line)).toBe(line);
  });

  it("is read aloud as written", () => {
    expect(proseToSpeech("Easy W.")).toMatch(/Easy W\./);
    expect(proseToSpeech("Lowkey the hard part is done.")).toBe("Lowkey the hard part is done.");
  });

  it("does not move the pen: the same terms are pointed at with a reaction in front", () => {
    const labels = ["3", "x", "=", "25", "-", "7", "3", "x", "=", "18"];
    const said = "25 minus 7 equals 18.";
    const plainTerms = termMentions(labels, said).map((m) => m.term);
    expect(plainTerms.length).toBeGreaterThan(0);
    for (const reaction of ["Stay locked in for this one.", "This step is clutch.", "Not gonna lie, this is the key step.", "Lowkey this is the big one."]) {
      expect(termMentions(labels, `${reaction} ${said}`).map((m) => m.term)).toEqual(plainTerms);
    }
    // An opener in front of the intro, and a closer after the answer, likewise.
    expect(termMentions(labels, `Bet. ${said} Easy W.`).map((m) => m.term)).toEqual(plainTerms);
  });
});

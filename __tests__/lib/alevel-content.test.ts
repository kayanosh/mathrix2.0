/**
 * Every A-level question, checked on every run: so a slip in the hand-written
 * bank (lib/alevel/questions) fails the build instead of reaching a student.
 */
import katex from "katex";
import { ALEVEL_QUESTIONS } from "@/lib/alevel/questions";
import { ALEVEL_TOPICS, alevelTopicById } from "@/lib/alevel/syllabus";
import { markALevelAnswer } from "@/lib/alevel/answer";
import { checkDisagreement, ALEVEL_SETS } from "@/lib/alevel/question";
import { axisNumber, diagramProblemsALevel, isALevelPicture } from "@/lib/alevel/diagram";

/** The $…$ maths in a piece of text. */
const mathIn = (text: string) => [...text.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);

/** Topics whose questions are written so far: every strand. Each must be complete. */
const WRITTEN_STRANDS = new Set(["Pure", "Statistics", "Mechanics"]);

describe("the A-level syllabus", () => {
  it("labels every topic with the DfE content letters, A to S, of its own strand", () => {
    const letters = { Pure: "ABCDEFGHIJ", Statistics: "KLMNO", Mechanics: "PQRS" } as const;
    for (const t of ALEVEL_TOPICS) {
      const own = t.dfe.split(/,\s*/);
      expect([t.id, own.every((l) => l.length === 1 && letters[t.strand].includes(l))]).toEqual([t.id, true]);
    }
  });
});

describe("the A-level question bank", () => {
  it("has unique ids, real topics and subtopics, and sensible marks", () => {
    const ids = new Set<string>();
    for (const q of ALEVEL_QUESTIONS) {
      expect([q.id, ids.has(q.id)]).toEqual([q.id, false]);
      ids.add(q.id);
      const topic = alevelTopicById(q.topic);
      expect([q.id, !!topic]).toEqual([q.id, true]);
      expect([q.id, topic?.subtopics.includes(q.subtopic)]).toEqual([q.id, true]);
      expect([q.id, q.marks >= 1 && q.marks <= 12]).toEqual([q.id, true]);
      expect([q.id, q.question.trim().length > 10 && q.answer.trim().length > 0]).toEqual([q.id, true]);
      expect([q.id, q.id.startsWith(`${q.topic}-`)]).toEqual([q.id, true]);
    }
  });

  it("gives every written topic at least four questions in each set", () => {
    for (const topic of ALEVEL_TOPICS.filter((t) => WRITTEN_STRANDS.has(t.strand))) {
      for (const set of ALEVEL_SETS) {
        const n = ALEVEL_QUESTIONS.filter((q) => q.topic === topic.id && q.set === set.id).length;
        // Challenge is two a topic, on top of the three sets that teach it.
        expect([topic.id, set.id, n >= (set.id === "challenge" ? 2 : 4)]).toEqual([topic.id, set.id, true]);
      }
    }
  });

  it("renders every question and answer with KaTeX", () => {
    for (const q of ALEVEL_QUESTIONS) {
      for (const tex of [...mathIn(q.question), ...mathIn(q.answer)]) {
        let error = "";
        try {
          katex.renderToString(tex, { throwOnError: true });
        } catch (e) {
          error = (e as Error).message;
        }
        expect([q.id, tex, error]).toEqual([q.id, tex, ""]);
      }
    }
  });

  it("marks each question's own answer as right", () => {
    for (const q of ALEVEL_QUESTIONS) {
      if (q.accept.kind === "self" || q.accept.kind === "choice") continue;
      // The shown answer, with any words after the maths left out ("(1, 6), a maximum").
      const shown = q.accept.kind === "coordinates" || q.accept.kind === "set" ? q.answer : (mathIn(q.answer)[0] ?? q.answer);
      expect([q.id, shown, markALevelAnswer(shown, q.accept)]).toEqual([q.id, shown, true]);
    }
  });

  it("never marks the question's own maths, typed back, as the answer", () => {
    for (const q of ALEVEL_QUESTIONS) {
      if (q.accept.kind === "self" || q.accept.kind === "choice" || q.answerInQuestion) continue;
      for (const tex of mathIn(q.question)) {
        expect([q.id, tex, markALevelAnswer(tex, q.accept)]).toEqual([q.id, tex, false]);
      }
    }
  });

  it("asks an expand, factorise or simplify question for that form", () => {
    for (const q of ALEVEL_QUESTIONS) {
      if (q.accept.kind !== "expression") continue;
      const wants = /\bfactoris/i.test(q.question) ? "factorised" : /\bexpand|ascending powers/i.test(q.question) ? "expanded" : /partial fractions|in the form \$A \+ \\dfrac/i.test(q.question) ? "partial-fractions" : /single fraction/i.test(q.question) ? "single-fraction" : /\(x \+ [pb]\)\^2|complet\w* the square/i.test(q.question) ? "completed-square" : /\bsimplif/i.test(q.question) ? "simplified" : null;
      if (wants) expect([q.id, q.accept.form]).toEqual([q.id, wants]);
    }
  });

  it("agrees with every machine check", () => {
    for (const q of ALEVEL_QUESTIONS) expect([q.id, checkDisagreement(q)]).toEqual([q.id, null]);
  });

  it("shows a drawing with every Mechanics question, so students can see the situation", () => {
    const undrawn = ALEVEL_QUESTIONS.filter((q) => alevelTopicById(q.topic)?.strand === "Mechanics" && !q.diagram).map((q) => q.id);
    expect(undrawn).toEqual([]);
  });

  it("has a picture that can be drawn wherever there is one", () => {
    for (const q of ALEVEL_QUESTIONS) {
      if (isALevelPicture(q.diagram)) expect([q.id, diagramProblemsALevel(q.diagram)]).toEqual([q.id, []]);
    }
  });
});

describe("a graph's dashed-line labels", () => {
  it("print a multiple of π as a fraction, and no long decimals", () => {
    expect([-Math.PI / 2, Math.PI, (5 * Math.PI) / 6, 0, 2, -1.5, 1 / 3].map(axisNumber)).toEqual(["−π/2", "π", "5π/6", "0", "2", "−1.5", "0.333"]);
  });
});

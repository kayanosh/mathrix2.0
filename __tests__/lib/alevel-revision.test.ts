import katex from "katex";
import { ALEVEL_TOPICS } from "@/lib/alevel/syllabus";
import { ALEVEL_GRADES, GRADE_TOPICS, gradeOfTopic } from "@/lib/alevel/grades";
import { revisionExamples, revisionNotes } from "@/lib/alevel/revision";
import { REVISION_NOTES } from "@/lib/alevel/revision-notes";
import { diagramProblemsALevel, isALevelPicture } from "@/lib/alevel/diagram";

/** Every $…$ piece of a text renders with KaTeX. */
function renders(text: string): boolean {
  return text.split("$").every((piece, i) => i % 2 === 0 || !!katex.renderToString(piece, { throwOnError: true }));
}

describe("A-level topics by grade", () => {
  it("puts every topic in exactly one grade", () => {
    const all = ALEVEL_GRADES.flatMap((g) => GRADE_TOPICS[g]);
    expect(new Set(all).size).toBe(all.length);
    expect([...all].sort()).toEqual(ALEVEL_TOPICS.map((t) => t.id).sort());
    expect(gradeOfTopic("integration-y13")).toBe("A*");
  });
});

describe("A-level revision", () => {
  it("has five worked examples for every topic, easy to hard, each with its working", () => {
    const order = ["warm-up", "practice", "exam"];
    for (const t of ALEVEL_TOPICS) {
      const ex = revisionExamples(t.id);
      expect([t.id, ex.length]).toEqual([t.id, 5]);
      const sets = ex.map((e) => order.indexOf(e.question.set));
      expect([t.id, sets]).toEqual([t.id, [...sets].sort((a, b) => a - b)]);
      for (const e of ex) {
        expect(e.question.topic).toBe(t.id);
        // Working for a typed answer; a proof's model answer is its working.
        expect(e.steps === null ? e.question.accept.kind : "typed").toMatch(/self|typed/);
        if (e.steps) expect(e.steps.length).toBeGreaterThan(0);
        for (const step of e.steps ?? []) expect([e.question.id, renders(step)]).toEqual([e.question.id, true]);
      }
    }
  });
  it("has notes for every topic, and nothing else", () => {
    expect(Object.keys(REVISION_NOTES).sort()).toEqual(ALEVEL_TOPICS.map((t) => t.id).sort());
    for (const t of ALEVEL_TOPICS) {
      const n = revisionNotes(t.id)!;
      expect([t.id, n.ideas.length >= 4 && n.ideas.length <= 6]).toEqual([t.id, true]);
      expect([t.id, n.mistakes.length >= 2 && n.mistakes.length <= 3]).toEqual([t.id, true]);
      for (const text of [...n.ideas, ...n.mistakes, ...(n.pictures ?? []).map((p) => p.caption)]) expect([t.id, text, renders(text)]).toEqual([t.id, text, true]);
    }
  });
  it("draws every revision picture", () => {
    for (const [id, n] of Object.entries(REVISION_NOTES)) {
      for (const p of n.pictures ?? []) if (isALevelPicture(p.picture)) expect([id, diagramProblemsALevel(p.picture)]).toEqual([id, []]);
    }
  });
});

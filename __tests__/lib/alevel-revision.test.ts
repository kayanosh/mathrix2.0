import katex from "katex";
import { ALEVEL_TOPICS } from "@/lib/alevel/syllabus";
import { ALEVEL_GRADES, GRADE_TOPICS, gradeOfTopic } from "@/lib/alevel/grades";
import { revisionExamples, revisionNotes, revisionSections, subtopicSlug } from "@/lib/alevel/revision";
import { REVISION_NOTES, REVISION_SECTIONS } from "@/lib/alevel/revision-notes";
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

  it("has a lesson for every subtopic, and nothing else", () => {
    expect(Object.keys(REVISION_SECTIONS).sort()).toEqual(ALEVEL_TOPICS.map((t) => t.id).sort());
    for (const t of ALEVEL_TOPICS) {
      expect([t.id, Object.keys(REVISION_SECTIONS[t.id]).sort()]).toEqual([t.id, [...t.subtopics].sort()]);
      for (const s of revisionSections(t.id)) {
        const n = s.notes!;
        expect([t.id, s.subtopic, n.points.length >= 2 && n.points.length <= 4, !!n.watchOut.trim()]).toEqual([t.id, s.subtopic, true, true]);
        for (const text of [...n.points, n.watchOut]) {
          expect([t.id, text, renders(text)]).toEqual([t.id, text, true]);
          // Set notation is Year 13 (DfE: AS statistics uses words).
          if (t.year === 12 && t.strand === "Statistics") expect([t.id, text, /\\cap|\\cup|\\varnothing/.test(text)]).toEqual([t.id, text, false]);
        }
      }
      // Every lesson can be linked to, and no two share an id.
      const slugs = t.subtopics.map(subtopicSlug);
      expect([t.id, new Set(slugs).size, slugs.every(Boolean)]).toEqual([t.id, slugs.length, true]);
    }
  });
  it("has a checked worked example for every subtopic, the easiest first", () => {
    const order = ["warm-up", "practice", "exam"];
    for (const t of ALEVEL_TOPICS) {
      for (const s of revisionSections(t.id)) {
        expect([t.id, s.subtopic, s.examples.length >= 1 && s.examples.length <= 2]).toEqual([t.id, s.subtopic, true]);
        for (const e of s.examples) {
          expect([e.question.id, e.question.topic, e.question.subtopic]).toEqual([e.question.id, t.id, s.subtopic]);
          expect(e.question.examOnly).toBeFalsy();
          for (const step of e.steps ?? []) expect([e.question.id, renders(step)]).toEqual([e.question.id, true]);
        }
        const sets = s.examples.map((e) => order.indexOf(e.question.set));
        expect([t.id, s.subtopic, sets]).toEqual([t.id, s.subtopic, [...sets].sort((a, b) => a - b)]);
      }
    }
  });
});

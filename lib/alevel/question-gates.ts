/**
 * The gates a drafted A-level question must pass before it can join the bank
 * (scripts/draft-alevel-questions.ts). They are the checks the content tests
 * hold every question to (__tests__/lib/alevel-content.test.ts), plus a few
 * that only a draft needs: the course's own rules, and not repeating a
 * question already in the bank.
 *
 * A question that passes still has one more check before it is kept: a second
 * model solves it from scratch and must agree with its answer.
 *
 * Pure: no AI or database here, so the tests share it.
 */
import katex from "katex";
import { markALevelAnswer } from "@/lib/alevel/answer";
import { diagramProblemsALevel, isALevelPicture } from "@/lib/alevel/diagram";
import { ALEVEL_SETS, checkDisagreement, type ALevelQuestion, type ALevelSet } from "@/lib/alevel/question";
import { alevelTopicById } from "@/lib/alevel/syllabus";
import { diagramProblems, readDiagram } from "@/lib/question-diagram";

/** The $…$ maths in a piece of text. */
export const mathIn = (text: string) => [...text.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);

const ACCEPT_KINDS = new Set(["number", "exact", "expression", "integral", "equation", "set", "coordinates", "vector", "interval", "choice", "self"]);

/**
 * A drafted question as JSON, made into a question for `topic` with `id`, or
 * the reason it can't be: a field missing or of the wrong kind.
 */
export function readDraft(raw: unknown, topic: string, id: string): { question: ALevelQuestion } | { problem: string } {
  if (!raw || typeof raw !== "object") return { problem: "not an object" };
  const r = raw as Record<string, unknown>;
  const str = (k: string) => (typeof r[k] === "string" ? (r[k] as string).trim() : "");
  const set = str("set") as ALevelSet;
  if (!ALEVEL_SETS.some((s) => s.id === set)) return { problem: `set "${set}" is not warm-up, practice, exam or challenge` };
  const marks = Number(r.marks);
  if (!Number.isInteger(marks)) return { problem: "marks is not a whole number" };
  const accept = r.accept as ALevelQuestion["accept"] | undefined;
  if (!accept || typeof accept !== "object" || !ACCEPT_KINDS.has((accept as { kind?: string }).kind ?? "")) return { problem: "accept is missing or of an unknown kind" };
  if (!str("question") || !str("answer") || !str("subtopic")) return { problem: "question, answer or subtopic is missing" };
  const q: ALevelQuestion = {
    id,
    topic,
    subtopic: str("subtopic"),
    ...(Array.isArray(r.alsoTopics) && r.alsoTopics.length ? { alsoTopics: r.alsoTopics.map(String) } : {}),
    set,
    marks,
    calculator: r.calculator === true,
    question: str("question"),
    answer: str("answer"),
    accept,
    ...(r.answerInQuestion === true ? { answerInQuestion: true } : {}),
    ...(r.check && typeof r.check === "object" ? { check: r.check as ALevelQuestion["check"] } : {}),
    ...(r.diagram && typeof r.diagram === "object" ? { diagram: r.diagram as ALevelQuestion["diagram"] } : {}),
    source: "ai-checked",
    ...(r.examOnly === true ? { examOnly: true } : {}),
  };
  return { question: q };
}

/** The form an expression question asks for, from its wording: the same rule the content tests use. */
function formAskedFor(question: string): string | null {
  if (/\bfactoris/i.test(question)) return "factorised";
  if (/\bexpand|ascending powers/i.test(question)) return "expanded";
  if (/partial fractions|in the form \$A \+ \\dfrac/i.test(question)) return "partial-fractions";
  if (/single fraction/i.test(question)) return "single-fraction";
  if (/\(x \+ [pb]\)\^2|complet\w* the square/i.test(question)) return "completed-square";
  if (/\bsimplif/i.test(question)) return "simplified";
  return null;
}

/** Words of a question, for telling a near-copy of another apart from a new question. */
function words(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/\\[a-z]+/g, " ")
      .replace(/[^a-z0-9.]+/g, " ")
      .split(" ")
      .filter((w) => w.length > 0),
  );
}

/** How alike two questions' words are, 0 to 1 (Jaccard). */
export function likeness(a: string, b: string): number {
  const x = words(a);
  const y = words(b);
  let both = 0;
  for (const w of x) if (y.has(w)) both++;
  return both / Math.max(1, x.size + y.size - both);
}

/** The maths of a question, spacing and layout commands aside: two questions with the same maths ask the same thing. */
function mathsOf(text: string): string {
  return mathIn(text)
    .join("|")
    .replace(/\\(?:dfrac|tfrac)/g, "\\frac")
    .replace(/\\(?:left|right|,|;|quad|qquad)/g, "")
    .replace(/\s+/g, "");
}

/** A copy of another question: the same maths in mostly the same words, or the same words where there is no maths. */
export function isCopy(a: string, b: string): boolean {
  const ma = mathsOf(a);
  const mb = mathsOf(b);
  if (ma !== mb) return false;
  return likeness(a, b) >= (ma ? 0.6 : 0.85);
}

/**
 * Everything wrong with a drafted question: empty when it may go on to the
 * independent solve. `bank` is the questions it must not repeat (the topic's,
 * and the drafts already kept this run).
 */
export function questionProblems(q: ALevelQuestion, bank: ALevelQuestion[] = []): string[] {
  const problems: string[] = [];
  const topic = alevelTopicById(q.topic);
  if (!topic) return [`no topic ${q.topic}`];
  if (!topic.subtopics.includes(q.subtopic)) problems.push(`subtopic "${q.subtopic}" is not one of ${topic.name}'s`);
  for (const other of q.alsoTopics ?? []) {
    const joined = alevelTopicById(other);
    if (!joined || other === q.topic) problems.push(`alsoTopics "${other}" is not another topic`);
    else if (topic.year === 12 && joined.year === 13) problems.push(`a Year 12 question can't need ${joined.name}, which is Year 13`);
  }
  if (q.marks < 1 || q.marks > 12) problems.push(`${q.marks} marks is out of range`);
  if (q.question.length < 20) problems.push("the question is too short");

  // Every piece of maths renders.
  for (const tex of [...mathIn(q.question), ...mathIn(q.answer)]) {
    try {
      katex.renderToString(tex, { throwOnError: true });
    } catch (e) {
      problems.push(`KaTeX can't render "${tex}": ${(e as Error).message.slice(0, 80)}`);
    }
  }

  // Its own answer is marked right; the question's own maths, typed back, is not.
  if (q.accept.kind !== "self" && q.accept.kind !== "choice") {
    const shown = q.accept.kind === "coordinates" || q.accept.kind === "set" ? q.answer : (mathIn(q.answer)[0] ?? q.answer);
    let right = false;
    try {
      right = markALevelAnswer(shown, q.accept);
    } catch {
      right = false;
    }
    if (!right) problems.push(`its own answer "${shown}" isn't marked right by its marking rule`);
    if (!q.answerInQuestion) {
      for (const tex of mathIn(q.question)) {
        try {
          if (markALevelAnswer(tex, q.accept)) problems.push(`typing the question's own "${tex}" would be marked right`);
        } catch {
          /* unreadable as an answer: fine */
        }
      }
    }
  }

  // An expand, factorise or simplify question asks its marking rule for that form.
  if (q.accept.kind === "expression") {
    const wants = formAskedFor(q.question);
    if (wants && q.accept.form !== wants) problems.push(`the question asks for the ${wants} form, but the marking rule doesn't`);
  }

  // The machine check, where there is one, agrees with the answer.
  try {
    const off = checkDisagreement(q);
    if (off) problems.push(`machine check: ${off}`);
  } catch (e) {
    problems.push(`machine check failed: ${(e as Error).message.slice(0, 80)}`);
  }

  // The picture can be drawn.
  if (q.diagram) {
    if (isALevelPicture(q.diagram)) problems.push(...diagramProblemsALevel(q.diagram).map((p) => `picture: ${p}`));
    else {
      const read = readDiagram(q.diagram);
      if (!read) problems.push("picture: of a kind that can't be drawn");
      else problems.push(...diagramProblems(q.question, q.answer, read).map((p) => `picture: ${p}`));
    }
  }
  // The course's own rules.
  if (topic.strand === "Mechanics" && !q.diagram) problems.push("a Mechanics question needs a drawing");
  // Events in words at AS; set notation for an inequality's solution is AS content (DfE B5), so this is for Statistics only.
  if (topic.year === 12 && topic.strand === "Statistics" && /\\cap|\\cup|\\varnothing/.test(`${q.question} ${q.answer}`)) {
    problems.push("set notation for events is Year 13: Year 12 writes them in words");
  }
  if (topic.id === "correlation" && /product moment|S_\{?xx|S_\{?xy|\\sum xy/i.test(q.question)) problems.push("Year 12 correlation: no PMCC or regression-line calculations (AS)");

  // Not a copy of a question already in the bank.
  for (const other of bank) {
    if (other.id === q.id) continue;
    if (isCopy(q.question, other.question)) {
      problems.push(`too like ${other.id}`);
      break;
    }
  }
  return problems;
}

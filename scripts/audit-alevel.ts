/**
 * Audit the hand-written A-level question bank: every machine check re-solved,
 * every question's own answer marked by its rule, every picture checked.
 * Prints a table per topic and fails (exit 1) on any problem.
 *
 *   npx tsx scripts/audit-alevel.ts
 *
 * The same checks run in __tests__/lib/alevel-content.test.ts; this adds the
 * coverage report (how many questions have a machine check).
 */
import { ALEVEL_QUESTIONS } from "../lib/alevel/questions";
import { ALEVEL_TOPICS } from "../lib/alevel/syllabus";
import { checkDisagreement } from "../lib/alevel/question";
import { markALevelAnswer } from "../lib/alevel/answer";
import { diagramProblemsALevel, isALevelPicture } from "../lib/alevel/diagram";

const mathIn = (text: string) => [...text.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
const problems: string[] = [];
const rows: string[] = [];

for (const topic of ALEVEL_TOPICS) {
  const qs = ALEVEL_QUESTIONS.filter((q) => q.topic === topic.id);
  if (qs.length === 0) continue;
  let checked = 0;
  for (const q of qs) {
    if (q.check) checked++;
    const why = checkDisagreement(q);
    if (why) problems.push(`${q.id}: machine check disagrees: ${why}`);
    if (q.accept.kind !== "self" && q.accept.kind !== "choice") {
      const shown = q.accept.kind === "coordinates" || q.accept.kind === "set" ? q.answer : (mathIn(q.answer)[0] ?? q.answer);
      if (!markALevelAnswer(shown, q.accept)) problems.push(`${q.id}: its own answer "${shown}" isn't marked right`);
    }
    if (isALevelPicture(q.diagram)) for (const p of diagramProblemsALevel(q.diagram)) problems.push(`${q.id}: picture: ${p}`);
    if (q.accept.kind !== "self" && q.accept.kind !== "choice" && !q.answerInQuestion) {
      for (const tex of mathIn(q.question)) if (markALevelAnswer(tex, q.accept)) problems.push(`${q.id}: typing the question's own maths back ("${tex}") is marked right`);
    }
    if (q.accept.kind === "expression") {
      const wants = /\bfactoris/i.test(q.question) ? "factorised" : /\bexpand|ascending powers/i.test(q.question) ? "expanded" : /partial fractions|in the form \$A \+ \\dfrac/i.test(q.question) ? "partial-fractions" : /single fraction/i.test(q.question) ? "single-fraction" : /\(x \+ [pb]\)\^2|complet\w* the square/i.test(q.question) ? "completed-square" : /\bsimplif/i.test(q.question) ? "simplified" : null;
      if (wants && q.accept.form !== wants) problems.push(`${q.id}: asks for the ${wants} form but doesn't require it`);
    }
  }
  const self = qs.filter((q) => q.accept.kind === "self").length;
  rows.push(`${topic.id.padEnd(26)} ${String(qs.length).padStart(3)} questions  ${String(checked).padStart(3)} machine-checked  ${String(self).padStart(2)} self-marked`);
}

console.log(rows.join("\n"));
console.log(`\n${ALEVEL_QUESTIONS.length} questions in ${rows.length} topics; ${ALEVEL_QUESTIONS.filter((q) => q.check).length} machine-checked.`);
if (problems.length) {
  console.log(`\n${problems.length} problem(s):\n${problems.join("\n")}`);
  process.exit(1);
}
console.log("No problems.");

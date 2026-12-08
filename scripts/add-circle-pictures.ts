/**
 * Give the saved circle theorem questions their picture, without rewriting
 * them: the writer draws a picture for each question as it stands, the site
 * fits it to the question's numbers and checks it, and the checker solves the
 * question again with the picture. A picture that fails any of that is not
 * added, and the question stays as it was, in words.
 *
 *   npx tsx scripts/add-circle-pictures.ts --dry-run
 *   npx tsx scripts/add-circle-pictures.ts
 *
 * Reads .env.local.
 */
import fs from "node:fs";
import { withUsage } from "../lib/usage-context";

for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split("\n") : []) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}

const DRY_RUN = process.argv.includes("--dry-run");
const AT_ONCE = 4;
const KINDS = ["topic_sheet", "grade_sheet", "topic_exam", "grade_test"];

/** A question about angles, chords and tangents in a circle. "Gradient of a chord" on a graph is not one. */
const CIRCLE_QUESTION = /\b(cyclic quadrilateral|alternate segment|same segment|angle at the centre|angle subtended|tangents? (?:to|at|from)|circle theorem|on the circumference|centre O)\b|\bchord\b(?![^.]*\bgradient\b)/i;

type Saved = { question: string; answer: string; diagram?: unknown; topicId?: string; subtopic?: string } & Record<string, unknown>;

async function main() {
  const { supabaseAdmin } = await import("../lib/supabase/admin");
  const { askOpenAI, LUNA_MODEL } = await import("../lib/ai-models");
  const { CIRCLE_RULE } = await import("../lib/circle-diagram");
  const { diagramProblems, readDiagram, repairDiagram } = await import("../lib/question-diagram");
  const { checkSheetQuestions } = await import("../lib/sheet-generation");
  type Sheet = import("../lib/topic-sheets").SheetQuestion;

  // A circle question with no picture, or one whose picture the current checks refuse.
  const pictureFails = (q: Saved) => {
    const read = readDiagram(q.diagram);
    return !read || read.type !== "circle_theorem" || diagramProblems(q.question, q.answer, repairDiagram(q.question, q.answer, read)).length > 0;
  };
  const isCircle = (q: Saved) =>
    (!q.diagram || ((q.diagram as { type?: string }).type === "circle_theorem" && pictureFails(q))) &&
    (q.topicId === "circle-theorems" || /circle theorem/i.test(String(q.subtopic ?? "")) || CIRCLE_QUESTION.test(q.question)) &&
    !/\bgradient\b/i.test(q.question);

  const sets: { key: string; json: { questions: Saved[] } & Record<string, unknown>; todo: number[] }[] = [];
  for (const kind of KINDS) {
    const { data, error } = await supabaseAdmin.from("tutor_lesson_cache").select("cache_key, lesson_json").eq("kind", kind);
    if (error) throw new Error(error.message);
    for (const row of data ?? []) {
      const json = row.lesson_json as { questions?: Saved[] };
      const todo = (json?.questions ?? []).flatMap((q, i) => (isCircle(q) ? [i] : []));
      if (todo.length) sets.push({ key: row.cache_key, json: json as { questions: Saved[] }, todo });
    }
  }
  console.log(`${sets.length} saved sets with ${sets.reduce((n, s) => n + s.todo.length, 0)} circle questions without a picture.`);
  for (const s of sets) console.log(`  ${s.key}: ${s.todo.length}`);
  if (DRY_RUN) return;

  const system = `You draw the pictures for GCSE circle theorem questions that are already written. For each question, give the picture an exam paper would print with it.
• Show what the question describes: its points, centre, chords, radii and tangents, with the question's own letters. Add nothing the question does not mention.
• Label each angle the question gives with its size ("104°"). Mark the angle the question asks for with "?", or with its letter if the question calls it x (or another letter). Never write the answer on the picture.
• Place the points so the picture is accurate, as the rule below says.
${CIRCLE_RULE}
Return ONLY valid JSON, no markdown fences: { "pictures": [{ "id": 3, "diagram": { "type": "circle_theorem", … } }] }, one entry per question. Leave out a question that has no sensible picture.`;

  let added = 0;
  let refused = 0;
  const queue = [...sets];
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let set = queue.shift(); set; set = queue.shift()) {
        const asked = set.todo.map((i) => ({ id: i, question: set!.json.questions[i].question, answer: set!.json.questions[i].answer }));
        const reply = await askOpenAI({ model: LUNA_MODEL, system, messages: [{ role: "user", content: JSON.stringify(asked) }], json: true, maxTokens: 8000 }).catch((err) => {
          console.error(`  ${set!.key}: ${(err as Error).message}`);
          return null;
        });
        let pictures: { id: number; diagram: unknown }[] = [];
        try {
          pictures = (JSON.parse(String(reply?.content ?? "").replace(/^```(?:json)?|```$/gim, "").trim()).pictures ?? []) as typeof pictures;
        } catch {
          pictures = [];
        }

        // The site's own checks first: the picture fits the question's numbers.
        const drawn: Sheet[] = [];
        for (const p of pictures) {
          const q = set.json.questions[Number(p.id)];
          if (!q || !set.todo.includes(Number(p.id))) continue;
          const read = readDiagram(p.diagram);
          const diagram = read?.type === "circle_theorem" ? repairDiagram(q.question, q.answer, read) : null;
          const problems = diagram ? diagramProblems(q.question, q.answer, diagram) : ["no circle picture"];
          if (problems.length) {
            refused++;
            console.log(`  ✗ ${set.key} #${p.id}: ${problems.join("; ")}`);
            continue;
          }
          drawn.push({ id: Number(p.id), question: q.question, answer: q.answer, diagram } as unknown as Sheet);
        }
        // Then the checker solves each question again, with its picture.
        const passed = drawn.length ? await checkSheetQuestions(drawn, "CirclePictures") : null;
        const keep = drawn.filter((q) => passed?.has(q.id));
        refused += drawn.length - keep.length;
        for (const q of drawn) if (!keep.includes(q)) console.log(`  ✗ ${set.key} #${q.id}: the checker disagreed with the picture`);
        if (keep.length === 0 && !set.todo.some((i) => set!.json.questions[i].diagram)) continue;

        // A refused picture already saved is taken off: the question stands in words.
        const refusedNow = drawn.filter((q) => !keep.includes(q)).map((q) => q.id);
        // Read again just before saving, so nothing written meanwhile is lost.
        const { data } = await supabaseAdmin.from("tutor_lesson_cache").select("lesson_json").eq("cache_key", set.key).single();
        const fresh = data!.lesson_json as { questions: Saved[] };
        for (const q of keep) if (fresh.questions[q.id]?.question === q.question) fresh.questions[q.id] = { ...fresh.questions[q.id], diagram: q.diagram };
        for (const i of set.todo) {
          const q = fresh.questions[i];
          if (q?.diagram && !keep.some((k) => k.id === i) && pictureFails(q)) {
            const { diagram: _dropped, ...words } = q;
            void _dropped;
            fresh.questions[i] = words as Saved;
          }
        }
        void refusedNow;
        const { error } = await supabaseAdmin.from("tutor_lesson_cache").update({ lesson_json: fresh }).eq("cache_key", set.key);
        if (error) {
          console.error(`  ${set.key}: save failed: ${error.message}`);
          continue;
        }
        added += keep.length;
        console.log(`✓ ${set.key}: ${keep.length} of ${set.todo.length} pictured`);
      }
    }),
  );
  console.log(`\n${added} pictures added; ${refused} refused (those questions stay in words).`);
}

// Logged against this feature on the admin dashboard.
withUsage({ feature: "batch: picture rewrite" }, main).catch((err) => {
  console.error(err);
  process.exit(1);
});

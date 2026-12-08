/**
 * Write again every saved question set for a topic that has pictures (shapes,
 * graphs, charts, trees, Venn diagrams…), so its questions get diagrams.
 *
 *   npx tsx scripts/rewrite-picture-sets.ts --dry-run          what would be rewritten
 *   npx tsx scripts/rewrite-picture-sets.ts --kind grade_sheet  one kind only
 *   npx tsx scripts/rewrite-picture-sets.ts                     all of them
 *
 * Kinds: topic_sheet, grade_sheet, topic_exam, grade_test.
 *
 * A saved set is replaced only by one that is checked and about as full as the
 * one it replaces; otherwise the old set stays, so a failure never leaves a
 * pupil with nothing. Sets done are noted in scripts/output/rewritten.json, so
 * it is safe to stop and run again. Reads .env.local.
 */
import fs from "node:fs";
import { withUsage } from "../lib/usage-context";

for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split("\n") : []) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

const DRY_RUN = process.argv.includes("--dry-run");
const AT_ONCE = Number(arg("at-once") || 4);
const TRIES = 2;
const DONE_FILE = "scripts/output/rewritten.json";
const KINDS = ["topic_sheet", "grade_sheet", "topic_exam", "grade_test"] as const;
type Kind = (typeof KINDS)[number];

/** The writer's instructions include this line only for a topic that has pictures. */
const PICTURE_LINE = "• PICTURES:";

type Row = { cache_key: string; kind: Kind; exam_board: string | null; level: string | null; topic_id: string | null; topic_name: string | null; lesson_json: unknown };
type Job = { key: string; kind: Kind; name: string; run: () => Promise<boolean> };

async function main() {
  // Imported after the keys are loaded: the clients read them when created.
  const { supabaseAdmin } = await import("../lib/supabase/admin");
  const { SHEET_MIN_QUESTIONS, assembleSheet, buildSheetPrompt, readSavedSheet, resolveSheetRequest, topicSheetKey } = await import("../lib/topic-sheets");
  const { gradeTopicById } = await import("../lib/grade-topics");
  const { assembleGradeSheet, buildGradeSheetPrompt, gradeSheetKey, readSavedGradeSheet } = await import("../lib/grade-sheets");
  const { checkSheetQuestions, writeSheetQuestions } = await import("../lib/sheet-generation");
  const { EXAM_QUESTION_COUNT, buildExamPrompt, planExam, resolveExamRequest, topicExamKey } = await import("../lib/topic-exams");
  const { lookupExam, writeExam } = await import("../lib/topic-exam-writing");
  const { GRADE_TEST_BOARDS, GRADE_TEST_QUESTIONS, buildGradeTestPrompt, gradeTestKey, planGradeTest } = await import("../lib/grade-test");
  const { lookupGradeTest, writeGradeTest } = await import("../lib/grade-test-writing");

  const kinds = KINDS.filter((k) => !arg("kind") || k === arg("kind"));
  const done = new Set<string>(fs.existsSync(DONE_FILE) ? JSON.parse(fs.readFileSync(DONE_FILE, "utf8")) : []);
  // Read again before writing: another run may have added to it meanwhile.
  const markDone = (key: string) => {
    const now = new Set<string>(fs.existsSync(DONE_FILE) ? JSON.parse(fs.readFileSync(DONE_FILE, "utf8")) : []);
    now.add(key);
    fs.mkdirSync("scripts/output", { recursive: true });
    fs.writeFileSync(DONE_FILE, JSON.stringify([...now], null, 1));
  };

  const rows: Row[] = [];
  for (const kind of kinds) {
    for (let from = 0; ; from += 500) {
      const { data, error } = await supabaseAdmin
        .from("tutor_lesson_cache")
        .select("cache_key, kind, exam_board, level, topic_id, topic_name, lesson_json")
        .eq("kind", kind)
        .range(from, from + 499);
      if (error) throw new Error(error.message);
      rows.push(...((data ?? []) as Row[]));
      if (!data || data.length < 500) break;
    }
  }

  /** Replace a sheet's questions, keeping the rest of its saved row. */
  const replaceSheet = async (key: string, sheet: unknown) => {
    const { error } = await supabaseAdmin.from("tutor_lesson_cache").update({ lesson_json: sheet }).eq("cache_key", key);
    if (error) throw new Error(error.message);
  };
  /** Full enough to replace a set that had `before` questions. */
  const fullEnough = (after: number, before: number) => after >= Math.max(SHEET_MIN_QUESTIONS, Math.min(before - 2, 8));

  const jobs: Job[] = [];
  let skipped = 0;
  for (const row of rows) {
    if (done.has(row.cache_key)) {
      skipped++;
      continue;
    }
    if (row.kind === "topic_sheet") {
      const request = resolveSheetRequest({ board: row.exam_board, tier: row.level, topic: row.topic_id, subtopic: row.topic_name });
      if (!request || topicSheetKey(request) !== row.cache_key) continue; // an old version
      const prompt = buildSheetPrompt(request);
      if (!prompt.includes(PICTURE_LINE)) continue;
      const before = readSavedSheet(row.lesson_json)?.questions.length ?? 0;
      jobs.push({
        key: row.cache_key,
        kind: row.kind,
        name: `${request.board} ${request.tier} ${request.subtopic}`,
        run: async () => {
          const written = await writeSheetQuestions(prompt, `Write the ${request.subtopic} question sheet now.`);
          if (written.length < SHEET_MIN_QUESTIONS) return false;
          const sheet = assembleSheet(request, written, await checkSheetQuestions(written, "TopicSheet"));
          if (!sheet.checked || !fullEnough(sheet.questions.length, before)) return false;
          await replaceSheet(row.cache_key, sheet);
          return true;
        },
      });
    } else if (row.kind === "grade_sheet") {
      const topic = gradeTopicById(row.topic_id ?? "");
      if (!topic || gradeSheetKey(topic) !== row.cache_key) continue;
      const prompt = buildGradeSheetPrompt(topic);
      if (!prompt.includes(PICTURE_LINE)) continue;
      const before = readSavedGradeSheet(row.lesson_json)?.questions.length ?? 0;
      jobs.push({
        key: row.cache_key,
        kind: row.kind,
        name: `grade ${topic.grade} ${topic.name}`,
        run: async () => {
          const written = await writeSheetQuestions(prompt, `Write the ${topic.name} question sheet now.`);
          if (written.length < SHEET_MIN_QUESTIONS) return false;
          const sheet = assembleGradeSheet(topic, written, await checkSheetQuestions(written, "GradeSheet"));
          if (!sheet.checked || !fullEnough(sheet.questions.length, before)) return false;
          await replaceSheet(row.cache_key, sheet);
          return true;
        },
      });
    } else if (row.kind === "topic_exam") {
      const request = resolveExamRequest({ board: row.exam_board, tier: row.level, topic: row.topic_id });
      if (!request || topicExamKey(request) !== row.cache_key) continue;
      if (!buildExamPrompt(request, planExam(request.topic, request.tier), []).includes(PICTURE_LINE)) continue;
      jobs.push({
        key: row.cache_key,
        kind: row.kind,
        name: `${request.board} ${request.tier} ${request.topic.name} exam`,
        // writeExam saves only a full, checked exam: anything less leaves the old one.
        run: async () => {
          const before = JSON.stringify(await lookupExam(row.cache_key));
          const exam = await writeExam(request, row.cache_key);
          const after = await lookupExam(row.cache_key);
          return !!exam && exam.checked && exam.questions.length === EXAM_QUESTION_COUNT && JSON.stringify(after) !== before;
        },
      });
    } else if (row.kind === "grade_test") {
      const [, , boardKey, tier, formPart] = row.cache_key.split(":");
      const board = GRADE_TEST_BOARDS.find((b) => b.toLowerCase() === boardKey);
      const form = formPart ? Number(formPart.slice(1)) : 0;
      if (!board || (tier !== "foundation" && tier !== "higher") || gradeTestKey(board, tier, form) !== row.cache_key) continue;
      if (!buildGradeTestPrompt(board, tier, planGradeTest(tier, form), []).includes(PICTURE_LINE)) continue;
      jobs.push({
        key: row.cache_key,
        kind: row.kind,
        name: `${board} ${tier} grade test version ${form + 1}`,
        run: async () => {
          const before = JSON.stringify(await lookupGradeTest(board, tier, form));
          const test = await writeGradeTest(board, tier, form);
          const after = await lookupGradeTest(board, tier, form);
          return !!test && test.checked && test.questions.length === GRADE_TEST_QUESTIONS && JSON.stringify(after) !== before;
        },
      });
    }
  }

  const count = (k: Kind) => jobs.filter((j) => j.kind === k).length;
  console.log(`${rows.length} saved sets, ${skipped} already rewritten. To rewrite: ${kinds.map((k) => `${count(k)} ${k}`).join(", ")}.`);
  if (DRY_RUN) {
    for (const j of jobs) console.log(`  ${j.kind}  ${j.name}`);
    return;
  }

  const failed: string[] = [];
  let finished = 0;
  const queue = [...jobs];
  await Promise.all(
    Array.from({ length: Math.min(AT_ONCE, queue.length) }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        const start = Date.now();
        let ok = false;
        for (let attempt = 1; attempt <= TRIES && !ok; attempt++) {
          ok = await job.run().catch((err) => {
            console.error(`  ${job!.name}: ${(err as Error).message}`);
            return false;
          });
          if (!ok && attempt < TRIES) console.log(`  ${job.name}: not good enough, trying again`);
        }
        finished++;
        if (ok) {
          markDone(job.key);
          console.log(`✓ ${job.name} (${Math.round((Date.now() - start) / 1000)}s, ${finished}/${jobs.length})`);
        } else {
          failed.push(job.name);
          console.log(`✗ ${job.name}: kept the old set (${finished}/${jobs.length})`);
        }
      }
    }),
  );
  console.log(failed.length ? `\n${failed.length} kept their old set: ${failed.join("; ")}. Run again to retry them.` : "\nEvery set is rewritten.");
  if (failed.length) process.exitCode = 1;
}

// Logged against this feature on the admin dashboard.
withUsage({ feature: "batch: picture rewrite" }, main).catch((err) => {
  console.error(err);
  process.exit(1);
});

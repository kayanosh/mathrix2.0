/**
 * Write the KS2 lessons a teacher's board and a pupil's page ask for, ahead of
 * class, so nobody waits 30-90 seconds for one to be written live.
 *
 *   npx tsx scripts/write-ks2-lessons.ts                     every skill, "secure", lesson
 *   npx tsx scripts/write-ks2-lessons.ts --subject maths     one subject
 *   npx tsx scripts/write-ks2-lessons.ts --tier greater_depth --kind guided
 *   npx tsx scripts/write-ks2-lessons.ts --force --only "y5m-shape|regular and irregular polygons"
 *
 * Each lesson goes through the lesson route's own code (prompt, checks, answer
 * check, saving), run here in this process (lib/ks2-lesson-batch.ts), so no
 * browser or server is needed. A saved lesson that passes today's checks is
 * left as it is and costs nothing. Reads .env.local.
 */
import fs from "node:fs";

for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split("\n") : []) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

const AT_ONCE = Number(arg("at-once") || 3);
const tier = arg("tier") || "secure";
const kind = arg("kind") || "lesson";
const subjects = arg("subject")?.split(",");
/**
 * --only "topicId|skill;topicId|skill": just these skills (skill names as in
 * the cache key, any case). For rewriting the lessons a health check found
 * discarded on every read, without writing every missing lesson of that kind.
 */
/**
 * --force: write the lessons again even when a saved one passes the route's
 * gate, keeping the saved one if the new one fails its checks. For lessons a
 * recheck (scripts/recheck-ks2-answers.ts) found wrong answers in.
 */
const FORCE = process.argv.includes("--force");
const only = arg("only")
  ?.split(";")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

async function main() {
  const { enableKS2LessonBatch } = await import("../lib/ks2-lesson-batch");
  enableKS2LessonBatch();
  const { NextRequest } = await import("next/server");
  const { POST } = await import("../app/api/ks2-lesson/route");
  const { listAllKS2Topics, getKS2TopicById } = await import("../lib/ks2");

  const items = listAllKS2Topics().flatMap((t) => {
    const ctx = getKS2TopicById(t.id);
    if (!ctx || (subjects && !subjects.includes(ctx.subject.id))) return [];
    const skills = ctx.topic.subtopics.length ? ctx.topic.subtopics : [ctx.topic.name];
    return skills
      .filter((skill) => !only || only.includes(`${ctx.topic.id}|${skill}`.toLowerCase()))
      .map((skill) => ({ ctx, skill }));
  });
  // Maths first: it is taught most, and its lessons are checked hardest.
  items.sort((a, b) => Number(a.ctx.subject.id !== "maths") - Number(b.ctx.subject.id !== "maths"));
  console.log(`${items.length} skills, ${tier}, ${kind}.`);

  let kept = 0;
  let written = 0;
  const failed: string[] = [];
  const queue = [...items];
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let item = queue.shift(); item; item = queue.shift()) {
        const { ctx, skill } = item;
        const name = `${ctx.topic.id} | ${skill}`;
        const start = Date.now();
        try {
          const req = new NextRequest("http://localhost/api/ks2-lesson", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ topicId: ctx.topic.id, subject: ctx.subject.name, topic: ctx.topic.name, skill, subtopics: [skill], target: ctx.section, tier, kind, force: FORCE }),
          });
          const res = await POST(req);
          const data = (await res.json().catch(() => ({}))) as { cached?: boolean; error?: string; issues?: string[] };
          const secs = Math.round((Date.now() - start) / 1000);
          if (!res.ok) {
            failed.push(`${name}: ${res.status} ${(data.issues ?? []).join(",") || data.error || ""}`);
            console.log(`✗ ${name} (${res.status} ${(data.issues ?? []).join(",")}, ${secs}s)`);
          } else if (data.cached) {
            kept++;
          } else {
            written++;
            console.log(`✓ ${name} (${secs}s)`);
          }
        } catch (err) {
          failed.push(`${name}: ${(err as Error).message}`);
          console.log(`✗ ${name}: ${(err as Error).message}`);
        }
      }
    }),
  );
  console.log(`\n${kept} already saved and kept, ${written} written, ${failed.length} failed.`);
  if (failed.length) console.log(failed.join("\n"));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

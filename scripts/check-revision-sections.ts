/**
 * Checks one file of subtopic lessons (lib/alevel/revision-notes/sections/<group>.ts):
 *
 *   npx tsx scripts/check-revision-sections.ts <group> <topic-id> [<topic-id> …]
 *
 * Every listed topic must have a lesson for each of its subtopics (names exactly
 * as in lib/alevel/syllabus.ts) and nothing else; 2 to 4 points and a watch-out;
 * every $…$ piece renders with KaTeX; and Year 12 Statistics uses no set notation.
 */
import katex from "katex";

async function main() {
  const [group, ...ids] = process.argv.slice(2);
  const { ALEVEL_TOPICS } = await import("../lib/alevel/syllabus");
  const { SECTIONS } = (await import(`../lib/alevel/revision-notes/sections/${group}`)) as typeof import("../lib/alevel/revision-notes/sections/statistics");
  const problems: string[] = [];
  const renders = (text: string) => {
    if (text.split("$").length % 2 === 0) return "odd number of $";
    for (const [i, piece] of text.split("$").entries()) {
      if (i % 2 === 0) continue;
      try {
        katex.renderToString(piece, { throwOnError: true });
      } catch (e) {
        return (e as Error).message.slice(0, 120);
      }
    }
    return null;
  };
  for (const id of Object.keys(SECTIONS)) if (!ids.includes(id)) problems.push(`${id}: not one of this file's topics`);
  for (const id of ids) {
    const topic = ALEVEL_TOPICS.find((t) => t.id === id);
    if (!topic) {
      problems.push(`${id}: no such topic`);
      continue;
    }
    const lessons = SECTIONS[id] ?? {};
    for (const s of topic.subtopics) if (!lessons[s]) problems.push(`${id}: no lesson for "${s}"`);
    for (const [s, n] of Object.entries(lessons)) {
      if (!topic.subtopics.includes(s)) problems.push(`${id}: "${s}" is not a subtopic of this topic`);
      if (n.points.length < 2 || n.points.length > 4) problems.push(`${id} / ${s}: ${n.points.length} points (2 to 4)`);
      if (!n.watchOut?.trim()) problems.push(`${id} / ${s}: no watch-out`);
      for (const text of [...n.points, n.watchOut]) {
        const bad = renders(text);
        if (bad) problems.push(`${id} / ${s}: ${bad} in: ${text.slice(0, 80)}`);
        if (topic.year === 12 && topic.strand === "Statistics" && /\\cap|\\cup|\\varnothing/.test(text)) problems.push(`${id} / ${s}: set notation is Year 13`);
      }
    }
  }
  console.log(problems.length ? problems.join("\n") : `OK: ${ids.length} topics, ${ids.reduce((n, id) => n + Object.keys(SECTIONS[id] ?? {}).length, 0)} lessons`);
  process.exit(problems.length ? 1 : 0);
}
main();

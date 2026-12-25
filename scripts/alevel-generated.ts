/** The kept drafts' files, lib/alevel/questions/generated/: shared by the scripts that add to them. */
import fs from "node:fs";
import path from "node:path";
import type { ALevelQuestion } from "../lib/alevel/question";
import { fromJson } from "../lib/alevel/questions/generated/from-json";

export const GENERATED_DIR = "lib/alevel/questions/generated";

/** Keys from .env.local, for a script run on its own. */
export function loadEnv() {
  for (const line of fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8").split("\n") : []) {
    const i = line.indexOf("=");
    if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
  }
}

export const generatedFile = (topic: string) => path.join(GENERATED_DIR, `${topic}.json`);

export function loadKept(topic: string): ALevelQuestion[] {
  const file = generatedFile(topic);
  return fs.existsSync(file) ? fromJson(JSON.parse(fs.readFileSync(file, "utf8"))) : [];
}

/** A topic's kept drafts, in set order. */
export function saveKept(topic: string, questions: ALevelQuestion[]) {
  const order = ["warm-up", "practice", "exam", "challenge"];
  const sorted = [...questions].sort((a, b) => order.indexOf(a.set) - order.indexOf(b.set) || a.id.localeCompare(b.id, undefined, { numeric: true }));
  fs.mkdirSync(GENERATED_DIR, { recursive: true });
  fs.writeFileSync(generatedFile(topic), JSON.stringify(sorted, null, 1) + "\n");
}

/** generated/index.ts: every topic's JSON file, imported. */
export function writeIndex() {
  const files = fs.readdirSync(GENERATED_DIR).filter((f) => f.endsWith(".json")).sort();
  const name = (f: string) => f.replace(/\.json$/, "").replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
  const body = [
    "/**",
    " * The questions drafted by AI (scripts/draft-alevel-questions.ts and",
    " * scripts/keep-alevel-drafts.ts), one JSON file a topic, each kept only after",
    " * it passed every gate and an independent solve. This file is written by those",
    " * scripts: edit the JSON, not the list here.",
    " */",
    'import type { ALevelQuestion } from "@/lib/alevel/question";',
    'import { fromJson } from "./from-json";',
    ...files.map((f) => `import ${name(f)} from "./${f}";`),
    "",
    `export const GENERATED: ALevelQuestion[] = [${files.map((f) => `...fromJson(${name(f)})`).join(", ")}];`,
    "",
  ].join("\n");
  fs.writeFileSync(path.join(GENERATED_DIR, "index.ts"), body);
}

/** The next free id in a topic's set: "integration-y13-p9". */
export function nextId(topic: string, set: ALevelQuestion["set"], taken: Iterable<string>): string {
  const letter = set === "warm-up" ? "w" : set === "practice" ? "p" : set === "challenge" ? "c" : "e";
  const used = [...taken].map((id) => Number(id.match(new RegExp(`^${topic}-${letter}(\\d+)$`))?.[1] ?? 0));
  return `${topic}-${letter}${Math.max(0, ...used) + 1}`;
}

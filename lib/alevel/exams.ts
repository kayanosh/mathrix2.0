/**
 * A-level papers built from the question bank: no new writing,
 * so they open at once, and every question has already passed the content
 * checks (__tests__/lib/alevel-content.test.ts).
 *
 *   End-of-topic exam – a topic's questions kept for exams, then its exam-style ones, as a timed paper.
 *   Mock paper        – one of a board's A-level papers: questions from the strands
 *                       that paper examines, to its marks, in a few versions.
 *   Year 12 mock      – AS content only: a Pure paper and a Statistics and Mechanics paper.
 *   Edexcel AS mock   – AS content only, in the structure of Edexcel's 8MA0 papers.
 *
 * Which questions are in each mock is kept in mock-papers.generated.json
 * (scripts/build-alevel-mocks.ts), so a paper printed today is still the same
 * paper when it's marked online later, however many questions the bank gains.
 *
 * Pure: the same inputs always give the same paper.
 */
import MOCK_PAPERS from "@/lib/alevel/mock-papers.generated.json";
import { BOARD_SLUGS, type BoardSlug } from "@/lib/alevel/boards";
import type { ALevelQuestion } from "@/lib/alevel/question";
import { ALEVEL_TOPICS, BOARD_PAPERS, type ALevelBoard, type ALevelStrand, type ALevelTopic } from "@/lib/alevel/syllabus";

export interface PaperSection {
  heading?: string;
  questions: ALevelQuestion[];
}

export interface ALevelPaper {
  title: string;
  kicker: string;
  sections: PaperSection[];
  totalMarks: number;
  minutes: number;
  calculator: boolean;
}

/** A-level papers allow about 1.2 minutes a mark (100 marks, 2 hours): in fives, at least 20. */
export function paperMinutes(marks: number): number {
  return Math.max(20, Math.round((marks * 1.2) / 5) * 5);
}

const total = (qs: ALevelQuestion[]) => qs.reduce((n, q) => n + q.marks, 0);

/** About how long an end-of-topic exam is, in marks: under an hour. */
export const TOPIC_EXAM_MARKS = 45;

/**
 * A topic's end-of-topic exam, the same on screen and in print (so one done on
 * paper can be marked online): the questions kept for exams first, as a student
 * hasn't seen them in practice, then exam-style and practice ones, to about
 * TOPIC_EXAM_MARKS. Each group is taken from the subtopics least covered so far,
 * so a big topic's exam isn't all on its first few. Easiest first.
 */
export function topicExam(topic: ALevelTopic, questions: ALevelQuestion[]): ALevelPaper | null {
  const mine = questions.filter((q) => q.topic === topic.id);
  const groups = [mine.filter((q) => q.examOnly), mine.filter((q) => !q.examOnly && q.set === "exam"), mine.filter((q) => !q.examOnly && q.set === "practice")];
  const picked: ALevelQuestion[] = [];
  const covered = (q: ALevelQuestion) => picked.filter((p) => p.subtopic === q.subtopic).length;
  let marks = 0;
  for (const group of groups) {
    const left = [...group];
    while (left.length) {
      const q = left.reduce((best, x) => (covered(x) < covered(best) ? x : best));
      left.splice(left.indexOf(q), 1);
      if (marks + q.marks > TOPIC_EXAM_MARKS && picked.length >= 4) continue;
      picked.push(q);
      marks += q.marks;
    }
  }
  if (picked.length === 0) return null;
  picked.sort((a, b) => a.marks - b.marks);
  return {
    title: `${topic.name}: end-of-topic exam`,
    kicker: `A-level Maths · Year ${topic.year} · ${topic.strand}`,
    sections: [{ questions: picked }],
    totalMarks: marks,
    minutes: paperMinutes(marks),
    calculator: picked.some((q) => q.calculator),
  };
}

/** A small seeded random number generator, so a version of a mock is always the same paper. */
function seeded(seed: string): () => number {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Questions from these topics adding up to about `target` marks: exam-style
 * first, one per topic before any topic gives a second, then practice to fill.
 * In order of marks, so the paper gets harder as it goes, as real papers do.
 */
export function chooseQuestions(questions: ALevelQuestion[], topicIds: string[], target: number, random: () => number): ALevelQuestion[] {
  const pool = (set: ALevelQuestion["set"]) => shuffled(questions.filter((q) => topicIds.includes(q.topic) && q.set === set), random);
  const picked: ALevelQuestion[] = [];
  let marks = 0;
  for (const set of ["exam", "practice"] as const) {
    // Round-robin over topics: at most one question per topic per pass.
    let remaining = pool(set);
    while (remaining.length && marks < target) {
      const used = new Set<string>();
      const next: ALevelQuestion[] = [];
      for (const q of remaining) {
        if (used.has(q.topic) || marks + q.marks > target) {
          next.push(q);
          continue;
        }
        picked.push(q);
        used.add(q.topic);
        marks += q.marks;
      }
      if (next.length === remaining.length) break;
      remaining = next;
    }
  }
  return picked.sort((a, b) => a.marks - b.marks);
}

/**
 * The same choice brought up to exactly `target` marks, by swapping one
 * question (or, failing that, two) for one of the same set worth more. A swap
 * onto a topic the paper hasn't used is preferred.
 */
export function fillToTarget(picked: ALevelQuestion[], questions: ALevelQuestion[], topicIds: string[], target: number): ALevelQuestion[] {
  const swap = (from: ALevelQuestion[], more: number): ALevelQuestion[] | null => {
    const spare = questions.filter((q) => topicIds.includes(q.topic) && (q.set === "exam" || q.set === "practice") && !from.includes(q));
    let best: { out: ALevelQuestion; in: ALevelQuestion; cost: number } | null = null;
    for (const out of from) {
      for (const q of spare) {
        if (q.marks !== out.marks + more) continue;
        const cost = from.filter((p) => p !== out && p.topic === q.topic).length * 2 + Number(q.set !== out.set);
        if (!best || cost < best.cost) best = { out, in: q, cost };
      }
    }
    return best && from.map((p) => (p === best!.out ? best!.in : p));
  };
  let paper = picked;
  while (total(paper) < target) {
    const short = target - total(paper);
    const next = swap(paper, short) ?? (short > 1 ? swap(paper, 1) : null);
    if (!next) break;
    paper = next;
  }
  return [...paper].sort((a, b) => a.marks - b.marks);
}

/** One section of a mock before it's chosen: its strand's topics and its marks. */
export interface SectionPlan {
  heading?: string;
  topicIds: string[];
  marks: number;
}

/** A mock's sections: the questions kept for it, or, for a paper not kept yet, chosen now. */
function mockSections(key: string, plan: SectionPlan[], questions: ALevelQuestion[], random: () => number): PaperSection[] {
  const kept = (MOCK_PAPERS as Record<string, string[][]>)[key];
  if (kept) {
    const byId = new Map(questions.map((q) => [q.id, q]));
    const sections = kept.map((ids, i) => ({ heading: plan[i]?.heading, questions: ids.flatMap((id) => byId.get(id) ?? []) }));
    if (sections.length === plan.length && sections.every((s, i) => s.questions.length === kept[i].length)) return sections;
  }
  return plan.map((s) => ({ heading: s.heading, questions: fillToTarget(chooseQuestions(questions, s.topicIds, s.marks, random), questions, s.topicIds, s.marks) }));
}

export const MOCK_VERSIONS = [1, 2, 3] as const;

function topicIdsFor(strand: ALevelStrand, year?: 12 | 13): string[] {
  return ALEVEL_TOPICS.filter((t) => t.strand === strand && (!year || t.year === year)).map((t) => t.id);
}

/**
 * A mock of one of a board's A-level papers. A paper with two strands gives
 * each half its marks, in two sections, as the boards' papers do.
 */
export function mockPaper(slug: BoardSlug, paperNumber: string, version: number, questions: ALevelQuestion[]): ALevelPaper | null {
  const board = BOARD_SLUGS[slug];
  const spec = BOARD_PAPERS[board]?.papers.find((p) => p.paper === paperNumber);
  if (!spec) return null;
  const random = seeded(`${slug}|${paperNumber}|${version}`);
  const share = Math.floor(spec.marks / spec.strands.length);
  const plan: SectionPlan[] = spec.strands.map((strand, i) => ({
    heading: spec.strands.length > 1 ? `Section ${String.fromCharCode(65 + i)}: ${strand}` : undefined,
    topicIds: topicIdsFor(strand),
    marks: i === spec.strands.length - 1 ? spec.marks - share * (spec.strands.length - 1) : share,
  }));
  const sections = mockSections(`${slug}/${paperNumber}/${version}`, plan, questions, random);
  const marks = sections.reduce((n, s) => n + total(s.questions), 0);
  if (marks === 0) return null;
  return {
    title: `${board} ${spec.name}${spec.name.startsWith("Paper") ? "" : ` (Paper ${spec.paper})`}: mock ${version}`,
    kicker: `A-level Maths · ${board} ${BOARD_PAPERS[board].code} · Mock paper`,
    sections,
    totalMarks: marks,
    minutes: spec.minutes,
    calculator: true,
  };
}

export type Year12Paper = "pure" | "applied";

/** An AS-content paper: Pure, or Statistics and Mechanics in two equal sections. */
const asPlan = (paper: Year12Paper, marks: number): SectionPlan[] =>
  paper === "pure"
    ? [{ topicIds: topicIdsFor("Pure", 12), marks }]
    : [
        { heading: "Section A: Statistics", topicIds: topicIdsFor("Statistics", 12), marks: marks / 2 },
        { heading: "Section B: Mechanics", topicIds: topicIdsFor("Mechanics", 12), marks: marks / 2 },
      ];

/** A Year 12 (AS content) mock for any board: Pure, or Statistics and Mechanics, 80 marks in 1 hour 30. */
export function year12Mock(paper: Year12Paper, version: number, questions: ALevelQuestion[]): ALevelPaper | null {
  const sections = mockSections(`year-12/${paper}/${version}`, asPlan(paper, 80), questions, seeded(`y12|${paper}|${version}`));
  const marks = sections.reduce((n, s) => n + total(s.questions), 0);
  if (marks === 0) return null;
  return {
    title: `Year 12 mock: ${paper === "pure" ? "Pure Mathematics" : "Statistics and Mechanics"} ${version}`,
    kicker: "A-level Maths · Year 12 (AS content) · Mock paper",
    sections,
    totalMarks: marks,
    minutes: 90,
    calculator: true,
  };
}

/** Edexcel's AS papers (8MA0): Paper 1, Pure, 100 marks in 2 hours; Paper 2, Statistics and Mechanics, 60 marks in 1 hour 15. */
export const EDEXCEL_AS_PAPERS = [
  { paper: "1", kind: "pure", name: "Pure Mathematics", marks: 100, minutes: 120 },
  { paper: "2", kind: "applied", name: "Statistics and Mechanics", marks: 60, minutes: 75 },
] as const;

/** The address of the Edexcel AS mocks: /a-level/mock/edexcel-as/<1|2>?v=<version>. */
export const EDEXCEL_AS_SLUG = "edexcel-as";

export function edexcelAsMock(paperNumber: string, version: number, questions: ALevelQuestion[]): ALevelPaper | null {
  const spec = EDEXCEL_AS_PAPERS.find((p) => p.paper === paperNumber);
  if (!spec) return null;
  const sections = mockSections(`${EDEXCEL_AS_SLUG}/${paperNumber}/${version}`, asPlan(spec.kind, spec.marks), questions, seeded(`${EDEXCEL_AS_SLUG}|${paperNumber}|${version}`));
  const marks = sections.reduce((n, s) => n + total(s.questions), 0);
  if (marks === 0) return null;
  return {
    title: `Edexcel AS ${spec.name} (Paper ${spec.paper}): mock ${version}`,
    kicker: "AS Maths · Edexcel 8MA0 · Mock paper",
    sections,
    totalMarks: marks,
    minutes: spec.minutes,
    calculator: true,
  };
}

/** Every mock there is, as its address's parts. */
export function allMocks(): Array<{ board: string; paper: string; version: number; marks: number }> {
  const papers = [
    ...(Object.entries(BOARD_SLUGS) as Array<[BoardSlug, ALevelBoard]>).flatMap(([board, name]) => BOARD_PAPERS[name].papers.map((p) => ({ board: board as string, paper: p.paper, marks: p.marks }))),
    { board: "year-12", paper: "pure", marks: 80 },
    { board: "year-12", paper: "applied", marks: 80 },
    ...EDEXCEL_AS_PAPERS.map((p) => ({ board: EDEXCEL_AS_SLUG, paper: p.paper as string, marks: p.marks as number })),
  ];
  return papers.flatMap((p) => MOCK_VERSIONS.map((version) => ({ ...p, version })));
}

/** A mock from its address: /a-level/mock/<board>/<paper>?v=<version>, /a-level/mock/year-12/<pure|applied> or /a-level/mock/edexcel-as/<1|2>. */
export function buildMock(board: string, paper: string, requestedVersion: number, questions: ALevelQuestion[]): { built: ALevelPaper | null; version: number } | null {
  const version = (MOCK_VERSIONS as readonly number[]).includes(requestedVersion) ? requestedVersion : 1;
  if (board === "year-12") {
    if (paper !== "pure" && paper !== "applied") return null;
    return { built: year12Mock(paper, version, questions), version };
  }
  if (board === EDEXCEL_AS_SLUG) return { built: edexcelAsMock(paper, version, questions), version };
  if (!(board in BOARD_SLUGS)) return null;
  return { built: mockPaper(board as BoardSlug, paper, version, questions), version };
}

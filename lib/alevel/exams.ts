/**
 * A-level papers built from the hand-written question bank: no new writing,
 * so they open at once, and every question has already passed the content
 * checks (__tests__/lib/alevel-content.test.ts).
 *
 *   End-of-topic exam – a topic's practice and exam-style questions, as a timed paper.
 *   Mock paper        – one of a board's A-level papers: questions from the strands
 *                       that paper examines, to its marks, in a few versions.
 *   Year 12 mock      – AS content only: a Pure paper and a Statistics and Mechanics paper.
 *
 * Pure: the same inputs always give the same paper.
 */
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

/** A topic's end-of-topic exam: its practice then its exam-style questions. */
export function topicExam(topic: ALevelTopic, questions: ALevelQuestion[]): ALevelPaper | null {
  const qs = [...questions.filter((q) => q.set === "practice"), ...questions.filter((q) => q.set === "exam")];
  if (qs.length === 0) return null;
  const marks = total(qs);
  return {
    title: `${topic.name}: end-of-topic exam`,
    kicker: `A-level Maths · Year ${topic.year} · ${topic.strand}`,
    sections: [{ questions: qs }],
    totalMarks: marks,
    minutes: paperMinutes(marks),
    calculator: qs.some((q) => q.calculator),
  };
}

/** About how long an online end-of-topic exam is, in marks: under an hour. */
export const ONLINE_TOPIC_MARKS = 45;

/**
 * A topic's end-of-topic exam to sit online: the questions kept for exams first
 * (a student hasn't seen them in practice), then exam-style and practice ones,
 * to about ONLINE_TOPIC_MARKS, easiest first.
 */
export function onlineTopicExam(topic: ALevelTopic, questions: ALevelQuestion[]): ALevelPaper | null {
  const mine = questions.filter((q) => q.topic === topic.id);
  const ordered = [
    ...mine.filter((q) => q.examOnly),
    ...mine.filter((q) => !q.examOnly && q.set === "exam"),
    ...mine.filter((q) => !q.examOnly && q.set === "practice"),
  ];
  const picked: ALevelQuestion[] = [];
  let marks = 0;
  for (const q of ordered) {
    if (marks + q.marks > ONLINE_TOPIC_MARKS && picked.length >= 4) continue;
    picked.push(q);
    marks += q.marks;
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

export type BoardSlug = "aqa" | "edexcel" | "ocr-a" | "ocr-b-mei";
export const BOARD_SLUGS: Record<BoardSlug, ALevelBoard> = { aqa: "AQA", edexcel: "Edexcel", "ocr-a": "OCR A", "ocr-b-mei": "OCR B (MEI)" };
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
  const sections: PaperSection[] = spec.strands.map((strand, i) => {
    const target = i === spec.strands.length - 1 ? spec.marks - share * (spec.strands.length - 1) : share;
    return {
      heading: spec.strands.length > 1 ? `Section ${String.fromCharCode(65 + i)}: ${strand}` : undefined,
      questions: chooseQuestions(questions, topicIdsFor(strand), target, random),
    };
  });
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

/** A Year 12 (AS content) mock: Pure, or Statistics and Mechanics, 80 marks in 1 hour 30. */
export function year12Mock(paper: Year12Paper, version: number, questions: ALevelQuestion[]): ALevelPaper | null {
  const random = seeded(`y12|${paper}|${version}`);
  const sections: PaperSection[] =
    paper === "pure"
      ? [{ questions: chooseQuestions(questions, topicIdsFor("Pure", 12), 80, random) }]
      : [
          { heading: "Section A: Statistics", questions: chooseQuestions(questions, topicIdsFor("Statistics", 12), 40, random) },
          { heading: "Section B: Mechanics", questions: chooseQuestions(questions, topicIdsFor("Mechanics", 12), 40, random) },
        ];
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

/** A mock from its address: /a-level/mock/<board>/<paper>?v=<version>, or /a-level/mock/year-12/<pure|applied>. */
export function buildMock(board: string, paper: string, requestedVersion: number, questions: ALevelQuestion[]): { built: ALevelPaper | null; version: number } | null {
  const version = (MOCK_VERSIONS as readonly number[]).includes(requestedVersion) ? requestedVersion : 1;
  if (board === "year-12") {
    if (paper !== "pure" && paper !== "applied") return null;
    return { built: year12Mock(paper, version, questions), version };
  }
  if (!(board in BOARD_SLUGS)) return null;
  return { built: mockPaper(board as BoardSlug, paper, version, questions), version };
}

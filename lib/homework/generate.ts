/**
 * Writing the questions for a piece of homework.
 *
 * The questions are written once, when the teacher sets the work, and saved
 * with it. Every pupil then gets the same questions, which is what lets a
 * teacher compare one pupil with another and see which question the class
 * found hard. The mastery quiz writes a new set for every pupil every time.
 *
 * Each answer has to be one a computer can mark: a number, a word, a short
 * phrase. And each is checked: the questions are answered again by a second
 * call that has not seen the answers, and where the two disagree the teacher
 * is told to look at that question before setting it.
 */
import { getOpenAI } from "@/lib/openai";
import { LUNA_MODEL } from "../ai-models";
import { withOpenAIModelFallback } from "@/lib/openai-retry";
import { cleanQuestions, isCorrect, type HomeworkQuestion } from "./marking";

const MODEL = process.env.OPENAI_KS2_QUIZ_MODEL || LUNA_MODEL;
const FALLBACK_MODEL = process.env.OPENAI_KS2_QUIZ_FALLBACK_MODEL || "gpt-5.4-mini";

export interface DraftQuestion extends HomeworkQuestion {
  /** A second, blind answer did not match. The teacher should check it. */
  check?: string;
}

export interface HomeworkBrief {
  subject: string;
  topic: string;
  year: string;
  skills: string[];
  tier: string;
  count: number;
}

const LEVELS: Record<string, string> = {
  developing: "Working Towards: easier, friendly numbers, one step",
  secure: "Expected Standard: typical for the year group",
  greater_depth: "Greater Depth: harder, more than one step, reasoning",
};

export function buildQuestionPrompt(brief: HomeworkBrief): string {
  const skills = brief.skills.length ? brief.skills : [brief.topic];
  return `You are a UK primary school teacher writing homework for ${brief.year} pupils (ages 9 to 11).
Subject: ${brief.subject}. Topic: "${brief.topic}".
Level: ${LEVELS[brief.tier] ?? LEVELS.secure}.

Write exactly ${brief.count} questions. Spread them across these skills, using each skill's name exactly as written:
${skills.map((s) => `- ${s}`).join("\n")}

Every question will be marked by a computer, so:
- The answer must be a number, a single word, or a short phrase of at most five words. Never a sentence, never an explanation.
- Do not ask the pupil to explain, describe, draw, show working, or write a sentence.
- A question must have exactly one right answer. Do not ask for "an example of" something.
- The skill's name goes in the "skill" field only. Never start a question with it or put it in the question.
- Put any unit in the answer ("300 cm"). Write large numbers with commas ("47,382").
- Use plain words a nine-year-old knows, and British spelling.
- Do not use LaTeX or dollar signs. Write fractions as 3/4 and multiplication as ×.

Return ONLY JSON:
{"questions":[{"question":"...","answer":"...","accept":["other correct ways to write the answer"],"skill":"one of the skills above"}]}`;
}

async function ask(system: string, user: string, maxTokens: number): Promise<unknown> {
  const completion = await withOpenAIModelFallback(MODEL, FALLBACK_MODEL, (model) =>
    getOpenAI().chat.completions.create({
      model,
      reasoning_effort: "none",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      max_completion_tokens: maxTokens,
      temperature: 0.7,
    }),
  );
  try {
    return JSON.parse(completion.choices[0]?.message?.content || "{}");
  } catch {
    return {};
  }
}

/** The questions answered again without sight of the answers. One answer for each, in order. */
async function answerBlind(brief: HomeworkBrief, questions: HomeworkQuestion[]): Promise<string[]> {
  const parsed = (await ask(
    `You are a careful ${brief.year} ${brief.subject} teacher. Answer each question with the answer only: a number, a word, or a short phrase. Include units. Return ONLY JSON: {"answers":["...", "..."]} with one answer for each question, in order.`,
    questions.map((q, i) => `${i + 1}. ${q.question}`).join("\n"),
    700,
  )) as { answers?: unknown };
  return Array.isArray(parsed.answers) ? parsed.answers.map((a) => String(a ?? "")) : [];
}

/**
 * Mark each question whose blind answer disagrees with the one written for it.
 * Pure, so it can be tested: `blind` is whatever the second call answered.
 */
export function flagDisagreements(questions: HomeworkQuestion[], blind: string[]): DraftQuestion[] {
  return questions.map((q, i) => {
    const second = (blind[i] ?? "").trim();
    if (!second || isCorrect(second, q)) return q;
    // The other way round too: the written answer marked against the blind one.
    if (isCorrect(q.answer, { question: q.question, answer: second })) return q;
    return { ...q, check: second };
  });
}

/**
 * A question with the skill's name taken off its front.
 *
 * Asked to use each skill's name, the model sometimes wrote it into the
 * question too: "Numbers to 1,000,000: What is the value of the 6 in 462,819?"
 * A pupil should read only the question.
 */
export function withoutSkillLabel(question: string, labels: string[]): string {
  for (const label of labels) {
    const name = label.trim();
    if (!name) continue;
    if (question.toLowerCase().startsWith(name.toLowerCase())) {
      const rest = question.slice(name.length).replace(/^\s*[:\-\u2013\u2014.]\s*/, "");
      // Only when something was there to take off and a question is left.
      if (rest !== question.slice(name.length) && rest.trim().length > 3) return rest.charAt(0).toUpperCase() + rest.slice(1);
    }
  }
  return question;
}

/** Write and check a set of questions. Throws if nothing usable came back. */
export async function draftHomework(brief: HomeworkBrief): Promise<DraftQuestion[]> {
  const parsed = (await ask(buildQuestionPrompt(brief), `Write the ${brief.count} questions now.`, 400 + brief.count * 160)) as {
    questions?: unknown;
  };
  const skills = new Set(brief.skills);
  const questions = cleanQuestions(parsed.questions, brief.count).map((q) => {
    const question = withoutSkillLabel(q.question, [...brief.skills, brief.topic]);
    // A skill the model made up is no use for tracking gaps.
    return q.skill && skills.size > 0 && !skills.has(q.skill) ? { ...q, question, skill: undefined } : { ...q, question };
  });
  if (questions.length === 0) throw new Error("No questions were written");

  const blind = await answerBlind(brief, questions).catch(() => [] as string[]);
  return flagDisagreements(questions, blind);
}

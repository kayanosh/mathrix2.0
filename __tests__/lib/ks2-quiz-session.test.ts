/**
 * @jest-environment node
 *
 * The mastery quiz is marked on the server. The page holds a sealed envelope
 * it cannot read or change, and the server gives the star.
 */
import { QUIZ_LIFETIME_MS, answerQuiz, newQuiz, openQuiz, passMark, questionsForPupil, quizOutcome, sealQuiz, selfMarkQuiz, type QuizState } from "@/lib/ks2-quiz-session";

beforeAll(() => {
  process.env.KS2_QUIZ_SECRET = "a-test-secret-that-is-long-enough";
});

const quiz = (autoMark = true): QuizState =>
  newQuiz({
    uid: "pupil-1",
    topicName: "Fractions",
    skill: "Add and subtract fractions",
    subject: "Mathematics",
    target: "curriculum",
    tier: "secure",
    autoMark,
    questions: [
      { question: "Calculate: 3/8 + 1/8", answer: "1/2" },
      { question: "Calculate: 7/10 - 3/10", answer: "4/10", accept: ["2/5"] },
      { question: "Is 2/4 equal to 1/2? Explain how you know.", answer: "Yes, because both numbers are halved." },
      { question: "Calculate: 5/6 - 1/4. Give your answer in its simplest form.", answer: "7/12" },
    ],
  });

/** Answer every question in turn; `typed[i]` true/false stands for the pupil's own verdict. */
function play(state: QuizState, typed: Array<string | [string, boolean]>): QuizState {
  typed.forEach((entry, i) => {
    const [response, verdict] = Array.isArray(entry) ? entry : [entry, null];
    const step = answerQuiz(state, i, response);
    if (!step.ok) throw new Error(`question ${i + 1}: ${step.reason}`);
    state = step.state;
    if (step.correct === null) {
      const marked = selfMarkQuiz(state, i, verdict === true);
      if (!marked.ok) throw new Error(`self-mark ${i + 1}: ${marked.reason}`);
      state = marked.state;
    }
  });
  return state;
}

describe("the envelope", () => {
  it("is opened by the server that sealed it", () => {
    const state = quiz();
    expect(openQuiz(sealQuiz(state))).toEqual(state);
  });

  it("does not show the answers to whoever holds it", () => {
    const token = sealQuiz(quiz());
    const readable = Buffer.from(token, "base64url").toString("latin1");
    expect(readable).not.toContain("1/2");
    expect(readable).not.toContain("7/12");
    expect(readable).not.toContain("Fractions");
  });

  it("is refused if a single character is changed", () => {
    const token = sealQuiz(quiz());
    for (const at of [5, 30, token.length - 4]) {
      const changed = token.slice(0, at) + (token[at] === "A" ? "B" : "A") + token.slice(at + 1);
      expect(openQuiz(changed)).toBeNull();
    }
  });

  it("is refused when it is not one of ours, or too old", () => {
    expect(openQuiz("")).toBeNull();
    expect(openQuiz("not-a-token")).toBeNull();
    expect(openQuiz(Buffer.from(JSON.stringify(quiz())).toString("base64url"))).toBeNull();
    expect(openQuiz(undefined)).toBeNull();
    const old = sealQuiz(quiz());
    expect(openQuiz(old, Date.now() + QUIZ_LIFETIME_MS + 1000)).toBeNull();
  });

  it("is sealed differently each time, so two quizzes cannot be told apart", () => {
    const state = quiz();
    expect(sealQuiz(state)).not.toBe(sealQuiz(state));
  });

  it("sends the pupil the questions and nothing else", () => {
    const sent = questionsForPupil(quiz());
    expect(sent).toHaveLength(4);
    expect(Object.keys(sent[0])).toEqual(["question"]);
    expect(JSON.stringify(sent)).not.toContain("7/12");
  });
});

describe("answering", () => {
  it("marks a maths answer by value and gives the answer back", () => {
    const step = answerQuiz(quiz(), 0, "4/8");
    expect(step).toMatchObject({ ok: true, judged: true, correct: true, answer: "1/2" });
    const wrong = answerQuiz(quiz(), 0, "4/16");
    expect(wrong).toMatchObject({ ok: true, judged: true, correct: false, answer: "1/2" });
  });

  it("takes the questions in order, once each", () => {
    const first = answerQuiz(quiz(), 0, "1/2");
    if (!first.ok) throw new Error("first");
    expect(answerQuiz(first.state, 0, "1/2")).toEqual({ ok: false, reason: "out_of_order" });
    expect(answerQuiz(first.state, 2, "yes")).toEqual({ ok: false, reason: "out_of_order" });
    expect(answerQuiz(quiz(), 1, "2/5")).toEqual({ ok: false, reason: "out_of_order" });
    expect(answerQuiz(quiz(), 9, "1")).toEqual({ ok: false, reason: "no_such_question" });
    expect(answerQuiz(quiz(), 0, "   ")).toEqual({ ok: false, reason: "empty" });
  });

  it("leaves an explanation to the pupil, and waits for their verdict before going on", () => {
    let state = play(quiz(), ["1/2", "2/5"]);
    const step = answerQuiz(state, 2, "yes they are the same");
    if (!step.ok) throw new Error("step");
    expect(step).toMatchObject({ judged: false, correct: null });
    state = step.state;
    expect(answerQuiz(state, 3, "7/12")).toEqual({ ok: false, reason: "out_of_order" });
    const marked = selfMarkQuiz(state, 2, true);
    expect(marked).toMatchObject({ ok: true, correct: true });
  });

  it("does not let a verdict be given twice, or for a question the server marked", () => {
    const state = play(quiz(), ["1/2"]);
    expect(selfMarkQuiz(state, 0, true)).toEqual({ ok: false, reason: "not_waiting" });
    const waiting = answerQuiz(play(quiz(), ["1/2", "2/5"]), 2, "yes");
    if (!waiting.ok) throw new Error("waiting");
    const once = selfMarkQuiz(waiting.state, 2, false);
    if (!once.ok) throw new Error("once");
    expect(selfMarkQuiz(once.state, 2, true)).toEqual({ ok: false, reason: "not_waiting" });
  });

  it("has the pupil mark every answer in a subject the server does not mark", () => {
    const english = quiz(false);
    const step = answerQuiz(english, 0, "1/2");
    expect(step).toMatchObject({ ok: true, judged: false, correct: null });
  });
});

describe("the score and the star", () => {
  it("passes on three of four", () => {
    const state = play(quiz(), ["1/2", "9/10", ["yes", true], "7/12"]);
    expect(quizOutcome(state)).toEqual({ done: true, score: 3, total: 4, passed: true });
  });

  it("does not pass on two of four", () => {
    const state = play(quiz(), ["1/2", "9/10", ["yes", false], "7/12"]);
    expect(quizOutcome(state)).toEqual({ done: true, score: 2, total: 4, passed: false });
  });

  it("is not finished, and cannot pass, until every question is answered", () => {
    expect(quizOutcome(play(quiz(), ["1/2", "2/5"]))).toMatchObject({ done: false, passed: false });
    const waiting = answerQuiz(play(quiz(), ["1/2", "2/5"]), 2, "yes");
    if (!waiting.ok) throw new Error("waiting");
    expect(quizOutcome(waiting.state)).toMatchObject({ done: false, passed: false });
  });

  it("holds 'simplest form' to the simplest form", () => {
    const state = play(quiz(), ["1/2", "2/5", ["yes", true], "14/24"]);
    expect(quizOutcome(state).score).toBe(3);
  });

  it("asks for three quarters, rounded up", () => {
    expect([1, 2, 3, 4, 5, 8].map(passMark)).toEqual([1, 2, 3, 3, 4, 6]);
  });

  it("survives being sealed and opened between every answer, as it is in use", () => {
    let token = sealQuiz(quiz());
    const typed = ["1/2", "2/5", "yes", "7/12"];
    for (let i = 0; i < typed.length; i++) {
      const state = openQuiz(token)!;
      let step = answerQuiz(state, i, typed[i]);
      if (!step.ok) throw new Error(step.reason);
      if (step.correct === null) {
        step = selfMarkQuiz(openQuiz(sealQuiz(step.state))!, i, true);
        if (!step.ok) throw new Error(step.reason);
      }
      token = sealQuiz(step.state);
    }
    expect(quizOutcome(openQuiz(token)!)).toEqual({ done: true, score: 4, total: 4, passed: true });
  });
});

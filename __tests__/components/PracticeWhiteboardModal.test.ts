/** @jest-environment jsdom */

import { createElement as h } from "react";
import { TextDecoder, TextEncoder } from "util";
import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

Object.assign(global, { TextDecoder, TextEncoder });

jest.mock("@/components/WhiteboardTutor", () => ({
  __esModule: true,
  default: ({ data }: { data: { intro: string } }) => h("div", { "data-testid": "tutor" }, data.intro),
}));
// The props the answer was last drawn with, to compare with the homepage's.
const drawn: Array<Record<string, unknown>> = [];
jest.mock("@/components/whiteboard/WhiteboardRenderer", () => ({
  __esModule: true,
  default: (props: { data: { intro: string }; onWatch?: () => void }) => {
    drawn.push(props);
    return h(
      "div",
      { "data-testid": "written" },
      props.data.intro,
      props.onWatch ? h("button", { onClick: props.onWatch }, "Watch Mr Mathrix teach this") : null,
    );
  },
}));
jest.mock("@/components/AuthModal", () => ({
  __esModule: true,
  default: ({ onAuthenticated }: { onAuthenticated: () => void }) =>
    h("button", { onClick: onAuthenticated }, "finish signing in"),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children }: { href: string; children: unknown }) => h("a", { href }, children as never),
}));

import PracticeWhiteboardModal from "@/components/PracticeWhiteboardModal";

const board = { intro: "We are learning ratio.", blocks: [], conclusion: "" };

/** A chat reply made of server-sent events, as /api/chat sends them. */
function stream(events: Array<[string, unknown]>) {
  const text = events.map(([e, d]) => `event: ${e}\ndata: ${JSON.stringify(d)}\n\n`).join("");
  const bytes = new TextEncoder().encode(text);
  let sent = false;
  return {
    ok: true,
    body: {
      getReader: () => ({
        read: async () => {
          if (sent) return { done: true, value: undefined };
          sent = true;
          return { done: false, value: bytes };
        },
      }),
    },
  };
}

function serve(...replies: Array<Array<[string, unknown]>>) {
  const bodies: Record<string, unknown>[] = [];
  let i = 0;
  global.fetch = jest.fn((_url: string, init: RequestInit) => {
    bodies.push(JSON.parse(String(init.body)));
    return Promise.resolve(stream(replies[Math.min(i++, replies.length - 1)]));
  }) as never;
  return bodies;
}

describe("Mr Mathrix on the whiteboard, over the page", () => {
  afterEach(() => jest.restoreAllMocks());

  it("teaches a whole topic, starting when the pupil is ready", async () => {
    const bodies = serve([
      ["solver_done", { whiteboard: board }],
      ["verification_done", { whiteboard: board }],
    ]);
    render(h(PracticeWhiteboardModal, { mode: "teach", question: "Sharing in a ratio", onClose: () => {} }));
    expect(screen.getByText(/getting your lesson on Sharing in a ratio ready/)).toBeInTheDocument();

    fireEvent.click(await screen.findByRole("button", { name: "Start the lesson" }));
    expect(screen.getByTestId("tutor")).toHaveTextContent("We are learning ratio.");

    expect(bodies[0]).toMatchObject({
      lessonMode: true,
      topic: "Sharing in a ratio",
      messages: [{ role: "user", content: "Teach me: Sharing in a ratio" }],
    });
  });

  it("solves a question with the working written out, and the lesson a tap away", async () => {
    const bodies = serve([["solver_done", { whiteboard: board }]]);
    render(h(PracticeWhiteboardModal, { question: "Share £120 in the ratio 3:5", onClose: () => {} }));
    expect(await screen.findByTestId("written")).toBeInTheDocument();
    // Drawn the way the homepage draws an answer: on paper, written out, answer first.
    expect(drawn.at(-1)).toMatchObject({ kind: "solve", answerFirst: true, paper: true, write: true, offerPractice: false });
    fireEvent.click(screen.getByRole("button", { name: /Watch Mr Mathrix teach this/ }));
    expect(screen.getByTestId("tutor")).toBeInTheDocument();
    expect(bodies[0].lessonMode).toBeUndefined();
  });

  it("gives only a hint when asked for one, with the full working a tap away", async () => {
    const bodies = serve([["solver_done", { whiteboard: board }]]);
    render(h(PracticeWhiteboardModal, { mode: "hint", level: "A-Level", question: "Differentiate x^2", answerRef: "alevel:differentiation-y12-w1", onClose: () => {} }));
    expect(await screen.findByTestId("written")).toBeInTheDocument();
    expect(drawn.at(-1)).toMatchObject({ kind: "hint", answerFirst: false });
    expect(drawn.at(-1)?.onWatch).toBeUndefined();
    expect(bodies[0].hintMode).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Show me the full working" }));
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[1].hintMode).toBeUndefined();
    await waitFor(() => expect(drawn.at(-1)).toMatchObject({ kind: "solve", answerFirst: true }));
  });

  it("sends the student's wrong answer and board, so the slip can be explained", async () => {
    const bodies = serve([["solver_done", { whiteboard: board }]]);
    render(h(PracticeWhiteboardModal, { level: "A-Level", question: "Differentiate x^2", answerRef: "alevel:differentiation-y12-w1", studentAnswer: "x", board: "Edexcel", onClose: () => {} }));
    await screen.findByTestId("written");
    expect(bodies[0]).toMatchObject({ studentAnswer: "x", studentBoard: "Edexcel", answerRef: "alevel:differentiation-y12-w1" });
  });

  it("marks the answer as being checked until the second opinion is in, as the homepage does", async () => {
    // The answer first, and the check's verdict only when the test lets it through.
    let release: () => void = () => {};
    const verdict = new Promise<void>((resolve) => (release = resolve));
    const event = (e: string) => new TextEncoder().encode(`event: ${e}\ndata: ${JSON.stringify({ whiteboard: board })}\n\n`);
    const chunks = [async () => event("solver_done"), async () => (await verdict, event("verification_done"))];
    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        body: {
          getReader: () => ({
            read: async () => {
              const next = chunks.shift();
              return next ? { done: false, value: await next() } : { done: true, value: undefined };
            },
          }),
        },
      }),
    ) as never;
    render(h(PracticeWhiteboardModal, { question: "Share £120 in the ratio 3:5", onClose: () => {} }));
    await screen.findByTestId("written");
    expect(drawn.at(-1)?.checking).toBe(true);
    release();
    await waitFor(() => expect(drawn.at(-1)?.checking).toBe(false));
  });

  it("says plainly when the day's questions are used up, and where the plans are", async () => {
    serve([["error", { error: "limit_reached", plan: "free", limit: 2 }]]);
    render(h(PracticeWhiteboardModal, { mode: "teach", question: "Surds", onClose: () => {} }));
    expect(await screen.findByText(/used today's questions with Mr Mathrix/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See the plans" })).toHaveAttribute("href", "/account");
    expect(screen.queryByText("limit_reached")).not.toBeInTheDocument();
  });

  it("asks a visitor to sign in, then carries on with the same lesson", async () => {
    const bodies = serve(
      [["error", { error: "anon_limit_reached" }]],
      [
        ["solver_done", { whiteboard: board }],
        ["verification_done", { whiteboard: board }],
      ],
    );
    render(h(PracticeWhiteboardModal, { mode: "teach", question: "Surds", onClose: () => {} }));
    fireEvent.click(await screen.findByRole("button", { name: "Sign in" }));
    fireEvent.click(screen.getByRole("button", { name: "finish signing in" }));
    expect(await screen.findByRole("button", { name: "Start the lesson" })).toBeInTheDocument();
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[1].topic).toBe("Surds");
  });
});

describe("a request that is started again", () => {
  afterEach(() => jest.restoreAllMocks());

  it("keeps the loading screen while the new request runs", async () => {
    let release: () => void = () => {};
    const slow = new Promise<void>((resolve) => (release = resolve));
    let calls = 0;
    global.fetch = jest.fn((_url: string, init: RequestInit) => {
      calls++;
      if (calls === 1) {
        // The first request is cancelled, as React does when it starts an effect twice.
        return new Promise((_, reject) => {
          init.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
        });
      }
      return slow.then(() => stream([["solver_done", { whiteboard: board }], ["verification_done", { whiteboard: board }]]));
    }) as never;
    const { rerender } = render(h(PracticeWhiteboardModal, { mode: "teach", question: "Surds", onClose: () => {} }));
    rerender(h(PracticeWhiteboardModal, { mode: "teach", question: "Bounds", onClose: () => {} }));
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.getByText(/getting your lesson on Bounds ready/)).toBeInTheDocument();
    release();
    expect(await screen.findByRole("button", { name: "Start the lesson" })).toBeInTheDocument();
  });
});

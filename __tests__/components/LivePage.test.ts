/** @jest-environment jsdom */

import { createElement as h } from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

// The narrated board and the sign-in box are tested on their own.
jest.mock("@/components/WhiteboardTutor", () => ({
  __esModule: true,
  default: ({ data }: { data: { intro: string } }) => h("div", { "data-testid": "board" }, data.intro),
}));
jest.mock("@/components/AuthModal", () => ({ __esModule: true, default: () => h("div", null, "sign-in box") }));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children }: { href: string; children: unknown }) => h("a", { href }, children as never),
}));

import LivePage from "@/app/live/page";

const lesson = { intro: "Today we learn ratio.", blocks: [], conclusion: "" };

function day(over: Record<string, unknown> = {}) {
  return {
    date: "2026-12-02",
    topic: "Ratio and proportion",
    state: { kind: "live", part: 1, minuteOfPart: 3, nextPartInMinutes: 12 },
    canWatch: true,
    isAdmin: false,
    plan: "unlimited",
    parts: [
      { title: "Ratio", startsAt: "6:00pm", open: true, ready: true, lesson },
      { title: "Sharing in a ratio", startsAt: "6:15pm", open: true, ready: true, lesson: { ...lesson, intro: "Part two." } },
      { title: "Direct proportion", startsAt: "6:30pm", open: false, ready: true, lesson: null },
      { title: "Inverse proportion", startsAt: "6:45pm", open: false, ready: false, lesson: null },
    ],
    ...over,
  };
}

function serve(routes: Record<string, () => { status?: number; body: unknown }>) {
  const calls: { url: string; init?: RequestInit }[] = [];
  global.fetch = jest.fn((url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const r = routes[url]?.() ?? { status: 404, body: {} };
    const status = r.status ?? 200;
    return Promise.resolve({ status, ok: status < 400, json: () => Promise.resolve(r.body) });
  }) as never;
  return calls;
}

describe("the live lesson page", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-12-02T18:18:00Z") });
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("lets an Unlimited member join the part that is on, and go back to the one before", async () => {
    serve({ "/api/live": () => ({ body: day() }) });
    render(h(LivePage));
    expect(await screen.findByRole("heading", { name: "Ratio and proportion" })).toBeInTheDocument();
    expect(screen.getByText(/Live now: part 2 of 4/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Join live" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Watch" })).toBeInTheDocument();
    expect(screen.getByText("Starts at 6:30pm")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Join live" }));
    expect(screen.getByTestId("board")).toHaveTextContent("Part two.");
  });

  it("shows someone on another plan the times and the way to Unlimited, but no lesson", async () => {
    serve({
      "/api/live": () => ({
        body: day({
          canWatch: false,
          plan: "plus",
          parts: day().parts.map((p) => ({ ...p, open: false, ready: false, lesson: null })),
        }),
      }),
    });
    render(h(LivePage));
    expect(await screen.findByText("The live lesson is part of Unlimited")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Join live" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upgrade to Unlimited" })).toBeInTheDocument();
    expect(screen.getByText("£29.99")).toBeInTheDocument();
  });

  it("gets a part ready when it has started but is not ready", async () => {
    let ready = false;
    const calls = serve({
      "/api/live": () => ({
        body: day({
          parts: day().parts.map((p, i) => (i === 1 && !ready ? { ...p, ready: false, lesson: null } : p)),
        }),
      }),
      "/api/live/prepare": () => {
        ready = true;
        return { body: { status: "written" } };
      },
    });
    render(h(LivePage));
    await waitFor(() => expect(calls.some((c) => c.url === "/api/live/prepare")).toBe(true));
    const prep = calls.find((c) => c.url === "/api/live/prepare")!;
    expect(JSON.parse(String(prep.init?.body))).toEqual({ part: 1 });
    expect(await screen.findByRole("button", { name: "Join live" })).toBeInTheDocument();
  });

  it("asks someone not signed in to sign in", async () => {
    serve({ "/api/live": () => ({ status: 401, body: { error: "Sign in" } }) });
    render(h(LivePage));
    fireEvent.click(await screen.findByRole("button", { name: "Sign in" }));
    expect(screen.getByText("sign-in box")).toBeInTheDocument();
  });
});

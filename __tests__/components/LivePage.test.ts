/** @jest-environment jsdom */

import { createElement as h } from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

jest.mock("@/components/AuthModal", () => ({ __esModule: true, default: () => h("div", null, "sign-in box") }));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children }: { href: string; children: unknown }) => h("a", { href }, children as never),
}));

import LivePage from "@/app/live/page";

const VIDEO = "dQw4w9WgXcQ";

function live(over: Record<string, unknown> = {}) {
  return {
    canWatch: true,
    isAdmin: false,
    plan: "unlimited",
    setupNeeded: false,
    reminders: true,
    current: { id: "s1", topic: "Simultaneous equations", startsAt: "2026-12-03T18:00:00Z", state: "live", startsInMinutes: 0, youtubeId: VIDEO },
    recorded: [{ id: "s0", topic: "Surds", startsAt: "2026-12-02T18:00:00Z", state: "recorded", startsInMinutes: 0, youtubeId: "abcdefghijk" }],
    all: [],
    ...over,
  };
}

function serve(routes: Record<string, (init?: RequestInit) => { status?: number; body: unknown }>) {
  const calls: { url: string; init?: RequestInit }[] = [];
  global.fetch = jest.fn((url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const key = `${init?.method ?? "GET"} ${url.split("?")[0]}`;
    const r = routes[key]?.(init) ?? { status: 404, body: {} };
    const status = r.status ?? 200;
    return Promise.resolve({ status, ok: status < 400, json: () => Promise.resolve(r.body) });
  }) as never;
  return calls;
}

const frames = () => Array.from(document.querySelectorAll("iframe")).map((f) => f.getAttribute("src") ?? "");

describe("the live lessons page", () => {
  afterEach(() => jest.restoreAllMocks());

  it("plays the live stream with its chat for an Unlimited member, and the recordings", async () => {
    serve({ "GET /api/live": () => ({ body: live() }) });
    render(h(LivePage));
    expect(await screen.findByRole("heading", { name: "Simultaneous equations" })).toBeInTheDocument();
    expect(screen.getByText("Live now")).toBeInTheDocument();
    expect(frames()).toEqual([
      `https://www.youtube-nocookie.com/embed/${VIDEO}?rel=0&modestbranding=1`,
      `https://www.youtube.com/live_chat?v=${VIDEO}&embed_domain=localhost`,
    ]);
    fireEvent.click(screen.getByRole("button", { name: /Surds/ }));
    expect(screen.getByRole("heading", { name: "Surds" })).toBeInTheDocument();
    expect(frames()).toEqual(["https://www.youtube-nocookie.com/embed/abcdefghijk?rel=0&modestbranding=1"]);
  });

  it("shows someone on another plan the topic and the way to Unlimited, and no video", async () => {
    serve({
      "GET /api/live": () => ({
        body: live({ canWatch: false, plan: "plus", recorded: [], current: { ...live().current, youtubeId: null } }),
      }),
    });
    render(h(LivePage));
    expect(await screen.findByText("Live lessons are part of Unlimited")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Simultaneous equations" })).toBeInTheDocument();
    expect(frames()).toEqual([]);
    expect(screen.getByRole("button", { name: "Upgrade to Unlimited" })).toBeInTheDocument();
  });

  it("says when there is no lesson yet", async () => {
    serve({ "GET /api/live": () => ({ body: live({ current: null, recorded: [] }) }) });
    render(h(LivePage));
    expect(await screen.findByText("The next live lesson will appear here.")).toBeInTheDocument();
  });

  it("lets an admin add a stream from its YouTube link, and remove one", async () => {
    const calls = serve({
      "GET /api/live": () => ({
        body: live({ isAdmin: true, all: [live().current] }),
      }),
      "POST /api/live": () => ({ body: { id: "new" } }),
      "DELETE /api/live": () => ({ body: { removed: "s1" } }),
    });
    render(h(LivePage));
    await screen.findByText("Add a live lesson (admins only)");
    const save = screen.getByRole("button", { name: "Save live lesson" });
    expect(save).toBeDisabled();
    fireEvent.change(screen.getByPlaceholderText("https://youtube.com/live/..."), { target: { value: "not a link" } });
    expect(screen.getByText("That isn't a YouTube video link.")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("https://youtube.com/live/..."), {
      target: { value: `https://youtube.com/live/${VIDEO}?feature=share` },
    });
    fireEvent.change(screen.getByPlaceholderText("e.g. Simultaneous equations"), { target: { value: "Vectors" } });
    expect(save).toBeEnabled();
    fireEvent.click(save);
    expect(await screen.findByText(/^Saved\. Unlimited members can see it now\./)).toBeInTheDocument();
    const post = calls.find((c) => c.init?.method === "POST")!;
    const body = JSON.parse(String(post.init?.body));
    expect(body.link).toBe(`https://youtube.com/live/${VIDEO}?feature=share`);
    expect(body.topic).toBe("Vectors");
    expect(new Date(body.startsAt).getHours()).toBe(18);

    fireEvent.click(screen.getByRole("button", { name: "Remove Simultaneous equations" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(calls.some((c) => c.init?.method === "DELETE" && c.url === "/api/live?id=s1")).toBe(true));
  });

  it("tells an admin to run the database script first", async () => {
    serve({ "GET /api/live": () => ({ body: live({ isAdmin: true, setupNeeded: true, current: null, recorded: [] }) }) });
    render(h(LivePage));
    expect(await screen.findByText(/live-streams\.sql/)).toBeInTheDocument();
  });

  it("asks someone not signed in to sign in", async () => {
    serve({ "GET /api/live": () => ({ status: 401, body: {} }) });
    render(h(LivePage));
    fireEvent.click(await screen.findByRole("button", { name: "Sign in" }));
    expect(screen.getByText("sign-in box")).toBeInTheDocument();
  });
});

describe("a lesson still to come", () => {
  afterEach(() => jest.restoreAllMocks());
  it("counts down to it", async () => {
    serve({
      "GET /api/live": () => ({
        body: live({ current: { ...live().current, state: "upcoming", startsInMinutes: 95 } }),
      }),
    });
    render(h(LivePage));
    expect(await screen.findByText("Starts in 1 hour 35 minutes")).toBeInTheDocument();
    expect(screen.getByText(/The video starts here when Mr Mathrix goes live/)).toBeInTheDocument();
  });
});

describe("the live lesson upgrades", () => {
  afterEach(() => jest.restoreAllMocks());

  it("offers a calendar entry before a lesson, YouTube itself, and the topic's practice", async () => {
    serve({
      "GET /api/live": () => ({
        body: live({
          current: {
            ...live().current,
            state: "upcoming",
            startsInMinutes: 95,
            practice: { href: "/grades/simultaneous-equations", name: "Simultaneous equations", grade: "Grade 5" },
          },
        }),
      }),
    });
    render(h(LivePage));
    expect(await screen.findByRole("button", { name: /Add to calendar/ })).toBeInTheDocument();
    const google = screen.getByRole("link", { name: /Google Calendar/ });
    expect(google.getAttribute("href")).toMatch(/^https:\/\/calendar\.google\.com\//);
    expect(google.getAttribute("href")).not.toMatch(/youtube/i);
    expect(screen.getByRole("link", { name: /Open in YouTube/ }).getAttribute("href")).toBe(`https://www.youtube.com/watch?v=${VIDEO}`);
    expect(screen.getByRole("link", { name: /Practise Simultaneous equations/ }).getAttribute("href")).toBe("/grades/simultaneous-equations");
  });

  it("gives no calendar once a lesson is live, and no YouTube link to someone who can't watch", async () => {
    serve({
      "GET /api/live": () => ({
        body: live({ canWatch: false, plan: "plus", recorded: [], current: { ...live().current, youtubeId: null } }),
      }),
    });
    render(h(LivePage));
    await screen.findByText("Live lessons are part of Unlimited");
    expect(screen.queryByRole("button", { name: /Add to calendar/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /Open in YouTube/ })).toBeNull();
    expect(screen.queryByRole("switch")).toBeNull();
  });

  it("turns the morning reminder off and on", async () => {
    const calls = serve({
      "GET /api/live": () => ({ body: live() }),
      "POST /api/live/reminders": () => ({ body: { reminders: false } }),
    });
    render(h(LivePage));
    const toggle = await screen.findByRole("switch", { name: "Turn off reminders" });
    expect(toggle).toHaveAttribute("aria-checked", "true");
    fireEvent.click(toggle);
    await waitFor(() => expect(calls.some((c) => c.url === "/api/live/reminders" && c.init?.method === "POST")).toBe(true));
    const post = calls.find((c) => c.url === "/api/live/reminders")!;
    expect(JSON.parse(String(post.init?.body))).toEqual({ on: false });
  });
});


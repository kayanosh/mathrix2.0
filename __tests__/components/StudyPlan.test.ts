/** @jest-environment jsdom */

import { createElement as h } from "react";
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, className }: { href: string; children: unknown; className?: string }) => h("a", { href, className }, children as never),
}));

import StudyPlan from "@/components/StudyPlan";

function serve(body: unknown, status = 200) {
  global.fetch = jest.fn(() => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) })) as never;
}

const task = (over: Record<string, unknown>) => ({ topicKey: "gcse:surds", target: 4, done: 0, complete: false, detail: "Do it.", href: "/grades/surds?set=practice", ...over });

describe("today's plan", () => {
  it("shows each task with its progress, a link to start, and the streak", async () => {
    serve({
      setupNeeded: false,
      plan: {
        day: "2026-12-12",
        streak: 3,
        answeredToday: 2,
        workingGrade: 5,
        alevelYear: null,
        tasks: [
          task({ kind: "help", title: "Get unstuck: Surds (Grade 7)", target: 3, done: 3, complete: true }),
          task({ kind: "review", topicKey: "gcse:standard-form", title: "Refresher: Standard form (Grade 5)", done: 2, href: "/grades/standard-form?set=practice" }),
        ],
      },
    });
    render(h(StudyPlan));
    expect(await screen.findByText("Today's plan")).toBeInTheDocument();
    expect(screen.getByText(/1 of 2 done/)).toBeInTheDocument();
    expect(screen.getByText("3 days in a row")).toBeInTheDocument();
    expect(screen.getByText("2 of 4")).toBeInTheDocument();
    // A finished task has no button; the one under way says carry on.
    expect(screen.getAllByRole("link", { name: /Start|Carry on/ })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Carry on" })).toHaveAttribute("href", "/grades/standard-form?set=practice");
  });

  it("asks someone signed out to sign in on the plan page, and shows nothing on the progress page", async () => {
    serve({}, 401);
    const { unmount } = render(h(StudyPlan));
    expect(await screen.findByText(/Sign in to get a study plan/)).toBeInTheDocument();
    unmount();
    const { container } = render(h(StudyPlan, { compact: true }));
    await new Promise((r) => setTimeout(r, 0));
    expect(container).toBeEmptyDOMElement();
  });
});

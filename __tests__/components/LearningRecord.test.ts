/** @jest-environment jsdom */

import { createElement as h } from "react";
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children }: { href: string; children: unknown }) => h("a", { href }, children as never),
}));

import LearningRecord from "@/components/LearningRecord";

const topic = (over: Record<string, unknown>) => ({
  attempts: 6,
  correct: 2,
  recentAccuracy: 0.33,
  recentCount: 6,
  lastAt: new Date().toISOString(),
  days: 1,
  reviewDue: null,
  level: "Grade 5",
  ...over,
});

function serve(body: unknown, status = 200) {
  global.fetch = jest.fn(() => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) })) as never;
}

describe("the learning record on the progress page", () => {
  it("groups topics by what to do next, with a link to practise each", async () => {
    serve({
      setupNeeded: false,
      topics: [
        topic({ topicKey: "gcse:simultaneous-equations", status: "struggling", name: "Simultaneous equations", href: "/grades/simultaneous-equations" }),
        topic({ topicKey: "ks2:y5m-fractions", status: "secure", name: "Fractions", level: "KS2 Maths", href: "/ks2/topic/y5m-fractions", recentAccuracy: 1 }),
      ],
    });
    render(h(LearningRecord));
    expect(await screen.findByText("Your learning record")).toBeInTheDocument();
    expect(screen.getByText("Needs help now (1)")).toBeInTheDocument();
    expect(screen.getByText("Secure (1)")).toBeInTheDocument();
    expect(screen.queryByText(/Due for a refresher/)).toBeNull();
    expect(screen.getByRole("link", { name: "Get help" })).toHaveAttribute("href", "/grades/simultaneous-equations");
    expect(screen.getByText(/33% of the last 6 right · today/)).toBeInTheDocument();
  });

  it("shows nothing before the record's table exists, or with no answers yet", async () => {
    serve({ setupNeeded: true, topics: [] });
    const { container } = render(h(LearningRecord));
    await new Promise((r) => setTimeout(r, 0));
    expect(container).toBeEmptyDOMElement();
  });
});

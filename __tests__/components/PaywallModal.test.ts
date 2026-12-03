/** @jest-environment jsdom */

import { createElement as h } from "react";
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import PaywallModal from "@/components/PaywallModal";

describe("the box shown when the day's questions run out", () => {
  it("offers bigger plans to a Free member", () => {
    render(h(PaywallModal, { onClose: () => {}, currentPlan: "free" }));
    expect(screen.getByText("You've used today's 2 questions")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upgrade to Plus" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upgrade to Unlimited" })).toBeInTheDocument();
  });

  it("offers Unlimited to a Plus member", () => {
    render(h(PaywallModal, { onClose: () => {}, currentPlan: "plus" }));
    expect(screen.getByText("You've used today's 10 questions")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Upgrade to Plus" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upgrade to Unlimited" })).toBeInTheDocument();
  });

  it("tells an Unlimited member about the fair-use cap, with no plan to sell", () => {
    render(h(PaywallModal, { onClose: () => {}, currentPlan: "unlimited" }));
    expect(screen.getByText("You've reached today's fair-use limit")).toBeInTheDocument();
    expect(screen.getByText(/up to 50 questions a day/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Upgrade/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/Recurring monthly charge/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to the live lesson" })).toHaveAttribute("href", "/live");
  });
});

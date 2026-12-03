/** @jest-environment jsdom */

import { createElement as h } from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PlanCards from "@/components/PlanCards";

function reply(body: unknown, status = 200) {
  return Promise.resolve({ status, ok: status < 400, json: () => Promise.resolve(body) });
}

describe("PlanCards", () => {
  afterEach(() => jest.restoreAllMocks());

  it("shows the three plans with their prices", () => {
    render(h(PlanCards, { currentPlan: "free", isLoggedIn: true, onNeedAccount: () => {} }));
    expect(screen.getByText("£0")).toBeInTheDocument();
    expect(screen.getByText("£19.99")).toBeInTheDocument();
    expect(screen.getByText("£29.99")).toBeInTheDocument();
    expect(screen.getByText("2 questions a day")).toBeInTheDocument();
    expect(screen.getByText("10 questions a day")).toBeInTheDocument();
    expect(screen.getByText("Unlimited questions (fair use: up to 50 a day)")).toBeInTheDocument();
    expect(screen.getByText(/Live lesson with Mr Mathrix every day/)).toBeInTheDocument();
    expect(screen.getByText("Your plan")).toBeInTheDocument();
  });

  it("asks someone not signed in to make an account first", () => {
    const onNeedAccount = jest.fn();
    const fetchSpy = jest.fn();
    global.fetch = fetchSpy as never;
    render(h(PlanCards, { currentPlan: "free", isLoggedIn: false, onNeedAccount }));
    fireEvent.click(screen.getAllByRole("button", { name: "Sign up to choose" })[0]);
    expect(onNeedAccount).toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(screen.queryByText("Your plan")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Create a free account" }));
    expect(onNeedAccount).toHaveBeenCalledTimes(2);
  });

  it("sends the plan chosen to checkout", async () => {
    // jsdom cannot go to another page; it says so on the console.
    jest.spyOn(console, "error").mockImplementation(() => {});
    const fetchSpy = jest.fn(() => reply({ url: "https://checkout.example/1" }));
    global.fetch = fetchSpy as never;
    render(h(PlanCards, { currentPlan: "free", isLoggedIn: true, onNeedAccount: () => {} }));
    fireEvent.click(screen.getByRole("button", { name: "Upgrade to Unlimited" }));
    await waitFor(() => expect(fetchSpy).toHaveBeenCalled());
    const [url, init] = fetchSpy.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/stripe/checkout");
    expect(JSON.parse(String(init.body))).toEqual({ plan: "unlimited" });
  });

  it("tells a paying customer their plan was changed, with no second checkout", async () => {
    global.fetch = jest.fn(() => reply({ switched: "unlimited" })) as never;
    const onSwitched = jest.fn();
    render(h(PlanCards, { currentPlan: "plus", isLoggedIn: true, onNeedAccount: () => {}, onSwitched }));
    expect(screen.getByText(/To go back to Free, cancel from Manage subscription/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Upgrade to Unlimited" }));
    await waitFor(() => expect(onSwitched).toHaveBeenCalledWith("unlimited"));
  });

  it("offers a move down to Plus from Unlimited", () => {
    render(h(PlanCards, { currentPlan: "unlimited", isLoggedIn: true, onNeedAccount: () => {} }));
    expect(screen.getByRole("button", { name: "Switch to Plus" })).toBeInTheDocument();
  });

  it("says so on the page when checkout fails", async () => {
    global.fetch = jest.fn(() => reply({ error: "Failed to create checkout" }, 500)) as never;
    render(h(PlanCards, { currentPlan: "free", isLoggedIn: true, onNeedAccount: () => {} }));
    fireEvent.click(screen.getByRole("button", { name: "Upgrade to Plus" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("That didn't work. Please try again.");
  });
});

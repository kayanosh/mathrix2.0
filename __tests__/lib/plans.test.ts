import { PLANS, canAsk, dailyCap, isUpgrade, paidPlan, planFromAmount, planOf, priceLabel } from "@/lib/plans";
import { isPaying, planOfSubscription } from "@/lib/stripe-plans";
import { ANON_DAILY_LIMIT } from "@/lib/anon-usage";

describe("the three plans", () => {
  it("are priced and limited as agreed", () => {
    expect([PLANS.free.pricePence, PLANS.free.dailyPrompts]).toEqual([0, 2]);
    expect([PLANS.plus.pricePence, PLANS.plus.dailyPrompts]).toEqual([1999, 10]);
    expect([PLANS.unlimited.pricePence, PLANS.unlimited.dailyPrompts]).toEqual([2999, null]);
    expect(priceLabel(PLANS.plus)).toBe("£19.99");
    expect(priceLabel(PLANS.unlimited)).toBe("£29.99");
  });

  it("give the live lesson to Unlimited only", () => {
    expect(Object.values(PLANS).filter((p) => p.liveLessons).map((p) => p.id)).toEqual(["unlimited"]);
  });

  it("give a visitor who is not signed in one question a day", () => {
    expect(ANON_DAILY_LIMIT).toBe(1);
  });

  it("read the saved status, with the old Pro now Plus", () => {
    expect(planOf("free").id).toBe("free");
    expect(planOf("pro").id).toBe("plus");
    expect(planOf("unlimited").id).toBe("unlimited");
    expect(planOf("cancelled").id).toBe("free");
    expect(planOf(null).id).toBe("free");
    expect(planOf("something new").id).toBe("free");
  });

  it("save Plus as the status the database already allows", () => {
    expect(PLANS.plus.status).toBe("pro");
    expect(PLANS.unlimited.status).toBe("unlimited");
  });

  it("count questions against the daily limit", () => {
    expect(canAsk(PLANS.free, 0)).toBe(true);
    expect(canAsk(PLANS.free, 1)).toBe(true);
    expect(canAsk(PLANS.free, 2)).toBe(false);
    expect(canAsk(PLANS.plus, 9)).toBe(true);
    expect(canAsk(PLANS.plus, 10)).toBe(false);
    expect(canAsk(PLANS.unlimited, 49)).toBe(true);
  });

  it("hold Unlimited to a fair-use cap of 50 a day, while selling it with no set limit", () => {
    expect(PLANS.unlimited.dailyPrompts).toBeNull();
    expect(dailyCap(PLANS.unlimited)).toBe(50);
    expect(canAsk(PLANS.unlimited, 50)).toBe(false);
    expect(dailyCap(PLANS.free)).toBe(2);
    expect(dailyCap(PLANS.plus)).toBe(10);
    expect(PLANS.unlimited.features[0]).toBe("Unlimited questions (fair use: up to 50 a day)");
  });

  it("only sell the paid plans", () => {
    expect(paidPlan("plus")?.id).toBe("plus");
    expect(paidPlan("unlimited")?.id).toBe("unlimited");
    expect(paidPlan("free")).toBeNull();
    expect(paidPlan("pro")).toBeNull();
    expect(paidPlan(undefined)).toBeNull();
  });

  it("know an upgrade from a downgrade", () => {
    expect(isUpgrade(PLANS.free, PLANS.plus)).toBe(true);
    expect(isUpgrade(PLANS.plus, PLANS.unlimited)).toBe(true);
    expect(isUpgrade(PLANS.unlimited, PLANS.plus)).toBe(false);
  });
});

describe("reading a Stripe subscription", () => {
  const sub = (metadata: Record<string, string>, amount: number | null) =>
    ({ metadata, items: { data: [{ price: { unit_amount: amount } }] } }) as never;

  it("goes by the plan named on it", () => {
    expect(planOfSubscription(sub({ mathrix_plan: "unlimited" }, 1999))?.id).toBe("unlimited");
    expect(planOfSubscription(sub({ mathrix_plan: "plus" }, 2999))?.id).toBe("plus");
  });

  it("goes by the amount when nothing is named, so the old £9.99 Pro is Plus", () => {
    expect(planOfSubscription(sub({}, 999))?.id).toBe("plus");
    expect(planOfSubscription(sub({}, 1999))?.id).toBe("plus");
    expect(planOfSubscription(sub({}, 2999))?.id).toBe("unlimited");
    expect(planFromAmount(500)).toBeNull();
    expect(planOfSubscription(sub({}, null))).toBeNull();
  });

  it("only gives the plan while it is being paid for", () => {
    expect(isPaying("active")).toBe(true);
    expect(isPaying("trialing")).toBe(true);
    expect(isPaying("past_due")).toBe(false);
    expect(isPaying("canceled")).toBe(false);
    expect(isPaying("unpaid")).toBe(false);
  });
});

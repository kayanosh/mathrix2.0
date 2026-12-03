/**
 * The plans, in one place: what each costs, how many questions a day it gives,
 * and what else it includes. Everything that limits or sells a plan reads this.
 *
 *   Free       £0       2 questions a day
 *   Plus       £19.99   10 questions a day
 *   Unlimited  £29.99   no set limit (fair use: 50 a day), and the daily live lesson (see /live)
 *
 * A visitor who is not signed in gets 1 question a day (lib/anon-usage.ts).
 *
 * How a plan is saved: profiles.subscription_status. "pro" was the old £9.99
 * unlimited plan; the people on it were moved to Plus, so "pro" now means Plus.
 * "unlimited" needs scripts/sql/plans.sql run once, to be allowed in that column.
 */

export type PlanId = "free" | "plus" | "unlimited";
export type PaidPlanId = Exclude<PlanId, "free">;

export interface Plan {
  id: PlanId;
  name: string;
  /** Pence a month. */
  pricePence: number;
  /** Questions a day, as sold. Null: no set limit. */
  dailyPrompts: number | null;
  /**
   * For a plan sold with no set limit: the most questions a day it still allows,
   * so one account cannot cost more than the plan brings in. About 4p of AI a
   * question makes 50 a day roughly £60 a month at most, against £29.99, and
   * far more than any pupil asks.
   */
  fairUseCap?: number;
  /** The live lesson every day. */
  liveLessons: boolean;
  /** What the pricing screen lists. */
  features: string[];
  /** What is saved in profiles.subscription_status for this plan. */
  status: string;
}

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    name: "Free",
    pricePence: 0,
    dailyPrompts: 2,
    liveLessons: false,
    features: ["2 questions a day", "Step-by-step solutions", "Whiteboard lessons with Mr Mathrix", "Photo and PDF uploads"],
    status: "free",
  },
  plus: {
    id: "plus",
    name: "Plus",
    pricePence: 1999,
    dailyPrompts: 10,
    liveLessons: false,
    features: ["10 questions a day", "Step-by-step solutions", "Whiteboard lessons with Mr Mathrix", "Photo and PDF uploads", "Practice questions and worksheets", "Cancel anytime"],
    status: "pro",
  },
  unlimited: {
    id: "unlimited",
    name: "Unlimited",
    pricePence: 2999,
    dailyPrompts: null,
    fairUseCap: 50,
    liveLessons: true,
    features: [
      "Unlimited questions (fair use: up to 50 a day)",
      "Access to everything",
      "Live lesson with Mr Mathrix every day: a full hour on one topic",
      "Watch past live lessons again",
      "Priority support",
      "Cancel anytime",
    ],
    status: "unlimited",
  },
};

/** The plan a saved subscription status stands for. Anything unknown is Free. */
export function planOf(status: string | null | undefined): Plan {
  if (status === "unlimited") return PLANS.unlimited;
  if (status === "pro") return PLANS.plus;
  return PLANS.free;
}

/** A plan by the name a page or checkout uses for it. */
export function paidPlan(id: unknown): Plan | null {
  return id === "plus" || id === "unlimited" ? PLANS[id] : null;
}

/** The plan a Stripe price stands for, from its amount: £9.99 (the old Pro) is now Plus. */
export function planFromAmount(pence: number | null | undefined): Plan | null {
  if (pence === PLANS.unlimited.pricePence) return PLANS.unlimited;
  if (pence === PLANS.plus.pricePence || pence === 999) return PLANS.plus;
  return null;
}

/** The most questions a day a plan allows: its limit, or its fair-use cap. Null: none. */
export function dailyCap(plan: Plan): number | null {
  return plan.dailyPrompts ?? plan.fairUseCap ?? null;
}

/** Whether another question may be asked today. */
export function canAsk(plan: Plan, usedToday: number): boolean {
  const cap = dailyCap(plan);
  return cap === null || usedToday < cap;
}

/** "£19.99" */
export function priceLabel(plan: Plan): string {
  return plan.pricePence === 0 ? "£0" : `£${(plan.pricePence / 100).toFixed(2)}`;
}

/** Whether moving from one plan to another is an upgrade. */
export function isUpgrade(from: Plan, to: Plan): boolean {
  return to.pricePence > from.pricePence;
}

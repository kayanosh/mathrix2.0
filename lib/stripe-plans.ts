/**
 * The Stripe side of the plans: one product for each paid plan, and how a
 * subscription is read back as a plan.
 *
 * Products are found by their metadata (mathrix_plan) and made the first time
 * they are needed, so nothing has to be set up in the Stripe dashboard first.
 * Prices are given with each checkout or change, from lib/plans.ts.
 */
import type Stripe from "stripe";
import { getStripe } from "./stripe";
import { PLANS, planFromAmount, type Plan, type PaidPlanId } from "./plans";

const products = new Map<PaidPlanId, string>();

const DESCRIPTIONS: Record<PaidPlanId, string> = {
  plus: "10 questions a day with Mr Mathrix, step-by-step solutions and whiteboard lessons",
  unlimited: "Unlimited questions (fair use: up to 50 a day), everything in Mathrix, and a live lesson with Mr Mathrix every day",
};

/** The Stripe product for a paid plan, made if there is none yet. */
export async function productFor(plan: Plan): Promise<string> {
  if (plan.id === "free") throw new Error("The free plan has no product");
  const id = plan.id;
  const known = products.get(id);
  if (known) return known;
  const stripe = getStripe();
  const found = await stripe.products.search({ query: `metadata['mathrix_plan']:'${id}' AND active:'true'`, limit: 1 });
  const product =
    found.data[0] ??
    (await stripe.products.create({
      name: `Mathrix ${plan.name}`,
      description: DESCRIPTIONS[id],
      metadata: { mathrix_plan: id },
    }));
  products.set(id, product.id);
  return product.id;
}

/** The monthly price of a plan, for a checkout or a change of plan. */
export async function priceDataFor(plan: Plan) {
  return {
    currency: "gbp",
    product: await productFor(plan),
    unit_amount: plan.pricePence,
    recurring: { interval: "month" as const },
  };
}

/**
 * The plan a subscription is for: its metadata, then the amount it charges
 * (the old £9.99 Pro has no metadata and is read as Plus). Null: not one of ours.
 */
export function planOfSubscription(subscription: Pick<Stripe.Subscription, "metadata" | "items">): Plan | null {
  const named = subscription.metadata?.mathrix_plan;
  if (named === "plus" || named === "unlimited") return PLANS[named];
  return planFromAmount(subscription.items?.data?.[0]?.price?.unit_amount ?? null);
}

/** Whether a subscription in this state should give the plan. */
export function isPaying(status: Stripe.Subscription.Status): boolean {
  return status === "active" || status === "trialing";
}

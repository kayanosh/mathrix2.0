import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PLANS, paidPlan } from "@/lib/plans";
import { isPaying, planOfSubscription } from "@/lib/stripe-plans";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = getStripe().webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.supabase_user_id;
        if (userId && session.subscription) {
          const subscription = await getStripe().subscriptions.retrieve(session.subscription as string);
          // The plan bought, from the checkout itself or else from the subscription.
          const plan = paidPlan(session.metadata?.mathrix_plan) ?? planOfSubscription(subscription) ?? PLANS.plus;
          await save(userId, {
            subscription_status: plan.status,
            stripe_subscription_id: subscription.id,
            stripe_customer_id: session.customer as string,
          });
          console.log(`[Stripe] User ${userId} subscribed to ${plan.name}`);
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = await userOfSubscription(subscription.id);
        if (userId) {
          await save(userId, { subscription_status: "free", stripe_subscription_id: null });
          console.log(`[Stripe] User ${userId} subscription cancelled`);
        }
        break;
      }

      case "customer.subscription.updated": {
        // A change of plan, a renewal, or a payment problem.
        const subscription = event.data.object as Stripe.Subscription;
        const userId = await userOfSubscription(subscription.id);
        if (userId) {
          const plan = isPaying(subscription.status) ? planOfSubscription(subscription) : null;
          await save(userId, { subscription_status: plan ? plan.status : "free" });
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;
        const { data: profile } = await supabaseAdmin
          .from("profiles")
          .select("id")
          .eq("stripe_customer_id", customerId)
          .maybeSingle();

        if (profile) {
          await save(profile.id, { subscription_status: "free" });
          console.log(`[Stripe] Payment failed for user ${profile.id} — downgraded to free`);
        }
        break;
      }
    }
  } catch (error) {
    // A 500 makes Stripe send the event again later, so a change that could
    // not be saved (the database down, or "unlimited" not yet allowed by
    // scripts/sql/plans.sql) is saved on a later try rather than lost.
    console.error("Webhook handler error:", error);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

/** Saves to a profile, and throws if it could not, so Stripe tries again. */
async function save(userId: string, values: Record<string, unknown>): Promise<void> {
  const { error } = await supabaseAdmin.from("profiles").update(values).eq("id", userId);
  if (error) throw new Error(`could not save the plan: ${error.message}`);
}

async function userOfSubscription(subscriptionId: string): Promise<string | null> {
  const { data } = await supabaseAdmin.from("profiles").select("id").eq("stripe_subscription_id", subscriptionId).maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

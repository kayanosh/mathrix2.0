import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";
import { paidPlan, planOf } from "@/lib/plans";
import { isPaying, priceDataFor } from "@/lib/stripe-plans";

/**
 * POST /api/stripe/checkout   { plan: "plus" | "unlimited" }
 *
 * Someone with no subscription is sent to Stripe Checkout for the plan.
 * Someone who already pays is moved to the new plan on their subscription,
 * not given a second one: Stripe charges or credits the difference for the
 * rest of the month. Returns { url } to go to, or { switched: plan }.
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    // An old page that sends no plan gets Plus, the plan nearest what it used to sell.
    const plan = paidPlan(body.plan ?? "plus");
    if (!plan) return NextResponse.json({ error: "Choose a plan." }, { status: 400 });

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("stripe_customer_id, stripe_subscription_id, subscription_status")
      .eq("id", user.id)
      .single();

    const stripe = getStripe();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001";

    // Already paying: change the plan on the subscription they have.
    if (profile?.stripe_subscription_id) {
      const subscription = await stripe.subscriptions.retrieve(profile.stripe_subscription_id).catch(() => null);
      if (subscription && isPaying(subscription.status)) {
        if (planOf(profile.subscription_status).id === plan.id) {
          return NextResponse.json({ error: `You are already on ${plan.name}.` }, { status: 409 });
        }
        const item = subscription.items.data[0];
        await stripe.subscriptions.update(subscription.id, {
          items: [{ id: item.id, price_data: await priceDataFor(plan) }],
          proration_behavior: "create_prorations",
          metadata: { ...subscription.metadata, mathrix_plan: plan.id, supabase_user_id: user.id },
        });
        // The webhook saves the plan too; saving it here means the page shows it at once.
        const { error } = await supabaseAdmin.from("profiles").update({ subscription_status: plan.status }).eq("id", user.id);
        if (error) console.error("checkout: plan changed in Stripe but not saved here (the webhook will retry):", error.message);
        return NextResponse.json({ switched: plan.id });
      }
    }

    // A customer record for them, if there is none yet.
    let customerId = profile?.stripe_customer_id;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: user.email, metadata: { supabase_user_id: user.id } });
      customerId = customer.id;
      await supabaseAdmin.from("profiles").update({ stripe_customer_id: customerId }).eq("id", user.id);
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      line_items: [{ price_data: await priceDataFor(plan), quantity: 1 }],
      subscription_data: { metadata: { mathrix_plan: plan.id, supabase_user_id: user.id } },
      success_url: `${appUrl}/?upgraded=${plan.id}`,
      cancel_url: `${appUrl}/`,
      metadata: { supabase_user_id: user.id, mathrix_plan: plan.id },
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Stripe checkout error:", error);
    return NextResponse.json({ error: "Failed to create checkout" }, { status: 500 });
  }
}

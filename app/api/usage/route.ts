import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

import { canAsk, dailyCap, planOf } from "@/lib/plans";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get profile for subscription status
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("subscription_status")
      .eq("id", user.id)
      .single();

    const subscriptionStatus = profile?.subscription_status || "free";
    const plan = planOf(subscriptionStatus);

    // Counted for every plan, so a limit shown is always today's real count.
    const today = new Date().toISOString().split("T")[0];
    const { data: usage } = await supabaseAdmin
      .from("daily_usage")
      .select("prompt_count")
      .eq("user_id", user.id)
      .eq("usage_date", today)
      .maybeSingle();
    const promptsUsed = usage?.prompt_count || 0;

    return NextResponse.json(
      {
        canPrompt: canAsk(plan, promptsUsed),
        promptsUsed,
        // Null: no limit. (Infinity used to be sent, which JSON turns into null anyway.)
        promptsLimit: plan.dailyPrompts,
        // Unlimited's fair-use cap: the most it allows, though it is sold with no limit.
        fairUseCap: plan.dailyPrompts === null ? dailyCap(plan) : null,
        plan: plan.id,
        liveLessons: plan.liveLessons,
        subscriptionStatus,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Usage API error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

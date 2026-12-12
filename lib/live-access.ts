/**
 * Who may watch the live lessons: the Unlimited plan, and admins (who also
 * add each day's stream).
 */
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { planOf } from "@/lib/plans";
import { effectivePlan } from "@/lib/schools";

export interface LiveViewer {
  userId: string | null;
  /** Unlimited or admin. */
  canWatch: boolean;
  isAdmin: boolean;
  plan: ReturnType<typeof planOf>;
  /** The morning email on lesson days (on unless turned off). */
  reminders: boolean;
}

export async function liveViewer(): Promise<LiveViewer> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { userId: null, canWatch: false, isAdmin: false, plan: planOf(null), reminders: false };
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("subscription_status, role")
    .eq("id", user.id)
    .maybeSingle();
  const { plan } = await effectivePlan(user.id, profile?.subscription_status);
  const isAdmin = profile?.role === "admin";
  return { userId: user.id, canWatch: plan.liveLessons || isAdmin, isAdmin, plan, reminders: user.user_metadata?.live_reminders !== false };
}

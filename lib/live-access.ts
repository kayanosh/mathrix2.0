/**
 * Who may watch the live lesson: the Unlimited plan, and admins (so the lesson
 * can be checked before it goes out).
 */
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { planOf } from "@/lib/plans";

export interface LiveViewer {
  userId: string | null;
  /** Unlimited or admin. */
  canWatch: boolean;
  isAdmin: boolean;
  plan: ReturnType<typeof planOf>;
}

export async function liveViewer(): Promise<LiveViewer> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { userId: null, canWatch: false, isAdmin: false, plan: planOf(null) };
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("subscription_status, role")
    .eq("id", user.id)
    .maybeSingle();
  const plan = planOf(profile?.subscription_status);
  const isAdmin = profile?.role === "admin";
  return { userId: user.id, canWatch: plan.liveLessons || isAdmin, isAdmin, plan };
}

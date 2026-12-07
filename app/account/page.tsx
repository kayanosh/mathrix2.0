"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { ArrowLeft, CreditCard, LogOut, Crown, Loader2, TrendingUp, Mail } from "lucide-react";
import Link from "next/link";
import { COMPANY } from "@/lib/company";
import PlanCards from "@/components/PlanCards";
import { PLANS, planOf, priceLabel } from "@/lib/plans";

export default function AccountPage() {
  const supabase = createClient();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string>("free");
  // Set when the plan comes from a school's licence.
  const [schoolName, setSchoolName] = useState<string | null>(null);
  const [promptsUsed, setPromptsUsed] = useState(0);
  // Null: no daily limit.
  const [promptsLimit, setPromptsLimit] = useState<number | null>(PLANS.free.dailyPrompts);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const { data: { user: u } } = await supabase.auth.getUser();
      setUser(u);
      if (u) {
        try {
          const res = await fetch("/api/usage", { cache: "no-store" });
          if (res.ok) {
            const data = await res.json();
            setSubscriptionStatus(data.subscriptionStatus);
            setSchoolName(data.school?.name ?? null);
            setPromptsUsed(data.promptsUsed);
            setPromptsLimit(data.promptsLimit ?? null);
          }
        } catch { /* ignore */ }
      }
      setLoading(false);
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleManageSubscription = async () => {
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } catch { /* ignore */ }
  };

  const refreshUsage = async () => {
    try {
      const res = await fetch("/api/usage", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setSubscriptionStatus(data.subscriptionStatus);
        setSchoolName(data.school?.name ?? null);
        setPromptsUsed(data.promptsUsed);
        setPromptsLimit(data.promptsLimit ?? null);
      }
    } catch { /* ignore */ }
  };

  const handleSignOut = async () => {
    // Only this browser. The library's default signs the account out on every
    // device at once, which is why people found themselves signed out at
    // random: signing out on a phone ended the session on their laptop too.
    await supabase.auth.signOut({ scope: "local" });
    window.location.href = "/";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-4 px-4">
        <p className="text-gray-600 text-lg">You need to sign in to view your account.</p>
        <Link
          href="/"
          className="text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
        >
          <ArrowLeft size={16} /> Back to home
        </Link>
      </div>
    );
  }

  const plan = planOf(subscriptionStatus);
  const paying = plan.id !== "free" && !schoolName;

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-gray-100 px-4 sm:px-8 py-4 flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
        >
          <ArrowLeft size={16} /> Back to Mathrix
        </Link>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Mathrix" className="h-6 sm:h-8" />
      </header>

      <main className="max-w-2xl mx-auto px-4 py-10 sm:py-16">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-8">Account</h1>

        {/* User Info */}
        <section className="mb-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-blue-600 flex items-center justify-center text-white text-xl font-bold">
              {(user.user_metadata?.full_name?.[0] || user.email?.[0] || "U").toUpperCase()}
            </div>
            <div>
              {user.user_metadata?.full_name && (
                <p className="text-lg font-semibold text-gray-900">{user.user_metadata.full_name}</p>
              )}
              <p className="text-gray-500 text-sm">{user.email}</p>
            </div>
          </div>
        </section>

        {/* Plan Card */}
        <section className="mb-8 rounded-2xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Your Plan</h2>
            <span
              className={`flex items-center gap-1.5 text-sm font-semibold px-3 py-1 rounded-full ${
                paying || schoolName ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"
              }`}
            >
              {(paying || schoolName) && <Crown size={14} />} {plan.name}
            </span>
          </div>

          {promptsLimit === null ? (
            <p className="text-gray-600 mb-1">
              Unlimited questions (fair use: up to {plan.fairUseCap ?? 50} a day). {promptsUsed} asked today.
            </p>
          ) : (
            <>
              <p className="text-gray-600 mb-1">
                {promptsUsed} / {promptsLimit} questions used today
              </p>
              <div className="w-full h-2 bg-gray-100 rounded-full mt-2 mb-1">
                <div
                  className="h-2 bg-blue-600 rounded-full transition-all"
                  style={{ width: `${Math.min((promptsUsed / Math.max(promptsLimit, 1)) * 100, 100)}%` }}
                />
              </div>
            </>
          )}
          {paying && <p className="text-gray-400 text-sm mt-1">{priceLabel(plan)}/month</p>}
          {schoolName && <p className="text-gray-500 text-sm mt-1">Included with {schoolName}&apos;s school licence.</p>}
          {plan.liveLessons && (
            <Link href="/live" className="inline-block mt-3 text-sm font-semibold text-red-600 hover:text-red-700">
              Live lessons &rarr;
            </Link>
          )}

          {plan.id !== "unlimited" && (
            <div className="mt-6">
              <PlanCards
                currentPlan={plan.id}
                isLoggedIn
                onNeedAccount={() => {}}
                onSwitched={refreshUsage}
                show={plan.id === "free" ? ["plus", "unlimited"] : ["unlimited"]}
              />
              <a
                href={`mailto:${COMPANY.paidPlanEmail}`}
                className="mt-3 flex items-center justify-center gap-1.5 text-sm text-gray-500 hover:text-indigo-600 transition-colors"
              >
                <Mail size={14} />
                {COMPANY.paidPlanEmail}
              </a>
            </div>
          )}
        </section>

        {/* Actions */}
        <section className="space-y-3">
          <Link
            href="/progress"
            className="w-full flex items-center gap-3 px-5 py-4 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors text-left"
          >
            <TrendingUp size={18} className="text-gray-400" />
            <span className="font-medium">View Progress</span>
          </Link>
          {paying && (
            <button
              onClick={handleManageSubscription}
              className="w-full flex items-center gap-3 px-5 py-4 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors text-left"
            >
              <CreditCard size={18} className="text-gray-400" />
              <span className="font-medium">Manage Subscription</span>
            </button>
          )}
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-5 py-4 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors text-left"
          >
            <LogOut size={18} className="text-gray-400" />
            <span className="font-medium">Sign Out</span>
          </button>
        </section>
      </main>
    </div>
  );
}

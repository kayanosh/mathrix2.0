"use client";

import { useState } from "react";
import { Check, Loader2, Radio, Zap } from "lucide-react";
import { PLANS, isUpgrade, priceLabel, type PlanId } from "@/lib/plans";

interface PlanCardsProps {
  /** The plan the person is on now. */
  currentPlan: PlanId;
  isLoggedIn: boolean;
  /** Called when someone not signed in picks a paid plan. */
  onNeedAccount: () => void;
  /** Called when a paying person's plan was changed without a new checkout. */
  onSwitched?: (plan: PlanId) => void;
  /** Which plans to show; all three if left out. */
  show?: PlanId[];
}

const ORDER: PlanId[] = ["free", "plus", "unlimited"];

/**
 * The plans side by side, each with its button. Used by the pricing screen and
 * by the screen shown when the day's questions run out.
 */
export default function PlanCards({ currentPlan, isLoggedIn, onNeedAccount, onSwitched, show = ORDER }: PlanCardsProps) {
  const [busy, setBusy] = useState<PlanId | null>(null);
  const [error, setError] = useState("");
  const current = PLANS[currentPlan];
  const plans = ORDER.filter((id) => show.includes(id)).map((id) => PLANS[id]);

  const choose = async (id: PlanId) => {
    if (!isLoggedIn) {
      onNeedAccount();
      return;
    }
    setBusy(id);
    setError("");
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: id }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.url) {
        window.location.assign(data.url);
        return;
      }
      if (data.switched) {
        onSwitched?.(data.switched as PlanId);
      } else {
        setError(data.error && res.status !== 500 ? data.error : "That didn't work. Please try again.");
      }
    } catch {
      setError("That didn't work. Check your connection and try again.");
    }
    setBusy(null);
  };

  return (
    <div>
      <div className={`grid grid-cols-1 gap-4 ${plans.length === 3 ? "md:grid-cols-3" : plans.length === 2 ? "sm:grid-cols-2" : ""}`}>
        {plans.map((plan) => {
          // Someone not signed in is on no plan yet (1 question a day).
          const isCurrent = isLoggedIn && plan.id === currentPlan;
          const featured = plan.id === "unlimited";
          const label =
            !isLoggedIn ? "Sign up to choose" : isUpgrade(current, plan) ? `Upgrade to ${plan.name}` : `Switch to ${plan.name}`;
          return (
            <div
              key={plan.id}
              data-plan={plan.id}
              className="relative rounded-xl p-5 flex flex-col"
              style={{
                border: isCurrent || featured ? "2px solid #2563eb" : "1.5px solid #e5e7eb",
                background: isCurrent ? "#f0f5ff" : "#ffffff",
              }}
            >
              {featured && !isCurrent && (
                <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-600 text-white tracking-wide">
                  Best value
                </span>
              )}
              <div className="mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-gray-900">{plan.name}</h3>
                  {plan.id === "plus" && <Zap size={16} className="text-blue-600" />}
                  {plan.liveLessons && <Radio size={16} className="text-red-500" />}
                </div>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-3xl font-bold text-gray-900">{priceLabel(plan)}</span>
                  <span className="text-gray-500 text-sm">/month</span>
                </div>
              </div>
              <ul className="space-y-2.5 flex-1">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-gray-700">
                    <Check size={15} className={`flex-shrink-0 mt-0.5 ${plan.id === "free" ? "text-gray-400" : "text-blue-600"}`} />
                    {f}
                  </li>
                ))}
              </ul>
              {isCurrent ? (
                <div className="mt-5 py-2.5 rounded-lg text-sm font-medium text-center text-blue-700 bg-blue-50 border border-blue-200">
                  Your plan
                </div>
              ) : plan.id === "free" && !isLoggedIn ? (
                <button
                  type="button"
                  onClick={onNeedAccount}
                  className="mt-5 w-full py-2.5 rounded-lg text-sm font-semibold text-blue-700 border border-blue-200 bg-blue-50 hover:bg-blue-100 transition-colors"
                >
                  Create a free account
                </button>
              ) : plan.id === "free" ? (
                <p className="mt-5 py-2.5 text-xs text-center text-gray-500">
                  {currentPlan === "free" ? "" : "To go back to Free, cancel from Manage subscription."}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => choose(plan.id)}
                  disabled={busy !== null}
                  className="mt-5 w-full py-2.5 rounded-lg text-sm font-semibold text-white transition-all hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ background: "#2563eb" }}
                >
                  {busy === plan.id && <Loader2 size={16} className="animate-spin" />}
                  {label}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-center text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

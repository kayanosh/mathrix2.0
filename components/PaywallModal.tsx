"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Zap, Mail } from "lucide-react";
import { COMPANY } from "@/lib/company";
import PlanCards from "./PlanCards";
import { PLANS, dailyCap, isUpgrade, type PlanId } from "@/lib/plans";

interface PaywallModalProps {
  onClose: () => void;
  /** The plan whose daily questions have run out. */
  currentPlan: PlanId;
  onSwitched?: (plan: PlanId) => void;
}

/** Shown when the day's questions have run out: the plans that give more. */
export default function PaywallModal({ onClose, currentPlan, onSwitched }: PaywallModalProps) {
  const plan = PLANS[currentPlan];
  const better = (Object.keys(PLANS) as PlanId[]).filter((id) => isUpgrade(plan, PLANS[id]));
  const limit = dailyCap(plan) ?? 0;
  // Unlimited, at its fair-use cap: there is no bigger plan to offer.
  const fairUse = plan.dailyPrompts === null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/40 backdrop-blur-sm px-4 py-6 overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          role="dialog"
          aria-label="Today's questions are used up"
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className={`bg-white rounded-2xl shadow-2xl w-full ${better.length > 1 ? "max-w-2xl" : "max-w-md"}`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-end px-6 pt-6">
            <button
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          <div className="px-6 pb-6">
            <div className="text-center">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
                style={{ background: "linear-gradient(135deg, #2563eb, #3b82f6)" }}
              >
                <Zap size={24} className="text-white" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">
                {fairUse
                  ? "You've reached today's fair-use limit"
                  : `You've used today's ${limit} ${limit === 1 ? "question" : "questions"}`}
              </h2>
              <p className="text-gray-500 text-sm mb-6">
                {fairUse
                  ? `Unlimited covers up to ${limit} questions a day, so it stays fair for everyone. You can ask again tomorrow, and the live lesson is still on today.`
                  : plan.id === "free"
                    ? "They come back tomorrow. Or choose a plan for more, starting today."
                    : "They come back tomorrow. Or go Unlimited and keep going now."}
              </p>
            </div>

            {fairUse ? (
              <a
                href="/live"
                className="block w-full py-3 rounded-xl text-sm font-semibold text-center text-white bg-red-600 hover:bg-red-700"
              >
                Go to the live lesson
              </a>
            ) : (
              <PlanCards currentPlan={currentPlan} isLoggedIn onNeedAccount={() => {}} onSwitched={onSwitched} show={better} />
            )}

            <a
              href={`mailto:${COMPANY.paidPlanEmail}`}
              className="mt-4 flex items-center justify-center gap-1.5 text-xs text-gray-500 hover:text-indigo-600 transition-colors"
            >
              <Mail size={13} />
              {COMPANY.paidPlanEmail}
            </a>
            {!fairUse && (
              <p className="text-[11px] text-gray-400 text-center mt-2">
                Recurring monthly charge. Cancel anytime from your account.
              </p>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

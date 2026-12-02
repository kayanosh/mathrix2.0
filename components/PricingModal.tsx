"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Mail } from "lucide-react";
import { COMPANY } from "@/lib/company";
import PlanCards from "./PlanCards";
import type { PlanId } from "@/lib/plans";

interface PricingModalProps {
  onClose: () => void;
  /** Someone not signed in chose a paid plan: ask them to make an account. */
  onUpgrade: () => void;
  /** A paying person moved to another plan without leaving the page. */
  onSwitched?: (plan: PlanId) => void;
  isLoggedIn: boolean;
  currentPlan: PlanId;
}

export default function PricingModal({ onClose, onUpgrade, onSwitched, isLoggedIn, currentPlan }: PricingModalProps) {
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
          aria-label="Choose your plan"
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-6 pt-6">
            <h2 className="text-xl font-bold text-gray-900">Choose your plan</h2>
            <button
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          <div className="px-6 pb-6 pt-5">
            <PlanCards
              currentPlan={currentPlan}
              isLoggedIn={isLoggedIn}
              onNeedAccount={onUpgrade}
              onSwitched={onSwitched}
            />
            <p className="text-[11px] text-gray-400 text-center mt-4">
              Every plan covers GCSE Foundation and Higher. Paid plans are billed monthly; cancel anytime. Not signed in: 1
              question a day.
            </p>
            <a
              href={`mailto:${COMPANY.paidPlanEmail}`}
              className="mt-2 flex items-center justify-center gap-1.5 text-xs text-gray-500 hover:text-indigo-600 transition-colors"
            >
              <Mail size={13} />
              {COMPANY.paidPlanEmail}
            </a>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

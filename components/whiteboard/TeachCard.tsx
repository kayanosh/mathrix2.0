"use client";

import { motion } from "framer-motion";
import { Play, Volume2 } from "lucide-react";

interface Props {
  /** Opens the spoken whiteboard lesson. */
  onWatch: () => void;
  /** "Watch Mr Mathrix teach this". */
  title: string;
  /** What happens when it is pressed. Left out of the small version. */
  line?: string;
  /** "4 steps". */
  steps?: string | null;
  /** One row, for the end of an answer and for replies that are not a full solution. */
  compact?: boolean;
}

/**
 * The offer to be taught.
 *
 * It was a green bar reading "Watch on Whiteboard", under the working. It did
 * not say who would be on the whiteboard, or that they would speak. This reads
 * as something to play: a play button, the teacher's name, and one line saying
 * what he will do.
 */
export default function TeachCard({ onWatch, title, line, steps, compact = false }: Props) {
  if (compact) {
    return (
      <button
        type="button"
        onClick={onWatch}
        className="inline-flex items-center gap-2.5 rounded-full bg-slate-900 py-2 pl-2 pr-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300 active:scale-[0.98]"
      >
        <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500">
          <Play size={13} className="translate-x-[1px] text-white" fill="currentColor" />
        </span>
        {title}
      </button>
    );
  }

  return (
    <motion.button
      type="button"
      onClick={onWatch}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25, duration: 0.35 }}
      whileTap={{ scale: 0.985 }}
      className="group w-full overflow-hidden rounded-2xl text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300"
      style={{
        background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
        boxShadow: "0 12px 28px -12px rgba(15,23,42,0.6)",
      }}
    >
      <span className="flex items-center gap-4 px-4 py-4 sm:px-6 sm:py-5">
        <span className="relative flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/30 transition-transform group-hover:scale-105">
          {/* Three slow rings on arrival, then still. It is the one thing to press. */}
          <span className="absolute inset-0 rounded-full bg-emerald-400 opacity-50 motion-safe:animate-ping [animation-duration:1.8s] [animation-iteration-count:3]" />
          <Play size={24} className="relative translate-x-[2px] text-white" fill="currentColor" />
        </span>

        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            Your AI maths teacher
          </span>
          <span className="mt-0.5 block text-lg font-semibold leading-snug text-white">{title}</span>
          {line && <span className="mt-1 block text-sm leading-snug text-slate-300">{line}</span>}
          <span className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
            <Volume2 size={13} />
            Turn your sound on{steps ? ` · ${steps}` : ""}
          </span>
        </span>

        <span className="hidden flex-shrink-0 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition-colors group-hover:bg-emerald-50 sm:inline-flex">
          Start the lesson
        </span>
      </span>
    </motion.button>
  );
}

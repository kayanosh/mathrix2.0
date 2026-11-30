"use client";

import { motion } from "framer-motion";
import type { CSSProperties } from "react";
import InlineMath from "@/components/InlineMath";
import type {
  AreaModelBlock,
  BarModelBlock,
  FractionBarBlock,
  FractionWallBlock,
  HundredSquareBlock,
  KeyInfoBlock,
} from "@/types/whiteboard";

function sequence(index: number): CSSProperties {
  return { "--teacher-sequence": index } as CSSProperties;
}

export function FractionBarRenderer({
  block,
  baseDelay,
}: {
  block: FractionBarBlock;
  baseDelay: number;
}) {
  const d = Math.max(1, Math.floor(block.denominator));
  const shaded = Math.min(d, Math.max(0, block.shaded ?? block.numerator));
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: baseDelay }}
      className="space-y-2"
    >
      {block.label && (
        <p className="text-sm font-semibold text-gray-800"><InlineMath text={block.label} /></p>
      )}
      <div className="flex h-10 w-full overflow-hidden rounded-lg border-2 border-indigo-300">
        {Array.from({ length: d }, (_, i) => (
          <div
            key={i}
            data-teacher-target={i < shaded ? "primary" : undefined}
            style={sequence(i)}
            className={`flex-1 border-r border-indigo-200 last:border-r-0 ${
              i < shaded ? "bg-indigo-400" : "bg-white"
            }`}
          />
        ))}
      </div>
      <p className="text-xs text-gray-500">
        {shaded}/{d} shaded
      </p>
    </motion.div>
  );
}

export function FractionGridRenderer({
  block,
  baseDelay,
}: {
  block: import("@/types/whiteboard").FractionGridBlock;
  baseDelay: number;
}) {
  const d = Math.max(1, Math.floor(block.denominator));
  const shaded = Math.min(d, Math.max(0, block.shaded ?? block.numerator));
  const group = Math.max(1, block.groupSize || 1);
  const cols = Math.min(d, Math.max(group, Math.ceil(Math.sqrt(d))));
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: baseDelay }}
      className="space-y-2"
    >
      {block.label && (
        <p className="text-sm font-semibold text-gray-800"><InlineMath text={block.label} /></p>
      )}
      <div
        className="grid gap-0.5 border-2 border-violet-300 rounded-lg overflow-hidden p-0.5 bg-violet-100"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: d }, (_, i) => {
          const groupIndex = Math.floor(i / group);
          const isGroupEdge = (i + 1) % group === 0 || i === d - 1;
          return (
            <div
              key={i}
              data-teacher-target={i < shaded && isGroupEdge ? "primary" : undefined}
              style={sequence(i)}
              className={`aspect-square rounded-sm ${
                i < shaded ? "bg-violet-500" : "bg-white"
              } ${isGroupEdge ? "ring-1 ring-violet-700/40" : ""}`}
              title={`cell ${i + 1}, group ${groupIndex + 1}`}
            />
          );
        })}
      </div>
      {block.simplifiedNumerator != null && block.simplifiedDenominator != null && (
        <p className="text-xs text-violet-800 font-medium">
          Groups of {group}: {block.simplifiedNumerator}/
          {block.simplifiedDenominator}
        </p>
      )}
    </motion.div>
  );
}

export function FractionWallRenderer({
  block,
  baseDelay,
}: {
  block: FractionWallBlock;
  baseDelay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: baseDelay }}
      className="space-y-2"
    >
      {block.caption && (
        <p className="text-sm font-semibold text-gray-800"><InlineMath text={block.caption} /></p>
      )}
      {(block.rows || []).map((row, ri) => {
        const d = Math.max(1, row.denominator);
        return (
          <div key={ri} className="space-y-0.5">
            {row.label && (
              <p className="text-[11px] font-medium text-gray-500"><InlineMath text={row.label} /></p>
            )}
            <div className="flex h-7 w-full overflow-hidden rounded border border-violet-300">
              {Array.from({ length: d }, (_, i) => (
                <div
                  key={i}
                  data-teacher-target={row.highlightIndex === i ? "primary" : undefined}
                  style={sequence(ri * d + i)}
                  className={`flex-1 border-r border-violet-200 last:border-r-0 text-[10px] flex items-center justify-center ${
                    row.highlightIndex === i
                      ? "bg-violet-400 text-white font-bold"
                      : "bg-violet-50 text-violet-700"
                  }`}
                >
                  1/{d}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </motion.div>
  );
}

export function BarModelRenderer({
  block,
  baseDelay,
}: {
  block: BarModelBlock;
  baseDelay: number;
}) {
  const parts = block.parts || [];
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: baseDelay }}
      className="space-y-2"
    >
      {block.caption && (
        <p className="text-sm font-semibold text-gray-800"><InlineMath text={block.caption} /></p>
      )}
      <div className="flex h-12 w-full overflow-hidden rounded-lg border-2 border-emerald-400">
        {parts.map((p, i) => (
          <div
            key={i}
            data-teacher-target={p.shaded !== false ? "primary" : undefined}
            style={{ flex: p.weight ?? 1, ...sequence(i) }}
            className={`flex items-center justify-center border-r border-emerald-300 last:border-r-0 text-xs font-semibold ${
              p.shaded !== false ? "bg-emerald-300/80 text-emerald-950" : "bg-white text-gray-700"
            }`}
          >
            <InlineMath text={p.label} />
            {p.value != null && <> (<InlineMath text={String(p.value)} />)</>}
          </div>
        ))}
      </div>
      {block.totalLabel && (
        <p className="text-xs text-gray-600">
          Total: <InlineMath text={block.totalLabel} />
          {parts.length > 1 && parts.every((p) => (p.weight ?? 1) === 1) && <> · {parts.length} equal parts</>}
        </p>
      )}
    </motion.div>
  );
}

export function HundredSquareRenderer({
  block,
  baseDelay,
}: {
  block: HundredSquareBlock;
  baseDelay: number;
}) {
  const shaded = Math.min(100, Math.max(0, Math.round(block.shaded)));
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: baseDelay }}
      className="space-y-2"
    >
      {block.label && (
        <p className="text-sm font-semibold text-gray-800"><InlineMath text={block.label} /></p>
      )}
      <div
        className="grid gap-px bg-amber-200 border border-amber-300 rounded overflow-hidden"
        style={{ gridTemplateColumns: "repeat(10, minmax(0, 1fr))", width: "100%", maxWidth: 280 }}
      >
        {Array.from({ length: 100 }, (_, i) => (
          <div
            key={i}
            data-teacher-target={i < shaded ? "primary" : undefined}
            style={sequence(Math.floor(i / 10))}
            className={`aspect-square ${i < shaded ? "bg-amber-500" : "bg-white"}`}
          />
        ))}
      </div>
      <p className="text-xs text-gray-500">{shaded}% shaded</p>
    </motion.div>
  );
}

export function AreaModelRenderer({
  block,
  baseDelay,
}: {
  block: AreaModelBlock;
  baseDelay: number;
}) {
  const r = Math.max(1, Math.min(20, Math.floor(block.rows)));
  const c = Math.max(1, Math.min(20, Math.floor(block.cols)));
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: baseDelay }}
      className="space-y-2"
    >
      {block.caption && (
        <p className="text-sm font-semibold text-gray-800"><InlineMath text={block.caption} /></p>
      )}
      {block.labels?.top && (
        <p className="text-xs text-center text-gray-600"><InlineMath text={block.labels.top} /></p>
      )}
      <div className="flex gap-2 items-center">
        {block.labels?.side && (
          <p className="text-xs text-gray-600 writing-mode-vertical"><InlineMath text={block.labels.side} /></p>
        )}
        <div
          className="grid gap-px bg-sky-300 border-2 border-sky-500 rounded overflow-hidden flex-1"
          style={{ gridTemplateColumns: `repeat(${c}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: r * c }, (_, i) => (
            <div
              key={i}
              data-teacher-target={i % c === c - 1 ? "primary" : undefined}
              style={sequence(Math.floor(i / c))}
              className="aspect-square bg-sky-100"
            />
          ))}
        </div>
      </div>
      {block.labels?.product && (
        <p className="text-sm font-medium text-sky-800"><InlineMath text={block.labels.product} /></p>
      )}
    </motion.div>
  );
}

export function KeyInfoRenderer({
  block,
  baseDelay,
}: {
  block: KeyInfoBlock;
  baseDelay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: baseDelay }}
      className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/60 p-3"
    >
      {block.caption && (
        <p className="text-[11px] font-bold uppercase tracking-wide text-rose-600">
          <InlineMath text={block.caption} />
        </p>
      )}
      <p className="text-sm text-gray-800 leading-relaxed"><InlineMath text={block.stem} /></p>
      <ul className="flex flex-wrap gap-2">
        {(block.highlights || []).map((h, i) => (
          <li
            key={i}
            data-teacher-target="primary"
            style={sequence(i)}
            className="rounded-lg bg-rose-200/80 px-2 py-1 text-xs font-semibold text-rose-900"
          >
            <InlineMath text={h.text} />
          </li>
        ))}
      </ul>
    </motion.div>
  );
}

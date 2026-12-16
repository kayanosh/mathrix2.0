"use client";

import MathRenderer from "./MathRenderer";
import { splitInlineMath } from "@/lib/inline-math";

/** Punctuation straight after a piece of maths: kept on its line, so a "." never starts the next one. */
const TRAILING = /^[.,;:!?)\]]+/;

/**
 * Renders a string that may contain inline LaTeX delimited by `$...$`.
 * Text outside delimiters is rendered as plain text;
 * text inside is rendered via KaTeX (inline mode).
 *
 * If the string contains no `$`, it's returned as-is (zero overhead).
 */
export default function InlineMath({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  if (!text) return null;

  const parts = splitInlineMath(text);
  return (
    <span className={className}>
      {parts.map((part, i) => {
        if (part.isMath) {
          const after = parts[i + 1];
          const stuck = after && !after.isMath ? after.content.match(TRAILING)?.[0] : undefined;
          return stuck ? (
            <span key={i} className="whitespace-nowrap">
              <MathRenderer latex={part.content} />
              {stuck}
            </span>
          ) : (
            <MathRenderer key={i} latex={part.content} />
          );
        }
        const before = parts[i - 1];
        const content = before?.isMath ? part.content.replace(TRAILING, "") : part.content;
        return content ? <span key={i}>{content}</span> : null;
      })}
    </span>
  );
}

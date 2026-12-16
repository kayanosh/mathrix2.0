"use client";

import type { CSSProperties } from "react";
import BlockRenderer from "@/components/whiteboard/BlockRenderer";
import CircleTheoremDiagram from "@/components/CircleTheoremDiagram";
import { QuestionModeContext } from "@/components/whiteboard/blocks/question-mode";
import { fitDiagramToQuestion, type QuestionDiagram as Diagram } from "@/lib/question-diagram";

/** The site's ordinary type: a question's picture is printed, not handwritten. */
const PLAIN_TYPE = 'var(--font-brand), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

/**
 * The picture that goes with a question: drawn by the site from the numbers
 * the question was written with (lib/question-diagram.ts), so a graph's line
 * and a shape's labels are exactly what the question says. A shape is drawn
 * to look right, not to scale, and says so, as an exam paper does.
 */
export default function QuestionDiagram({
  diagram: given,
  question,
  className = "",
}: {
  diagram: Diagram | undefined;
  /** The question's words, to put the picture right by them (lib/question-diagram.ts fitDiagramToQuestion), for a saved sheet too. */
  question?: string;
  className?: string;
}) {
  if (!given) return null;
  const diagram = question ? fitDiagramToQuestion(question, given) : given;
  return (
    <figure
      className={`my-3 w-full max-w-md rounded-xl border border-gray-200 bg-white p-3 ${className}`}
      style={{ "--font-hand": PLAIN_TYPE } as CSSProperties}
    >
      {diagram.type === "circle_theorem" ? (
        <CircleTheoremDiagram diagram={diagram} />
      ) : (
        <QuestionModeContext.Provider value={true}>
          <BlockRenderer block={diagram} index={0} baseDelay={0} />
        </QuestionModeContext.Provider>
      )}
      {(diagram.type === "labeled_shape" || diagram.type === "circle_theorem") && (
        <figcaption className="mt-1 text-right text-[11px] italic text-gray-400">Not drawn accurately</figcaption>
      )}
    </figure>
  );
}

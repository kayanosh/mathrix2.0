/**
 * How many lines of written working to show while a pupil steps through a
 * worked example.
 *
 * The steps were revealed one press at a time under a promise that "the final
 * answer appears after the method steps", while the working above them was
 * already complete, answer and tick included. The working now grows with the
 * steps.
 *
 * The lines and the steps are not always the same in number, so the lines are
 * shared out across the steps. The last line, which holds the answer, is kept
 * back until the last step.
 */
export function linesToShow(totalLines: number, stepsShown: number, totalSteps: number, showAll = false): number {
  if (totalLines <= 0) return 0;
  if (showAll || totalSteps <= 0 || stepsShown >= totalSteps) return totalLines;
  const share = Math.ceil((totalLines * Math.max(1, stepsShown)) / totalSteps);
  return Math.max(1, Math.min(share, totalLines - 1));
}

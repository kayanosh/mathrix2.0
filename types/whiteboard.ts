/**
 * Whiteboard Visual Primitives — Type System
 *
 * Claude outputs semantic math data (these types).
 * The client renders them deterministically — Claude never specifies layout coordinates.
 */

// ── Shared primitives ─────────────────────────────────────────────────────────

export interface CurlyArrow {
  /** Unique ID for this arrow (used by renderer to create SVG element IDs) */
  id: string;
  /** What this arrow shows — rendered as a label along the curve */
  label: string;
  /** LaTeX of the term at the start of the arrow (e.g. "+4") */
  fromTerm: string;
  /** LaTeX of the term at the end of the arrow (e.g. "−4") */
  toTerm: string;
  /** Visual style */
  style: "curly" | "straight" | "loop-over";
  /** Plain-English rule (e.g. "adding becomes subtracting") */
  signRule?: string;
  /** Colour override — defaults to the step palette colour */
  color?: string;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface LabeledPoint {
  point: Point2D;
  label: string;
  /** KaTeX string if the label is mathematical */
  latex?: string;
}

// ── Block: Equation Steps (algebra) ───────────────────────────────────────────

export interface EquationStep {
  stepNumber: number;
  /** Short description shown on the arrow connector (≤60 chars) */
  operationLabel: string;
  /** One sentence: WHY we do this (for a 15-year-old) */
  explanation: string;
  /** LaTeX of expression BEFORE this step (populated on step 1) */
  latexBefore: string;
  /** LaTeX of expression AFTER this step */
  latexAfter: string;
  /** How this step relates to the next visually */
  arrowDirection: "down" | "both_sides" | "simplify";
  /** Curly arrows showing terms moving across the = sign */
  arrows?: CurlyArrow[];
  /** LaTeX for the | notation on both sides, e.g. "-4" or "\\div 2" */
  balanceNotation?: string;

  // ── Pedagogical scaffolding (new) ──────────────────────────────────────────

  /** The formal mathematical rule or theorem applied in this step.
   *  Shown as a badge beside the operation label.
   *  Examples: "Inverse operations", "Distributive law", "Pythagoras' theorem",
   *  "Quadratic formula", "Chain rule", "SOHCAHTOA" */
  rule?: string;

  /** One sentence explaining WHY this rule works here — builds intuition.
   *  Distinct from `explanation` which describes WHAT to do.
   *  Shown as a collapsible "Why?" callout.
   *  Example: "Subtracting undoes the addition, isolating 2x on the left." */
  why?: string;

  /** A quick self-check the student can verify manually.
   *  Usually only on the final step.
   *  Shown as a green verification callout.
   *  Example: "Check: 2(3) + 4 = 6 + 4 = 10 ✓" */
  selfCheck?: string;

  /** Teacher pen marks — hand-drawn circle/underline/box around one key term.
   *  The target term must be tagged in latexAfter with \htmlId{targetId}{...}. */
  marks?: TeacherMark[];
}

/** A hand-drawn emphasis mark the teacher draws on a term while explaining. */
export interface TeacherMark {
  /** DOM id of the term to mark — tag it via \htmlId{targetId}{...} in latexAfter */
  targetId: string;
  /** circle = spot this value · underline = condition/rule · box = formula in use */
  style: "circle" | "underline" | "box";
  /** Marker colour (defaults to red #dc2626) */
  color?: string;
  /** Optional short Caveat label written beside the mark (≤30 chars) */
  label?: string;
}

export interface EquationStepBlock {
  type: "equation_steps";
  steps: EquationStep[];
}

// ── Block: Coordinate Graph ───────────────────────────────────────────────────

export interface PlotLine {
  /** LaTeX of the equation, e.g. "y = 2x + 1" */
  equation: string;
  /** JavaScript expression for y as a function of x, e.g. "2*x + 1" */
  fn: string;
  color?: string;
  style?: "solid" | "dashed" | "dotted";
  label?: string;
}

export interface CoordinateGraphBlock {
  type: "coordinate_graph";
  xRange: [number, number];
  yRange: [number, number];
  plots: PlotLine[];
  points?: LabeledPoint[];
  /** Show grid lines */
  grid?: boolean;
  /** Axis labels */
  xLabel?: string;
  yLabel?: string;
  /** Lines or segments to draw (e.g. tangent lines, asymptotes) */
  segments?: { from: Point2D; to: Point2D; color?: string; style?: "solid" | "dashed"; label?: string }[];
}

// ── Block: Labeled Shape (geometry) ───────────────────────────────────────────

export interface AngleArc {
  /** Which vertex the angle is at */
  vertex: string;
  /** Degrees (number) */
  degrees: number;
  /** Label to show (e.g. "90°", "θ", "x") */
  label: string;
  /** Whether to show the right-angle square marker */
  isRightAngle?: boolean;
}

export interface SideLabel {
  /** Vertex labels for the endpoints, e.g. "A" and "B" */
  from: string;
  to: string;
  /** Display label (e.g. "5 cm", "x", "hyp") */
  label: string;
  /** Whether to show parallel tick marks */
  parallelMarks?: number;
}

/** Geometry of an L-shaped rectilinear polygon (all angles 90°). */
export interface RectilinearShape {
  /** Full width of the bounding rectangle (units) */
  width: number;
  /** Full height of the bounding rectangle (units) */
  height: number;
  /** Inner horizontal step length (units) */
  notchWidth: number;
  /** Inner vertical step length (units) */
  notchHeight: number;
  /** Unit label, e.g. "cm" */
  unit?: string;
  /** Mark the two unlabelled sides with "?" (perimeter lessons) */
  showMissing?: boolean;
}

/** Where an angle sits at a crossing: which side of the parallel line, and which side of the crossing line. */
export type CrossingCorner = "above-left" | "above-right" | "below-left" | "below-right";

export interface ParallelLines {
  /** Names of the two parallel lines, top then bottom, e.g. ["AB", "CD"]. */
  lines?: [string, string];
  /** The angles marked where the crossing line meets each parallel line. `size` is how big it is drawn, when its label is algebra ("3x°" with x = 35 is 105). */
  angles: { at: "top" | "bottom"; corner: CrossingCorner; label: string; size?: number }[];
  /** Only one line, crossed by another: "two straight lines cross", "angles on a straight line". No parallel arrows. */
  crossing?: boolean;
}

export interface LabeledShapeBlock {
  type: "labeled_shape";
  shape:
    | "triangle"
    | "circle"
    | "rectangle"
    | "square"
    | "parallelogram"
    | "trapezium"
    | "polygon"
    | "rectilinear"
    | "cuboid"
    | "net"
    | "straight_line"
    | "around_point"
    | "parallel_lines";
  /** For parallel_lines: two parallel lines with a third line crossing them. */
  parallel?: ParallelLines;
  /** For rectilinear L-shapes: bounding box + notch dimensions */
  rectilinear?: RectilinearShape;
  /** For cuboids: [length, width, height] shown as edge labels */
  dimensions?: [number, number, number];
  /** For cuboids: which of the three edge labels to show; a size the question never gives is drawn but not written. */
  dimensionsShown?: [boolean, boolean, boolean];
  /** Vertex labels and optional explicit coordinates (usually omitted — renderer computes layout) */
  vertices?: { label: string; position?: Point2D }[];
  sides?: SideLabel[];
  angles?: AngleArc[];
  /** Points part-way along a side: P a third of the way from O to A is { label: "P", from: "O", to: "A", t: 1/3 }. */
  pointsOnSides?: { label: string; from: string; to: string; t: number }[];
  /** Straight lines drawn between two labelled points, such as PQ across a triangle. */
  joins?: { from: string; to: string }[];
  /** For circles */
  circle?: {
    center?: string;
    radius?: string;
    showRadius?: boolean;
    /** The label on the diameter line, e.g. "10 cm". */
    diameter?: string;
    showDiameter?: boolean;
    chords?: { from: string; to: string; label?: string }[];
    tangentPoints?: string[];
    sectors?: { from: string; to: string; shaded?: boolean }[];
  };
  /** Lines of symmetry to draw as dashed lines through the shape (0–4). */
  symmetryLines?: number;
  /** Construction marks (arcs, bisectors) */
  constructions?: { type: "angle_bisector" | "perpendicular_bisector" | "arc"; description: string }[];
  /** Annotations — curly arrows showing relationships */
  arrows?: CurlyArrow[];
  /** Optional caption shown below the shape */
  caption?: string;
}

// ── Block: Probability Tree ───────────────────────────────────────────────────

export interface TreeBranch {
  /** Event name (e.g. "Heads", "Red") */
  event: string;
  /** Probability as a LaTeX string (e.g. "\\frac{1}{2}") */
  probability: string;
  /** Decimal value for validation (must sum to 1 across siblings) */
  probabilityValue: number;
  /** Sub-branches (next level) */
  children?: TreeBranch[];
}

export interface ProbabilityTreeBlock {
  type: "probability_tree";
  /** Root event description (e.g. "First coin", "Bag A") */
  rootLabel: string;
  branches: TreeBranch[];
  /** Outcomes to highlight — indices path (e.g. [0, 1] for first branch → second child) */
  highlightPaths?: number[][];
  /** Whether to show P(outcome) calculations at leaf nodes */
  showOutcomeProbabilities?: boolean;
  /**
   * A frequency tree: each branch's "probability" is the count at the end of it
   * ("12", or "" for a box the pupil fills in), drawn in a box at the node with
   * the event's name along the branch, and rootCount is the total in the first box.
   */
  frequencies?: boolean;
  rootCount?: string;
}

// ── Block: Venn Diagram ───────────────────────────────────────────────────────

export interface VennSet {
  label: string;
  elements?: string[];
}

export interface VennRegion {
  /** Which region: "A_only", "B_only", "A_and_B", "neither", "A_or_B", etc. */
  region: string;
  /** Value or elements to display */
  value: string;
  /** Whether this region is shaded/highlighted */
  highlighted?: boolean;
}

export interface VennDiagramBlock {
  type: "venn_diagram";
  sets: VennSet[];
  regions: VennRegion[];
  /** Universal set label (default: "ξ") */
  universalLabel?: string;
  /** Total in universal set */
  universalTotal?: number;
}

// ── Block: Number Line ────────────────────────────────────────────────────────

export interface NumberLineMarker {
  value: number;
  label?: string;
  /** Open circle (strict inequality) or filled (inclusive) */
  style: "open" | "filled";
}

export interface NumberLineShading {
  from: number;
  to: number;
  /** Shade extends to infinity in that direction */
  fromInfinity?: boolean;
  toInfinity?: boolean;
  color?: string;
}

export interface NumberLineBlock {
  type: "number_line";
  range: [number, number];
  tickInterval: number;
  markers: NumberLineMarker[];
  shading?: NumberLineShading[];
  /** Inequality expression to label (e.g. "x > 3") */
  inequalityLabel?: string;
}

// ── KS2 teaching visuals ──────────────────────────────────────────────────────

export interface FractionBarBlock {
  type: "fraction_bar";
  numerator: number;
  denominator: number;
  label?: string;
  /** How many equal parts are shaded (defaults to numerator) */
  shaded?: number;
}

/** Grid view for simplifying: group cells by HCF to show equivalent fraction. */
export interface FractionGridBlock {
  type: "fraction_grid";
  numerator: number;
  denominator: number;
  shaded?: number;
  /** Size of each group when simplifying (usually the HCF) */
  groupSize?: number;
  simplifiedNumerator?: number;
  simplifiedDenominator?: number;
  label?: string;
}

export interface FractionWallRow {
  denominator: number;
  /** Optional highlight of one cell index (0-based) */
  highlightIndex?: number;
  label?: string;
}

export interface FractionWallBlock {
  type: "fraction_wall";
  rows: FractionWallRow[];
  caption?: string;
}

export interface BarModelPart {
  label: string;
  value?: number;
  /** Relative width weight (default 1) */
  weight?: number;
  shaded?: boolean;
}

export interface BarModelBlock {
  type: "bar_model";
  parts: BarModelPart[];
  totalLabel?: string;
  caption?: string;
}

export interface HundredSquareBlock {
  type: "hundred_square";
  /** Number of cells shaded (0–100) */
  shaded: number;
  label?: string;
}

export interface AreaModelBlock {
  type: "area_model";
  rows: number;
  cols: number;
  /** Optional partition breaks along each axis */
  rowSplits?: number[];
  colSplits?: number[];
  labels?: { top?: string; side?: string; product?: string };
  caption?: string;
}

/**
 * A cuboid partitioned into unit cubes. Unlike a generic labelled outline,
 * this carries the three integer dimensions needed to render every visible
 * unit boundary and explain volume as equal layers.
 */
export interface CuboidArrayBlock {
  type: "cuboid_array";
  length: number;
  width: number;
  height: number;
  /** Singular unit used on the dimension labels, e.g. "cm" or "unit". */
  unit?: string;
  caption?: string;
}

export interface KeyInfoHighlight {
  text: string;
  kind?: "number" | "operation" | "unit" | "other";
}

export interface KeyInfoBlock {
  type: "key_info";
  stem: string;
  highlights: KeyInfoHighlight[];
  caption?: string;
}

// ── Block: Force Diagram (KS2 science) ──────────────────────────────────────

export interface ForceDiagramForce {
  /** Scientific name shown beside the arrow. */
  label: string;
  /** Direction in which the force acts on the object. */
  direction: "up" | "down" | "left" | "right";
  /** Optional child-friendly clarification, e.g. "towards Earth's centre". */
  detail?: string;
}

export interface ForceDiagramBlock {
  type: "force_diagram";
  /** The object the arrows act on, e.g. "apple" or "falling ball". */
  objectLabel: string;
  /** A representative emoji; the renderer falls back to a neutral object. */
  objectEmoji?: string;
  forces: ForceDiagramForce[];
  caption?: string;
  /** Optional destination/reference label below the object. */
  groundLabel?: string;
}

// ── Block: Table ──────────────────────────────────────────────────────────────

export interface TableBlock {
  type: "table";
  headers: string[];
  rows: string[][];
  /** Column that should be rendered as KaTeX */
  mathColumns?: number[];
  /** Caption / title */
  caption?: string;
  /** Cells to highlight: [row, col] pairs */
  highlightCells?: [number, number][];
}

// ── Block: Chart (bar, histogram, box plot, cumulative frequency, pie) ────────

export interface BarData {
  label: string;
  value: number;
  color?: string;
}

export interface BoxPlotData {
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  outliers?: number[];
}

export interface CumulativeFrequencyPoint {
  upperBound: number;
  cumulativeFrequency: number;
}

export interface PieSlice {
  label: string;
  value: number;
  angle?: number;
  color?: string;
}

export interface ChartBlock {
  type: "chart";
  chartType: "bar" | "histogram" | "box_plot" | "cumulative_frequency" | "pie" | "line";
  title?: string;
  xLabel?: string;
  yLabel?: string;
  /** For a line graph: what goes along the bottom, and the values joined by the line. See lib/line-chart.ts. */
  labels?: string[];
  series?: Array<{ name?: string; data: Array<number | string> }>;
  xAxisLabel?: string;
  yAxisLabel?: string;
  yAxisScale?: { min?: number | string; max?: number | string; step?: number | string; interval?: number | string };
  /** For a line graph: the point or points being read. */
  highlightPoints?: Array<{ label?: string; value?: number | string }>;
  caption?: string;
  /** For bar chart / histogram */
  bars?: BarData[];
  /** For histogram: class intervals */
  classIntervals?: { from: number; to: number; frequency: number }[];
  /** For box plot */
  boxPlot?: BoxPlotData;
  /** For cumulative frequency */
  cumulativePoints?: CumulativeFrequencyPoint[];
  /** For pie chart */
  slices?: PieSlice[];
  /**
   * For a question's pie chart: what is printed in each slice besides its name.
   * "count" prints each slice's value (the question asks for an angle, so the
   * pupil needs the numbers); "angle" prints each slice's angle (the question
   * asks how many, so the pupil reads the angles). Set from the question by
   * fitDiagramToQuestion; without it, angles are printed only when the values are angles.
   */
  sliceValues?: "count" | "angle" | "none";
  /** Axis ranges if not auto-computed */
  xRange?: [number, number];
  yRange?: [number, number];
}

// ── Block: Column Method (long division, column addition/multiplication) ──────

export interface ColumnMethodMove {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  label?: string;
  kind?: "carry" | "borrow";
}

export interface ColumnMethodCellNote {
  row: number;
  col: number;
  strike?: boolean;
  rewrite?: string;
}

export interface ColumnMethodBlock {
  type: "column_method";
  method: "long_division" | "column_addition" | "column_subtraction" | "column_multiplication";
  /** The digits/rows as strings — one string per row of the working */
  rows: string[];
  /** Carry digits: { row, col, digit } */
  carries?: { row: number; col: number; digit: string }[];
  /** Animated arrows showing carries or borrows between cells */
  moves?: ColumnMethodMove[];
  /** Subtraction: crossed-out digit + rewritten value after borrowing */
  cellNotes?: ColumnMethodCellNote[];
  /** Horizontal separator lines after certain rows (0-indexed) */
  separatorAfterRows?: number[];
  /** Cells to visually emphasise (amber ring) — the key digits to look at */
  highlightCells?: { row: number; col: number }[];
  /** Optional place-value headers above the digit grid, e.g. ["H","T","O"] */
  placeValueHeaders?: string[];
  /**
   * Optional short label to the right of each working row
   * (e.g. "23 × 7", "23 × 40", "add both lines").
   */
  rowLabels?: string[];
  /** The original question (e.g. "384 ÷ 12") */
  question: string;
  /** Final answer */
  answer: string;
}

// ── Lesson contract ───────────────────────────────────────────────────────────

/**
 * The ordered sections a full topic-teaching lesson must cover.
 * Used by the "Teach me a topic" flow to enforce a consistent lesson structure.
 */
export type LessonSection =
  | "objective"
  | "prerequisites"
  | "vocabulary"
  | "rule"
  | "example"
  | "guided"
  | "practice"
  | "check"
  | "mistakes"
  | "recap";

// ── Block: Text Explanation (fallback) ────────────────────────────────────────

export interface TextBlock {
  type: "text";
  content: string;
  /** Optional LaTeX expressions inline */
  latex?: string;
  /**
   * When this text block introduces a lesson-contract section, the section it
   * belongs to. Set by the "Teach me a topic" flow so the renderer can show a
   * section heading and the validator can confirm every section is present.
   */
  section?: LessonSection;
  /** Optional short heading shown above the content (e.g. "Worked example 1 — easy"). */
  heading?: string;
}

// ── Block: Protractor (measuring angles) ──────────────────────────────────────

export interface ProtractorBlock {
  type: "protractor";
  /** The angle to measure, in degrees (1–180). */
  angle: number;
  /** Vertex label, e.g. "B" — shown large at the protractor centre. */
  vertex?: string;
  /** Labels for the two arms: [baseline arm, rotating arm], e.g. ["C", "A"] for angle ABC. */
  armLabels?: [string, string];
  /**
   * Hide the arc and the degree reading so pupils can ESTIMATE first
   * (classify against a right angle) before the measurement is revealed.
   */
  revealReading?: boolean;
  caption?: string;
}

// ── Block: Angle family strip (classifying angles) ────────────────────────────

export interface AngleScaleBlock {
  type: "angle_scale";
  /** Zone to emphasise when teaching one family at a time. */
  highlight?: "acute" | "right" | "obtuse" | "straight";
  caption?: string;
}

// ── Discriminated Union ───────────────────────────────────────────────────────

export type VisualBlock =
  | EquationStepBlock
  | CoordinateGraphBlock
  | LabeledShapeBlock
  | ProbabilityTreeBlock
  | VennDiagramBlock
  | NumberLineBlock
  | FractionBarBlock
  | FractionGridBlock
  | FractionWallBlock
  | BarModelBlock
  | HundredSquareBlock
  | AreaModelBlock
  | CuboidArrayBlock
  | KeyInfoBlock
  | ForceDiagramBlock
  | TableBlock
  | ChartBlock
  | ColumnMethodBlock
  | ProtractorBlock
  | AngleScaleBlock
  | TextBlock;

// ── Top-level Response ────────────────────────────────────────────────────────

export interface VerificationStatus {
  /** Pre-solve CAS verification (nerdamer solved before LLM) */
  preCasVerified: boolean;
  /** Post-solve CAS verification (nerdamer checked LLM answer) */
  postCasVerified: boolean;
  /** Critic model independently verified the solution */
  criticVerified: boolean;
  /** Deterministic tool checks passed */
  toolChecksPassed: boolean;
  /** Overall confidence */
  confidence: "high" | "medium" | "low";
  /** Any warnings from the verification pipeline */
  warnings: string[];

  // ── New verification fields ──────────────────────────────────────────────

  /** SymPy independently verified the answer */
  sympyVerified?: boolean;
  /** Solver (Claude) and critic (GPT-4o) are different models — decorrelated errors */
  crossModelVerified?: boolean;
  /** Number of independent sources (0–4) that agree on the answer */
  agreementCount?: number;
  /**
   * For a question asked from the A-level bank: whether the answer agrees with
   * that question's hand-checked answer (lib/alevel/answer-key.ts). Unset when
   * there is none to compare with.
   */
  answerKeyVerified?: boolean;
}

export interface WhiteboardResponse {
  /**
   * Set when generation could not produce a teachable lesson and this payload is
   * an apology, not a lesson.
   *
   * Without it the failure notice travelled through the UI as an ordinary
   * lesson, so everything downstream congratulated the pupil for it: the closing
   * line was rendered in the green tick "Answer" card, a "Method learned! +10 XP
   * +5 coins, streak up" toast fired, the progress bar read 100%, and two "Watch
   * on Whiteboard" buttons offered to play a lesson that did not exist.
   */
  generationFailed?: boolean;
  /** Friendly opening sentence */
  intro: string;
  /** Visual blocks rendered in order on the whiteboard */
  blocks: VisualBlock[];
  /** KS2 teacher-script steps. When present, the tutor narrates these in order. */
  teachingSteps?: Array<{
    title: string;
    explanation: string;
    why?: string;
    /** Optional pupil-facing check spoken after the explanation. */
    check?: string;
    narration: string;
    /** Exact visual ownership when a lesson contains several diagrams. */
    blockIndex?: number;
    /** Progressive reveal position for column/equation renderers. */
    revealStep?: number;
    /** Deterministic digit targets emitted by KS2 method builders. */
    cellKeys?: string[];
    carryKeys?: string[];
    noteKeys?: string[];
    /**
     * Anchors the teacher cursor visits this step, in teaching order, matched
     * against a rendered element's `data-teacher-id` (DEF-004). Authoritative
     * when present; unset keeps the inferred behaviour.
     */
    focusTargetIds?: string[];
  }>;
  /** Final answer clearly stated */
  conclusion: string;
  /** Common mistake to avoid */
  hint?: string;
  /** Detected subject */
  subject?: string;
  /** Detected topic */
  topic?: string;
  /** Whether the final answer was verified by a CAS (Computer Algebra System) */
  casVerified?: boolean;
  /** Detailed verification metadata from the two-pass pipeline */
  verification?: VerificationStatus;
  /** Original uploaded image (base64 data URI) — shown inline with the explanation */
  questionImageUrl?: string;

  // ── Pedagogical scaffolding fields (new) ──────────────────────────────────

  /** Which computation engine independently verified the answer */
  groundTruthSource?: "sympy" | "nerdamer" | "both" | "none";
  /** SymPy's raw computed answer string (for display in verification badge) */
  sympyAnswer?: string;
  /** One memorable takeaway sentence the student should remember */
  keyTakeaway?: string;
  /** Exam-board specific tip (AQA/Edexcel/OCR) */
  examTip?: string;
}

// ── Question Classification ───────────────────────────────────────────────────

export type QuestionCategory =
  | "algebra"
  | "number"
  | "geometry"
  | "trigonometry"
  | "statistics"
  | "probability"
  | "graphs"
  | "calculus";

// ── Re-exports from legacy types for backward compat ──────────────────────────

export type { ExamLevel, ExamBoard, Subject, Topic } from "./index";

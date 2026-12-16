/**
 * GCSE Maths topics by the grade they are usually first met at, for the
 * "Topics by grade" page (/grades).
 *
 * A grade is where a topic typically sits on the 9–1 scale: a pupil aiming
 * for a 5 should be secure on grades 1 to 5. Grades 8 and 9 are one group,
 * as the hardest topics stretch across both. Tier says which paper it is on:
 * grades 1–3 are Foundation only, 4–5 are on both, 6 and above are Higher.
 *
 * The list is ours, written from the GCSE subject content; the grade of a
 * topic is a guide, not a rule, and boards differ a little.
 */

export type Grade = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type Strand = "Number" | "Algebra" | "Ratio" | "Geometry" | "Probability" | "Statistics";
export type GradeTier = "foundation" | "both" | "higher";

export interface GradeTopic {
  id: string;
  name: string;
  grade: Grade;
  strand: Strand;
  /** What the questions cover, given to the question writer. */
  covers: string;
  /** Only on these boards (International GCSE topics). Missing: on every board. */
  boards?: string[];
  /**
   * How to write this topic's questions, where the general rules are not
   * enough: a proof cannot be typed into an answer box, so a proof topic asks
   * for the line the proof rests on.
   */
  guide?: string;
  /** Bump to have this one topic's saved sheet written again (after its covers or guide change). */
  rev?: number;
}

type TopicExtra = { boards?: string[]; guide?: string; rev?: number };

/** "Grade 8–9" for the last group. */
export function gradeLabel(grade: Grade): string {
  return grade === 8 ? "Grade 8–9" : `Grade ${grade}`;
}

export function gradeTier(grade: Grade): GradeTier {
  return grade <= 3 ? "foundation" : grade <= 5 ? "both" : "higher";
}

export const GRADES: Grade[] = [1, 2, 3, 4, 5, 6, 7, 8];

const IGCSE = ["Edexcel IGCSE", "Cambridge IGCSE"];

const t = (grade: Grade, strand: Strand, name: string, covers: string, extra: TopicExtra = {}): GradeTopic => ({
  id: name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, ""),
  name,
  grade,
  strand,
  covers,
  ...(extra.boards ? { boards: extra.boards } : {}),
  ...(extra.guide ? { guide: extra.guide } : {}),
  ...(extra.rev ? { rev: extra.rev } : {}),
});

export const GRADE_TOPICS: GradeTopic[] = [
  // ── Grade 1
  t(1, "Number", "Place value", "reading, writing and ordering whole numbers and decimals; the value of a digit"),
  t(1, "Number", "Adding and subtracting", "written methods for adding and subtracting whole numbers and decimals, and word problems"),
  t(1, "Number", "Multiplying and dividing", "written multiplication and short and long division of whole numbers, and word problems"),
  t(1, "Number", "Negative numbers", "ordering negative numbers and adding, subtracting, multiplying and dividing with them, including temperature"),
  t(1, "Number", "Rounding", "rounding to the nearest 10, 100, 1000, to decimal places and to significant figures"),
  t(1, "Number", "Squares, cubes and roots", "square numbers, cube numbers, square roots and cube roots"),
  t(1, "Number", "Order of operations", "BIDMAS with whole numbers, brackets and powers"),
  t(1, "Number", "Factors, multiples and primes", "listing factors and multiples and spotting prime numbers"),
  t(1, "Number", "Time", "reading and converting times, the 24-hour clock and timetables"),
  t(1, "Number", "Metric units", "converting between mm, cm, m, km, g, kg, ml and l"),
  t(1, "Number", "Simple fractions", "fractions of shapes, equivalent fractions, simplifying and ordering fractions"),
  t(1, "Geometry", "Coordinates", "plotting and reading coordinates in all four quadrants"),
  t(1, "Statistics", "Tables and pictograms", "reading and completing tables, tally charts and pictograms", {
    guide:
      'A table never shows the value the question asks for: put "?" in that cell. Say that each person chose exactly one thing when the counts are added. Check that every total in the table and the question agrees before you write it. A pictogram\'s key names the symbol that is drawn ("one ★ stands for 4 cans").',
  }),

  // ── Grade 2
  t(2, "Number", "Fractions of an amount", "finding a fraction of an amount, including in context"),
  t(2, "Number", "Fractions, decimals and percentages", "converting between fractions, decimals and percentages and ordering them"),
  t(2, "Number", "Using a calculator", "using a calculator with brackets, powers and roots, and interpreting the display"),
  t(2, "Algebra", "Simplifying expressions", "collecting like terms and simplifying products like 3a × 4b"),
  t(2, "Algebra", "Writing expressions", "writing an expression or formula from words"),
  t(2, "Algebra", "Function machines", "using one- and two-step function machines, forwards and backwards"),
  t(2, "Algebra", "One-step equations", "solving equations like x + 7 = 12, 3x = 18 and x ÷ 4 = 5"),
  t(2, "Geometry", "Angle facts", "angles on a straight line, around a point, in a triangle and vertically opposite"),
  t(2, "Geometry", "Area and perimeter", "area and perimeter of rectangles, triangles and parallelograms"),
  t(2, "Probability", "Probability basics", "the probability scale, probabilities of single events, and probabilities that add to 1"),
  t(2, "Statistics", "Averages and range", "mean, median, mode and range of a list of numbers"),
  t(2, "Statistics", "Bar charts and pie charts", "reading and drawing bar charts and working out pie chart angles"),
  t(2, "Statistics", "Stem and leaf diagrams", "reading stem and leaf diagrams and finding averages from them", {
    guide:
      'Draw every stem and leaf diagram as a table picture: headers ["Stem", "Leaf"], one row per stem, with its leaves in order and separated by spaces (["1", "2 5 7"]). Give the key in the question, for example "Key: 1 | 2 means 12". Never type the diagram into the question\'s words: a question that says "the diagram" with no picture is thrown away.',
  }),

  // ── Grade 3
  t(3, "Number", "Adding and subtracting fractions", "adding and subtracting fractions and mixed numbers"),
  t(3, "Number", "Multiplying and dividing fractions", "multiplying and dividing fractions and mixed numbers"),
  t(3, "Number", "Estimating", "estimating answers by rounding each number to 1 significant figure"),
  t(3, "Number", "Error intervals", "writing error intervals for rounded and truncated numbers using inequalities"),
  t(3, "Number", "Percentages of amounts", "finding a percentage of an amount with and without a calculator"),
  t(3, "Number", "Percentage change", "increasing and decreasing by a percentage, and finding a percentage change"),
  t(3, "Ratio", "Simplifying ratio", "writing and simplifying ratios, including with different units"),
  t(3, "Ratio", "Sharing in a ratio", "sharing an amount in a given ratio and finding a total from one share"),
  t(3, "Ratio", "Best buys", "comparing value for money using price per unit"),
  t(3, "Ratio", "Exchange rates", "converting between currencies using an exchange rate"),
  t(3, "Algebra", "Substitution", "substituting positive and negative numbers into expressions and formulae"),
  t(3, "Algebra", "Solving equations", "solving two-step equations and equations with brackets"),
  t(3, "Algebra", "Straight line graphs", "completing a table of values for y = mx + c and reading points from a line"),
  t(3, "Geometry", "Circles: area and circumference", "the area and circumference of circles and semicircles"),
  t(3, "Geometry", "Compound shapes", "the area and perimeter of shapes made from rectangles and triangles"),
  t(3, "Geometry", "Transformations", "describing reflections, rotations and translations, and the image of a point"),
  t(3, "Statistics", "Two-way tables and frequency trees", "completing two-way tables and frequency trees and using them", {
    guide:
      'Work out the whole table first, then show it with "?" in the cells the pupil finds: never show the value asked for. Every row and column must add up to its total; check them before you write. Say that everyone is in exactly one group of each kind. Ask for one value per question, not "complete the table". Give a frequency tree in words, branch by branch, as a list of counts.',
  }),

  // ── Grade 4
  t(4, "Number", "Index laws", "multiplying and dividing powers, powers of powers and the zero index"),
  t(4, "Number", "Prime factors, HCF and LCM", "writing a number as a product of primes and finding the HCF and LCM"),
  t(4, "Number", "Compound interest and depreciation", "compound interest and depreciation over several years"),
  t(4, "Algebra", "Expanding and factorising", "expanding single brackets and factorising into a single bracket"),
  t(4, "Algebra", "Forming and solving equations", "forming an equation from a problem and solving it, including unknowns on both sides"),
  t(4, "Algebra", "Inequalities", "solving linear inequalities and showing them on a number line"),
  t(4, "Algebra", "Sequences and the nth term", "finding and using the nth term of a linear sequence"),
  t(4, "Algebra", "Distance-time graphs", "reading distance-time graphs and working out speeds from them", {
    guide:
      'Draw each journey as a graph picture of its corner points in order, with "joined": true and no "plots", so the site joins them with straight lines. Start at (0, 0) unless the question says otherwise, show a stop as two points at the same distance, and label the axes with the units ("Time (hours)", "Distance (km)").',
  }),
  t(4, "Geometry", "Pythagoras' theorem", "finding the hypotenuse or a shorter side of a right-angled triangle"),
  t(4, "Geometry", "Angles in parallel lines", "alternate, corresponding and co-interior angles, with reasons"),
  t(4, "Geometry", "Angles in polygons", "interior and exterior angles of polygons and regular polygons"),
  t(4, "Geometry", "Volume of prisms and cylinders", "the volume of cuboids, prisms and cylinders"),
  t(4, "Geometry", "Surface area", "the surface area of cuboids, prisms and cylinders"),
  t(4, "Geometry", "Bearings", "measuring and working out bearings, including back bearings"),
  t(4, "Statistics", "Averages from frequency tables", "the mean, median and mode from frequency tables, including grouped data"),
  t(4, "Statistics", "Scatter graphs", "correlation, lines of best fit and making estimates"),
  t(4, "Probability", "Relative frequency", "relative frequency and expected outcomes"),
  t(
    4,
    "Number",
    "Set notation",
    "set language and notation: elements, the universal set, union, intersection and complement, n(A), and Venn diagrams with two or three sets",
    { boards: IGCSE },
  ),

  // ── Grade 5
  t(5, "Ratio", "Direct and inverse proportion", "direct and inverse proportion problems, including recipes and workers"),
  t(5, "Number", "Reverse percentages", "finding the original amount before a percentage change"),
  t(5, "Number", "Standard form", "writing numbers in standard form and calculating with them"),
  t(5, "Ratio", "Speed, distance and time", "calculating speed, distance and time, including changing units"),
  t(5, "Ratio", "Density and pressure", "density = mass ÷ volume and pressure = force ÷ area"),
  t(5, "Algebra", "Changing the subject", "rearranging formulae to change the subject"),
  t(5, "Algebra", "Expanding double brackets", "expanding and simplifying two brackets"),
  t(5, "Algebra", "Factorising quadratics", "factorising quadratics x² + bx + c and the difference of two squares"),
  t(5, "Algebra", "Solving quadratics by factorising", "solving quadratic equations by factorising"),
  t(5, "Algebra", "Simultaneous equations", "solving linear simultaneous equations by elimination and substitution"),
  t(5, "Algebra", "Gradient and equation of a line", "the gradient of a line, y = mx + c and the equation of a line through two points"),
  t(5, "Geometry", "Arcs and sectors", "arc length and sector area"),
  t(5, "Geometry", "Similar shapes", "finding missing lengths in similar shapes using a scale factor"),
  t(5, "Geometry", "Trigonometry", "SOH CAH TOA to find a missing side or angle in a right-angled triangle"),
  t(5, "Geometry", "Exact trig values", "the exact values of sin, cos and tan of 0°, 30°, 45°, 60° and 90°"),
  t(5, "Geometry", "Vectors", "adding, subtracting and multiplying column vectors"),
  t(5, "Probability", "Tree diagrams", "tree diagrams for independent events and for events without replacement"),
  t(5, "Probability", "Venn diagrams", "Venn diagrams with two sets and the probabilities from them"),

  // ── Grade 6
  t(6, "Number", "Recurring decimals to fractions", "converting recurring decimals into fractions"),
  t(6, "Number", "Fractional and negative indices", "evaluating powers with fractional and negative indices"),
  t(6, "Number", "The product rule for counting", "counting the number of ways using the product rule"),
  t(6, "Number", "Repeated percentage change", "growth and decay over several steps using multipliers"),
  t(6, "Algebra", "Expanding triple brackets", "expanding and simplifying three brackets"),
  t(6, "Algebra", "Parallel and perpendicular lines", "the equations of parallel and perpendicular lines"),
  t(6, "Geometry", "Similar shapes: area and volume", "area and volume scale factors of similar shapes"),
  t(6, "Geometry", "Circle theorems", "the circle theorems, with reasons", {
    guide:
      "Say in the question's words which arc a point lies on when it matters (\"C is on the major arc AB\"), and draw every chord the question uses. A diameter makes the angle in the semicircle 90°: check every angle you give against the theorems before you write it.",
  }),
  t(6, "Statistics", "Cumulative frequency", "cumulative frequency tables and reading the median and quartiles"),
  t(6, "Statistics", "Box plots", "drawing and comparing box plots, the median and interquartile range", {
    guide:
      "A box plot picture shows one box plot. To compare two groups, draw one and give the other group's lowest value, quartiles, median and highest value in the question's words.",
  }),
  t(6, "Statistics", "Capture-recapture", "estimating a population with the capture-recapture method"),

  // ── Grade 7
  t(7, "Number", "Surds", "simplifying surds, multiplying them and rationalising the denominator"),
  t(7, "Number", "Upper and lower bounds", "upper and lower bounds of calculations"),
  t(7, "Algebra", "The quadratic formula", "solving quadratic equations with the quadratic formula"),
  t(7, "Algebra", "Harder factorising", "factorising quadratics ax² + bx + c where a is not 1"),
  t(7, "Algebra", "Algebraic fractions", "simplifying, adding and solving with algebraic fractions"),
  t(7, "Algebra", "Functions", "function notation, inverse functions and composite functions"),
  t(7, "Algebra", "Iteration", "using an iteration formula to find approximate solutions"),
  t(7, "Geometry", "Area of any triangle", "the area of a triangle as ½ab sin C"),
  t(7, "Geometry", "The sine rule", "using the sine rule to find a missing side or angle", {
    guide:
      "Choose triangles with only one possible shape: when finding an angle, it is opposite the shorter of the two known sides, so it is acute. Check that the angles add to 180° and that the longest side is opposite the largest angle. Work each answer to 4 decimal places, then round once, to the accuracy the question asks for.",
  }),
  t(7, "Geometry", "The cosine rule", "using the cosine rule to find a missing side or angle"),
  t(7, "Geometry", "3D Pythagoras and trigonometry", "Pythagoras and trigonometry in cuboids and pyramids"),
  t(7, "Statistics", "Histograms", "frequency density and drawing and reading histograms with unequal widths"),
  t(7, "Probability", "Conditional probability", "conditional probability from tables, Venn diagrams and tree diagrams"),

  // ── Grades 8–9
  t(8, "Algebra", "Completing the square", "completing the square and using it to find turning points and solve equations"),
  t(8, "Algebra", "Quadratic inequalities", "solving quadratic inequalities"),
  t(8, "Algebra", "Quadratic simultaneous equations", "solving a linear and a quadratic equation simultaneously"),
  t(8, "Algebra", "Quadratic sequences", "finding the nth term of a quadratic sequence"),
  t(8, "Algebra", "Algebraic proof", "proving statements about odd, even and consecutive numbers with algebra", {
    guide:
      "A proof cannot be typed into an answer box. So each question sets up a proof and asks for the line it rests on: the expression simplified or factorised to show the fact. For example: \"Prove that the sum of three consecutive integers is always a multiple of 3. Write the sum of $n$, $n+1$ and $n+2$ in its simplest factorised form.\" Answer: $3(n+1)$. The answer is always that expression, never a sentence such as \"it is always even\". For a difference, say which is taken from which (\"the larger square minus the smaller\"). Consecutive odd numbers are $2n+1$ and $2n+3$. Every statement to prove must be true.",
  }),
  t(8, "Algebra", "Graph transformations", "translations and reflections of y = f(x)"),
  t(8, "Algebra", "Equation of a tangent to a circle", "the equation of a circle centred at the origin and the tangent at a point"),
  t(8, "Algebra", "Gradients and areas under graphs", "estimating gradients of curves and areas under velocity-time graphs", {
    guide:
      "A graph is drawn from one equation, so a velocity-time graph is one straight line or one curve (such as $v = 2t$), never a graph made of pieces. Label the axes with what they measure and the units, for example \"Time (s)\" and \"Velocity (m/s)\", so a distance comes out in metres. For a gradient from a tangent, ask for an estimate and give the exact gradient as the answer.",
  }),
  t(8, "Geometry", "Vector proof", "proving that points lie on a straight line or that lines are parallel using vectors", {
    guide:
      "A proof cannot be typed into an answer box. So each question sets up the proof and asks for the vector or number it rests on: \"Find $\\overrightarrow{MN}$ in terms of $\\mathbf{a}$ and $\\mathbf{b}$\", or \"$\\overrightarrow{OM} = k\\overrightarrow{OC}$. Find $k$.\" Every question uses a different set-up: never the same shape and points again with new fractions. Use these, in this order:\n" +
      "• Easy: a diagonal of parallelogram $OACB$ in terms of $\\mathbf{a}$ and $\\mathbf{b}$; the vector from the midpoint of a side to a corner; points $A$, $P$, $B$ in that order on a line, with $\\overrightarrow{AP}$ given as a fraction of $\\overrightarrow{AB}$.\n" +
      "• Medium: a point dividing a side in a ratio (\"$P$ lies on $AB$ with $AP : PB = 1 : 3$. Find $\\overrightarrow{OP}$\"); a trapezium $OABC$ with $\\overrightarrow{OA} = \\mathbf{a}$, $\\overrightarrow{OC} = \\mathbf{c}$ and $\\overrightarrow{CB} = 2\\mathbf{a}$, asking for a vector found by going round it; two points on different sides, each a different fraction of its side, asking for the vector between them.\n" +
      "• Hard: parallel lines: a line joining points on two sides, shown parallel to a third line, asking for $k$ in \"$\\overrightarrow{PQ} = k\\overrightarrow{AB}$\"; three points on one line inside a shape (in parallelogram $OACB$, the midpoint $M$ of the diagonal $AB$ lies on $OC$), asking for $k$ in \"$\\overrightarrow{OM} = k\\overrightarrow{OC}$\".\n" +
      "• Exam-style: three points on one line, each vector found by going round the shape, in a context (a field, a frame) or not. For example parallelogram $OACB$ with $P$ on $OA$, $\\overrightarrow{OP} = \\frac{1}{3}\\mathbf{a}$, and $X$ on the diagonal $AB$ with $AX : XB = 2 : 3$: then $\\overrightarrow{PX} = \\frac{4}{15}\\mathbf{a} + \\frac{2}{5}\\mathbf{b}$ and $\\overrightarrow{PC} = \\frac{2}{3}\\mathbf{a} + \\mathbf{b}$, so $\\overrightarrow{PX} = \\frac{2}{5}\\overrightarrow{PC}$ and $P$, $X$, $C$ lie on one line. Ask for one vector, or for $k$. A line can never cut all three sides of a triangle between their ends, so never put three points on one line on the three sides of a triangle.\n" +
      "Put every point inside a side or a diagonal, between its ends, never beyond them, and say where it is in words (\"$P$ lies on $OA$\", \"$M$ is the midpoint of $AB$\") as well as by its vector: the picture draws it from the words. The picture is the triangle, parallelogram or trapezium with its corners only. Every claim to prove must be true: check that the lines really are parallel, or the points really are on one line, before you write the question. Say that $\\mathbf{a}$ and $\\mathbf{b}$ are not parallel. Give an answer as a simplified sum, such as $\\frac{1}{3}\\mathbf{b} - \\frac{1}{3}\\mathbf{a}$ or $\\frac{1}{2}(\\mathbf{a} + \\mathbf{b})$, or as one number.",
    // The first sheet asked one question five times: P and Q a fraction t along OA and OB, k = t.
    rev: 2,
  }),
  t(
    8,
    "Probability",
    "Harder probability",
    "probability problems that lead to an equation, including without replacement",
    {
      guide:
        "These are the hardest probability questions on the Higher paper, not single events. Every question needs two or more events, and most are without replacement. The medium, hard and exam-style questions lead to an equation: for example \"A bag has $n$ red and $3$ blue counters. Two are taken without replacement. The probability both are red is $\\frac{1}{3}$. Find $n$.\" (a quadratic in $n$). Never ask for the probability of one draw, one roll or one spin.",
      // The first sheet was written as one-step questions a grade 3 pupil could do.
      rev: 2,
    },
  ),
  t(
    8,
    "Algebra",
    "Differentiation",
    "differentiating sums of powers of x, the gradient of a curve at a point, and finding and classifying turning points",
    { boards: IGCSE },
  ),
];

export function topicsInGrade(grade: Grade): GradeTopic[] {
  return GRADE_TOPICS.filter((topic) => topic.grade === grade);
}

export function gradeTopicById(id: string): GradeTopic | null {
  return GRADE_TOPICS.find((topic) => topic.id === id) ?? null;
}

/** The three sets of questions in a topic, from its one sheet of ten. */
export type PracticeSet = "warm-up" | "practice" | "exam";

export const PRACTICE_SETS: { id: PracticeSet; name: string; difficulties: Array<"easy" | "medium" | "hard" | "exam"> }[] = [
  { id: "warm-up", name: "Warm-up", difficulties: ["easy"] },
  { id: "practice", name: "Practice", difficulties: ["medium"] },
  { id: "exam", name: "Exam-style", difficulties: ["hard", "exam"] },
];

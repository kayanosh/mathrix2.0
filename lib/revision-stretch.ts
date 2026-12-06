/**
 * What the hard questions on each topic look like at Higher tier.
 *
 * Told only "questions 4 to 6 are grade 7 to 9", the model that writes the
 * revision questions wrote Higher sets a Foundation pupil could do: Solving
 * Equations at Higher opened with x + 3 = 8 and peaked at x/3 + 4 = 8, and
 * every Pythagoras answer was a whole number. It does not know, from a grade
 * alone, what makes this topic hard. A teacher does: on Pythagoras it is surd
 * answers, the distance between two points, the diagonal of a cuboid, and
 * sides given in algebra.
 *
 * So each topic lists the kinds of question that are hard on it. The writer is
 * given the list and must build the upper questions of a Higher set from it.
 *
 * Written by hand, one entry for each subtopic in lib/revision-data.ts. A first
 * draft: it should be read by a maths teacher. Every kind listed has to be
 * askable in words, because the questions have no diagrams.
 *
 * Keys are `topicId::subtopic name`, exactly as in lib/revision-data.ts.
 */
export const HIGHER_STRETCH: Record<string, string[]> = {
  // ── Number ──────────────────────────────────────────────────────────────
  "number::Types of Number": [
    "use a product of primes in index form to find the smallest number to multiply by to make a square or a cube",
    "decide whether a statement about odd, even or prime numbers is always, sometimes or never true, and justify it",
    "decide whether numbers written with roots are rational or irrational, with a reason",
  ],
  "number::Prime Factors, HCF and LCM": [
    "find the HCF and LCM of three numbers, or of numbers given in index form",
    "a problem where events repeat at different intervals (buses, flashing lights) and the LCM gives when they next coincide",
    "find a missing number given its HCF and LCM with another number",
    "use prime factors to show that a number is a square or a cube",
  ],
  "number::BODMAS": [
    "nested brackets with powers and negative numbers",
    "a fraction with a calculation on the top and on the bottom",
    "put brackets into a calculation to make it true",
    "substitute negative and fractional values into an expression with powers",
  ],
  "number::Rounding and Approximations": [
    "estimate a calculation that divides by a decimal less than 1 or takes a square root",
    "say whether an estimate is an overestimate or an underestimate, and why",
    "write the error interval for a rounded or a truncated number",
    "round very small numbers to a number of significant figures",
  ],
  "number::Decimals": [
    "multiply and divide decimals without a calculator, including dividing by a decimal such as 0.04",
    "put a mixture of decimals, fractions and percentages in order",
    "a best-value problem with different pack sizes and prices",
    "write a fraction as a recurring decimal",
  ],
  "number::Fractions": [
    "all four operations with mixed numbers",
    "a fraction of a fraction, in a context with several stages",
    "work backwards: a fraction of an amount is known, find the whole",
    "a problem where the remaining fraction is shared again in a ratio",
  ],
  "number::Percentages": [
    "reverse percentages: find the original amount",
    "repeated percentage change and compound interest over several years",
    "find the percentage rate, given the start and end values over two or more years",
    "combine two percentage changes into a single multiplier and say what the overall change is",
  ],
  "number::Negative Numbers": [
    "powers of negative numbers, including odd and even powers",
    "substitute negative values into a quadratic expression",
    "a calculation mixing all four operations with several negatives and brackets",
    "form and solve an equation from a context that crosses zero",
  ],
  "number::Surds": [
    "rationalise a denominator of the form $a + \\sqrt{b}$",
    "expand and simplify two brackets that contain surds",
    "give an exact length or area as a surd in the form $a\\sqrt{b}$ or $a + b\\sqrt{c}$",
    "simplify a sum of surds that first need simplifying",
  ],
  "number::Standard Form": [
    "a multiplication or division whose answer must be adjusted back into standard form",
    "add or subtract numbers in standard form with different powers",
    "a division in context (how many times bigger, mass per item, time for light to travel)",
    "put numbers in standard form with negative powers in order",
  ],
  "number::Upper and Lower Bounds": [
    "the upper or lower bound of a calculation, choosing the right bounds for a division or a subtraction",
    "give an answer to a suitable degree of accuracy, with the reason",
    "bounds for a speed, a density or an area from rounded measurements",
    "the error interval for a truncated number",
  ],
  "number::Recurring Decimals to Fractions": [
    "a repeating block of two or three digits",
    "a decimal with a part that does not repeat before the part that does, such as $0.1\\dot{6}$",
    "prove algebraically that a recurring decimal equals a given fraction",
    "a calculation with two recurring decimals",
  ],
  "number::Growth and Decay": [
    "find how many years it takes to pass a given value",
    "find the percentage rate from the values at two different times",
    "growth for some years followed by decay at a different rate",
    "write and use a formula for the value after $n$ years",
  ],

  // ── Algebra ─────────────────────────────────────────────────────────────
  "algebra::Rules of Algebra": [
    "simplify expressions with powers and with algebraic fractions",
    "write and simplify an expression for a perimeter or an area",
    "multiply and divide terms with indices and several letters",
    "substitute negative and fractional values",
  ],
  "algebra::Single Brackets": [
    "expand and simplify several brackets, with a negative number outside one of them",
    "expand a bracket with a letter outside, such as $x(2x - 3)$, and with powers",
    "form and simplify an expression for an area made of rectangles",
    "expand, then solve the equation that results",
  ],
  "algebra::Factorising": [
    "common factors with powers and two letters, such as $6x^2y - 9xy^2$",
    "the difference of two squares, including with numbers in front",
    "factorise, then simplify an algebraic fraction",
    "factorise as a step in showing that an expression is always a multiple of a number",
  ],
  "algebra::Solving Equations": [
    "unknowns on both sides, with brackets on both sides",
    "fractions with $x$ in the numerators, such as $\\frac{x + 1}{3} + \\frac{x - 2}{4} = 5$",
    "$x$ in the denominator",
    "form the equation from a situation (angles in a shape, a perimeter, ages) and solve it, where the answer is negative or a fraction",
  ],
  "algebra::Double Brackets": [
    "expand three brackets",
    "brackets of the form $(ax + b)(cx + d)$ with negatives",
    "square a bracket, and expand the difference of two squared brackets",
    "expand and compare coefficients to find unknown numbers",
  ],
  "algebra::More Factorising — Quadratics": [
    "a quadratic with a number in front of $x^2$ that is not 1",
    "take out a common factor first, then factorise the quadratic that is left",
    "the difference of two squares with numbers in front, such as $9x^2 - 25$",
    "factorise top and bottom to simplify an algebraic fraction",
  ],
  "algebra::Solving Quadratic Equations": [
    "rearrange to equal zero first, including from an equation with fractions",
    "factorise a quadratic with a number in front of $x^2$ that is not 1",
    "use the quadratic formula, with answers as surds or to 2 decimal places",
    "form a quadratic from a situation (an area, consecutive numbers) and reject the root that is impossible",
  ],
  "algebra::Simultaneous Equations": [
    "both equations have to be multiplied before a letter can be eliminated",
    "one linear and one quadratic equation",
    "form both equations from a situation and solve them",
    "solutions that are negative or fractions",
  ],
  "algebra::Inequalities": [
    "unknowns on both sides where dividing by a negative turns the sign round",
    "a double inequality, listing the integers that satisfy it",
    "a quadratic inequality",
    "form an inequality from a situation and solve it",
  ],
  "algebra::Indices": [
    "negative and fractional powers, such as $27^{-\\frac{2}{3}}$",
    "solve an equation by writing both sides as powers of the same base",
    "combine several laws with numbers in front and more than one letter",
    "rewrite roots as powers and simplify",
  ],
  "algebra::Sequences": [
    "find the nth term of a quadratic sequence",
    "show whether a number is or is not a term of a sequence",
    "a geometric sequence, including one with surds",
    "a Fibonacci-type sequence with algebraic terms, leading to an equation",
  ],
  "algebra::Straight Line Graphs": [
    "the equation of a line perpendicular to a given line through a given point",
    "the equation of the line through two points, with a fractional or negative gradient",
    "where two lines meet, and the area of the triangle they make with an axis",
    "lines given in the form $ax + by = c$: show that two are parallel or perpendicular",
  ],
  "algebra::Quadratic and Cubic Graphs": [
    "find the roots, the $y$-intercept and the turning point of a quadratic graph by algebra",
    "find the turning point by completing the square",
    "find where a quadratic curve meets a straight line",
    "use the symmetry of a quadratic graph to find a missing coordinate",
  ],
  "algebra::Shapes of Graphs": [
    "an exponential graph $y = ab^x$: find $a$ and $b$ from two points on it",
    "the effect of $f(x) + a$, $f(x + a)$ and $-f(x)$ on the coordinates of a point on a graph",
    "match an equation to a description of its graph's shape, intercepts and asymptotes",
    "exact values on the graphs of sine and cosine, and other angles with the same value",
  ],
  "algebra::Travel Graphs and Story Graphs": [
    "a speed–time graph described in words: find the acceleration and the distance as the area under it",
    "the average speed for a journey in several stages",
    "two journeys described by their times and speeds: find when and where one catches the other",
    "interpret the gradient and the area of a graph in a context that is not travel",
  ],
  "algebra::Functions — Composite and Inverse": [
    "solve an equation such as $fg(x) = k$ or $fg(x) = gf(x)$",
    "the inverse of a function with a fraction or a square in it",
    "solve $f^{-1}(x) = f(x)$",
    "find a function given a composite and one of its parts",
  ],
  "algebra::Iteration": [
    "show that an equation has a solution between two values by a change of sign",
    "rearrange an equation into a given iterative form",
    "carry out three iterations and give the answer to 3 decimal places",
    "say what the values are converging to and check it in the original equation",
  ],
  "algebra::Algebraic Proof": [
    "prove a result about consecutive, odd or even numbers that involves squaring",
    "prove that an expression is always a multiple of a number",
    "prove an identity by expanding and simplifying both sides",
    "prove that the difference between the squares of two consecutive odd numbers is a multiple of 8",
  ],
  "algebra::Completing the Square": [
    "a quadratic with a number in front of $x^2$ that is not 1",
    "give the turning point and the line of symmetry of the graph",
    "solve a quadratic by completing the square, leaving the answers as surds",
    "find the minimum value of an expression and the value of $x$ that gives it",
  ],
  "algebra::Algebraic Fractions": [
    "add or subtract fractions with different algebraic denominators",
    "simplify a fraction with a quadratic on the top and on the bottom",
    "solve an equation with algebraic fractions that leads to a quadratic",
    "multiply and divide algebraic fractions, factorising first",
  ],
  "algebra::Equation of a Circle": [
    "the equation of the tangent to a circle at a given point",
    "decide whether a point is inside, on or outside a circle",
    "find where a straight line meets a circle",
    "a circle whose radius is a surd",
  ],

  // ── Ratio, proportion and rates of change ───────────────────────────────
  "ratio::Ratio": [
    "a ratio that changes after an amount is added or taken away, solved with algebra",
    "combine two ratios, $a:b$ and $b:c$, into one",
    "the difference between two shares is given: find the total",
    "turn a ratio into an equation or a fraction, such as $x:y = 3:4$ so $y = \\frac{4}{3}x$",
  ],
  "ratio::Proportion": [
    "a best buy with different units and pack sizes",
    "a recipe scaled up where one ingredient limits how many can be made",
    "an exchange-rate problem with two conversions",
    "inverse proportion: more workers, fewer days",
  ],
  "ratio::Direct and Inverse Proportion": [
    "$y$ proportional to $x^2$ or to $\\sqrt{x}$",
    "$y$ inversely proportional to $x^2$",
    "find the formula, use it to find $y$, then use it backwards to find $x$",
    "say what happens to $y$ when $x$ is doubled or halved",
  ],
  "ratio::Speed, Distance and Time": [
    "the average speed for a journey in two parts at different speeds",
    "change between kilometres per hour and metres per second",
    "two people set off at different times or from different places: when do they meet",
    "times given in hours and minutes, with a distance in algebra",
  ],
  "ratio::Density and Pressure": [
    "the density of a mixture of two materials",
    "change between g/cm³ and kg/m³",
    "find the volume of a solid first, then its mass or density",
    "pressure where the area has to be worked out from the dimensions",
  ],
  "ratio::Compound Measures": [
    "a rate of flow: how long to fill or empty a tank",
    "population density, comparing two places",
    "change a compound unit, such as litres per minute to cubic metres per hour",
    "compare two rates given in different units",
  ],
  "ratio::Scale Factors": [
    "area and volume scale factors for similar shapes",
    "work back from a ratio of areas or volumes to the ratio of lengths",
    "similar solids: find a mass or a volume",
    "a map scale used for an area",
  ],

  // ── Geometry and measures ───────────────────────────────────────────────
  "geometry::Angle Facts": [
    "angles given in algebra: form an equation and solve it",
    "several steps with parallel lines, giving a reason for each",
    "isosceles triangles combined with parallel lines",
    "angles in a ratio",
  ],
  "geometry::Polygons": [
    "find the number of sides from the interior or exterior angle",
    "interior angles given in algebra: form an equation and solve it",
    "two regular polygons that share a side: find the angle between them",
    "the interior angle is a multiple of the exterior angle: find the number of sides",
  ],
  "geometry::Circle Theorems": [
    "the alternate segment theorem and the tangent–radius theorem",
    "a cyclic quadrilateral with angles in algebra",
    "two theorems needed one after the other, with a reason for each step",
    "prove a result using circle theorems",
  ],
  "geometry::Loci": [
    "decide whether given points lie in a region that obeys two conditions at once",
    "the region nearer to one point than another and within a distance of a third, described with coordinates",
    "the locus of points a fixed distance from a line segment, and its length or area",
    "a practical problem (a goat on a rope, a mobile phone mast) with two conditions",
  ],
  "geometry::Area": [
    "a compound shape that includes part of a circle, with the answer in terms of $\\pi$",
    "an area given in algebra that leads to an equation",
    "work backwards from the area of a trapezium or a triangle to a missing length",
    "change between cm² and m², or mm² and cm²",
  ],
  "geometry::Volume": [
    "cones, spheres and pyramids, using the formulas",
    "work backwards from a volume to a radius or a height",
    "a solid made of two parts, such as a cone on a cylinder or a hemisphere on a cylinder",
    "a frustum, found as a large cone with a small cone removed",
  ],
  "geometry::Dimensions": [
    "decide whether a formula with powers and roots gives a length, an area or a volume",
    "explain why a formula cannot be right by its dimensions",
    "change units of area and volume, such as cm³ to m³",
    "a formula with constants and several letters, some of which are not lengths",
  ],
  "geometry::Constructions": [
    "explain why a construction works, using congruent triangles or equal lengths",
    "construct an angle of 30° or 45° and say each step",
    "the perpendicular from a point to a line, and what it gives the shortest distance of",
    "combine two constructions to find a point that meets two conditions",
  ],
  "geometry::Vectors": [
    "a point that divides a line in a given ratio: find its position vector",
    "prove that three points lie on a straight line",
    "prove that two lines are parallel, and find the ratio of their lengths",
    "find the length of a vector, and a vector with midpoints",
  ],
  "geometry::Transformations": [
    "describe fully the single transformation, given the coordinates of a shape and of its image",
    "two transformations one after the other: find the single transformation that does the same",
    "an enlargement with a negative or a fractional scale factor",
    "find the points that do not move under a transformation",
  ],
  "geometry::Similarity and Congruency": [
    "prove that two triangles are congruent, giving the condition used",
    "similar triangles that overlap or share an angle",
    "ratios of areas and of volumes of similar shapes",
    "similar shapes with lengths given in algebra, leading to an equation",
  ],
  "geometry::Pythagoras' Theorem": [
    "an answer left as a surd in its simplest form",
    "the distance between two points given by their coordinates",
    "the diagonal of a cuboid, using the theorem twice",
    "the height of an isosceles triangle, then its area",
    "sides given in algebra, such as $x$, $x + 1$ and $x + 2$, leading to a quadratic",
  ],
  "geometry::Sin, Cos, Tan": [
    "exact values for 30°, 45° and 60° without a calculator",
    "two right-angled triangles joined: the answer from one is needed for the other",
    "an angle of elevation or depression",
    "find the hypotenuse, where the unknown is on the bottom of the fraction",
  ],
  "geometry::3D Trigonometry": [
    "the angle between a line and a plane in a cuboid",
    "the diagonal of a cuboid, then the angle it makes with the base",
    "a pyramid: the slant height and the angle between a sloping edge and the base",
    "an exact answer left as a surd",
  ],
  "geometry::Sine and Cosine Rules": [
    "choose between the two rules, and say why",
    "an obtuse angle found with the cosine rule",
    "use the area formula $\\frac{1}{2}ab\\sin C$ backwards to find a side or an angle",
    "a bearings problem in two stages: a distance, then a bearing",
  ],
  "geometry::Geometric Proof": [
    "prove that two triangles are congruent and use it to show two lengths or angles are equal",
    "prove an angle result with a reason for every line",
    "prove a property of a parallelogram or an isosceles triangle",
    "prove a result with angles given in algebra",
  ],
  "geometry::Bearings": [
    "a journey in two stages: find the direct distance and the bearing back to the start",
    "three points with two bearings given: find the third angle or bearing",
    "bearings combined with trigonometry or the cosine rule",
    "a back bearing, with a reason",
  ],
  "geometry::Arc Length and Sector Area": [
    "work backwards from an arc length or a sector area to the angle or the radius",
    "the perimeter of a sector",
    "the area of a segment: the sector take away the triangle",
    "exact answers in terms of $\\pi$",
  ],
  "geometry::Surface Area — Cones, Spheres and Frustums": [
    "find the slant height with Pythagoras first, then the surface area of a cone",
    "the total surface area of a hemisphere or of a cone, including the flat face",
    "work backwards from a surface area to a radius",
    "a frustum, or a solid made of two parts",
  ],

  // ── Probability ─────────────────────────────────────────────────────────
  "probability::Probability": [
    "probabilities given in algebra that must add up to 1",
    "'at least one', found as 1 take away the probability of none",
    "a sample space for two events, with a condition on the outcome",
    "expected numbers, working backwards to a missing probability",
  ],
  "probability::Tree Diagrams": [
    "three picks without replacement",
    "'at least one', or two of different colours, without replacement",
    "the number of counters is unknown: a given probability leads to an equation",
    "a second event whose probabilities depend on the first",
  ],
  "probability::Venn Diagrams and Set Notation": [
    "three overlapping sets",
    "set notation such as $A \\cup B'$ and $(A \\cap B)'$",
    "a region given in algebra: use the total to form an equation",
    "a 'given that' probability read from a Venn diagram described in words",
  ],
  "probability::Conditional Probability": [
    "'given that', from a two-way table described in words",
    "two picks without replacement, with a condition on the first",
    "decide whether two events are independent by comparing $P(A \\text{ and } B)$ with $P(A) \\times P(B)$",
    "a medical-test style problem: given a positive result, the probability of the condition",
  ],
  "probability::Relative Frequency": [
    "compare relative frequency with the theoretical probability and decide whether a dice or spinner is biased",
    "use a relative frequency to estimate the number in a larger population",
    "combine the results of two experiments",
    "capture and recapture: estimate the size of a population",
  ],

  // ── Statistics ──────────────────────────────────────────────────────────
  "statistics::Averages": [
    "the estimated mean from a grouped frequency table described in words",
    "the combined mean of two groups of different sizes",
    "find missing values from a given mean, median, mode and range",
    "a mean given in algebra, leading to an equation",
  ],
  "statistics::Cumulative Frequency and Box Plots": [
    "compare two distributions using their medians and interquartile ranges",
    "estimate how many values are above or below a given value from stated cumulative frequencies",
    "find the interquartile range and decide whether a value is an outlier",
    "work out the quartiles from a list of data and describe the box plot",
  ],
  "statistics::Pie Charts": [
    "work backwards from an angle to a frequency or to the total",
    "compare two pie charts that stand for different totals",
    "angles given in algebra that add up to 360°",
    "a sector given as a fraction or a percentage of the whole",
  ],
  "statistics::Stem and Leaf Diagrams": [
    "a back-to-back diagram described in words: compare the medians and the ranges",
    "a diagram with a decimal key",
    "find the interquartile range from an ordered list",
    "a missing value found from a given median or range",
  ],
  "statistics::Bar Charts and Histograms": [
    "frequency density for classes of unequal width",
    "estimate the number of values in part of a class",
    "find a missing frequency from a frequency density, or a class width from the two",
    "estimate the median from a table of class widths and frequency densities",
  ],
  "statistics::Scattergraphs": [
    "use the equation of a line of best fit to estimate, and say whether the estimate can be trusted",
    "the difference between interpolation and extrapolation",
    "explain why correlation does not show that one thing causes the other",
    "identify an outlier from a list of points and say how it affects the line",
  ],
  "statistics::Sampling Methods": [
    "a stratified sample from groups of different sizes, with sensible rounding",
    "capture and recapture: estimate the size of a population and state an assumption",
    "say why a method of sampling is biased and how to improve it",
    "describe how to take a random sample from a numbered list",
  ],
  "number::Sets and Set Notation": [
    "a Venn diagram with three sets, filled in from the centre outwards, then $n(A \\cap B')$ or similar read off it",
    "shade or describe regions such as $(A \\cup B)'$ and $A' \\cap B$ in words and in set notation",
    "a problem where one region is unknown, $x$, and the totals lead to an equation",
    "list a set defined by a rule, such as $\\{x : x \\text{ is a prime number}, 10 < x < 30\\}$",
  ],
  "algebra::Differentiation": [
    "find a turning point and use the second derivative to say whether it is a maximum or a minimum",
    "differentiate terms with negative or fractional powers, such as $\\frac{4}{x}$ or $\\sqrt{x}$",
    "find the value of $x$ where the gradient of a curve has a given value",
    "a real-life maximum or minimum: the largest area or volume for a given length",
  ],
};

/** The kinds of hard question on a topic at Higher, or an empty list. */
export function higherStretchFor(topicId: string, subtopic: string): string[] {
  return HIGHER_STRETCH[`${topicId}::${subtopic}`] ?? [];
}

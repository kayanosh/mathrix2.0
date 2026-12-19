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
  t(1, "Number", "Place value", "reading, writing and ordering whole numbers and decimals; the value of a digit", {
    guide:
      "Every question about place value, not money sums. Cover these, one question each: the value of a digit in a whole number; the value of a digit after the decimal point; write a number from words in figures (\"forty thousand and six\"); order whole numbers; order decimals with different numbers of places (0.5, 0.45, 0.405); multiply or divide by 10, 100 or 1000; the number halfway between two numbers; the largest or smallest number made from given digit cards; and one context (a distance or a price written in figures). Never ask for a number to be written in words: it cannot be marked when typed.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(1, "Number", "Adding and subtracting", "written methods for adding and subtracting whole numbers and decimals, and word problems", {
    guide:
      "Cover these, one question each: add two whole numbers with carrying; subtract with exchanging across a zero (4003 − 1268); add decimals with different numbers of places; subtract decimals; a missing number (□ + 368 = 1000); the difference between two values in a table; change from a note; a total then a difference; and one context of a different kind (a journey, a temperature in the morning and evening). Never two money questions alike.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(1, "Number", "Multiplying and dividing", "written multiplication and short and long division of whole numbers, and word problems", {
    guide:
      "Cover these, one question each: short multiplication; long multiplication (two digits by two digits); multiply a decimal by a whole number; short division; long division; a division with a remainder, rounded up in context (how many coaches); rounded down in context (how many full boxes); a missing number; and one multi-step context. No more than two \"multiply then divide\" questions.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(1, "Number", "Negative numbers", "ordering negative numbers and adding, subtracting, multiplying and dividing with them, including temperature", {
    guide:
      "Cover these, one question each: order negative numbers; a temperature rise; a temperature fall; the difference between two temperatures across zero; add a negative; subtract a negative; multiply with negatives; divide with negatives; a calculation with two operations; and one context (a bank balance, a lift below ground). Every answer different.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(1, "Number", "Rounding", "rounding to the nearest 10, 100, 1000, to decimal places and to significant figures", {
    guide:
      "Cover these, one question each: to the nearest 10; to the nearest 1000; to one decimal place; to two decimal places, with a 9 that rolls over (4.597 → 4.60); to 1 significant figure for a large number; to 2 significant figures for a small decimal (0.004 72); to 3 significant figures; the smallest whole number that rounds to a value; and one context with rounding up or down in real life. Give a short method for every question.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(1, "Number", "Squares, cubes and roots", "square numbers, cube numbers, square roots and cube roots", {
    guide:
      "Cover these, one question each: a square number; a cube number; a square root; a cube root; the square of a negative number; list the square numbers between two values; a calculation mixing a power and a root; the side of a square from its area; the side of a cube from its volume; and which number is both a square and a cube below 100. Every answer different, and the hard questions harder.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(1, "Number", "Order of operations", "BIDMAS with whole numbers, brackets and powers", {
    guide:
      "Every question needs at least two operations, so the order matters. Cover these, one question each: × before +; ÷ before −; brackets first; a power first; a power and brackets; division written as a fraction line; a calculation with a negative number; brackets inside brackets; insert brackets to make a statement true (give the calculation with brackets); and one context written in words. No two of the same form.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(1, "Number", "Factors, multiples and primes", "listing factors and multiples and spotting prime numbers", {
    guide:
      "Cover these, one question each: list the factors of a number; the first five multiples; is a number prime (ask which of a list is prime, answer the number); a prime between two numbers; a common factor; the highest common factor of two small numbers; a common multiple; the lowest common multiple; and one context each for HCF (sharing into groups) and LCM (buses leaving together). No two the same kind.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(1, "Number", "Time", "reading and converting times, the 24-hour clock and timetables", {
    guide:
      "Cover these, one question each: convert hours and minutes to minutes; minutes to hours and minutes; 12-hour to 24-hour clock; 24-hour to 12-hour; a time after adding a duration; the length of time between two times on the same hour; across midnight or noon; read a timetable given in words to find a journey time; the latest train to arrive by a given time; and one context with a wait. No two duration questions alike.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(1, "Number", "Metric units", "converting between mm, cm, m, km, g, kg, ml and l", {
    guide:
      "Cover these, one question each: cm to mm; m to cm; km to m; g to kg; kg to g; ml to litres; litres to ml; add two lengths in different units; order lengths in mixed units; and one context where units are converted then shared or multiplied. No two \"how many containers\" questions.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(1, "Number", "Simple fractions", "fractions of shapes, equivalent fractions, simplifying and ordering fractions", {
    guide:
      "Cover these, one question each: the fraction of a shape shaded (described in words); an equivalent fraction with a given denominator; simplify a fraction; order three fractions; a fraction of a quantity in words (\"what fraction of an hour is 15 minutes\"); compare two fractions; a mixed number to an improper fraction; an improper fraction to a mixed number; and one two-step context. No two of the same kind.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(1, "Geometry", "Coordinates", "plotting and reading coordinates in all four quadrants", {
    guide:
      "Cover these, one question each: reading the coordinates of a point; which quadrant a point is in; a point moved a number of units right, left, up or down; the fourth corner of a rectangle or square; the distance between two points on the same horizontal or vertical line; the point where a vertical and a horizontal line meet (x = 3 and y = -2); and a context (a treasure map, a robot on a grid).",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    rev: 2,
  }),
  t(1, "Statistics", "Tables and pictograms", "reading and completing tables, tally charts and pictograms", {
    guide:
      "Cover these, one question each: read a value from a frequency table; count tally marks into a frequency; the total of a table; how many more in one row than another; a pictogram row with a half symbol (draw half a symbol as ◐ and say in the question that ◐ stands for half a ★); work out the key from a row (\"Red's 3 ★ stand for 12 cans: how many cans does one ★ stand for?\"); how many symbols show a given number (\"how many ★ would show 14 cans?\", an answer such as 3.5); a missing row from the total; which item is most or least popular (a name for the answer); and one table read in context (a bus timetable or a distance chart: how long a journey takes, or how far). A table never shows the value the question asks for: put \"?\" in that cell. Say that each person chose exactly one thing when the counts are added. Check that every total in the table and the question agrees before you write it. A pictogram's key names the symbol that is drawn (\"one ★ stands for 4 cans\"). No more than two questions that are \"total minus the others\".",
    // The first sheet asked the same set-up again with new numbers, and drew some charts that could not be read (checked 2026-12-19).
    rev: 2,
  }),

  // ── Grade 2
  t(2, "Number", "Fractions of an amount", "finding a fraction of an amount, including in context", {
    guide:
      "Cover these, one question each: a unit fraction of an amount; a non-unit fraction; a fraction of a measure (kg, litres); the whole from a fraction (\"3/5 of a number is 24\"); a fraction of a fraction of an amount; what fraction one amount is of another; a fraction then the remainder shared; a fraction increase (\"increase £60 by 1/4\"); and one context. No more than two \"a/b of N\" questions.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(2, "Number", "Fractions, decimals and percentages", "converting between fractions, decimals and percentages and ordering them", {
    guide:
      "One answer per box. Cover these, one question each: a fraction to a decimal; a decimal to a percentage; a percentage to a fraction in simplest form; a fraction to a percentage; a decimal to a fraction; a recurring-free fraction with a denominator like 8 or 40 to a decimal; order a mixed list of fractions, decimals and percentages; which of two offers is bigger; and one context. No more than two ordering or comparing questions.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(2, "Number", "Using a calculator", "using a calculator with brackets, powers and roots, and interpreting the display", {
    guide:
      "Questions at grade 2: no Pythagoras or trigonometry. Cover these, one question each: brackets on a calculator; a fraction line over a sum; a power; a square root of a sum; a cube root; rounding the display to a given number of decimal places; interpreting a money display (12.5 means £12.50); a time display (2.75 hours as hours and minutes); and one context. Say how to round every answer that is not exact.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(2, "Algebra", "Simplifying expressions", "collecting like terms and simplifying products like 3a × 4b"),
  t(2, "Algebra", "Writing expressions", "writing an expression or formula from words"),
  t(2, "Algebra", "Function machines", "using one- and two-step function machines, forwards and backwards", {
    guide:
      "Cover these, one question each: a one-step machine forwards; a one-step machine backwards; a two-step machine forwards; a two-step machine backwards (the output given, find the input); a machine with a negative number or a decimal; a machine written as an expression (input $n$, output $2n + 3$); and a context (a phone plan, a taxi fare) worked backwards. No two machines the same pair of operations.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(2, "Algebra", "One-step equations", "solving equations like x + 7 = 12, 3x = 18 and x ÷ 4 = 5", {
    guide:
      "Every equation is solved in one step. Cover these, one question each: $x + a = b$; $x - a = b$; $ax = b$; $\\frac{x}{a} = b$; one with a negative answer; one with a decimal or a fraction answer; one with $x$ on the right ($15 = x + 6$); and a context written in words (\"I think of a number and add 7...\"). Never two steps.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(2, "Geometry", "Angle facts", "angles on a straight line, around a point, in a triangle and vertically opposite", {
    guide:
      "Cover each fact once or twice: angles on a straight line, angles around a point, angles in a triangle, vertically opposite angles, and the angles of an isosceles triangle; the hard and exam-style questions use two facts together. When two lines cross, say \"two straight lines cross\". A triangle's angle is vertically opposite only the angle made where its own two sides are extended.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    rev: 2,
  }),
  t(2, "Geometry", "Area and perimeter", "area and perimeter of rectangles, triangles and parallelograms", {
    guide:
      "Cover these, one question each: the area of a rectangle; the area of a triangle (half base times perpendicular height); the area of a parallelogram (base times perpendicular height, with the slant side also given); the perimeter of a rectangle; the perimeter of a triangle; a missing length from an area; a missing length from a perimeter; and a context with a cost (carpet, fencing). No more than two perimeter questions.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    rev: 2,
  }),
  t(2, "Probability", "Probability basics", "the probability scale, probabilities of single events, and probabilities that add to 1", {
    guide:
      "Cover these, one question each: a probability from counts in a bag (only one plain question of this kind); the probability of not happening, 1 − p (only one question of this kind); a missing probability in a table of outcomes that add to 1; a fair dice with a condition (a prime number, more than 4); a spinner with unequal sections given as a table of probabilities; a letter chosen from a word; listing the outcomes of two spinners or two dice in a sample space and finding a probability (\"the total is 7\"); which of two bags gives the better chance of red (the bag's name is the answer); one outcome twice as likely as another, given in words, with the probability found; and, at exam level, a bag where counters are added or removed and the new probability asked for. Never say \"certain\" or \"impossible\" in a question that asks for the probability's value. Give probabilities as fractions in their simplest form unless the question says otherwise.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(2, "Statistics", "Averages and range", "mean, median, mode and range of a list of numbers", {
    guide:
      "Cover these, one question each: the mean of a list; the median of an even number of values (halfway between two); the mode (one mode); the range; the range or median of temperatures with negative numbers; the total from a mean (\"the mean of 6 numbers is 8: what is their total?\"); one missing value from a given mean (only one question of this kind); one missing value from a given range; the new mean after one more value is added; which of two lists has the greater mean or range (a name for the answer); and, at exam level, the mean of two groups put together (\"12 boys have a mean of 15, 8 girls have a mean of 20\"). Give the list in the question in a jumbled order, so the pupil must order it for the median. Say how to round when a mean is not exact.",
    // The first sheet asked the same set-up again with new numbers, and drew some charts that could not be read (checked 2026-12-19).
    rev: 2,
  }),
  t(2, "Statistics", "Bar charts and pie charts", "reading and drawing bar charts and working out pie chart angles", {
    guide:
      "Cover these, one question each: read one bar; the difference between two bars; the total of all the bars; which bar is the mode (a name); a pie chart angle from counts; how many are in a slice from its angle and the total; what fraction of the whole a slice is (an angle such as 90° or 120°); the total from one slice (\"the 60° slice stands for 10 people: how many people altogether?\"); the missing angle when the others are given (as a table of angles with \"?\", no pie picture); and one bar chart read with a scale going up in 2s or 5s. A pie chart picture gives each slice its count as its value: the page prints the counts when the question asks for an angle, and prints the angles when it asks anything else, so a question asking how many, or what fraction, must give the total in its words. Never print a bar's value in the question: it is read off the scale. No more than two questions that are \"angle = count ÷ total × 360\".",
    // The first sheet asked the same set-up again with new numbers, and drew some charts that could not be read (checked 2026-12-19).
    rev: 2,
  }),
  t(2, "Statistics", "Stem and leaf diagrams", "reading stem and leaf diagrams and finding averages from them", {
    guide:
      "Cover these, one question each: the highest or lowest value; the range; the mode; the median of an odd number of values; the median of an even number of values (halfway between two); how many values are more than (or less than) a given value; the mean (only one question); a diagram with a decimal key (\"Key: 4 | 3 means 4.3 cm\"); a back-to-back diagram comparing two groups (a table picture with headers [\"Boys' leaves\", \"Stem\", \"Girls' leaves\"], the left leaves written from largest to smallest), asking for the difference between the two medians or ranges; and, at exam level, the interquartile range from the diagram. Draw every stem and leaf diagram as a table picture: headers [\"Stem\", \"Leaf\"], one row per stem, with its leaves in order and separated by spaces ([\"1\", \"2 5 7\"]). Give the key in the question, for example \"Key: 1 | 2 means 12\". Never type the diagram into the question's words: a question that says \"the diagram\" with no picture is thrown away. Different data in every question.",
    // The first sheet asked the same set-up again with new numbers, and drew some charts that could not be read (checked 2026-12-19).
    rev: 2,
  }),

  // ── Grade 3
  t(3, "Number", "Adding and subtracting fractions", "adding and subtracting fractions and mixed numbers", {
    guide:
      "Say the form of every answer: \"Give your answer in its simplest form\" or \"as a mixed number\". Cover these, one question each: same denominator; one denominator a multiple of the other; different denominators; subtract; add mixed numbers; subtract mixed numbers where you must borrow; a missing fraction; three fractions; and two contexts that use different fractions. Never the same fractions twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(3, "Number", "Multiplying and dividing fractions", "multiplying and dividing fractions and mixed numbers", {
    guide:
      "Say the form of every answer. Cover these, one question each: a fraction times a whole number; a fraction times a fraction; a mixed number times a fraction; two mixed numbers; a fraction divided by a whole number; a fraction divided by a fraction; a mixed number divided by a fraction; a fraction of a fraction in words; and two different contexts (one sharing, one scaling). No two of the same kind.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(3, "Number", "Estimating", "estimating answers by rounding each number to 1 significant figure", {
    guide:
      "Round each number to 1 significant figure and choose numbers that give easy mental arithmetic. Cover these, one question each: a product; a quotient; a sum and a product; a fraction with a sum on top; a square root; an estimate with a decimal less than 1 (÷ 0.48 → ÷ 0.5); whether an estimate is an over- or underestimate (ask for the estimate); an area or cost in context; and one context with money. No two of the same form.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(3, "Number", "Error intervals", "writing error intervals for rounded and truncated numbers using inequalities", {
    guide:
      "Cover these, one question each: rounded to the nearest whole number; to the nearest 10; to 1 decimal place; to 2 decimal places; to 1 significant figure; to 2 significant figures; truncated to a whole number; truncated to 1 decimal place; and one context with a measurement. Every one a different degree of accuracy, and the answer an inequality.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(3, "Number", "Percentages of amounts", "finding a percentage of an amount with and without a calculator"),
  t(3, "Number", "Percentage change", "increasing and decreasing by a percentage, and finding a percentage change", {
    guide:
      "Cover these, one question each: increase by a percentage; decrease by a percentage; the percentage increase from two values; the percentage decrease; a percentage profit; a percentage loss; a value after a sale and a price rise (not the same as the original); a multiplier (\"what single multiplier\"); and one context comparing two offers. Never the same base price twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(3, "Ratio", "Simplifying ratio", "writing and simplifying ratios, including with different units", {
    guide:
      "Cover these, one question each: simplify a two-part ratio (only one plain question of this kind); simplify a three-part ratio; a ratio with decimals (\"0.6 : 1.5\"); a ratio with fractions (\"2/3 : 5/6\"); a ratio with mixed units (\"1.2 kg : 300 g\", only one question of this kind); write a ratio in the form 1 : n, where n is a decimal; write a ratio in the form n : 1; a ratio from a context where the order matters (\"there are 12 boys and 18 girls: write the ratio of girls to boys\"); the fraction one part is of the whole from a ratio (\"boys : girls = 3 : 5: what fraction are girls?\"); a missing number in equivalent ratios (\"3 : 5 = 12 : ?\"); and, at exam level, two ratios combined (\"a : b = 2 : 3 and b : c = 4 : 5: find a : b : c\"). Every question has a different answer. Give a ratio answer as \"2:5\" with numbers in the order asked.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(3, "Ratio", "Sharing in a ratio", "sharing an amount in a given ratio and finding a total from one share", {
    guide:
      "Cover these, one question each: share a total in a two-part ratio (only one plain question of this kind); share a total in a three-part ratio; one share given, find the other share; one share given, find the total; the difference between two shares given, find a share or the total; a share written as a fraction (\"Amy gets 2/5 of the money: write the ratio of Amy's share to Ben's share\"); share an amount, then one person spends or gives some away and a new amount is asked; a ratio that changes when some are added (\"red : blue is 3 : 5; 6 more red are added and the ratio becomes 1 : 1: how many blue?\"); share where the answer must be whole items (counters, pupils); and, at exam level, a share found from a percentage or from a second ratio. A different context in every question, and every share a whole number or exact money.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(3, "Ratio", "Best buys", "comparing value for money using price per unit", {
    guide:
      "Cover these, one question each: compare two sizes by price per unit or per 100 g (only one question of this plain kind); compare by the amount per pound (\"how many grams do you get for £1?\"); compare three options; compare sizes in different units (kg and g, or litres and ml); a multi-buy offer (\"3 for the price of 2\"); a percentage discount against a bigger pack (\"20% off\"); a \"buy one, get one half price\" offer; the cheapest way to buy at least a given amount with whole packs, where the pack cheaper per unit is not the cheapest overall; how much cheaper per item or per 100 g the better buy is (a money answer); and, at exam level, two shops with different offers. When the answer is a choice, the answer is only the name of the option as the question gives it (\"the 500 g bag\", \"Shop B\"), never with a count added. Every comparison must have a clear winner, never a tie.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(3, "Ratio", "Exchange rates", "converting between currencies using an exchange rate", {
    guide:
      "Cover these, one question each: change pounds into another currency (multiply, only one question of this plain kind); change another currency into pounds (divide); a rate given the other way round (\"€1 = £0.86\"); change between two currencies that are not pounds, through pounds; work out the exchange rate from an amount changed; compare a price in two countries (which is cheaper, or by how much in pounds); a fee or commission taken off (\"a 2% fee\"); change money, spend some and change the rest back (only one question of this kind); a rounding to the nearest penny or cent, said in the question; and, at exam level, a two-step problem with two different rates (a bureau rate and a bank rate, which gives more?). Use realistic rates: £1 = €1.10 to €1.20, £1 = $1.20 to $1.30, £1 = ¥180 to ¥190. Give money answers with the currency sign (€36, $18.40).",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(3, "Algebra", "Substitution", "substituting positive and negative numbers into expressions and formulae", {
    guide:
      "Cover these, one question each: a positive number into an expression; a negative number; two letters at once; a power ($x^2$ with $x$ negative); a fraction or a division; a formula from science or money ($v = u + at$, $C = 15 + 2.5n$); a formula worked backwards to find a letter; and a context. Never the same expression twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(3, "Algebra", "Solving equations", "solving two-step equations and equations with brackets"),
  t(3, "Algebra", "Straight line graphs", "completing a table of values for y = mx + c and reading points from a line", {
    guide:
      "Cover these, one question each: complete a table of values; read the $y$ value for a given $x$ from the line; read the $x$ value for a given $y$; the gradient of a drawn line; the $y$-intercept; which of three equations a drawn line has; where two lines cross, read from the picture; whether a point lies on a line; and a context graph (a phone bill, a taxi fare) read both ways. Draw a line whenever the question reads from one.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(3, "Geometry", "Circles: area and circumference", "the area and circumference of circles and semicircles", {
    guide:
      "Cover these, one question each: the area from the radius; the area from the diameter; the circumference from the radius; the circumference from the diameter; the radius from the circumference; the radius from the area; a semicircle's area; a semicircle's perimeter (the curved part plus the diameter); and a context (a wheel turning, a round garden). Never the same circle twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    rev: 2,
  }),
  t(3, "Geometry", "Compound shapes", "the area and perimeter of shapes made from rectangles and triangles", {
    guide:
      "Every shape different: an L-shape with all its lengths given; an L-shape with one length to work out first; a rectangle with a smaller rectangle cut from one corner; a rectangle with a right-angled triangle on one side (lengths in words); a rectangle with a rectangular hole (lengths in words); and a context (a garden, a room). Ask for area in some questions and perimeter in others; in at least two a missing length must be worked out first.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    rev: 2,
  }),
  t(3, "Geometry", "Transformations", "describing reflections, rotations and translations, and the image of a point", {
    guide:
      "Cover these, one question each: translating a point by a column vector; reflecting a point in the x-axis; in the y-axis; in a line x = a or y = b; in y = x; rotating a point 90° about the origin; 180° about the origin; describing a single transformation fully (\"Reflection in the line x = 2\"); and one combined transformation. Say the point's position is rotated or reflected: a robot or person \"turning\" does not move.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    rev: 2,
  }),
  t(3, "Statistics", "Two-way tables and frequency trees", "completing two-way tables and frequency trees and using them", {
    guide:
      "Cover these, one question each: one missing cell in a two-way table; a row or column total; what fraction of everyone one cell is; a percentage from a table; a cell found in two steps (the cell needed first is also missing); a frequency tree with one count to find; a frequency tree built from fractions or percentages (\"3/5 of the 40 members are adults\"); a frequency tree's two-step count (as \"of those who…\"); a fraction \"of those who\" (\"what fraction of the boys walk?\", out of the boys, not everyone); and, at exam level, a two-way table built from several facts in words, asking for one cell. Work out the whole table first, then show it with \"?\" in the cells the pupil finds: never show the value asked for. Every row and column must add up to its total; check them before you write. Say that everyone is in exactly one group of each kind. Ask for one value per question, not \"complete the table\". Draw every frequency tree as a frequency tree picture (\"frequencies\": true), with an empty box (\"probability\": \"\") for each count the pupil must find and for the one asked for.",
    // The first sheet asked the same set-up again with new numbers, and drew some charts that could not be read (checked 2026-12-19).
    rev: 2,
  }),

  // ── Grade 4
  t(4, "Number", "Index laws", "multiplying and dividing powers, powers of powers and the zero index"),
  t(4, "Number", "Prime factors, HCF and LCM", "writing a number as a product of primes and finding the HCF and LCM", {
    guide:
      "One value per answer box. Cover these, one question each: a number as a product of primes in index form; another with a larger prime; the HCF from products of primes; the LCM from products of primes; the HCF of two numbers; the LCM of two numbers; the HCF of three numbers; a number from its prime factors; and two contexts, one HCF (cutting into equal pieces) and one LCM (two lights flashing). Never two LCMs of three numbers.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(4, "Number", "Compound interest and depreciation", "compound interest and depreciation over several years", {
    guide:
      "Cover these, one question each: one year's interest; compound interest over 2 years; over 3 years to the nearest penny; depreciation over 2 years; depreciation over several years; the multiplier for a rate; the total interest earned (not the final amount); compare simple and compound interest (ask for the difference); the year a value first falls below an amount; and one context. Never the same rate and number of years twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(4, "Algebra", "Expanding and factorising", "expanding single brackets and factorising into a single bracket", {
    guide:
      "Cover these, one question each: expand a bracket with a number outside; with a letter outside ($x(x + 3)$); with a negative outside; expand and simplify two brackets added; two brackets subtracted; factorise with a number; factorise with a letter ($x^2 + 5x$); factorise fully with both ($6x^2 + 9x$); and one context (a perimeter). Never the same rectangle twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(4, "Algebra", "Forming and solving equations", "forming an equation from a problem and solving it, including unknowns on both sides", {
    guide:
      "Cover these, one question each: \"I think of a number\"; an angle sum (angles in a triangle written in $x$); a perimeter; ages (\"Ali is three times as old as Ben\"); unknowns on both sides; brackets; a fraction ($\\frac{x+4}{3} = 5$); and money. Every answer different.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(4, "Algebra", "Inequalities", "solving linear inequalities and showing them on a number line", {
    guide:
      "Cover these, one question each: solve a one-step inequality; a two-step one; one with brackets; one where you divide by a negative and the sign turns round; a double inequality ($-3 < 2x + 1 \\le 7$); the whole numbers that satisfy a double inequality; write down the inequality a number line shows; and a context asking for the greatest or smallest whole number. The box takes the inequality or the number only: put no number-line description in the answer. In a context with money, say clearly how much is left to spend (\"has £26 left\") or the total budget.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(4, "Algebra", "Sequences and the nth term", "finding and using the nth term of a linear sequence", {
    guide:
      "Cover these, one question each: the next term; the nth term of an increasing sequence; of a decreasing sequence; a term from the nth term; whether a number is in the sequence (answer yes or no as the number of the term, or \"not in the sequence\" — prefer asking which term it is when it is); the first term over a value; the position of a term; and a context (patterns of tiles, seats in rows). No two sequences with the same difference.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(4, "Algebra", "Distance-time graphs", "reading distance-time graphs and working out speeds from them", {
    guide:
      "Draw each journey as a graph picture of its corner points in order, with \"joined\": true and no \"plots\", so the site joins them with straight lines. Start at (0, 0) unless the question says otherwise, show a stop as two points at the same distance, and label the axes with the units (\"Time (hours)\", \"Distance (km)\"). Put every corner on a whole number of a round step (2, 5, 10, 20...) so it can be read. Cover these, one question each: the speed of the first part; the time spent stopped; the speed of a later part; the total distance; the average speed for the whole journey; the fastest part; the speed on the way back; when two journeys on one graph meet; a speed in different units (km/h from km and minutes). Never ask the same part of the journey twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(4, "Geometry", "Pythagoras' theorem", "finding the hypotenuse or a shorter side of a right-angled triangle", {
    guide:
      "Cover these, one question each: the hypotenuse (only one plain question of this kind); a shorter side (only one plain question of this kind); the diagonal of a rectangle (only one question about a rectangle's diagonal); the height of an isosceles triangle from its sides; the length between two points from their coordinates; a ladder against a wall; whether a triangle with three given sides is right-angled (\"Yes\" or \"No\" is the answer); the perimeter of a right-angled triangle after finding a side; an answer as a surd in its simplest form; and, at exam level, two right-angled triangles sharing a side. Every triangle different, and no more than one 3-4-5 and one 5-12-13 triangle (or a multiple).",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    // The second sheet still asked the plain set-up again (checked 2026-12-19).
    rev: 3,
  }),
  t(4, "Geometry", "Angles in parallel lines", "alternate, corresponding and co-interior angles, with reasons", {
    guide:
      "Cover these, one question each: corresponding angles with numbers; alternate angles with numbers; co-interior angles with numbers; vertically opposite then a parallel-line fact; angles written in algebra that are equal, solving for $x$; angles in algebra that add to 180°; a triangle between two parallel lines (alternate angles, then the angle sum); and, for the hard and exam-style questions, two marked angles that need two facts in a row, such as $70°$ above-left at the top line and $x$ below-left at the bottom line (vertically opposite, then co-interior), or an angle found and then used on a straight line. Every question marks its angles at different corners from the others. A context (a road crossing railway tracks) at most once. Never ask for a reason: the answer is the angle or the value of $x$.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    // The second sheet still asked the plain set-up again (checked 2026-12-19).
    rev: 3,
  }),
  t(4, "Geometry", "Angles in polygons", "interior and exterior angles of polygons and regular polygons", {
    guide:
      "Every question about a different polygon. Cover these, one question each: the sum of the interior angles; one interior angle of a regular polygon; one exterior angle of a regular polygon; the number of sides from an exterior angle; a missing angle in an irregular polygon; angles written in algebra in a polygon, solving for $x$; two regular polygons meeting at a point (the angle left between them); a triangle made by a diagonal of a regular polygon (an isosceles triangle: find one of its angles); a context (a tiled floor, a fence); and, at exam level, the number of sides from the ratio of an interior angle to an exterior angle. No more than two questions ask for the number of sides.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    // The second sheet still asked the plain set-up again (checked 2026-12-19).
    rev: 3,
  }),
  t(4, "Geometry", "Volume of prisms and cylinders", "the volume of cuboids, prisms and cylinders", {
    guide:
      "Cover these, one question each: a cuboid; a triangular prism; a prism with a trapezium cross-section (its parallel sides and height on the picture); an L-shaped prism; a cylinder in terms of π (only one plain cylinder question); a missing length from a volume (the length labelled with a letter); litres from cm³ (1 litre = 1000 cm³); the time to fill a tank at a given rate; how many small boxes or cubes fit in a larger box; and, at exam level, water poured from one container into another, or a cylinder's height or radius from its volume. No more than two cylinders. Give every length in the words of the question, with its unit, including the height of a triangle or trapezium.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    // The second sheet still asked the plain set-up again (checked 2026-12-19).
    rev: 3,
  }),
  t(4, "Geometry", "Surface area", "the surface area of cuboids, prisms and cylinders", {
    guide:
      "Never two questions about the same shape. Cover these, one question each: a cube (only one cube); a cuboid; a triangular prism; a closed cylinder (only one closed cylinder); an open box with no lid; a missing length from a surface area; the cost of painting a cuboid or prism (not a cube); the curved surface alone of a cylinder (a label round a tin); an L-shaped prism; and, at exam level, the number of tins of paint needed (rounded up) or comparing the surface areas of two shapes.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    // The second sheet still asked the plain set-up again (checked 2026-12-19).
    rev: 3,
  }),
  t(4, "Geometry", "Bearings", "measuring and working out bearings, including back bearings", {
    guide:
      "These questions have no picture: the site cannot draw a compass bearing, so give everything in words. Cover these, one question each: the bearing of a compass direction (south-west, north-east); a back bearing (only one question of this kind); a bearing from an angle turned clockwise from north or from another direction; the angle between two bearings from the same point; the bearing of $C$ from $B$ in a journey of two legs, using the angles in the triangle; how far east or north a ship has travelled from its bearing and distance (trigonometry); the bearing back to the start from distances east and north (trigonometry); the bearing of one point from another on a coordinate grid; the distance between two ships that sail on bearings at right angles (Pythagoras); and, at exam level, a two-leg journey that needs the cosine rule. Write every bearing with three figures.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    // The second sheet still asked the plain set-up again (checked 2026-12-19).
    rev: 3,
  }),
  t(4, "Statistics", "Averages from frequency tables", "the mean, median and mode from frequency tables, including grouped data", {
    guide:
      "Cover these, one question each: the mode from a frequency table; the range from a frequency table; the total of all the values (sum of value × frequency, \"how many goals were scored altogether?\"); the median from a frequency table with an even total; the mean from a frequency table; the modal class of grouped data; the class containing the median of grouped data; an estimate of the mean from grouped data using midpoints; an estimate of the mean from grouped data with unequal class widths; and, at exam level, a missing frequency found from a given mean. Show each table as a table picture. When a mean is not a whole number or a short decimal, say how to give it (\"to 1 decimal place\"). Only one question asks for the plain mean of an ungrouped table, and only two ask for an estimated mean.",
    // The first sheet asked the same set-up again with new numbers, and drew some charts that could not be read (checked 2026-12-19).
    rev: 2,
  }),
  t(4, "Statistics", "Scatter graphs", "correlation, lines of best fit and making estimates", {
    guide:
      "Cover these, one question each: the type of correlation (positive, negative or none, answered in one or two words); which point is the outlier (give its coordinates as the answer); how many points have a value above a given amount; an estimate of y from x using the line of best fit; an estimate of x from y using the line of best fit (read across, then down); whether an estimate is interpolation or extrapolation (the one word is the answer); the value of y for a given x from a stated line of best fit equation; and, at exam level, two estimates from the line, combined (\"how much more would a 9-year-old car lose than a 3-year-old car?\"). A scatter graph is points with no labels and a line of best fit as a plot where one is used. Every point has whole-number coordinates. Each value read from the line must be a whole number at a whole-number x, so it sits where lines cross: keep the y axis to 40 or less, or else make every value read a multiple of 5. Label both axes with what they measure and the units. Never ask the pupil to draw, describe or explain.",
    // The first sheet asked the same set-up again with new numbers, and drew some charts that could not be read (checked 2026-12-19).
    rev: 2,
  }),
  t(4, "Probability", "Relative frequency", "relative frequency and expected outcomes", {
    guide:
      "Cover these, one question each: the relative frequency from a number of results (only one plain question of this kind); the expected number from a probability and a number of trials (only one question of this kind); the expected number from a fair dice or spinner (theory, not results); a missing frequency in a results table with a given relative frequency; whose estimate is more reliable, from two people's numbers of trials (the person's name is the answer); the best estimate from two people's results put together; the relative frequency of one outcome from a frequency table of several outcomes; whether a dice is biased, from results compared with the theory (\"Yes\" or \"No\" is the answer, with numbers given); the number of times an outcome happened, from a relative frequency and a number of trials; and, at exam level, the expected profit or loss of a fairground game over many plays. A different context in every question.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(
    4,
    "Number",
    "Set notation",
    "set language and notation: elements, the universal set, union, intersection and complement, n(A), and Venn diagrams with two or three sets",
    {
      boards: IGCSE,
      guide: "Say clearly whether a Venn diagram shows elements or the number of elements in each region. Cover these, one question each: list the elements of a set; the intersection; the union; the complement; n(A); n(A ∪ B) from a diagram; a missing region from a total; a three-set diagram; a probability from a diagram; and one context. No more than two \"missing region\" questions.",
      // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
      rev: 2,
    },
  ),

  // ── Grade 5
  t(5, "Ratio", "Direct and inverse proportion", "direct and inverse proportion problems, including recipes and workers", {
    guide:
      "Cover these, one question each: a recipe scaled for more people (only one question of this kind); the unitary method with a cost (\"7 pens cost £2.45: what do 12 pens cost?\"); workers and days, inverse (only one question of this kind); speed and time for a journey, inverse; y is directly proportional to x: find the formula's constant k, then y; y is directly proportional to x²; y is inversely proportional to x; which of two tables shows direct proportion (answer with the table's name); the effect on y of doubling or tripling x when y ∝ x² (\"y is multiplied by 4\"); and, at exam level, workers who change part-way through a job (only one question of this kind). A different context in every question.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(5, "Number", "Reverse percentages", "finding the original amount before a percentage change", {
    guide:
      "Cover these, one question each: original after a percentage decrease; after a percentage increase; with VAT at 20%; after a sale of 30%; after 12.5% off; the original from a percentage that is not a round number; the original after two changes; a percentage profit, then the cost price; and one context about wages. No more than two of each kind, and the hard questions need two steps.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(5, "Number", "Standard form", "writing numbers in standard form and calculating with them", {
    guide:
      "Cover these, one question each: a large number into standard form; a small decimal into standard form; standard form back to an ordinary number; order numbers in standard form; multiply; divide; add with different powers; subtract; a calculation on a calculator given in standard form; and one context (the mass of a planet, the size of a cell). No two of the same operation.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(5, "Ratio", "Speed, distance and time", "calculating speed, distance and time, including changing units", {
    guide:
      "Cover these, one question each: speed from distance and time (only one plain question of this kind); distance from speed and a time in hours and minutes; time from distance and speed, answered in hours and minutes (\"2 hours 15 minutes\"); change m/s into km/h; change km/h into m/s; the arrival time on a 24-hour clock (\"14:35\"); the speed of one section of a distance–time graph (a coordinate_graph of joined points, with whole-number corners on gridlines); the average speed of a whole journey made of two parts with different speeds; two people travelling towards each other, or one catching up (when or where they meet); and, at exam level, a journey with a stop and a speed limit or a target arrival time. Say how to round whenever an answer is not exact, and give the units.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(5, "Ratio", "Density and pressure", "density = mass ÷ volume and pressure = force ÷ area", {
    guide:
      "Cover these, one question each: density from mass and volume (only one plain question of this kind); mass from density and volume; volume from mass and density; density of a cuboid from its three lengths and its mass (only one cuboid density question); change a density between g/cm³ and kg/m³; the density of a mixture of two liquids or metals; pressure from force and area (only one plain question of this kind); force from pressure and area; area from force and pressure, with an area in cm² changed to m²; and, at exam level, the greatest or least pressure a cuboid makes resting on different faces. A picture of a cuboid shows all three lengths with their units (\"4 cm\"); a picture of a rectangle shows its two side lengths with units. Give a pressure in pascals (Pa) or N/m², as the question says.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(5, "Algebra", "Changing the subject", "rearranging formulae to change the subject", {
    guide:
      "Cover these, one question each: one step (add or take away); one step (divide); two steps; a formula with brackets; a formula with a fraction; a square root or a square ($A = \\pi r^2$, make $r$ the subject); the subject on both sides ($ax + b = cx + d$ form in letters); and a formula used afterwards to find a value. Every formula different.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(5, "Algebra", "Expanding double brackets", "expanding and simplifying two brackets", {
    guide:
      "Cover these, one question each: $(x + a)(x + b)$; $(x - a)(x + b)$; $(x - a)(x - b)$; a square $(x + a)^2$; the difference of two squares $(x + a)(x - a)$; $(ax + b)(cx + d)$; two products added or taken away; an expression to show equals another (\"find $k$\"); and a context where the expanded area is needed (not just a number substituted). Never the same pair of brackets twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(5, "Algebra", "Factorising quadratics", "factorising quadratics x² + bx + c and the difference of two squares", {
    guide:
      "Factorise, never solve: the answer is the factorised expression. Cover these, one question each: $x^2 + bx + c$ with both factors positive; with a negative constant; with both negative; the difference of two squares; a common factor taken out first, then a quadratic; a common factor then the difference of two squares; one with $x^2 - bx$ (factor $x$ only); and a context where an area is factorised to give the sides. Never the same factors twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(5, "Algebra", "Solving quadratics by factorising", "solving quadratic equations by factorising", {
    guide:
      "Ask for both solutions, and say so (\"give both solutions\"). Cover these, one question each: $x^2 + bx + c = 0$; one with a negative root; one that must be rearranged first; $x^2 = kx$ (one root is 0); the difference of two squares $= 0$; one with $ax^2$; one with brackets to expand first; and two contexts, different ones (an area, a number puzzle), where one root is rejected. Never the same quadratic twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(5, "Algebra", "Simultaneous equations", "solving linear simultaneous equations by elimination and substitution", {
    guide:
      "Cover these, one question each: add to eliminate; subtract to eliminate; multiply one equation first; multiply both; substitution ($y = 2x + 1$); one with negative answers; one with a fraction answer; and two contexts, different ones (tickets and costs, coins). Ask for both values, labelled (\"$x = \\ldots$, $y = \\ldots$\" or a point).",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(5, "Algebra", "Gradient and equation of a line", "the gradient of a line, y = mx + c and the equation of a line through two points", {
    guide:
      "Cover these, one question each: the gradient from two points; the gradient and intercept from an equation that must be rearranged ($2y = 6x + 4$); the equation from a gradient and the intercept; the equation from a gradient and a point; the equation through two points; a negative gradient; a fractional gradient; where a line crosses the $x$-axis; and one context formula from two data values. Never the same two points twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(5, "Geometry", "Arcs and sectors", "arc length and sector area", {
    guide:
      "These questions have no picture: the site cannot draw a sector or an arc, so give the radius and the angle in words. Cover these, one question each: an arc length (only one plain arc-length question); a sector area (only one plain sector-area question); the perimeter of a sector (two radii and the arc); the angle from an arc length; the angle from a sector area; the radius from a sector area; the perimeter of a semicircle or quarter circle; the area left when a sector is cut from a whole circle; a design made of arcs, its total length; and, at exam level, the radius from a sector's perimeter (an equation in r). Say whether to answer in terms of π or rounded, and to what accuracy.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    // The second sheet still asked the plain set-up again (checked 2026-12-19).
    rev: 3,
  }),
  t(5, "Geometry", "Similar shapes", "finding missing lengths in similar shapes using a scale factor", {
    guide:
      "Cover these, one question each: the scale factor from two corresponding sides; a missing side when scaling up (only one plain question of this kind); a missing side when scaling down, with a decimal answer; similar rectangles; whether two rectangles are similar (\"Yes\" or \"No\" is the answer, with both ratios in the method); one triangle inside another (\"D lies on AB and E lies on AC, and DE is parallel to BC\"), finding a side of the small triangle (only one question with this set-up); two triangles meeting at a point with parallel sides (an hourglass), finding a side; a perimeter of a similar shape from the scale factor; a context (a photo enlarged, a shadow); and, at exam level, a two-step problem: the scale factor from one pair of sides, then a length that is part of a side (AB = AD + DB). Every question a different shape and different numbers.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    // The second sheet still asked the plain set-up again (checked 2026-12-19).
    rev: 3,
  }),
  t(5, "Geometry", "Trigonometry", "SOH CAH TOA to find a missing side or angle in a right-angled triangle", {
    guide:
      "Cover these, one question each: a side with sin; a side with cos; a side with tan (only one question that multiplies by tan); the hypotenuse, where the pupil divides; an angle with sin⁻¹; an angle with cos⁻¹; an angle with tan⁻¹; an angle of elevation in a context; an angle of depression in a context; and, at exam level, two right-angled triangles that share a side (a length found in one, used in the other). Put the right angle at different corners in different questions. Before writing an answer, work it out yourself to 4 decimal places and round once (this is for you: never tell the pupil how many places to work to). Mark the right angle, and label the side or angle to find with the letter the question asks for.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    // The second sheet still asked the plain set-up again (checked 2026-12-19).
    rev: 3,
  }),
  t(5, "Geometry", "Exact trig values", "the exact values of sin, cos and tan of 0°, 30°, 45°, 60° and 90°", {
    guide:
      "Cover these, one question each: one exact value of sin or cos (only one question that asks for a single value); tan 30°, 45° or 60° used in an expression; a sum or product of exact values with a surd answer; an angle from its exact value (\"sin x = √3/2, x acute\"); a side of a 30-60-90 triangle without a calculator; a side of a 45-45-90 triangle without a calculator; a height from tan 60° or tan 30°; an expression simplified to a single fraction or surd; a context (a ramp, a roof); and, at exam level, two triangles or two exact values together (a perimeter or an area as a surd). Never the same triangle twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    // The second sheet still asked the plain set-up again (checked 2026-12-19).
    rev: 3,
  }),
  t(5, "Geometry", "Vectors", "adding, subtracting and multiplying column vectors", {
    guide:
      "Cover these, one question each: adding two column vectors; subtracting; multiplying by a number, including a negative one; a combination such as $2\\mathbf{a} - 3\\mathbf{b}$; the vector $\\overrightarrow{AB}$ from the coordinates of $A$ and $B$; finding a missing number in an equation of vectors ($\\mathbf{a} + k\\mathbf{b} = \\ldots$, find $k$); a vector parallel to another (find $p$ so that $\\begin{pmatrix}p\\\\6\\end{pmatrix}$ is a multiple of $\\begin{pmatrix}2\\\\3\\end{pmatrix}$); and one journey in a context. Every answer is either a column vector or one number.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(5, "Probability", "Tree diagrams", "tree diagrams for independent events and for events without replacement", {
    guide:
      "Cover these, one question each: two independent events, one path (only one plain question of this kind); without replacement, two picks (only one plain question of this kind); \"at least one\" by 1 − P(none); \"exactly one\" (two paths added); a missing branch probability (written \"x\" on the tree); a tree for events that are not counters (rain, then being late); a three-stage tree; the expected number of times from a tree (\"over 200 days, how many days is she late?\"); the same colour twice, without replacement; and, at exam level, a without-replacement problem with \"at least one\" or two colours of three. Draw every tree as a probability tree picture with the probabilities given; never show the path probabilities. At most two questions about counters in a bag. The question's words and the tree must agree: say how many picks are made.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(5, "Probability", "Venn diagrams", "Venn diagrams with two sets and the probabilities from them", {
    guide:
      "Cover these, one question each: how many are in exactly one of the two sets, or in at most one, from a Venn diagram (two regions added); a probability from a Venn diagram (only one plain question of this kind); P(A ∪ B); P(A ∩ B); P(A'), the complement; list the members of A ∩ B or A ∪ B from sets of numbers (a set answer such as {3, 6, 9}); complete a Venn diagram from words (the set sizes and the overlap) and then find a probability; a Venn diagram with x in a region, with x found from the total; a three-set Venn diagram, one region or a probability; and, at exam level, a Venn diagram from words with the region outside both sets needed. When the words give the set sizes, the picture shows only the overlap: the pupil works out the rest.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),

  // ── Grade 6
  t(6, "Number", "Recurring decimals to fractions", "converting recurring decimals into fractions", {
    guide:
      "Cover these, one question each: a single recurring digit; two recurring digits; three recurring digits; one digit before a single recurring digit; one digit before two recurring digits; a recurring decimal greater than 1; a fraction to a recurring decimal (\"write 5/11 as a decimal\"); the sum of two recurring decimals as a fraction; and one context. Never the same decimal twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(6, "Number", "Fractional and negative indices", "evaluating powers with fractional and negative indices", {
    guide:
      "Cover these, one question each: a negative index; a unit fraction index (a square root); a cube root index; a non-unit fraction index; a negative fraction index; a power of a fraction with a negative index; find the index ($2^x = \\frac{1}{8}$); simplify with letters; and one context. Never the same value twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(6, "Number", "The product rule for counting", "counting the number of ways using the product rule", {
    guide:
      "Cover these, one question each: two choices; three choices; codes with repeated digits; codes without repeats; numbers with a condition (odd, three digits); arrangements of letters; choosing a captain and vice-captain; a PIN with a first digit that cannot be 0; and one context with menus. Every answer different.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(6, "Number", "Repeated percentage change", "growth and decay over several steps using multipliers", {
    guide:
      "Every question has more than one step of change. Say how to round every answer (\"to the nearest penny\", \"to the nearest whole number\") and give a population as a whole number. Cover these, one question each: growth over 2 years; over 3 years; decay over 2 years; over 4 years; the multiplier; the number of years until a value doubles or halves; the original from the final value; two different rates in two years; and one context. Never the same rate twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(6, "Algebra", "Expanding triple brackets", "expanding and simplifying three brackets", {
    guide:
      "Cover these, one question each: three brackets $(x + a)(x + b)(x + c)$; with negatives; with a repeated bracket $(x + a)^2(x + b)$; a cube $(x + a)^3$; one with $ax$ terms; the coefficient of one term only (\"find the coefficient of $x^2$\"); an expansion to show equals another, finding a number; and one context (the volume of a box). No two with the same answer pattern.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(6, "Algebra", "Parallel and perpendicular lines", "the equations of parallel and perpendicular lines"),
  t(6, "Geometry", "Similar shapes: area and volume", "area and volume scale factors of similar shapes", {
    guide:
      "Cover these, one question each: an area from the length scale factor; a volume from the length scale factor; the length scale factor from an area ratio; the length scale factor from a volume ratio; an area from a volume ratio; a volume from an area ratio; a mass or a capacity from the volume scale (mass goes with volume); a surface area or paint needed from a length scale; a missing length from two volumes given as numbers (not as a ratio); and, at exam level, a context going from areas to volumes (tins, models, statues). No two questions that do the same step with the roles swapped. Give only the facts the question uses. Call a ratio a ratio and a scale factor a number. Use a volume ratio only for solids, and say whether the shape described is the smaller or the larger one. A picture only when two shapes are drawn.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    // The second sheet still asked the plain set-up again (checked 2026-12-19).
    rev: 3,
  }),
  t(6, "Geometry", "Circle theorems", "the circle theorems, with reasons", {
    guide:
      "Say in the question's words which arc a point lies on when it matters (\"C is on the major arc AB\"), and draw every chord the question uses. A diameter makes the angle in the semicircle 90°: check every angle you give against the theorems before you write it. Each question uses a different theorem: the angle at the centre is twice the angle at the circumference; the angle in a semicircle; angles in the same segment; opposite angles of a cyclic quadrilateral (only one question of this kind); a tangent meets a radius at 90°; two tangents from a point are equal; the alternate segment theorem (only one question of this kind). Also one question with angles in algebra (2x and x + 40) and one with an isosceles triangle made by two radii. The hard and exam-style questions use two theorems together, and every given angle is used.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    // The second sheet still asked the plain set-up again (checked 2026-12-19).
    rev: 3,
  }),
  t(6, "Statistics", "Cumulative frequency", "cumulative frequency tables and reading the median and quartiles", {
    guide:
      "Cover these, one question each: one cumulative frequency in the table (with \"?\"); the total frequency; the class containing the median from a table; the median read from a cumulative frequency graph; the lower or upper quartile read from the graph; the interquartile range from the graph; how many are below a value read from the graph; how many are above a value (the total minus the reading); and, at exam level, comparing with a second group whose median and interquartile range are given in words (\"how much greater is the second group's median?\"). Draw the graph as a cumulative frequency chart (\"cumulativePoints\"), starting at the lowest class boundary with cumulative frequency 0, one point at each upper class boundary. The page joins the points with straight lines, so make the total a multiple of 4 and every value read land exactly on a plotted point or exactly halfway along a straight piece between two points (check it). The graph prints none of its values: the pupil reads them. Never estimate the interquartile range from class midpoints.",
    // The first sheet asked the same set-up again with new numbers, and drew some charts that could not be read (checked 2026-12-19).
    rev: 2,
  }),
  t(6, "Statistics", "Box plots", "drawing and comparing box plots, the median and interquartile range", {
    guide:
      "Cover these, one question each: the median read from a box plot; the range; the interquartile range; the lower quartile from an ordered list of 11 or 15 values; the median and interquartile range compared with a second group given in words, asking which group has the higher median (a name) — only one question like this; which group is more consistent (smaller interquartile range), with both interquartile ranges to work out; what fraction of the group is above the upper quartile, or how many of a given number of people lie between the quartiles; the difference between two groups' medians; and, at exam level, a box plot drawn from a list of values with one value then read from it, asked as \"what is the interquartile range?\". A box plot picture shows one box plot, with whole-number values. To compare two groups, draw one and give the other group's lowest value, quartiles, median and highest value in the question's words. Never ask the pupil to draw a box plot or say whether someone is correct.",
    // The first sheet asked the same set-up again with new numbers, and drew some charts that could not be read (checked 2026-12-19).
    rev: 2,
  }),
  t(6, "Statistics", "Capture-recapture", "estimating a population with the capture-recapture method", {
    guide:
      "Cover these, one question each: the population estimate N = M × n ÷ m (one question of this plain kind); the number marked first, from the estimate and the second sample; the size of the second sample, from the estimate; the number of marked animals recaught; an estimate that is not a whole number, rounded to the nearest whole animal (say so); an estimate from a percentage (\"5% of the second sample were marked\"); the number of unmarked animals in the second sample; two estimates from two different days, with their mean or difference asked for; and, at exam level, a two-step problem (\"after the estimate, 30 more fish are added: how many fish are now in the lake?\" or the number of marked animals still to be caught). Different animals and places in every question. Never ask for an assumption or an explanation.",
    // The first sheet asked the same set-up again with new numbers, and drew some charts that could not be read (checked 2026-12-19).
    rev: 2,
  }),

  // ── Grade 7
  t(7, "Number", "Surds", "simplifying surds, multiplying them and rationalising the denominator", {
    guide:
      "Cover these, one question each: simplify a surd; add surds; multiply surds; expand a bracket with surds; expand two brackets with surds; rationalise a denominator with one surd; rationalise with $a + \\sqrt{b}$; a surd in a length (Pythagoras with an exact answer); and one context that asks for an exact length, never an exact amount of money. Never the same surd twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(7, "Number", "Upper and lower bounds", "upper and lower bounds of calculations", {
    guide:
      "One value per answer box, never a yes or no. Cover these, one question each: the upper bound of a rounded value; the lower bound; the upper bound of a sum; the lower bound of a difference; the upper bound of a product; the lower bound of a quotient (smallest over largest); a speed with bounds; a value to a suitable degree of accuracy; and one context. Say how to round every answer that is not exact.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),
  t(7, "Algebra", "The quadratic formula", "solving quadratic equations with the quadratic formula"),
  t(7, "Algebra", "Harder factorising", "factorising quadratics ax² + bx + c where a is not 1", {
    guide:
      "Factorise, never solve. Rising difficulty: $2x^2 + bx + c$ with all positive; with a negative constant; $ax^2 + bx + c$ where $a$ is 3, 4 or 6 with several factor pairs to try; a common factor first; the difference of two squares with a coefficient ($9x^2 - 25$); an expression to factorise that is given expanded (never \"expand then factorise\"); and one context (an area into length and width). Never the same pair of factors twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(7, "Algebra", "Algebraic fractions", "simplifying, adding and solving with algebraic fractions", {
    guide:
      "Cover these, one question each: simplify by cancelling a factor; simplify by factorising first (a quadratic over a quadratic); add two fractions; subtract; multiply; divide; solve an equation with fractions; solve one that leads to a quadratic (say \"give your answers in exact form\" if they are surds); and one context. No easy one-step equations: every question has an algebraic fraction.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(7, "Algebra", "Functions", "function notation, inverse functions and composite functions", {
    guide:
      "Cover these, one question each: $f(a)$ for a number; $f(a)$ with a negative or fraction; solve $f(x) = k$; a composite $fg(a)$; a composite $fg(x)$ as an expression; an inverse $f^{-1}(x)$; a value of the inverse; $f(x) = g(x)$ solved; and one context. Every answer different.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(7, "Algebra", "Iteration", "using an iteration formula to find approximate solutions", {
    guide:
      "Choose equations whose roots are not whole numbers, so iterating is the only way. Cover these: work out $x_1$ from $x_0$; work out $x_3$; the value an iteration settles to, to a stated number of decimal places (\"iterate until two answers agree to 2 d.p.\"); show a root lies between two numbers by a change of sign (ask for the two values of the function, or the interval); rearrange an equation into an iteration formula (ask for the formula); and one context. State the starting value and exactly which term or accuracy is wanted. Never the same formula twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(7, "Geometry", "Area of any triangle", "the area of a triangle as ½ab sin C", {
    guide:
      "Cover these, one question each: an area from two sides and the angle between them (only one plain question of this kind); an exact area using sin 30°, 45° or 60° (\"give your answer as a surd\"); an area with an obtuse angle; the angle from the area (only one question that finds an angle); a side from the area (only one question that finds a side); an isosceles triangle from its equal sides and the angle between them; a parallelogram; a regular hexagon split into triangles at its centre; a quadrilateral split by a diagonal; and, at exam level, the area after finding an angle with the cosine rule. No two answers the same.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    // The second sheet still asked the plain set-up again (checked 2026-12-19).
    rev: 3,
  }),
  t(7, "Geometry", "The sine rule", "using the sine rule to find a missing side or angle", {
    guide:
      "Choose triangles with only one possible shape. When finding an angle, the angle you give must be opposite the LONGER of the two sides you give, and the angle to find opposite the shorter: for example angle $A = 50°$, $BC = 12$ cm (opposite $A$) and $AC = 9$ cm, find angle $B$ (opposite $AC$). Then the angle found is acute and there is only one answer. Check that the angles add to 180° and that the longest side is opposite the largest angle. Before writing an answer, work it out yourself to 4 decimal places, then round once, to the accuracy the question asks for (this is for you, not words for the question). Cover these, one question each, every triangle different: a side from two angles and a side; a side where the third angle must be found first; an angle from two sides and an angle (only one plain question that finds an angle); a side opposite an obtuse angle; a context with two lighthouses or a ship's bearings; the height of a tower seen from two points (the sine rule, then right-angled trigonometry); a perimeter after finding two sides; and, at exam level, a problem with two triangles.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    // The second sheet still asked the plain set-up again (checked 2026-12-19).
    rev: 3,
  }),
  t(7, "Geometry", "The cosine rule", "using the cosine rule to find a missing side or angle", {
    guide:
      "Before writing an answer, work it out yourself with the cosine rule to 4 decimal places, round once and check it (this is for you: never tell the pupil how many places to work to). Every triangle different. Cover these, one question each: the third side with an acute angle between two sides; the third side with an obtuse angle; an acute angle from three sides; an obtuse angle from three sides; the largest angle of a triangle (the pupil chooses which angle); two ships leaving a port on given bearings (the angle between them found from the bearings first); the cosine rule then the area; the cosine rule then the sine rule for another angle; a quadrilateral split by a diagonal; and, at exam level, sides written in algebra (x, x + 2, ...) leading to an equation. Never a triangle that needs no cosine rule, such as an equilateral or right-angled one.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    // The second sheet still asked the plain set-up again (checked 2026-12-19).
    rev: 3,
  }),
  t(7, "Geometry", "3D Pythagoras and trigonometry", "Pythagoras and trigonometry in cuboids and pyramids", {
    guide:
      "Cover these, one question each: the space diagonal of a cuboid (only one question of this kind); the diagonal of one face; the angle between a space diagonal and the base; the height of a pyramid from its sloping edge (only one question of this kind); the angle between a pyramid's sloping edge and its base; the angle between a pyramid's sloping face and its base (through the midpoint of a base edge); the length from a corner to the midpoint of an edge; the longest pole that fits in a cylinder; and, at exam level, a wedge or triangular prism with the angle between a line and a plane. Say that a pyramid's top is directly above the centre of its base, and give a pyramid a square base. A cuboid's picture is labelled only with the lengths the question gives.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-17).
    // The second sheet still asked the plain set-up again (checked 2026-12-19).
    rev: 3,
  }),
  t(7, "Statistics", "Histograms", "frequency density and drawing and reading histograms with unequal widths", {
    guide:
      "Cover these, one question each: the frequency density of one class from a table; the frequency of one bar from the histogram (density × class width); the total frequency shown by a histogram; a missing frequency density in a table; a missing frequency in a table from a histogram bar; the number in part of a class (\"estimate how many took between 12 and 18 minutes\", assuming they are spread evenly); the class containing the median from a histogram; the number above a value that cuts through a class; the percentage of the total above a value; and, at exam level, an estimate of the mean from a histogram. Draw a histogram as a chart with \"classIntervals\" ({from, to, frequency}); the page draws each bar at frequency ÷ width on a density scale. Use unequal class widths in every histogram, and make every density a whole number or a half. No more than two questions that only multiply a density by a width.",
    // The first sheet asked the same set-up again with new numbers, and drew some charts that could not be read (checked 2026-12-19).
    rev: 2,
  }),
  t(7, "Probability", "Conditional probability", "conditional probability from tables, Venn diagrams and tree diagrams", {
    guide:
      "Cover these, one question each: from a two-way table (only one question of this kind); from a Venn diagram (only one question of this kind); the second pick given the first, without replacement; P(A | B) = P(A and B) ÷ P(B) with the probabilities given in words; from a frequency tree; whether two events are independent, from P(A), P(B) and P(A and B) (\"Yes\" or \"No\" is the answer); reversing a tree (\"given she was late, what is the probability it rained?\"); given that at least one is red, the probability both are red; conditional probability with x in a Venn diagram or table; and, at exam level, a two-stage problem from words alone. Every hard and exam question needs two steps or more. Give the answer form (\"as a fraction in its simplest form\") whenever the data are decimals.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-19).
    rev: 2,
  }),

  // ── Grades 8–9
  t(8, "Algebra", "Completing the square", "completing the square and using it to find turning points and solve equations", {
    guide:
      "Cover these, one question each: $x^2 + bx + c$ into $(x + p)^2 + q$ with $b$ even; with $b$ odd; with a negative $q$; $ax^2 + bx + c$ with $a$ not 1; the turning point from completed form; the minimum value; solving an equation by completing the square (exact form); and one context (a maximum height or area) different from any other. Never the same quadratic twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(8, "Algebra", "Quadratic inequalities", "solving quadratic inequalities", {
    guide:
      "Cover these, one question each: between the roots; outside the roots; with $\\le$ or $\\ge$; one to rearrange first; a non-monic quadratic; the difference of two squares; surd roots (say \"give your answer in exact form\"); the whole numbers that satisfy one; and a context. Never the same pair of roots twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(8, "Algebra", "Quadratic simultaneous equations", "solving a linear and a quadratic equation simultaneously", {
    guide:
      "Cover these, one question each: a line and $y = x^2$; a line and a quadratic with whole-number answers; a line and a circle $x^2 + y^2 = r^2$ with whole-number answers; a tangent line (one point only); one with surd answers (say \"give your answers in exact form\"); one where the line must be rearranged first; and two contexts that need two equations. Every question is a pair of equations. Give every pair as points or as labelled values.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(8, "Algebra", "Quadratic sequences", "finding the nth term of a quadratic sequence", {
    guide:
      "Cover these, one question each: the nth term of $n^2 + bn$; of $n^2 + bn + c$; of $2n^2 + \\ldots$; of $3n^2 + \\ldots$ or a negative $b$; a term from the nth term; the next two terms; whether a number is in the sequence (ask which term it is); and a pattern context (tiles, dots) where the sequence must be found from the first terms. Never the same second difference twice in a row.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(8, "Algebra", "Algebraic proof", "proving statements about odd, even and consecutive numbers with algebra", {
    guide:
      "A proof cannot be typed into an answer box. So each question sets up a proof and asks for the line it rests on: the expression simplified or factorised to show the fact. For example: \"Prove that the sum of three consecutive integers is always a multiple of 3. Write the sum of $n$, $n+1$ and $n+2$ in its simplest factorised form.\" Answer: $3(n+1)$. The answer is always that expression, never a sentence such as \"it is always even\". For a difference, say which is taken from which (\"the larger square minus the smaller\"). Consecutive odd numbers are $2n+1$ and $2n+3$. Every statement to prove must be true. At grade 8 to 9, use squares: the difference of the squares of two consecutive odd numbers; $(n+1)^2 - (n-1)^2$; $(2n+1)^2 - 1$ factorised fully; the sum of the squares of two consecutive integers written as $2(\\ldots) + 1$; a product of consecutive integers. No more than two questions on plain sums.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(8, "Algebra", "Graph transformations", "translations and reflections of y = f(x)", {
    guide:
      "Ask for answers \"in terms of $f$\" (\"Write the equation of the new graph in terms of $f$\"), or for the coordinates of a point after the transformation. Cover these, one question each: $y = f(x) + a$; $y = f(x + a)$; $y = -f(x)$; $y = f(-x)$; a point under $y = f(x - a) + b$; a point under a reflection; describe a transformation in words (\"translation by the vector ...\"); and a context. Never the same transformation twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(8, "Algebra", "Equation of a tangent to a circle", "the equation of a circle centred at the origin and the tangent at a point", {
    guide:
      "Say the form of every line's answer: \"Give your answer in the form $y = mx + c$\" or \"in the form $ax + by = c$ with $a$, $b$ and $c$ whole numbers\". Cover these, one question each: the radius of a circle from its equation; the equation of a circle from its radius; whether a point is on a circle; the gradient of a radius to a point; the gradient of the tangent there; the tangent's equation at a point; the point of contact from a tangent's equation; where a tangent crosses an axis; and a context. Never the same circle and point twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
  }),
  t(8, "Algebra", "Gradients and areas under graphs", "estimating gradients of curves and areas under velocity-time graphs", {
    guide:
      "A graph is drawn from one equation, so a velocity-time graph is one straight line or one curve (such as $v = 2t$), never a graph made of pieces. Label the axes with what they measure and the units, for example \"Time (s)\" and \"Velocity (m/s)\", so a distance comes out in metres. Never ask for an exact area under a curve or the exact gradient of a curve: a GCSE pupil estimates them. Ask instead: the gradient (acceleration) of a straight-line graph; the gradient of the chord between two points of a curve (\"the average acceleration from $t = 1$ to $t = 3$\"); the area under a straight-line graph (the distance travelled); an estimate of the area under a curve using a stated number of strips of equal width as trapezia (\"use 2 strips\"), whose answer is the exact trapezium sum; and what a gradient or an area means in a context. Never the same graph twice.",
    // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
    rev: 2,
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
        "These are the hardest probability questions on the Higher paper, not single events. Cover these, one question each: a bag of n counters with replacement leading to an equation (only one); without replacement, two picks, leading to a quadratic in n (only two questions about n counters in a bag, in all); probabilities written with x in a table that add to 1, then a probability found; P(A and B) for independent events in algebra (\"P(A) = x, P(B) = 2x and P(both) = 0.08\"); the product rule for counting (\"how many 4-digit codes have no digit repeated?\"); the probability of a code or arrangement from the product rule; a tree with x on its branches leading to a quadratic; a \"given that\" question with algebra; and, at exam level, a three-pick problem without replacement or a game played until someone wins. Every question needs two or more events or an equation. Never ask for the probability of one draw, one roll or one spin. An equation must lead to a quadratic or simpler, never a cubic.",
      // The first sheet was written as one-step questions a grade 3 pupil could do; the second asked "find n" seven times (checked 2026-12-19).
      rev: 3,
    },
  ),
  t(
    8,
    "Algebra",
    "Differentiation",
    "differentiating sums of powers of x, the gradient of a curve at a point, and finding and classifying turning points",
    {
      boards: IGCSE,
      guide: "Cover these, one question each: differentiate a sum of powers; one with a negative or fractional power; the gradient at a point; the point where the gradient is a given value; the turning points; whether a turning point is a maximum or minimum; the equation of the tangent at a point (\"in the form $y = mx + c$\"); and one optimisation in context. No two contexts the same.",
      // The first sheet asked the same set-up again with new numbers (checked 2026-12-18).
      rev: 2,
    },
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

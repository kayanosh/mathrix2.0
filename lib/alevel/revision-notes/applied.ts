/**
 * Revision notes for the Statistics and Mechanics topics (lib/alevel/syllabus.ts).
 * Format: lib/alevel/revision-notes/types.ts. Take g = 9.8 m s⁻².
 */
import type { TopicNotes } from "./types";

export const NOTES: Record<string, TopicNotes> = {
  // ── Statistics ────────────────────────────────────────────────────────────
  sampling: {
    ideas: [
      "A population is the whole set of items of interest. A census observes every member (accurate, but slow, costly and impossible if testing destroys items); a sample observes a subset, chosen from a sampling frame, a list of the sampling units.",
      "Simple random sampling: number every unit in the sampling frame and use random numbers to choose them, so every sample of size $n$ is equally likely. Systematic sampling: take every $k$th unit from a random start, where $k = \\dfrac{N}{n}$.",
      "Stratified sampling: split the population into groups (strata) and sample each in proportion to its size, taking $\\dfrac{\\text{stratum size}}{N} \\times n$ from each, then choose randomly within each stratum.",
      "Non-random methods: quota sampling (an interviewer fills a quota for each group, with no sampling frame needed, but the choice can be biased) and opportunity sampling (whoever is available: quick and cheap, but unlikely to be representative).",
      "Quantitative data are numbers and qualitative data are descriptions or categories. Discrete data take only particular values (such as shoe size); continuous data can take any value in a range (such as height) and are often grouped into classes.",
    ],
    mistakes: [
      "Writing \"pick people at random\" without saying how: number the sampling frame and use a random number generator to choose.",
      "Calling quota sampling random: it is like stratified sampling, but the interviewer chooses who to ask, so it is not random.",
      "Rounding the stratum sizes so that they no longer add up to the sample size $n$.",
    ],
  },

  "data-measures": {
    ideas: [
      "The mean is $\\bar{x} = \\dfrac{\\sum x}{n}$, or $\\bar{x} = \\dfrac{\\sum fx}{\\sum f}$ for a frequency table. For grouped data use the class midpoints, so the answer is an estimate. The mode (or modal class) is the most common value.",
      "The median is the middle value. For grouped data, estimate the median, quartiles and percentiles by linear interpolation within the class: the median is the $\\dfrac{n}{2}$th value, $Q_1$ the $\\dfrac{n}{4}$th and $Q_3$ the $\\dfrac{3n}{4}$th.",
      "Measures of spread: the range, the interquartile range $Q_3 - Q_1$ (the middle 50%, not affected by extreme values) and interpercentile ranges such as the 10th to 90th.",
      "Variance $\\sigma^2 = \\dfrac{\\sum x^2}{n} - \\bar{x}^2 = \\dfrac{S_{xx}}{n}$, where $S_{xx} = \\sum x^2 - \\dfrac{(\\sum x)^2}{n}$; for a frequency table use $\\dfrac{\\sum fx^2}{\\sum f} - \\bar{x}^2$. The standard deviation $\\sigma$ is its square root.",
      "Coding: if $y = \\dfrac{x - a}{b}$, then $\\bar{y} = \\dfrac{\\bar{x} - a}{b}$ and $\\sigma_y = \\dfrac{\\sigma_x}{b}$, so $\\bar{x} = a + b\\bar{y}$ and $\\sigma_x = b\\sigma_y$. Adding or subtracting does not change the spread.",
      "Use the median and IQR when the data are skewed or have outliers; the mean and standard deviation use every value, so they are affected by extremes.",
    ],
    mistakes: [
      "Using the class width or upper boundary instead of the class midpoint when estimating a mean.",
      "Forgetting to square $\\bar{x}$ in $\\dfrac{\\sum x^2}{n} - \\bar{x}^2$, or giving the variance when the standard deviation was asked for.",
      "Undoing the coding wrongly: the constant $a$ is added back to the mean but has no effect on the standard deviation.",
    ],
  },

  "data-presentation": {
    ideas: [
      "An outlier is often defined as a value more than $1.5 \\times$ IQR below $Q_1$ or above $Q_3$ (another rule is beyond $\\bar{x} \\pm 2\\sigma$); always use the rule the question gives. Cleaning data means removing errors and values that should not be there.",
      "A box plot shows the minimum, $Q_1$, the median, $Q_3$ and the maximum. Outliers are marked with crosses and the whiskers stop at the most extreme values that are not outliers.",
      "Cumulative frequency is plotted against the upper class boundary. Read the median at $\\dfrac{n}{2}$ and the quartiles at $\\dfrac{n}{4}$ and $\\dfrac{3n}{4}$ on the cumulative frequency axis.",
      "In a histogram, frequency density $= \\dfrac{\\text{frequency}}{\\text{class width}}$, so the area of each bar is proportional to its frequency. There are no gaps, because the data are continuous.",
      "To compare two data sets, compare a measure of location (median or mean) and a measure of spread (IQR or standard deviation), in the context of the question. If $Q_3 - Q_2 > Q_2 - Q_1$ the data are positively skewed.",
    ],
    pictures: [
      {
        picture: {
          type: "chart",
          chartType: "box_plot",
          boxPlot: { min: 12, q1: 20, median: 26, q3: 34, max: 44 },
          xLabel: "Time (minutes)",
        },
        caption:
          "$\\text{IQR} = 34 - 20 = 14$, so an outlier would be above $34 + 1.5 \\times 14 = 55$ or below $20 - 21 = -1$: there are none. $Q_3 - Q_2 = 8 > Q_2 - Q_1 = 6$, so the data are positively skewed.",
      },
      {
        picture: {
          type: "chart",
          chartType: "histogram",
          classIntervals: [
            { from: 0, to: 10, frequency: 10 },
            { from: 10, to: 15, frequency: 15 },
            { from: 15, to: 20, frequency: 20 },
            { from: 20, to: 30, frequency: 16 },
            { from: 30, to: 50, frequency: 8 },
          ],
          xLabel: "Time, t (minutes)",
          yLabel: "Frequency density",
        },
        caption:
          "Bar heights are frequency densities, not frequencies: the $15 \\leqslant t < 20$ bar has height $4$ and width $5$, so its area is the frequency, $4 \\times 5 = 20$.",
      },
    ],
    mistakes: [
      "Drawing bar heights as frequencies in a histogram with unequal class widths, instead of frequency densities.",
      "Plotting cumulative frequency at the class midpoints instead of the upper class boundaries.",
      "Comparing two distributions with numbers only, or with two measures of location, and no comment in context.",
    ],
  },

  correlation: {
    ideas: [
      "A scatter diagram shows bivariate data. Correlation describes how close the points are to a straight line: positive, negative or none, and strong or weak.",
      "Plot the explanatory (independent) variable on the $x$-axis and the response (dependent) variable on the $y$-axis.",
      "Correlation does not mean causation: two variables can be correlated because both depend on a third, or by chance.",
      "At AS you interpret a regression line you are given; you don't work one out. In the regression line of $y$ on $x$, $y = a + bx$, $b$ is the change in $y$ for each increase of 1 in $x$, and $a$ is the value of $y$ when $x = 0$ (only if that makes sense).",
      "If a scatter diagram shows separate groups of points (distinct sections of the population, such as weekdays and weekends), describe each group on its own: one description for all the points can mislead.",
      "Use the line of $y$ on $x$ only to estimate $y$ from $x$. Interpolation (inside the range of the data) is reliable; extrapolation (outside it) may not be, because the trend may not continue.",
    ],
    pictures: [
      {
        picture: {
          type: "coordinate_graph",
          xRange: [0, 9],
          yRange: [0, 8],
          plots: [{ equation: "y = 1.25 + 0.75x", fn: "1.25 + 0.75*x" }],
          points: [
            { point: { x: 1, y: 2.2 }, label: " " },
            { point: { x: 2, y: 2.45 }, label: " " },
            { point: { x: 3, y: 3.6 }, label: " " },
            { point: { x: 4, y: 4.45 }, label: " " },
            { point: { x: 5, y: 4.6 }, label: " " },
            { point: { x: 6, y: 6.05 }, label: " " },
            { point: { x: 7, y: 6.2 }, label: " " },
            { point: { x: 8, y: 7.45 }, label: " " },
          ],
          grid: true,
          xLabel: "x",
          yLabel: "y",
        },
        caption:
          "Strong positive correlation: the points lie close to a straight line sloping upwards. The regression line of $y$ on $x$ is $y = 1.25 + 0.75x$: $y$ rises by $0.75$ for each extra 1 in $x$.",
      },
    ],
    mistakes: [
      "Saying that correlation proves one variable causes the other.",
      "Extrapolating far outside the range of the data without saying the estimate may be unreliable.",
      "Using the regression line of $y$ on $x$ to estimate $x$ from a given $y$.",
    ],
  },

  "probability-y12": {
    ideas: [
      "The probability that $A$ does not happen is $1 - P(A)$. When the outcomes are equally likely, $P(A) = \\dfrac{\\text{number of outcomes in } A}{\\text{total number of outcomes}}$.",
      "In a Venn diagram the regions do not overlap, so they add up to 1 (or to the total). P($A$ or $B$) = $P(A) + P(B)$ − P($A$ and $B$): adding $P(A)$ and $P(B)$ counts the overlap twice.",
      "$A$ and $B$ are mutually exclusive if they cannot both happen: P($A$ and $B$) = 0, so P($A$ or $B$) = $P(A) + P(B)$ and the circles do not overlap.",
      "$A$ and $B$ are independent if one does not affect the other: P($A$ and $B$) = $P(A) \\times P(B)$. Use this to test for independence.",
      "On a tree diagram, multiply along the branches for 'and', and add the results of different paths for 'or'. The branches from any point add up to 1; without replacement, the second-stage probabilities change.",
    ],
    pictures: [
      {
        picture: {
          type: "venn_diagram",
          sets: [{ label: "A" }, { label: "B" }],
          regions: [
            { region: "A_only", value: "0.2" },
            { region: "A_and_B", value: "0.2" },
            { region: "B_only", value: "0.3" },
            { region: "neither", value: "0.3" },
          ],
        },
        caption:
          "The four regions add to 1. $P(A) = 0.4$, $P(B) = 0.5$ and P($A$ and $B$) = $0.2 = 0.4 \\times 0.5$, so $A$ and $B$ are independent; P($A$ or $B$) = $0.4 + 0.5 - 0.2 = 0.7$.",
      },
    ],
    mistakes: [
      "Adding $P(A) + P(B)$ for events that can happen together, which counts the overlap twice.",
      "Mixing up mutually exclusive (cannot happen together) with independent (do not affect each other).",
      "Keeping the same probabilities on the second branches of a tree when items are taken without replacement.",
    ],
  },

  "binomial-distribution": {
    ideas: [
      "A discrete random variable $X$ takes particular values, each with a probability; all the probabilities add up to 1. The distribution can be given as a table or a function, such as $P(X = x) = kx$; in a discrete uniform distribution every value is equally likely.",
      "$X \\sim \\mathrm{B}(n, p)$ models the number of successes when there is a fixed number $n$ of independent trials, each with two outcomes (success or failure) and the same probability of success $p$.",
      "$P(X = r) = \\dbinom{n}{r}p^r(1 - p)^{n - r}$ for $r = 0, 1, \\dots, n$.",
      "Calculators and tables give $P(X \\leqslant r)$. Use $P(X < r) = P(X \\leqslant r - 1)$, $P(X \\geqslant r) = 1 - P(X \\leqslant r - 1)$ and $P(a < X \\leqslant b) = P(X \\leqslant b) - P(X \\leqslant a)$.",
      "The mean of $\\mathrm{B}(n, p)$ is $np$ and the variance is $np(1 - p)$.",
    ],
    pictures: [
      {
        // A vertical line for each value, the usual picture of a discrete distribution.
        picture: {
          type: "graph",
          xRange: [-0.5, 6.5],
          yRange: [0, 0.36],
          curves: [],
          lines: [
            { from: [0, 0], to: [0, 0.047] },
            { from: [1, 0], to: [1, 0.187] },
            { from: [2, 0], to: [2, 0.311] },
            { from: [3, 0], to: [3, 0.276] },
            { from: [4, 0], to: [4, 0.138] },
            { from: [5, 0], to: [5, 0.037] },
            { from: [6, 0], to: [6, 0.004] },
          ],
          points: [
            { x: 0, y: 0.047, label: "0.047" },
            { x: 1, y: 0.187, label: "0.187" },
            { x: 2, y: 0.311, label: "0.311" },
            { x: 3, y: 0.276, label: "0.276" },
            { x: 4, y: 0.138, label: "0.138" },
            { x: 5, y: 0.037, label: "0.037" },
            { x: 6, y: 0.004, label: "0.004" },
          ],
          axes: { x: "x", y: "P(X = x)" },
          ticks: true,
        },
        caption:
          "The probabilities of $X \\sim \\mathrm{B}(6, 0.4)$, to 3 d.p.; they add to 1. The most likely value is $2$, near the mean $np = 2.4$.",
      },
    ],
    mistakes: [
      "Writing $P(X \\geqslant 4) = 1 - P(X \\leqslant 4)$ instead of $1 - P(X \\leqslant 3)$.",
      "Using a cumulative probability $P(X \\leqslant r)$ when the question asks for exactly $r$ successes.",
      "Listing the binomial conditions without putting them in the context of the question.",
    ],
  },

  "hypothesis-binomial": {
    ideas: [
      "The null hypothesis $H_0$ gives the value of the parameter that is assumed true, such as $H_0: p = 0.3$. The alternative $H_1$ says how it may have changed: $p < 0.3$ or $p > 0.3$ (one-tailed) or $p \\neq 0.3$ (two-tailed).",
      "The test statistic is $X \\sim \\mathrm{B}(n, p)$ with $p$ from $H_0$. Find the probability of a result at least as extreme as the one observed, such as $P(X \\geqslant x)$, and compare it with the significance level.",
      "The critical region is the set of values that would lead you to reject $H_0$; the critical value is the first value in it. The actual significance level is the probability of landing in the critical region when $H_0$ is true.",
      "One-tailed test: for $H_1: p > p_0$ find the smallest $c$ with $P(X \\geqslant c) \\leqslant \\alpha$; for $H_1: p < p_0$ find the largest $c$ with $P(X \\leqslant c) \\leqslant \\alpha$.",
      "Two-tailed test: halve the significance level and put $\\dfrac{\\alpha}{2}$ in each tail.",
      "Conclude in context and without certainty: \"there is sufficient evidence at the 5% level to reject $H_0$; there is evidence that the proportion has increased.\"",
    ],
    mistakes: [
      "Comparing $P(X = x)$ with the significance level instead of the tail probability $P(X \\geqslant x)$ or $P(X \\leqslant x)$.",
      "Forgetting to halve the significance level for a two-tailed test.",
      "Writing the hypotheses in terms of $X$ or a sample proportion instead of the population parameter $p$, or giving a definite conclusion such as \"this proves\".",
    ],
  },

  "regression-y13": {
    ideas: [
      "If $y = ab^x$, then $\\log y = \\log a + x\\log b$: plotting $\\log y$ against $x$ gives a straight line with gradient $\\log b$ and intercept $\\log a$.",
      "If $y = ax^n$, then $\\log y = \\log a + n\\log x$: plotting $\\log y$ against $\\log x$ gives a straight line with gradient $n$ and intercept $\\log a$.",
      "The product moment correlation coefficient $r = \\dfrac{S_{xy}}{\\sqrt{S_{xx}S_{yy}}}$ measures the strength of linear correlation, with $-1 \\leqslant r \\leqslant 1$; $r$ near $\\pm 1$ means strong correlation and $r$ near 0 means little linear correlation.",
      "To test for correlation in the population, use $H_0: \\rho = 0$ and $H_1: \\rho > 0$ or $\\rho < 0$ (one-tailed), or $\\rho \\neq 0$ (two-tailed), where $\\rho$ is the population correlation coefficient.",
      "Compare the sample $r$ with the critical value from the table for the sample size $n$ and the significance level: if $r$ is more extreme than it, reject $H_0$; there is evidence of correlation.",
    ],
    mistakes: [
      "Writing the hypotheses in terms of $r$ instead of the population parameter $\\rho$.",
      "Reading the intercept $c$ of $\\log y$ against $x$ as $a$, instead of $a = 10^c$.",
      "Using the one-tailed critical value in a two-tailed test.",
    ],
  },

  "conditional-probability": {
    ideas: [
      "Set notation: $A \\cap B$ is \"$A$ and $B$\", $A \\cup B$ is \"$A$ or $B$ or both\", $A'$ is \"not $A$\", and $A \\mid B$ is \"$A$ given $B$\".",
      "$P(A \\mid B) = \\dfrac{P(A \\cap B)}{P(B)}$, so $P(A \\cap B) = P(A \\mid B) \\times P(B)$.",
      "In a Venn diagram or two-way table, \"given $B$\" means restrict to $B$: $P(A \\mid B)$ is the part of $B$ that is also in $A$, divided by the whole of $B$.",
      "$P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$. $A$ and $B$ are independent exactly when $P(A \\mid B) = P(A)$, equivalently $P(A \\cap B) = P(A)P(B)$.",
      "The second-stage branches of a tree are conditional probabilities, $P(B \\mid A)$. To find $P(A \\mid B)$, add every path that ends in $B$ to get $P(B)$, then divide $P(A \\cap B)$ by it.",
    ],
    pictures: [
      {
        picture: {
          type: "probability_tree",
          rootLabel: "Condition, then test result",
          branches: [
            {
              event: "Condition",
              probability: "0.02",
              probabilityValue: 0.02,
              children: [
                { event: "Positive", probability: "0.95", probabilityValue: 0.95 },
                { event: "Negative", probability: "0.05", probabilityValue: 0.05 },
              ],
            },
            {
              event: "No condition",
              probability: "0.98",
              probabilityValue: 0.98,
              children: [
                { event: "Positive", probability: "0.1", probabilityValue: 0.1 },
                { event: "Negative", probability: "0.9", probabilityValue: 0.9 },
              ],
            },
          ],
          highlightPaths: [
            [0, 0],
            [1, 0],
          ],
          showOutcomeProbabilities: true,
        },
        caption:
          "$P(\\text{positive}) = 0.02 \\times 0.95 + 0.98 \\times 0.1 = 0.117$, so $P(\\text{condition} \\mid \\text{positive}) = \\dfrac{0.019}{0.117} = 0.162$ (3 s.f.): most positive results come from people without the condition.",
      },
    ],
    mistakes: [
      "Mixing up $P(A \\mid B)$ and $P(B \\mid A)$, dividing by $P(A)$ instead of $P(B)$.",
      "Dividing by the grand total instead of the total for the given event in a two-way table or Venn diagram.",
      "Assuming two events are independent without checking that $P(A \\cap B) = P(A)P(B)$.",
    ],
  },

  "normal-distribution": {
    ideas: [
      "$X \\sim \\mathrm{N}(\\mu, \\sigma^2)$ is a continuous, bell-shaped distribution, symmetrical about the mean $\\mu$, with points of inflection at $\\mu \\pm \\sigma$. About 68% of it lies within $\\sigma$ of the mean, 95% within $2\\sigma$ and 99.7% within $3\\sigma$; $P(X = a) = 0$.",
      "Find $P(a < X < b)$ with the normal cumulative function on your calculator; the inverse normal function gives the value $a$ with $P(X < a) = p$.",
      "The standard normal is $Z \\sim \\mathrm{N}(0, 1)$, with $Z = \\dfrac{X - \\mu}{\\sigma}$ and $\\Phi(z) = P(Z < z)$.",
      "To find an unknown $\\mu$ or $\\sigma$, standardise: $\\dfrac{a - \\mu}{\\sigma} = z$, where $z$ comes from the inverse normal for the given probability; two such equations are solved simultaneously.",
      "If $n$ is large and $p$ is close to 0.5, $\\mathrm{B}(n, p)$ is approximately $\\mathrm{N}(np, np(1 - p))$. Use a continuity correction: $P(X \\leqslant 10) \\approx P(Y < 10.5)$ and $P(X = 10) \\approx P(9.5 < Y < 10.5)$.",
      "For a sample of size $n$ from $\\mathrm{N}(\\mu, \\sigma^2)$, the sample mean is $\\bar{X} \\sim \\mathrm{N}\\left(\\mu, \\dfrac{\\sigma^2}{n}\\right)$: test $H_0: \\mu = \\mu_0$ by finding the probability of a sample mean at least as extreme as the one observed.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [-3.5, 3.5],
          yRange: [0, 0.45],
          curves: [{ expr: "exp(-x^2/2)/sqrt(2pi)" }],
          shade: { curve: 0, from: -1.96, toX: 1.96 },
          points: [
            { x: -1.96, y: 0, label: "−1.96" },
            { x: 1.96, y: 0, label: "1.96" },
          ],
          axes: { x: "z", y: "" },
        },
        caption:
          "The standard normal curve: the shaded area is $P(-1.96 < Z < 1.96) = 0.95$, so 2.5% lies in each tail. Area under the curve is probability.",
      },
    ],
    mistakes: [
      "Using the variance instead of the standard deviation when standardising: $\\mathrm{N}(50, 16)$ has $\\sigma = 4$.",
      "Leaving out the continuity correction, or moving it the wrong way, when approximating a binomial.",
      "Using $\\sigma$ instead of $\\dfrac{\\sigma}{\\sqrt{n}}$ for the standard deviation of a sample mean.",
    ],
  },

  // ── Mechanics ─────────────────────────────────────────────────────────────
  "modelling-units": {
    ideas: [
      "A mathematical model simplifies a real situation with assumptions; you solve the model, compare its predictions with reality, and refine the assumptions if they do not match.",
      "Common modelling words: particle (size ignored, mass at a point), light (mass ignored), inextensible (does not stretch), smooth (no friction), rough (friction acts), rigid (does not bend), uniform (mass spread evenly), and air resistance ignored.",
      "SI units: mass in kilograms (kg), length in metres (m), time in seconds (s). Derived units: velocity in m s⁻¹, acceleration in m s⁻², force in newtons, where $1\\text{ N} = 1\\text{ kg m s}^{-2}$. Weight is $W = mg$.",
      "A scalar has size only (distance, speed, mass, time); a vector has size and direction (displacement, velocity, acceleration, force).",
      "For $\\mathbf{v} = a\\mathbf{i} + b\\mathbf{j}$, the magnitude is $|\\mathbf{v}| = \\sqrt{a^2 + b^2}$ and the direction makes an angle $\\theta$ with $\\mathbf{i}$, where $\\tan\\theta = \\dfrac{b}{a}$. Speed is the magnitude of velocity.",
    ],
    mistakes: [
      "Mixing up mass and weight: a 5 kg mass has weight $5g = 49$ N.",
      "Giving a speed when a velocity is asked for, or a distance when a displacement is asked for.",
      "Forgetting to convert units, such as km h⁻¹ to m s⁻¹ (divide by 3.6) or grams to kilograms.",
    ],
  },

  "constant-acceleration": {
    ideas: [
      "On a displacement–time graph the gradient is the velocity. On a velocity–time graph the gradient is the acceleration and the area under the graph is the displacement (area below the $t$-axis is negative displacement).",
      "The suvat formulae, for constant acceleration only: $v = u + at$, $s = ut + \\frac{1}{2}at^2$, $s = vt - \\frac{1}{2}at^2$, $v^2 = u^2 + 2as$ and $s = \\left(\\dfrac{u + v}{2}\\right)t$.",
      "List $s$, $u$, $v$, $a$ and $t$, mark the three you know and the one you want, and choose the formula that links those four. Choose a positive direction first and stick to it.",
      "Vertical motion under gravity: the acceleration is $9.8$ m s⁻² downwards, so $a = -9.8$ if up is positive. At the highest point $v = 0$.",
      "If the direction of motion changes, the total distance travelled is not the same as the displacement: split the journey where $v = 0$.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [0, 8],
          yRange: [0, 20],
          curves: [{ expr: "4 + 2x", domain: [0, 6] }],
          lines: [{ from: [6, 0], to: [6, 16] }],
          shade: { curve: 0, from: 0, toX: 6 },
          points: [
            { x: 0, y: 4, label: "u = 4" },
            { x: 6, y: 16, label: "v = 16" },
          ],
          axes: { x: "t (s)", y: "v (m s⁻¹)" },
          ticks: true,
        },
        caption:
          "Speeding up from 4 to 16 m s⁻¹ in 6 s: the gradient is $a = \\dfrac{16 - 4}{6} = 2$ m s⁻², and the shaded area is $s = \\dfrac{4 + 16}{2} \\times 6 = 60$ m, which is the formula $s = \\left(\\dfrac{u + v}{2}\\right)t$.",
      },
    ],
    mistakes: [
      "Mixing signs, such as taking up as positive but using $a = +9.8$ for an object moving under gravity.",
      "Using the suvat formulae when the acceleration is not constant.",
      "Giving the displacement when the question asks for the total distance travelled.",
    ],
  },

  "forces-motion": {
    ideas: [
      "Newton's first law: a body stays at rest or moves with constant velocity unless a resultant force acts. Second law: $F = ma$, where $F$ is the resultant force. Third law: if A exerts a force on B, B exerts an equal and opposite force on A.",
      "A force diagram shows every force on the body: weight $mg$ downwards, the normal reaction $R$ perpendicular to the surface, tension or thrust along a string or rod, friction, resistance and any driving force.",
      "Forces are vectors: the resultant is their vector sum, and $\\mathbf{F} = m\\mathbf{a}$ works in $\\mathbf{i}$, $\\mathbf{j}$ form. A body is in equilibrium when the resultant force is zero.",
      "Connected particles (such as a car towing a trailer) have the same acceleration. Use the whole system to find the acceleration, where the internal tension cancels, then one particle on its own to find the tension.",
      "Over a smooth pulley with a light inextensible string, the tension is the same on both sides and both particles have the same size of acceleration. Write $F = ma$ for each particle in its own direction of motion.",
    ],
    pictures: [
      {
        picture: { type: "forces", body: "pulley", masses: ["A: 3 kg", "B: 5 kg"] },
        caption:
          "B falls and A rises. For B: $5g - T = 5a$; for A: $T - 3g = 3a$. Adding gives $2g = 8a$, so $a = 2.45$ m s⁻² and $T = 3(g + a) = 36.75$ N.",
      },
    ],
    mistakes: [
      "Putting the tension into the equation for the whole system, where it cancels out.",
      "Writing the mass $m$ instead of the weight $mg$ in a vertical equation of motion.",
      "Forgetting that once a particle hits the ground the string goes slack, and the other particle then moves with no tension.",
    ],
  },

  "variable-acceleration": {
    ideas: [
      "When displacement, velocity or acceleration is given as a function of time, the suvat formulae do not apply: use calculus.",
      "Differentiate to go down: $v = \\dfrac{ds}{dt}$ and $a = \\dfrac{dv}{dt} = \\dfrac{d^2s}{dt^2}$.",
      "Integrate to go up: $v = \\displaystyle\\int a\\,dt$ and $s = \\displaystyle\\int v\\,dt$, then use the starting conditions (such as $s = 0$ when $t = 0$) to find the constant.",
      "Displacement is greatest or least when $v = 0$, and velocity is greatest or least when $a = 0$.",
      "The displacement from $t = t_1$ to $t = t_2$ is $\\displaystyle\\int_{t_1}^{t_2} v\\,dt$. For the distance travelled, split the integral where $v = 0$ and add the sizes of the parts.",
    ],
    mistakes: [
      "Using suvat when the acceleration depends on $t$.",
      "Leaving out the constant of integration, or assuming it is always zero.",
      "Integrating $v$ across a time when it changes sign and calling the answer the distance travelled.",
    ],
  },

  moments: {
    ideas: [
      "The moment of a force about a point is force $\\times$ perpendicular distance from the point to the line of action of the force, in N m, and turns clockwise or anticlockwise. For a force at angle $\\theta$ to a rod, at distance $d$ along it, the moment is $Fd\\sin\\theta$.",
      "The resultant moment is the sum of the moments, taking one sense (say anticlockwise) as positive.",
      "A rigid body is in equilibrium when the resultant force is zero and the resultant moment about every point is zero. Take moments about a point where an unknown force acts, to remove it from the equation.",
      "The weight of a uniform rod acts at its midpoint, its centre of mass; for a non-uniform rod the centre of mass is given or must be found.",
      "When a rod resting on two supports is on the point of tilting about one of them, the reaction at the other support is zero.",
    ],
    mistakes: [
      "Using the distance along the rod instead of the perpendicular distance for a force at an angle.",
      "Forgetting the weight of the rod itself, acting at its centre of mass.",
      "Setting the reaction to zero at the wrong support when a rod is about to tilt.",
    ],
  },

  "forces-friction": {
    ideas: [
      "A force $F$ at angle $\\theta$ to the horizontal has components $F\\cos\\theta$ horizontally and $F\\sin\\theta$ vertically. Resolve in two perpendicular directions.",
      "On a slope at angle $\\alpha$, resolve parallel and perpendicular to the slope: the weight has component $mg\\sin\\alpha$ down the slope and $mg\\cos\\alpha$ into the slope.",
      "Friction acts along the surface, opposing motion or the tendency to move, and $F \\leqslant \\mu R$. $F = \\mu R$ when the body is moving or in limiting equilibrium (on the point of moving); a smooth surface has $\\mu = 0$.",
      "Find $R$ first by resolving perpendicular to the surface, then use $F = \\mu R$ and $F = ma$ (or resultant $= 0$) along the surface.",
    ],
    pictures: [
      {
        picture: {
          type: "forces",
          body: "block",
          slope: 30,
          slopeLabel: "α",
          forces: [
            { label: "R", angle: 120 },
            { label: "F", angle: 30 },
            { label: "mg", angle: 270 },
          ],
        },
        caption:
          "A block at rest on a rough slope. Perpendicular to the slope, $R = mg\\cos\\alpha$; along it, friction holds the block up: $F = mg\\sin\\alpha$, with $F \\leqslant \\mu R$.",
      },
    ],
    mistakes: [
      "Taking $R = mg$ on a slope, or when another force has a component perpendicular to the surface.",
      "Using $F = \\mu R$ when the body is not moving and not on the point of moving.",
      "Drawing friction in the wrong direction: it opposes the way the body moves, or would move.",
    ],
  },

  projectiles: {
    ideas: [
      "Treat horizontal and vertical motion separately; time is the link between them. Horizontally the velocity is constant; vertically the acceleration is $g = 9.8$ m s⁻² downwards.",
      "A projectile launched with speed $u$ at angle $\\alpha$ above the horizontal has components $u\\cos\\alpha$ horizontally and $u\\sin\\alpha$ vertically. Projected horizontally, its initial vertical velocity is 0.",
      "On level ground: time of flight $\\dfrac{2u\\sin\\alpha}{g}$, greatest height $\\dfrac{u^2\\sin^2\\alpha}{2g}$ and range $\\dfrac{u^2\\sin 2\\alpha}{g}$, which is greatest when $\\alpha = 45^\\circ$. Derive these if asked to show them.",
      "The path is $y = x\\tan\\alpha - \\dfrac{gx^2}{2u^2}(1 + \\tan^2\\alpha)$, found by eliminating $t$ and using $\\sec^2\\alpha = 1 + \\tan^2\\alpha$.",
      "At time $t$ the speed is $\\sqrt{v_x^2 + v_y^2}$ and the direction of motion is at $\\tan^{-1}\\left(\\dfrac{v_y}{v_x}\\right)$ to the horizontal. At the highest point $v_y = 0$.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [0, 42],
          yRange: [0, 14],
          curves: [{ expr: "1.225x - 4.9x^2/144", domain: [0, 36] }],
          points: [
            { x: 18, y: 11.025, label: "(18, 11.025)" },
            { x: 36, y: 0, label: "(36, 0)" },
          ],
          axes: { x: "x (m)", y: "y (m)" },
        },
        caption:
          "Launched with components 12 m s⁻¹ across and 14.7 m s⁻¹ up: $v_y = 0$ at $t = 1.5$ s, at height $\\dfrac{14.7^2}{2 \\times 9.8} = 11.025$ m, and it lands at $t = 3$ s, $12 \\times 3 = 36$ m away.",
      },
    ],
    mistakes: [
      "Using the speed $u$ in a vertical or horizontal equation instead of its component.",
      "Giving the horizontal motion an acceleration, or forgetting that $g$ acts downwards.",
      "Quoting the range or greatest-height formula when the question says \"show that\".",
    ],
  },

  "applications-forces": {
    ideas: [
      "A particle in equilibrium has zero resultant force: resolve in two perpendicular directions and set each total to zero, then solve the equations.",
      "In limiting equilibrium $F = \\mu R$. Friction acts up the slope if the body is about to slide down, and down the slope if a force is about to push it up.",
      "A rigid body in equilibrium (such as a ladder) needs: resolve horizontally, resolve vertically, and take moments about a point. A smooth wall gives a reaction perpendicular to the wall and no friction.",
      "On an inclined plane, resolve perpendicular to the slope to find $R$, then use $F = ma$ parallel to the slope, remembering $mg\\sin\\alpha$ and any friction.",
      "For a particle on a slope or table joined over a smooth pulley to a hanging particle, write $F = ma$ for each particle separately: the tension and the size of the acceleration are the same for both.",
    ],
    mistakes: [
      "Putting friction in the wrong direction, especially when a pushing or pulling force could move the body either way.",
      "Putting friction at a wall that the question says is smooth, or forgetting friction at rough ground.",
      "Writing $R = mg\\cos\\alpha$ when an applied force has a component perpendicular to the slope.",
    ],
  },

  "further-kinematics": {
    ideas: [
      "With constant acceleration the suvat formulae work with vectors: $\\mathbf{v} = \\mathbf{u} + \\mathbf{a}t$ and $\\mathbf{r} = \\mathbf{r}_0 + \\mathbf{u}t + \\frac{1}{2}\\mathbf{a}t^2$.",
      "A projectile has $\\mathbf{a} = -g\\mathbf{j}$, so its position is $\\mathbf{r} = (u\\cos\\alpha)t\\,\\mathbf{i} + \\left((u\\sin\\alpha)t - \\frac{1}{2}gt^2\\right)\\mathbf{j}$ from the point of projection.",
      "Differentiate a vector by differentiating each component: $\\mathbf{v} = \\dfrac{d\\mathbf{r}}{dt} = \\dot{\\mathbf{r}}$ and $\\mathbf{a} = \\dfrac{d\\mathbf{v}}{dt} = \\ddot{\\mathbf{r}}$.",
      "Integrate a vector component by component, adding a constant vector $\\mathbf{c}$: $\\mathbf{v} = \\displaystyle\\int \\mathbf{a}\\,dt$ and $\\mathbf{r} = \\displaystyle\\int \\mathbf{v}\\,dt$. Find $\\mathbf{c}$ from the starting conditions.",
      "A particle moves parallel to $\\mathbf{i}$ when the $\\mathbf{j}$-component of its velocity is zero. The distance between two particles is $|\\mathbf{r}_A - \\mathbf{r}_B|$; speed is $|\\mathbf{v}|$.",
    ],
    mistakes: [
      "Forgetting the constant vector of integration, or giving it only one component.",
      "Giving the velocity vector when the question asks for the speed $|\\mathbf{v}|$.",
      "Using the constant acceleration formulae when the acceleration vector depends on $t$.",
    ],
  },
};

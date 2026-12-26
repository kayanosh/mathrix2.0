import type { SectionNotes } from "../types";

export const SECTIONS: SectionNotes = {
  // ── Year 12 ───────────────────────────────────────────────────────────────
  sampling: {
    "Populations and samples": {
      points: [
        "The population is every item you want to know about. A census collects data from all of them; a sample collects data from only some, and the results are used to say something about the whole population.",
        "A census gives a full, accurate picture but takes time and money, and it is impossible when testing destroys the item (such as testing how long batteries last). A sample is quicker and cheaper but may not represent the population, and larger samples usually represent it better.",
        "The sampling units are the individual items that could be chosen, and the sampling frame is the list of them that you choose from (such as a school's register of pupils).",
        "Two random samples from the same population usually give different results, because they contain different members: one sample of 50 voters may give 46% in favour of a plan and another 54%. Neither is a mistake, but they could lead to different conclusions. Larger random samples tend to vary less.",
      ],
      watchOut:
        "Time and cost are fair disadvantages of a census, but tie them to the context: \"it would take too long to ask all 24 000 adults\". If testing destroys the item, say so: \"testing every light bulb would leave none to sell\".",
    },
    "Random sampling": {
      points: [
        "In simple random sampling every sample of size $n$ is equally likely. Give every unit in the sampling frame a number, then use a random number generator to pick $n$ different numbers, ignoring repeats.",
        "Systematic sampling takes every $k$th unit from an ordered list, where $k = \\dfrac{N}{n}$, starting from a random unit among the first $k$. For $N = 600$ and $n = 30$, $k = 20$: pick a random start from 1 to 20, then take every 20th after it.",
        "A systematic sample can be biased if the list has a pattern that matches the interval: if 4 machines take turns to fill jars, every 20th jar comes from the same machine. It is not a simple random sample, because not every set of $n$ units can be chosen (two units next to each other in the list never are).",
        "Stratified sampling splits the population into groups (strata) and samples each in proportion to its size, choosing randomly within each stratum. A school of 300 boys and 200 girls, sample 40: take $\\dfrac{300}{500} \\times 40 = 24$ boys and $\\dfrac{200}{500} \\times 40 = 16$ girls.",
        "Simple random and systematic sampling both need a sampling frame; stratified sampling also needs to know which stratum each unit is in, but it reflects the population's make-up well.",
      ],
      watchOut:
        "Describe the method completely: say what is numbered, how the random numbers are produced, and how many are chosen. \"Choose 40 pupils at random\" is not a description of a method.",
    },
    "Non-random sampling": {
      points: [
        "In quota sampling the population is split into groups, like stratified sampling, and an interviewer keeps choosing people until each group's quota is filled. No sampling frame is needed, but the interviewer chooses who to ask, so it can be biased.",
        "Opportunity (convenience) sampling uses whoever is available when the data are collected, such as the first 20 people leaving a shop. It is quick and cheap, but unlikely to represent the population.",
        "Quota sampling is used when there is no list of the population (such as people in a town centre), and non-responses can simply be replaced by someone else in the same group.",
      ],
      watchOut:
        "Quota sampling is not random, even though it looks like stratified sampling: the difference is that in a stratified sample the members of each group are chosen at random from a sampling frame.",
    },
    "Types of data": {
      points: [
        "Quantitative data are numbers (such as mass); qualitative data are words or categories (such as eye colour).",
        "Discrete data can take only particular values, such as the number of siblings or shoe size. Continuous data can take any value in a range, such as height or time.",
        "Large data sets are often grouped into classes. If lengths are recorded to the nearest cm, the class \"10–14\" has class boundaries $9.5$ and $14.5$, so its width is $5$ and its midpoint is $12$.",
      ],
      watchOut:
        "Find class widths from the class boundaries, not the numbers printed: for lengths to the nearest cm, the class \"10–14\" is 5 wide, not 4.",
    },
    "The large data set": {
      points: [
        "Every board gives students a large data set to get to know before the exam. You do not learn its values and you do not take it in, but questions assume you know what it contains, so open your own board's from its website and explore it.",
        "Edexcel's is weather data from May to October in 1987 and 2015. The UK stations are Camborne, Heathrow, Hurn, Leeming and Leuchars; the overseas ones are Beijing, Jacksonville and Perth. Perth is in the southern hemisphere, so those months are its winter.",
        "Know the units and codes: temperature in $^\\circ$C, rainfall in mm, wind speed in knots, cloud cover in oktas (eighths of the sky, from $0$ to $8$). Rainfall of \"tr\" is a trace, less than $0.05$ mm, and is usually treated as $0$ in calculations. \"n/a\" means the reading is not available.",
        "Use the context when you interpret: stations further north are usually cooler, coastal ones are usually windier, and one month at one place cannot stand for the whole year or the whole country.",
        "To decide whether the data set can support a claim, check the place, the months and the years. It could be used to compare July at Heathrow in 1987 and 2015, but it says nothing about January, about the years in between, or about a town that is not one of its stations.",
      ],
      watchOut:
        "Edexcel's data set covers only May to October, so it cannot support a conclusion about winter in the UK or about a whole year. AQA, OCR A and OCR B (MEI) each use a different data set, and boards can change theirs: check which one your exam uses.",
    },
  },

  "data-measures": {
    "Measures of central tendency": {
      points: [
        "The mean is $\\bar{x} = \\dfrac{\\sum x}{n}$, the median is the middle value once the data are in order, and the mode is the most common value.",
        "For a grouped frequency table use the midpoint of each class as $x$ in $\\bar{x} = \\dfrac{\\sum fx}{\\sum f}$; the answer is only an estimate. Classes 10–20, 20–30, 30–40 with frequencies 8, 12, 5 give $\\bar{x} = \\dfrac{8 \\times 15 + 12 \\times 25 + 5 \\times 35}{25} = \\dfrac{595}{25} = 23.8$.",
        "Choose the measure that suits the data: the mean uses every value but is pulled by extreme values; the median is not affected by outliers; the mode is the only one that works for qualitative data.",
      ],
      watchOut:
        "With grouped data the mean is an estimate because the actual values inside each class are not known: say so if asked, and never use the class width or the upper boundary in place of the midpoint.",
    },
    "Other measures of location": {
      points: [
        "Quartiles split ordered data into quarters: $Q_1$ (lower), $Q_2$ (the median) and $Q_3$ (upper). Percentiles split it into hundredths, so the 10th percentile $P_{10}$ has 10% of the data below it.",
        "For a list of $n$ values, find $\\dfrac{n}{4}$ for $Q_1$: if it is not a whole number round up and take that value; if it is a whole number, take the midpoint of that value and the next. For $2, 4, 5, 7, 9, 10, 12, 15$, $\\dfrac{n}{4} = 2$, so $Q_1 = \\dfrac{4 + 5}{2} = 4.5$; similarly the median is $8$ and $Q_3 = 11$.",
        "For grouped data use linear interpolation within the class. With classes 10–20, 20–30, 30–40 and frequencies 8, 12, 5, the median is the $12.5$th value, which is $4.5$ values into the 20–30 class: $20 + \\dfrac{4.5}{12} \\times 10 = 23.75$.",
      ],
      watchOut:
        "In interpolation, start from the lower class boundary and count how far into the class you need to go (here $12.5 - 8 = 4.5$ of its $12$ values), not from the start of the data.",
    },
    "Measures of spread": {
      points: [
        "The range is the largest value minus the smallest. It is quick to find but depends entirely on the two extremes.",
        "The interquartile range $Q_3 - Q_1$ is the spread of the middle 50% of the data, so outliers do not affect it. For $2, 4, 5, 7, 9, 10, 12, 15$ it is $11 - 4.5 = 6.5$.",
        "An interpercentile range is the difference between two percentiles, such as the 10th to 90th, $P_{90} - P_{10}$, which covers the middle 80% of the data.",
      ],
      watchOut:
        "A measure of spread is a single number, the difference: give the IQR as $6.5$, not as the two quartiles $4.5$ and $11$.",
    },
    "Variance and standard deviation": {
      points: [
        "The variance measures spread about the mean: $\\sigma^2 = \\dfrac{\\sum (x - \\bar{x})^2}{n} = \\dfrac{\\sum x^2}{n} - \\bar{x}^2 = \\dfrac{S_{xx}}{n}$. The standard deviation $\\sigma$ is its square root and is in the same units as the data. Here $S_{xx} = \\sum (x - \\bar{x})^2 = \\sum x^2 - \\dfrac{(\\sum x)^2}{n}$.",
        "For $3, 5, 6, 8, 13$: $\\bar{x} = 7$ and $\\sum x^2 = 303$, so $\\sigma^2 = \\dfrac{303}{5} - 7^2 = 11.6$ and $\\sigma = \\sqrt{11.6} = 3.41$ (3 s.f.).",
        "To add, remove or correct a value, or join two sets, change the sums $\\sum x = n\\bar{x}$ and $\\sum x^2 = n(\\sigma^2 + \\bar{x}^2)$, and $n$, then start again. Removing 13 from the data above leaves $\\sum x = 35 - 13 = 22$ and $\\sum x^2 = 303 - 13^2 = 134$ for 4 values, so $\\bar{x} = 5.5$ and $\\sigma^2 = \\dfrac{134}{4} - 5.5^2 = 3.25$.",
        "For a frequency table use $\\sigma^2 = \\dfrac{\\sum fx^2}{\\sum f} - \\bar{x}^2$, with class midpoints for grouped data. Roughly, most of the data lie within two standard deviations of the mean.",
      ],
      watchOut:
        "In $\\dfrac{\\sum x^2}{n} - \\bar{x}^2$ square each value before adding ($\\sum x^2$, not $(\\sum x)^2$), and take the square root at the end if the standard deviation is asked for.",
    },
    Coding: {
      points: [
        "Coding replaces each value $x$ by $y = \\dfrac{x - a}{b}$ to make the numbers easier to work with. The mean is coded in the same way, $\\bar{y} = \\dfrac{\\bar{x} - a}{b}$, but the spread is only divided by $b$: $\\sigma_y = \\dfrac{\\sigma_x}{b}$.",
        "To decode, rearrange: $\\bar{x} = a + b\\bar{y}$ and $\\sigma_x = b\\sigma_y$. With $y = \\dfrac{x - 100}{5}$, $\\bar{y} = 2.4$ and $\\sigma_y = 1.2$, you get $\\bar{x} = 100 + 5 \\times 2.4 = 112$ and $\\sigma_x = 5 \\times 1.2 = 6$.",
        "Adding or subtracting a constant moves the data but does not change its spread; multiplying or dividing changes both. The variance scales by the square: $\\sigma_x^2 = b^2\\sigma_y^2$.",
      ],
      watchOut:
        "Do not add $a$ back on to the standard deviation: shifting every value by the same amount leaves the spread unchanged, so $\\sigma_x = b\\sigma_y$ only.",
    },
  },

  "data-presentation": {
    Outliers: {
      points: [
        "An outlier is a value that is very different from the rest of the data. A common rule says a value is an outlier if it is more than $1.5 \\times$ IQR below $Q_1$ or above $Q_3$.",
        "With $Q_1 = 12$ and $Q_3 = 18$, the IQR is $6$ and $1.5 \\times 6 = 9$, so outliers are values below $12 - 9 = 3$ or above $18 + 9 = 27$: a value of 30 is an outlier.",
        "Another rule uses the mean and standard deviation, such as values more than $2\\sigma$ from $\\bar{x}$. Cleaning data means removing values that are errors (such as a height of 17 m); a genuine extreme value should usually be kept.",
      ],
      watchOut:
        "Use the rule given in the question, and show the limits you worked out (here 3 and 27) before saying which values are outliers.",
    },
    "Cleaning data": {
      points: [
        "Cleaning data means dealing with missing values, errors and outliers before you calculate anything. Say what you did and why.",
        "A missing value (\"n/a\" or a blank) is left out, and the number of values $n$ goes down: it is not counted as $0$. For $12$, $15$, n/a, $18$ the mean is $\\dfrac{45}{3} = 15$, not $\\dfrac{45}{4}$.",
        "An error is a value that cannot be right, such as an age of $214$ or a cloud cover of $9$ oktas. Correct it if you can find the true value; otherwise remove it.",
        "An outlier is unusual but may be real. Remove it only with a reason, such as a faulty reading or a member of a different population. Removing a value far above the rest lowers the mean and the standard deviation, but changes the median very little.",
      ],
      watchOut:
        "Do not remove a value just because the outlier rule flags it. A genuine extreme value, such as the rainfall on a day with a storm, is part of the data and should usually stay.",
    },
    "Box plots": {
      points: [
        "A box plot shows five values: the lowest value, $Q_1$, the median, $Q_3$ and the highest value. The box covers the middle 50% of the data, with a line at the median.",
        "Outliers are plotted as crosses, and each whisker then stops at the most extreme value that is not an outlier. With $Q_1 = 12$, $Q_3 = 18$ and largest values $25$ and $30$, the upper limit is $27$, so $30$ is a cross and the whisker ends at $25$.",
        "Box plots are good for comparing data sets side by side on the same scale; the position of the median in the box shows skew.",
      ],
      watchOut:
        "The whisker ends at the largest data value that is not an outlier, not at the outlier limit itself: draw it to $25$, not to $27$.",
    },
    "Cumulative frequency": {
      points: [
        "Cumulative frequency is the running total of the frequencies. Plot each total at the upper class boundary, join the points with a smooth curve or straight lines, and start from the lower boundary of the first class at a cumulative frequency of 0.",
        "For a total of $n = 80$, read the median at a cumulative frequency of $40$, $Q_1$ at $20$ and $Q_3$ at $60$; the 90th percentile is at $72$.",
        "To estimate how many values lie above some value $x$, read the cumulative frequency at $x$ and subtract it from the total.",
      ],
      watchOut:
        "Plot at the upper class boundary, not the midpoint: the cumulative frequency counts every value up to the end of the class.",
    },
    Histograms: {
      points: [
        "A histogram shows grouped continuous data. The area of each bar is proportional to the frequency, so the height is the frequency density: $\\dfrac{\\text{frequency}}{\\text{class width}}$.",
        "A class $10 \\leqslant t < 15$ with frequency 30 has width 5, so its bar has height $\\dfrac{30}{5} = 6$. The estimated number of values from 12 to 15 is $3 \\times 6 = 18$.",
        "If the vertical axis has no scale, use one bar whose frequency you know to find how many values one unit of area stands for, then apply it to the others.",
        "Joining the midpoints of the tops of the bars with straight lines makes a frequency polygon. It shows the shape of the data, and two of them on the same axes make two sets easy to compare.",
      ],
      watchOut:
        "Read frequencies as areas, not heights: a bar of height 6 and width 5 stands for 30 values, not 6.",
    },
    "Comparing data": {
      points: [
        "Compare one measure of location (the median or the mean) and one measure of spread (the IQR or the standard deviation), and say what each means in context.",
        "Group A: median 24 minutes, IQR 8. Group B: median 30 minutes, IQR 5. \"On average Group B took longer, because its median is higher; Group B's times were more consistent, because its IQR is smaller.\"",
        "Use the median and IQR when there are outliers or the data are skewed, and the mean and standard deviation when the data are fairly symmetrical. Pair them correctly: median with IQR, mean with standard deviation.",
      ],
      watchOut:
        "Each comparison needs the numbers and a sentence in context: \"Group B's median is higher\" alone does not say what that means for the times.",
    },
  },

  correlation: {
    Correlation: {
      points: [
        "Bivariate data are pairs of values, such as temperature and ice creams sold, shown on a scatter diagram. The explanatory (independent) variable goes on the $x$-axis and the response (dependent) variable on the $y$-axis.",
        "Describe the correlation by its type and strength: positive (both increase together), negative (one increases as the other decreases) or none, and strong or weak according to how close the points are to a straight line.",
        "Correlation is not causation. Ice cream sales and drownings are positively correlated, but both increase in hot weather; neither causes the other.",
      ],
      watchOut:
        "When asked to interpret the correlation, write it in context (\"days with higher temperatures tend to have more ice creams sold\"), not just \"positive correlation\".",
    },
    "Linear regression": {
      points: [
        "The regression line of $y$ on $x$, $y = a + bx$, is the line of best fit used to estimate $y$ from $x$. At AS it is given to you, and you use and interpret it.",
        "The gradient $b$ is the change in $y$ for each increase of 1 in $x$. If ice creams sold $y = 20 + 4.5x$ where $x$ is the temperature in °C, then each extra degree goes with about 4.5 more ice creams sold.",
        "The intercept $a$ is the value the line gives for $y$ when $x = 0$. Say what that means in context: here, 20 ice creams sold at 0 °C. If $x = 0$ is outside the data (say the data ran from 10 °C to 25 °C), add that this is extrapolation, so it may not be reliable.",
        "To estimate, substitute: at 18 °C the line gives $y = 20 + 4.5 \\times 18 = 101$ ice creams.",
      ],
      watchOut:
        "Interpret $b$ as a rate in context, with units (\"4.5 more ice creams for each 1 °C rise\"), not just as \"the gradient of the line\".",
    },
    "Interpolation and extrapolation": {
      points: [
        "Interpolation is estimating within the range of the data, such as at 18 °C when the data ran from 10 °C to 25 °C. This is reliable if the correlation is strong.",
        "Extrapolation is estimating outside the range of the data, such as at 35 °C. It may not be reliable, because there is no evidence that the trend continues beyond the data.",
        "Only use the regression line of $y$ on $x$ to estimate $y$ for a given $x$; it is not designed for estimating $x$ from $y$.",
      ],
      watchOut:
        "When commenting on reliability, say whether the value is inside or outside the range of the data and give that range; an estimate far outside it is extrapolation and may be unreliable.",
    },
  },

  "probability-y12": {
    "Calculating probabilities": {
      points: [
        "A probability is a number from 0 (impossible) to 1 (certain). When all outcomes are equally likely, $P(A) = \\dfrac{\\text{outcomes in } A}{\\text{all outcomes}}$.",
        "For two fair dice there are $36$ equally likely outcomes; a total of 9 comes from $(3, 6), (4, 5), (5, 4), (6, 3)$, so P(total 9) $= \\dfrac{4}{36} = \\dfrac{1}{9}$. A sample space diagram lists them all.",
        "P(not $A$) $= 1 - P(A)$. This is often the quick way: P(at least one six in two throws) $= 1 - \\left(\\dfrac{5}{6}\\right)^2 = \\dfrac{11}{36}$.",
      ],
      watchOut:
        "Count ordered outcomes for two dice: a 4 and a 5 can happen as $(4, 5)$ or $(5, 4)$, so it counts twice in the 36.",
    },
    "Venn diagrams": {
      points: [
        "A Venn diagram shows events as circles inside a rectangle that represents every outcome. Its regions do not overlap, so their probabilities (or frequencies) add up to 1 (or the total).",
        "Fill it in from the middle outwards. If $P(A) = 0.5$, $P(B) = 0.4$ and P($A$ and $B$) $= 0.15$: the overlap is $0.15$, $A$ only is $0.35$, $B$ only is $0.25$, and outside both is $1 - 0.75 = 0.25$.",
        "Read probabilities by adding regions: P($A$ or $B$) $= 0.35 + 0.15 + 0.25 = 0.75$, which agrees with $P(A) + P(B) -$ P($A$ and $B$).",
      ],
      watchOut:
        "Put $P(A) = 0.5$ as the whole circle, not the \"$A$ only\" region: subtract the overlap first, or the regions will add to more than 1.",
    },
    "Mutually exclusive and independent events": {
      points: [
        "Mutually exclusive events cannot happen at the same time: P($A$ and $B$) $= 0$, so P($A$ or $B$) $= P(A) + P(B)$. In a Venn diagram the circles do not overlap.",
        "Independent events do not affect each other's probability: P($A$ and $B$) $= P(A) \\times P(B)$.",
        "If $A$ and $B$ are independent, so are \"not $A$\" and \"not $B$\": P($A$ but not $B$) $= P(A)(1 - P(B))$ and P(neither) $= (1 - P(A))(1 - P(B))$. With $P(A) = 0.3$ and $P(B) = 0.6$, P(neither) $= 0.7 \\times 0.4 = 0.28$.",
        "To test for independence, compare P($A$ and $B$) with $P(A) \\times P(B)$. With $P(A) = 0.5$, $P(B) = 0.4$ and P($A$ and $B$) $= 0.15$: $0.5 \\times 0.4 = 0.2 \\neq 0.15$, so $A$ and $B$ are not independent.",
        "Independence can give you an equation. If $A$ and $B$ are independent, $P(A) = 0.4$ and P($A$ or $B$) $= 0.7$, let $P(B) = b$: then $0.4 + b - 0.4b = 0.7$, so $0.6b = 0.3$ and $b = 0.5$.",
      ],
      watchOut:
        "Do not confuse the two ideas: mutually exclusive means they cannot both happen (overlap 0); independent means the overlap equals $P(A) \\times P(B)$. Show the multiplication when testing.",
    },
    "Tree diagrams": {
      points: [
        "A tree diagram shows two or more events in order. The probabilities on the branches from any one point add up to 1.",
        "Multiply along a path for one outcome, then add paths for \"or\". Taking two balls without replacement from 5 red and 3 blue: P(both red) $= \\dfrac{5}{8} \\times \\dfrac{4}{7} = \\dfrac{5}{14}$.",
        "P(one of each colour) needs both orders: $\\dfrac{5}{8} \\times \\dfrac{3}{7} + \\dfrac{3}{8} \\times \\dfrac{5}{7} = \\dfrac{30}{56} = \\dfrac{15}{28}$.",
      ],
      watchOut:
        "Without replacement, the second set of branches changes: after one red ball is taken there are 4 red out of 7, not 5 out of 8.",
    },
  },

  "binomial-distribution": {
    "Probability distributions": {
      points: [
        "A random variable $X$ has a numerical value that depends on chance. It is discrete if it can only take particular values; its probability distribution lists every value with its probability, and the probabilities add up to 1.",
        "A distribution may be given as a function. If $P(X = x) = kx$ for $x = 1, 2, 3, 4$, then $k + 2k + 3k + 4k = 1$, so $k = 0.1$, and $P(X \\geqslant 3) = 0.3 + 0.4 = 0.7$.",
        "In a discrete uniform distribution every value is equally likely, such as the score on a fair die, where $P(X = x) = \\dfrac{1}{6}$ for $x = 1, 2, \\dots, 6$.",
        "For a continuous variable, probability is an area. In a histogram, the share of the total area above an interval estimates the probability of being in it: if 30 of 120 waiting times are from 5 to 10 minutes, the estimate is $\\dfrac{30}{120} = 0.25$. For a smooth curve the total area is $1$, and $P(a < X < b)$ is the area under it from $a$ to $b$.",
      ],
      watchOut:
        "Use \"the probabilities add up to 1\" to find an unknown, and check which values $x$ can take: $P(X > 2)$ for $x = 1, 2, 3, 4$ means $P(X = 3) + P(X = 4)$ only.",
    },
    "The binomial distribution": {
      points: [
        "$X \\sim \\mathrm{B}(n, p)$ counts the number of successes when there is a fixed number $n$ of trials, each trial is a success or a failure, the trials are independent, and the probability of success $p$ is the same each time.",
        "$P(X = r) = \\dbinom{n}{r}p^r(1 - p)^{n - r}$. For $X \\sim \\mathrm{B}(10, 0.3)$: $P(X = 3) = \\dbinom{10}{3}(0.3)^3(0.7)^7 = 120 \\times 0.027 \\times 0.0823543 = 0.2668$ (4 d.p.).",
        "The binomial coefficient $\\dbinom{n}{r}$ is the number of ways of arranging $r$ successes among $n$ trials; your calculator's binomial pdf function gives $P(X = r)$ directly.",
      ],
      watchOut:
        "When asked why a binomial model suits a situation (or does not), state the conditions in context, such as \"each seed germinates independently of the others\", not just \"the trials are independent\".",
    },
    "Cumulative probabilities": {
      points: [
        "The cumulative function gives $P(X \\leqslant r)$, and every other inequality is turned into it. For $X \\sim \\mathrm{B}(15, 0.4)$: $P(X \\leqslant 5) = 0.4032$.",
        "\"At least\": $P(X \\geqslant 8) = 1 - P(X \\leqslant 7) = 1 - 0.7869 = 0.2131$. \"Fewer than\": $P(X < 5) = P(X \\leqslant 4)$.",
        "\"Between\": $P(3 < X \\leqslant 7) = P(X \\leqslant 7) - P(X \\leqslant 3) = 0.7869 - 0.0905 = 0.6964$. Writing the values out on a number line helps you see which to include.",
        "A binomial probability can be the $p$ of a second binomial. If a box of 15 items is rejected when $X \\geqslant 8$, each box is rejected with probability $0.2131$, so the number rejected out of 10 boxes is $\\mathrm{B}(10, 0.2131)$ and P(none rejected) $= 0.7869^{10} = 0.0910$.",
      ],
      watchOut:
        "$P(X \\geqslant 8)$ is $1 - P(X \\leqslant 7)$, not $1 - P(X \\leqslant 8)$: the 8 belongs to the part you want, so it must not be subtracted.",
    },
  },

  "hypothesis-binomial": {
    "Hypothesis testing": {
      points: [
        "A hypothesis test uses a sample to decide whether there is evidence that a population parameter, here the probability $p$, has changed. The null hypothesis $H_0$ assumes no change ($H_0: p = 0.5$); the alternative $H_1$ is what you are looking for evidence of ($H_1: p > 0.5$).",
        "Assume $H_0$ is true, so the test statistic is $X \\sim \\mathrm{B}(n, p)$ with that $p$. Find the probability of the observed result or one more extreme, and reject $H_0$ if it is less than the significance level (often 5%).",
        "A coin lands heads 15 times in 20 throws; is it biased towards heads? Under $H_0$, $X \\sim \\mathrm{B}(20, 0.5)$ and $P(X \\geqslant 15) = 0.0207 < 0.05$, so reject $H_0$: there is evidence at the 5% level that the coin is biased towards heads.",
        "For full marks: hypotheses in terms of $p$, the distribution of $X$ under $H_0$, the probability compared with the significance level, and a conclusion in context that does not claim certainty.",
      ],
      watchOut:
        "Compare the tail probability $P(X \\geqslant 15)$ with the significance level, not $P(X = 15)$: a single value always has a small probability when $n$ is large.",
    },
    "Finding critical values": {
      points: [
        "The critical region is the set of values of the test statistic that lead to rejecting $H_0$; the critical value is the first value inside it. The acceptance region is everything else.",
        "Test $H_0: p = 0.2$ against $H_1: p > 0.2$ with $n = 20$ at 5%. Under $H_0$, $P(X \\geqslant 7) = 0.0867 > 0.05$ but $P(X \\geqslant 8) = 0.0321 < 0.05$, so the critical region is $X \\geqslant 8$.",
        "The actual significance level is the probability of landing in the critical region when $H_0$ is true: here $P(X \\geqslant 8) = 0.0321$, or 3.21%. It is the probability of wrongly rejecting a true $H_0$.",
      ],
      watchOut:
        "Show the probabilities on both sides of the boundary ($0.0867$ and $0.0321$) to justify the critical value; giving the critical region alone may lose method marks.",
    },
    "One-tailed tests": {
      points: [
        "A one-tailed test looks for a change in one direction only: $H_1: p > p_0$ (upper tail) or $H_1: p < p_0$ (lower tail). The wording decides which: \"increased\" or \"more than\" means $>$, \"decreased\" means $<$.",
        "A company claims 40% of customers choose its brand; in a sample of 25 only 5 do. Test $H_0: p = 0.4$ against $H_1: p < 0.4$ at 5%: $X \\sim \\mathrm{B}(25, 0.4)$ and $P(X \\leqslant 5) = 0.0294 < 0.05$, so reject $H_0$.",
        "Conclusion in context: \"There is evidence at the 5% level that the proportion of customers choosing the brand is less than 40%.\"",
        "The $p$-value is the probability, when $H_0$ is true, of a result at least as extreme as the one observed: here it is $0.0294$. Reject $H_0$ when the $p$-value is less than the significance level.",
      ],
      watchOut:
        "For a lower-tail test use $P(X \\leqslant x)$, and for an upper-tail test use $P(X \\geqslant x)$; using the wrong tail gives a probability near 1 and the wrong conclusion.",
    },
    "Two-tailed tests": {
      points: [
        "A two-tailed test looks for a change in either direction, $H_1: p \\neq p_0$, used when the question says \"changed\" or \"different\". Split the significance level equally between the two tails.",
        "For $H_0: p = 0.3$, $n = 20$ at 5%, each tail gets 2.5%. Lower: $P(X \\leqslant 1) = 0.0076$ but $P(X \\leqslant 2) = 0.0355$. Upper: $P(X \\geqslant 11) = 0.0171$ but $P(X \\geqslant 10) = 0.0480$. The critical region is $X \\leqslant 1$ or $X \\geqslant 11$.",
        "The actual significance level adds both tails: $0.0076 + 0.0171 = 0.0248$. To test one observed value, compare its tail probability with $0.025$, not $0.05$.",
        "To choose the tail, compare the observed value $x$ with $np$, the value expected under $H_0$. Above $np$, find $P(X \\geqslant x)$; below it, find $P(X \\leqslant x)$. Here $np = 6$, so for $x = 10$ find $P(X \\geqslant 10) = 0.0480 > 0.025$: do not reject $H_0$. The two-tailed $p$-value is double this, $0.0959$, which is compared with $0.05$.",
      ],
      watchOut:
        "Halve the significance level for a two-tailed test: comparing $P(X \\geqslant 10) = 0.0480$ with 5% would wrongly put 10 in the critical region.",
    },
  },

  // ── Year 13 ───────────────────────────────────────────────────────────────
  "regression-y13": {
    "Exponential models": {
      points: [
        "If $y = ab^x$, taking logs gives $\\log y = \\log a + x\\log b$, so a graph of $\\log y$ against $x$ is a straight line with gradient $\\log b$ and intercept $\\log a$.",
        "If the line is $\\log y = 1.2 + 0.05x$ (logs base 10), then $a = 10^{1.2} = 15.8$ and $b = 10^{0.05} = 1.12$ (3 s.f.), so $y = 15.8 \\times 1.12^x$: $y$ grows by about 12% for each increase of 1 in $x$. To solve for $x$, use the line: $y = 40$ gives $x = \\dfrac{\\log 40 - 1.2}{0.05} = 8.04$.",
        "Natural logs work the same way, with e in place of 10. If $\\ln y = c + mx$, then $y = e^c \\times (e^m)^x$, so $a = e^c$ and $b = e^m$. The line $\\ln y = 2 - 0.1x$ gives $a = e^2 = 7.39$ and $b = e^{-0.1} = 0.905$.",
        "If $y = ax^n$, then $\\log y = \\log a + n\\log x$: plot $\\log y$ against $\\log x$. A line $\\log y = 0.4 + 2.5\\log x$ gives $n = 2.5$ and $a = 10^{0.4} = 2.51$ (3 s.f.).",
      ],
      watchOut:
        "The intercept of the straight line is $\\log a$, not $a$: undo the log with $a = 10^{c}$ (or $e^{c}$ if the log is $\\ln$), and likewise $b = 10^{m}$ (or $e^{m}$) for the gradient $m$ in an exponential model.",
    },
    "Measuring correlation": {
      points: [
        "The product moment correlation coefficient (PMCC) $r$ measures how close the points are to a straight line. It runs from $-1$ (perfect negative linear correlation) through 0 (no linear correlation) to $1$ (perfect positive).",
        "Find $r$ with your calculator: choose two-variable statistics (the linear model $y = a + bx$), type in the pairs and read off $r$. The pairs $(1, 2), (2, 3), (3, 5), (4, 4), (5, 6)$ give $r = 0.9$, strong positive correlation.",
        "Edexcel does not ask you to use a formula for $r$, so this is extra. Where a question here needs it, the question prints it: $r = \\dfrac{S_{xy}}{\\sqrt{S_{xx}S_{yy}}}$, with $S_{xy} = \\sum xy - \\dfrac{\\sum x \\sum y}{n}$. If $S_{xx} = 40$, $S_{yy} = 90$ and $S_{xy} = 54$, then $r = \\dfrac{54}{60} = 0.9$.",
        "Linear coding, such as $u = \\dfrac{x - 50}{10}$, does not change $r$. A value of $r$ close to 1 for $\\log y$ against $x$ supports a model of the form $y = ab^x$.",
      ],
      watchOut:
        "$r$ measures linear correlation only: data on a clear curve can have $r$ near 0, so look at the scatter diagram too before saying there is no relationship.",
    },
    "Hypothesis testing for zero correlation": {
      points: [
        "Test whether the population correlation coefficient $\\rho$ is zero: $H_0: \\rho = 0$, and $H_1: \\rho > 0$ or $\\rho < 0$ (one-tailed) or $\\rho \\neq 0$ (two-tailed). The sample value $r$ is the test statistic.",
        "Compare $r$ with the critical value from the table for the sample size $n$ and the significance level. For $n = 10$ and a one-tailed test at 5% the critical value is $0.5494$, so $r = 0.61$ is significant: reject $H_0$; there is evidence of positive correlation in the population.",
        "For a two-tailed test at 5%, use the 2.5% column: for $n = 10$ that is $0.6319$, so the same $r = 0.61$ would not be significant.",
        "If a $p$-value is given instead, reject $H_0$ when it is less than the significance level. When $r$ is positive, the $p$-value for $H_1: \\rho > 0$ is half the two-tailed one. For $r = 0.5$ and $n = 14$ the two-tailed $p$-value is $0.069$, so the one-tailed one is $0.034$: significant at 5% in the one-tailed test, but not in the two-tailed test.",
      ],
      watchOut:
        "Write the hypotheses with $\\rho$, the population parameter, not $r$, and conclude in context: \"there is evidence of positive correlation between temperature and sales\", not just \"reject $H_0$\".",
    },
  },

  "conditional-probability": {
    "Set notation": {
      points: [
        "$A \\cap B$ (intersection) is \"$A$ and $B$\"; $A \\cup B$ (union) is \"$A$ or $B$ or both\"; $A'$ (complement) is \"not $A$\". In a Venn diagram, shade the region to check what an expression means.",
        "Combine them: $A \\cap B'$ is \"$A$ but not $B$\", and $(A \\cup B)'$ is \"neither $A$ nor $B$\". With $P(A) = 0.5$, $P(B) = 0.4$ and $P(A \\cap B) = 0.15$: $P(A \\cap B') = 0.35$ and $P((A \\cup B)') = 1 - 0.75 = 0.25$.",
        "$A \\cap B = \\varnothing$ means $A$ and $B$ are mutually exclusive, so $P(A \\cap B) = 0$.",
      ],
      watchOut:
        "Keep $A' \\cup B'$ and $(A \\cup B)'$ apart: $A' \\cup B'$ is \"not both\", which is $(A \\cap B)'$, while $(A \\cup B)'$ is \"neither\".",
    },
    "Conditional probability": {
      points: [
        "$P(A \\mid B)$ is the probability of $A$ given that $B$ has happened. Knowing $B$ happened shrinks the possible outcomes to those in $B$.",
        "$P(A \\mid B) = \\dfrac{P(A \\cap B)}{P(B)}$. With $P(A \\cap B) = 0.15$ and $P(B) = 0.4$: $P(A \\mid B) = \\dfrac{0.15}{0.4} = 0.375$, while $P(B \\mid A) = \\dfrac{0.15}{0.5} = 0.3$.",
        "From a two-way table, divide by the row or column total of the given event: if 25 of 60 students study French and 10 of those also study Spanish, $P(\\text{Spanish} \\mid \\text{French}) = \\dfrac{10}{25} = 0.4$.",
      ],
      watchOut:
        "Divide by the probability of the event after the bar: $P(A \\mid B)$ divides by $P(B)$, and is usually different from $P(B \\mid A)$.",
    },
    "Conditional probabilities in Venn diagrams": {
      points: [
        "For $P(A \\mid B)$, look only inside circle $B$: the answer is the part of $B$ that is also in $A$, divided by all of $B$.",
        "Of 40 people, 15 are in $A$ only, 9 in both, 6 in $B$ only and 10 in neither. Then $P(A \\mid B) = \\dfrac{9}{9 + 6} = 0.6$ and $P(B \\mid A') = \\dfrac{6}{6 + 10} = 0.375$.",
        "With three events, the given event fixes the denominator in the same way: add up every region inside it, then the regions that are also in the event you want.",
      ],
      watchOut:
        "Use the total of the given event as the denominator, not the grand total: $P(A \\mid B) = \\dfrac{9}{15}$ here, not $\\dfrac{9}{40}$.",
    },
    "Probability formulae": {
      points: [
        "Addition rule: $P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$. Multiplication rule: $P(A \\cap B) = P(A \\mid B) \\times P(B) = P(B \\mid A) \\times P(A)$.",
        "$A$ and $B$ are independent exactly when $P(A \\mid B) = P(A)$, equivalently $P(A \\cap B) = P(A) \\times P(B)$.",
        "Use the formulae to find unknowns. If $P(A) = 0.4$, $P(B) = 0.5$ and $P(A \\cup B) = 0.7$, then $P(A \\cap B) = 0.4 + 0.5 - 0.7 = 0.2$ and $P(A \\mid B) = \\dfrac{0.2}{0.5} = 0.4 = P(A)$, so $A$ and $B$ are independent.",
      ],
      watchOut:
        "Only use $P(A \\cap B) = P(A)P(B)$ when you know the events are independent; otherwise use $P(A \\cap B) = P(A \\mid B)P(B)$.",
    },
    "Tree diagrams": {
      points: [
        "On a tree diagram the second set of branches are conditional probabilities: the branch to $B$ after $A$ is $P(B \\mid A)$. Multiplying along it gives $P(A \\cap B) = P(A) \\times P(B \\mid A)$.",
        "With $P(A) = 0.3$, $P(B \\mid A) = 0.6$ and $P(B \\mid A') = 0.2$: $P(B) = 0.3 \\times 0.6 + 0.7 \\times 0.2 = 0.18 + 0.14 = 0.32$.",
        "To reverse the condition, divide: $P(A \\mid B) = \\dfrac{P(A \\cap B)}{P(B)} = \\dfrac{0.18}{0.32} = 0.5625$.",
      ],
      watchOut:
        "For $P(A \\mid B)$, $P(B)$ in the denominator must include every path that ends in $B$ ($0.18 + 0.14$), not just the path through $A$.",
    },
    "Modelling with probability": {
      points: [
        "A probability calculation is a model: it rests on assumptions, such as a fair dice, independent events, or a probability that stays the same each time. Questions ask you to name the assumption and say whether it is realistic.",
        "Write it in context. If a player scores a penalty with probability $0.8$, then $P(\\text{scores three in a row}) = 0.8^3 = 0.512$ assumes the penalties are independent. That may be wrong: confidence after scoring could raise the next probability.",
        "Then say what a more realistic assumption would do to the answer. If scoring makes the next score more likely, the true probability of three in a row is greater than $0.512$.",
        "Compare a model with data: if a dice is modelled as fair, about $100$ sixes are expected in $600$ throws. Getting $150$ suggests the model is not suitable, and a better estimate of the probability is $\\dfrac{150}{600} = 0.25$.",
      ],
      watchOut:
        "\"The events might not be independent\" is not enough on its own. Say which events, why one affects the other, and whether that makes your answer too big or too small.",
    },
  },

  "normal-distribution": {
    "The normal distribution": {
      points: [
        "$X \\sim \\mathrm{N}(\\mu, \\sigma^2)$ is a continuous distribution: bell-shaped, symmetrical about the mean $\\mu$ (which is also the median and mode), with points of inflection at $\\mu \\pm \\sigma$. The second number is the variance, so $\\mathrm{N}(50, 16)$ has $\\sigma = 4$.",
        "Probabilities are areas under the curve, and the total area is 1. About 68% lies within $\\mu \\pm \\sigma$, 95% within $\\mu \\pm 2\\sigma$ and 99.7% within $\\mu \\pm 3\\sigma$: for $\\mathrm{N}(50, 16)$, about 95% lies between 42 and 58.",
        "Because $X$ is continuous, $P(X = a) = 0$, so $P(X < a) = P(X \\leqslant a)$. A normal model suits data such as heights or masses, which cluster symmetrically about a mean.",
        "It links to histograms: area stands for frequency in a histogram and for probability under the curve. With more data and narrower classes, the histogram of a normal variable gets closer to the bell shape.",
      ],
      watchOut:
        "In $\\mathrm{N}(\\mu, \\sigma^2)$ the second parameter is the variance: take its square root before using it as the standard deviation.",
    },
    "Finding probabilities for normal distributions": {
      points: [
        "Use the normal cumulative distribution function on your calculator: enter the lower bound, upper bound, $\\sigma$ and $\\mu$. For $X \\sim \\mathrm{N}(50, 16)$, $P(X < 55) = 0.8944$ (4 d.p.).",
        "For a one-sided probability use a very large or very small bound: $P(X > 58) = 0.0228$. For a range, $P(46 < X < 54) = 0.6827$.",
        "Sketch the curve and shade the area you want: it shows whether the answer should be more or less than 0.5, which catches many slips.",
      ],
      watchOut:
        "Enter the standard deviation, not the variance: for $\\mathrm{N}(50, 16)$ the calculator needs $\\sigma = 4$, not 16.",
    },
    "The inverse normal distribution function": {
      points: [
        "The inverse normal works backwards: given a probability, it finds the value $a$ with $P(X < a) = p$.",
        "For $X \\sim \\mathrm{N}(50, 16)$ and $P(X < a) = 0.9$: $a = 55.13$ (2 d.p.). So 90% of values are below about 55.1.",
        "If the question gives a right-hand tail, such as $P(X > a) = 0.1$, convert it first: $P(X < a) = 0.9$, which gives the same $a$ (unless your calculator lets you choose the tail).",
      ],
      watchOut:
        "Check which tail the probability is in before using the inverse normal: putting in 0.1 for $P(X > a) = 0.1$ gives the value with 10% below it, $44.87$, instead of $55.13$.",
    },
    "The standard normal distribution": {
      points: [
        "The standard normal is $Z \\sim \\mathrm{N}(0, 1)$, and $\\Phi(z) = P(Z < z)$. Any normal variable can be standardised: $Z = \\dfrac{X - \\mu}{\\sigma}$ counts how many standard deviations $X$ is from the mean.",
        "For $X \\sim \\mathrm{N}(50, 16)$, $P(X < 56) = P\\left(Z < \\dfrac{56 - 50}{4}\\right) = \\Phi(1.5) = 0.9332$, so $P(X > 56) = 0.0668$.",
        "By symmetry $\\Phi(-z) = 1 - \\Phi(z)$, so $P(Z < -1) = 1 - 0.8413 = 0.1587$. Useful values: $P(Z < 1.6449) = 0.95$, $P(Z < 1.96) = 0.975$, $P(Z < 2.3263) = 0.99$.",
      ],
      watchOut:
        "Divide by $\\sigma$, not $\\sigma^2$, when standardising, and keep the sign: a value below the mean has a negative $z$.",
    },
    "Finding μ and σ": {
      points: [
        "Standardise the given value and set it equal to the $z$-value from the inverse normal of $\\mathrm{N}(0, 1)$: $\\dfrac{a - \\mu}{\\sigma} = z$.",
        "One unknown: if $\\sigma = 5$ and $P(X < 30) = 0.2$, then $z = -0.8416$, so $\\dfrac{30 - \\mu}{5} = -0.8416$ and $\\mu = 34.21$ (2 d.p.).",
        "Two unknowns: if $P(X < 20) = 0.1$ and $P(X > 40) = 0.2$, then $\\dfrac{20 - \\mu}{\\sigma} = -1.2816$ and $\\dfrac{40 - \\mu}{\\sigma} = 0.8416$. Multiply out to $20 - \\mu = -1.2816\\sigma$ and $40 - \\mu = 0.8416\\sigma$, subtract to get $20 = 2.1232\\sigma$, so $\\sigma = 9.42$ and $\\mu = 32.07$.",
      ],
      watchOut:
        "Use $z$-values to at least 4 d.p. and check the sign: a value below the mean (probability below it less than 0.5) must have a negative $z$.",
    },
    "Approximating a binomial distribution": {
      points: [
        "If $n$ is large and $p$ is close to 0.5, $X \\sim \\mathrm{B}(n, p)$ can be approximated by $Y \\sim \\mathrm{N}(np, np(1 - p))$. For $\\mathrm{B}(100, 0.4)$, $Y \\sim \\mathrm{N}(40, 24)$.",
        "The binomial is discrete and the normal is continuous, so apply a continuity correction: each whole number $k$ covers $k - 0.5$ to $k + 0.5$. So $P(X \\leqslant 45) \\approx P(Y < 45.5)$, $P(X < 45) \\approx P(Y < 44.5)$, $P(X \\geqslant 45) \\approx P(Y > 44.5)$ and $P(X = 45) \\approx P(44.5 < Y < 45.5)$.",
        "For $\\mathrm{B}(100, 0.4)$: $P(X \\leqslant 45) \\approx P(Y < 45.5) = 0.8692$ (4 d.p.); the exact binomial value is $0.8689$, so the approximation is close.",
      ],
      watchOut:
        "Write the inequality for $X$ first, then apply the correction: $P(X < 45)$ means $X \\leqslant 44$, so it becomes $P(Y < 44.5)$, not $P(Y < 45.5)$.",
    },
    "Choosing a distribution": {
      points: [
        "Use a binomial model for counting successes: a fixed number of trials, two outcomes, a constant probability, and independent trials. The variable is discrete, taking the values $0, 1, 2, \\ldots, n$.",
        "Use a normal model for measuring something continuous, such as a mass or a time, when the data are roughly symmetrical, cluster round the mean and tail off on both sides. A histogram with that shape supports it, and nearly all the data should lie within $\\mu \\pm 3\\sigma$.",
        "Say why a model fails. Taking counters without replacement changes the probability, so it is not binomial. Waiting times with mean $4$ and standard deviation $5$ are not normal: the model gives $P(X < 0) = 0.212$, but a time cannot be negative.",
        "Sometimes you need both. If a bag's mass is normal and $P(\\text{underweight}) = 0.03$, then the number underweight in a box of $20$ bags is $\\mathrm{B}(20, 0.03)$.",
      ],
      watchOut:
        "If the mean and median are very different the data are skewed, so a normal model is not suitable. Quote the numbers when you say so.",
    },
    "Hypothesis testing with the normal distribution": {
      points: [
        "For a random sample of size $n$ from $\\mathrm{N}(\\mu, \\sigma^2)$, the sample mean is $\\bar{X} \\sim \\mathrm{N}\\left(\\mu, \\dfrac{\\sigma^2}{n}\\right)$. Test $H_0: \\mu = \\mu_0$ against $H_1: \\mu > \\mu_0$, $\\mu < \\mu_0$ or $\\mu \\neq \\mu_0$.",
        "With $\\sigma^2 = 9$, $n = 25$ and $\\bar{x} = 21.2$, test $H_0: \\mu = 20$ against $H_1: \\mu > 20$ at 5%. Under $H_0$, $\\bar{X} \\sim \\mathrm{N}(20, 0.36)$, and $P(\\bar{X} \\geqslant 21.2) = P(Z \\geqslant 2) = 0.0228 < 0.05$: reject $H_0$; there is evidence that the mean has increased.",
        "Or find the critical region: reject $H_0$ when $\\bar{x} > 20 + 1.6449 \\times 0.6 = 20.99$ (2 d.p.). For a two-tailed test at 5% put 2.5% in each tail, with $z = \\pm 1.96$.",
        "With a $p$-value in a two-tailed test, compare the probability in one tail with half the level, or double it and compare with the full level. For the same sample and $H_1: \\mu \\neq 20$: $0.0228 < 0.025$, or $p$-value $= 2 \\times 0.0228 = 0.0455 < 0.05$ (using unrounded values), so reject $H_0$.",
        "If the sample size $n$ is unknown, write the critical value in terms of $n$. With $\\sigma = 4$, $H_0: \\mu = 50$, $H_1: \\mu > 50$ at 5% and $\\bar{x} = 51$, you need $\\dfrac{51 - 50}{4 / \\sqrt{n}} > 1.6449$, so $\\sqrt{n} > 6.58$ and $n > 43.3$: the smallest sample is $n = 44$.",
      ],
      watchOut:
        "The standard deviation of $\\bar{X}$ is $\\dfrac{\\sigma}{\\sqrt{n}} = \\dfrac{3}{5} = 0.6$, not $\\sigma = 3$; using $\\sigma$ makes the test far too hard to reject.",
    },
  },
};

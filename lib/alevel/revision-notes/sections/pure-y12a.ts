import type { SectionNotes } from "../types";

export const SECTIONS: SectionNotes = {
  // ── Proof ────────────────────────────────────────────────────────────────
  "proof-y12": {
    "Proof by deduction": {
      points: [
        "A proof by deduction starts from facts that are known to be true, such as definitions, and reaches the statement through a chain of logical steps. Because it uses general letters rather than numbers, it covers every case at once.",
        "Choose general forms first: an even number is $2n$, an odd number is $2n + 1$, consecutive integers are $n$ and $n + 1$, and a multiple of $3$ is $3n$, where $n$ is an integer. For two different numbers, use two different letters.",
        "Example: the sum of two odd numbers is even, because $(2m + 1) + (2n + 1) = 2m + 2n + 2 = 2(m + n + 1)$, and $m + n + 1$ is an integer. To show a result is a multiple of $12$, aim to write it as $12 \\times$ (an integer): $(n + 3)^2 - (n - 3)^2 = 12n$.",
        "To prove that an expression is always positive, write it as a square plus a positive number: $x^2 - 6x + 10 = (x - 3)^2 + 1 \\geqslant 1 > 0$. To prove that $A \\geqslant B$, show that $A - B$ is a square: $a^2 + b^2 - 2ab = (a - b)^2 \\geqslant 0$, so $a^2 + b^2 \\geqslant 2ab$.",
        "Exam tip: set the working out line by line, say why each step follows, and finish with a sentence such as \"so the sum of any two odd numbers is even\". The last mark is usually for this conclusion.",
      ],
      watchOut:
        "Do not start from the statement you are trying to prove and work towards something true: that proves nothing. Start from one side of an identity, or from known facts, and work towards the result.",
    },
    "Proof by exhaustion": {
      points: [
        "Proof by exhaustion splits a statement into a finite number of cases that together cover every possibility, and proves the statement in each case separately.",
        "Common ways to split integers: $n$ even or odd ($n = 2k$ or $n = 2k + 1$), or by remainder on division by $3$ ($n = 3k$, $3k + 1$ or $3k + 2$). Example: $n^2 + n$ is even, since for $n = 2k$ it is $2(2k^2 + k)$ and for $n = 2k + 1$ it is $4k^2 + 6k + 2 = 2(2k^2 + 3k + 1)$.",
        "When there are only a few values, check every one. For example, the last digit of a square number depends only on the last digit of the number, and $0^2, 1^2, \\dots, 9^2$ end in $0, 1, 4, 9, 6, 5, 6, 9, 4, 1$, so no square number ends in $2$, $3$, $7$ or $8$.",
        "Exam tip: say at the start what the cases are and why they cover everything, then finish with a sentence saying the statement is true in all cases.",
      ],
      watchOut:
        "Missing a case loses the proof: if the statement is about all integers, your cases must include zero and negative numbers too, not only $1, 2, 3, \\dots$",
    },
    "Disproof by counter-example": {
      points: [
        "A counter-example is one particular case where a statement is false. A single counter-example is enough to disprove a statement that claims to be true for all values.",
        "Example: \"$n^2 + n + 41$ is prime for every positive integer $n$\" is false, because $n = 40$ gives $1600 + 40 + 41 = 1681 = 41^2$, which is not prime.",
        "Good values to try are $0$, $1$, negative numbers and fractions. For \"if $a > b$ then $a^2 > b^2$\", take $a = 1$ and $b = -2$: then $a > b$ but $a^2 = 1 < 4 = b^2$.",
      ],
      watchOut:
        "Stating a value is not enough: work out both sides to show the statement fails for it, then write a sentence such as \"so the statement is not true for all $n$\".",
    },
  },

  // ── Indices and surds ────────────────────────────────────────────────────
  "indices-surds": {
    "Laws of indices": {
      points: [
        "For the same base: $a^m \\times a^n = a^{m+n}$, $a^m \\div a^n = a^{m-n}$ and $(a^m)^n = a^{mn}$. A power of a product applies to every factor: $(ab)^n = a^n b^n$.",
        "Deal with numbers and letters separately: $(2x^3)^4 = 2^4 x^{12} = 16x^{12}$, and $\\dfrac{6x^5 \\times 2x^2}{4x^3} = \\dfrac{12x^7}{4x^3} = 3x^4$.",
        "To combine different bases, write them as powers of the same base. To solve $2^{x+1} = 8^{x-1}$, write $8 = 2^3$: $2^{x+1} = 2^{3x-3}$, so $x + 1 = 3x - 3$ and $x = 2$.",
      ],
      watchOut:
        "The laws only work when the bases are the same, and the base does not change: $2^3 \\times 2^4 = 2^7$, not $4^7$, and $2^3 \\times 3^2$ cannot be written as one power.",
    },
    "Fractional and negative indices": {
      points: [
        "$a^{-n} = \\dfrac{1}{a^n}$, $a^{\\frac{1}{n}} = \\sqrt[n]{a}$ and $a^{\\frac{m}{n}} = \\left(\\sqrt[n]{a}\\right)^m$. A negative power means a reciprocal, the bottom of a fractional power is a root, and the top is a power.",
        "Work in the order reciprocal, root, power: $27^{-\\frac{2}{3}} = \\dfrac{1}{27^{\\frac{2}{3}}} = \\dfrac{1}{3^2} = \\dfrac{1}{9}$. For a fraction, a negative power turns it upside down: $\\left(\\dfrac{4}{9}\\right)^{-\\frac{1}{2}} = \\left(\\dfrac{9}{4}\\right)^{\\frac{1}{2}} = \\dfrac{3}{2}$.",
        "To write an expression as a sum of powers of $x$, split the fraction term by term: $\\dfrac{x^2 + 3}{\\sqrt{x}} = x^{\\frac{3}{2}} + 3x^{-\\frac{1}{2}}$. Questions often ask for this form before you differentiate or integrate.",
        "To undo a fractional power, raise both sides to its reciprocal: $x^{\\frac{3}{2}} = 8$ gives $x = 8^{\\frac{2}{3}} = 4$.",
      ],
      watchOut:
        "Only the part that is raised to the power moves: $\\dfrac{1}{2x^3} = \\dfrac{1}{2}x^{-3}$, not $2x^{-3}$.",
    },
    "Simplifying surds": {
      points: [
        "A surd is a root that cannot be written as a whole number or fraction, such as $\\sqrt{2}$. Use $\\sqrt{ab} = \\sqrt{a}\\sqrt{b}$, $\\sqrt{\\dfrac{a}{b}} = \\dfrac{\\sqrt{a}}{\\sqrt{b}}$ and $\\sqrt{a} \\times \\sqrt{a} = a$.",
        "Simplify each surd by taking out its largest square factor; then like surds can be added like like terms: $\\sqrt{50} + \\sqrt{18} = 5\\sqrt{2} + 3\\sqrt{2} = 8\\sqrt{2}$.",
        "Expand brackets with surds just as with algebra: $(3 + \\sqrt{2})(1 - \\sqrt{2}) = 3 - 3\\sqrt{2} + \\sqrt{2} - 2 = 1 - 2\\sqrt{2}$. Questions often ask for an answer in the form $a + b\\sqrt{c}$ with integers $a$, $b$ and $c$.",
      ],
      watchOut:
        "Squaring a bracket gives a middle term: $(\\sqrt{5} + \\sqrt{3})^2 = 5 + 2\\sqrt{15} + 3 = 8 + 2\\sqrt{15}$, not $8$.",
    },
    "Rationalising denominators": {
      points: [
        "Rationalising the denominator means rewriting a fraction so that there is no surd on the bottom. Multiplying the top and bottom by the same thing keeps the value of the fraction the same.",
        "For $\\dfrac{k}{\\sqrt{a}}$, multiply top and bottom by $\\sqrt{a}$: $\\dfrac{6}{\\sqrt{3}} = \\dfrac{6\\sqrt{3}}{3} = 2\\sqrt{3}$.",
        "For $a + \\sqrt{b}$ on the bottom, multiply by $a - \\sqrt{b}$ (and the other way round), since the product $a^2 - b$ has no surd: $\\dfrac{4}{3 - \\sqrt{5}} = \\dfrac{4(3 + \\sqrt{5})}{9 - 5} = 3 + \\sqrt{5}$.",
        "Exam tip: show the multiplication on the top and on the bottom, and simplify fully: $\\dfrac{\\sqrt{2} + 1}{\\sqrt{2} - 1} = \\dfrac{(\\sqrt{2} + 1)^2}{2 - 1} = 3 + 2\\sqrt{2}$.",
      ],
      watchOut:
        "Multiply the whole numerator, not just the denominator, and expand it fully: $4(3 + \\sqrt{5}) = 12 + 4\\sqrt{5}$, which then divides by $4$ to give $3 + \\sqrt{5}$.",
    },
  },

  // ── Quadratics ───────────────────────────────────────────────────────────
  quadratics: {
    "Factorising and the quadratic formula": {
      points: [
        "First rearrange to $ax^2 + bx + c = 0$. When $a = 1$, look for two numbers that multiply to $c$ and add to $b$: $x^2 - x - 12 = (x - 4)(x + 3) = 0$, so $x = 4$ or $x = -3$.",
        "When $a \\neq 1$, find two numbers that multiply to $ac$ and add to $b$, then split the middle term: $2x^2 + 5x - 3 = 2x^2 + 6x - x - 3 = 2x(x + 3) - (x + 3) = (2x - 1)(x + 3)$, so $x = \\dfrac{1}{2}$ or $x = -3$.",
        "If it does not factorise, use $x = \\dfrac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$. For $3x^2 - 4x - 2 = 0$: $x = \\dfrac{4 \\pm \\sqrt{16 + 24}}{6} = \\dfrac{2 \\pm \\sqrt{10}}{3}$, which is $1.72$ or $-0.387$ to $3$ s.f.",
        "Exam tip: if the question asks for exact answers, leave them as simplified surds. Show the substitution into the formula, because a calculator answer alone may not get the method marks.",
      ],
      watchOut:
        "Never divide both sides by $x$, or you lose the root $x = 0$: for $x^2 = 5x$, write $x^2 - 5x = 0$, so $x(x - 5) = 0$ and $x = 0$ or $x = 5$.",
    },
    "Completing the square": {
      points: [
        "Completing the square writes a quadratic as a square plus a constant. Halve the coefficient of $x$ to make the bracket, then subtract that number squared: $x^2 - 6x + 5 = (x - 3)^2 - 9 + 5 = (x - 3)^2 - 4$.",
        "If $a \\neq 1$, take $a$ out of the $x^2$ and $x$ terms only, complete the square inside, then multiply back: $3x^2 + 12x - 1 = 3(x^2 + 4x) - 1 = 3\\left[(x + 2)^2 - 4\\right] - 1 = 3(x + 2)^2 - 13$.",
        "For a negative $x^2$ term, take out $-1$: $5 + 4x - x^2 = -\\left[(x - 2)^2 - 4\\right] + 5 = 9 - (x - 2)^2$, so its greatest value is $9$, when $x = 2$.",
        "Use it to solve an equation exactly: $(x - 3)^2 - 4 = 0$ gives $x - 3 = \\pm 2$, so $x = 5$ or $x = 1$. It also gives the turning point and the least or greatest value of the quadratic.",
      ],
      watchOut:
        "The number squared is always subtracted, whatever the sign in the bracket: $x^2 + 8x = (x + 4)^2 - 16$, not $(x + 4)^2 + 16$. Expand your answer to check it.",
    },
    "The discriminant": {
      points: [
        "The discriminant of $ax^2 + bx + c$ is $b^2 - 4ac$, the part under the square root in the formula. If it is positive there are two distinct real roots, if it is zero there is one repeated root, and if it is negative there are no real roots.",
        "To find an unknown, write $a$, $b$ and $c$ in terms of it and use the condition. For equal roots of $x^2 + kx + 9 = 0$: $k^2 - 36 = 0$, so $k = \\pm 6$. For no real roots of $x^2 + 4x + k = 0$: $16 - 4k < 0$, so $k > 4$.",
        "The condition can lead to a quadratic inequality. For $x^2 + kx + (k + 3) = 0$ to have two distinct real roots: $k^2 - 4(k + 3) > 0$, so $(k - 6)(k + 2) > 0$, giving $k < -2$ or $k > 6$.",
        "Exam tip: read the wording carefully. \"Two distinct real roots\" means $b^2 - 4ac > 0$, \"equal roots\" means $b^2 - 4ac = 0$, and \"real roots\" means $b^2 - 4ac \\geq 0$.",
      ],
      watchOut:
        "Rearrange to $ax^2 + bx + c = 0$ before reading off $a$, $b$ and $c$: $x^2 + 3 = 2kx$ becomes $x^2 - 2kx + 3 = 0$, so $b = -2k$, not $2k$.",
    },
    "Quadratic graphs and turning points": {
      points: [
        "The graph of $y = ax^2 + bx + c$ is a U shape if $a > 0$ and an upside-down U if $a < 0$. It crosses the $y$-axis at $(0, c)$ and the $x$-axis at the real roots of $ax^2 + bx + c = 0$.",
        "Completing the square gives the turning point: $y = x^2 - 6x + 5 = (x - 3)^2 - 4$ has a minimum at $(3, -4)$, and its line of symmetry is $x = 3$.",
        "The line of symmetry is halfway between the roots: $y = (x - 1)(x - 5)$ has roots $1$ and $5$, so its line of symmetry is $x = 3$. If there are no real roots, the whole graph is above the $x$-axis (when $a > 0$) or below it (when $a < 0$).",
        "Exam tip: a sketch should show the right shape and label the coordinates where it meets both axes and of the turning point.",
      ],
      watchOut:
        "The signs in the bracket swap: $y = (x + 2)^2 - 7$ has its turning point at $(-2, -7)$, not $(2, -7)$.",
    },
    "Disguised quadratics": {
      points: [
        "A disguised quadratic has one power double another, such as $x^4$ and $x^2$, or $x$ and $\\sqrt{x}$. Substitute $u$ for the smaller power to get an ordinary quadratic in $u$.",
        "Example: $x^4 - 5x^2 + 4 = 0$. Let $u = x^2$: $u^2 - 5u + 4 = (u - 1)(u - 4) = 0$, so $x^2 = 1$ or $x^2 = 4$, giving four solutions $x = \\pm 1$ and $x = \\pm 2$.",
        "Example: $x - 5\\sqrt{x} + 6 = 0$. Let $u = \\sqrt{x}$: $(u - 2)(u - 3) = 0$, so $\\sqrt{x} = 2$ or $3$, and $x = 4$ or $9$. The same idea works with $u = x^3$ or $u = 2^x$.",
      ],
      watchOut:
        "Check each value of $u$ before going back to $x$: reject $\\sqrt{x} = -3$ and $x^2 = -4$, which have no real solutions, but keep $x^3 = -8$, which gives $x = -2$.",
    },
  },

  // ── Equations and inequalities ───────────────────────────────────────────
  "equations-inequalities": {
    "Linear simultaneous equations": {
      points: [
        "The solution of two linear simultaneous equations is the pair of values $x$ and $y$ that makes both true. On a graph, it is the point where the two lines cross.",
        "Elimination: make the coefficients of one letter match, then add or subtract. From $3x + 2y = 8$ and $5x - 2y = 24$, adding gives $8x = 32$, so $x = 4$, and then $12 + 2y = 8$ gives $y = -2$.",
        "Substitution: if one equation gives $y$ (or $x$) directly, put it into the other. With $y = 2x - 1$ and $3x + 4y = 18$: $3x + 4(2x - 1) = 18$, so $11x = 22$, $x = 2$ and $y = 3$.",
        "Check your answer in the equation you did not use to find the second value: $5(4) - 2(-2) = 24$.",
      ],
      watchOut:
        "Subtracting an equation changes the sign of every term in it: $(3x + 2y) - (x - 2y) = 2x + 4y$, not $2x$.",
    },
    "One linear and one quadratic equation": {
      points: [
        "Rearrange the linear equation to make $x$ or $y$ the subject, substitute it into the quadratic, and solve the quadratic in one letter.",
        "Example: $x + y = 5$ and $x^2 + y^2 = 13$. Using $y = 5 - x$: $x^2 + (5 - x)^2 = 13$, so $2x^2 - 10x + 12 = 0$ and $x^2 - 5x + 6 = 0$, giving $x = 2$ or $x = 3$.",
        "Find the matching value for each one from the linear equation, and give the answers as pairs: $x = 2, y = 3$ and $x = 3, y = 2$. These are the points where the line meets the curve.",
        "If the quadratic has a repeated root, the line touches the curve (it is a tangent); if it has no real roots, they do not meet.",
      ],
      watchOut:
        "Find the other value from the linear equation, not the quadratic: putting $x = 2$ into $x^2 + y^2 = 13$ gives $y = \\pm 3$, and $y = -3$ is not a solution.",
    },
    "Linear inequalities": {
      points: [
        "Solve a linear inequality like an equation, but reverse the sign whenever you multiply or divide by a negative number: $5 - 3x < 11$ gives $-3x < 6$, so $x > -2$.",
        "For a double inequality, do the same to all three parts: $-1 \\leq 2x + 3 < 9$ gives $-4 \\leq 2x < 6$, so $-2 \\leq x < 3$.",
        "When two inequalities must both hold, draw them on a number line and find where they overlap: $x > -2$ and $x \\leq 4$ together give $-2 < x \\leq 4$. You may be asked to write this in set notation, $\\{x : -2 < x \\leq 4\\}$.",
      ],
      watchOut:
        "Reverse the sign when dividing by a negative: $-2x > 6$ gives $x < -3$, not $x > -3$. Test a value such as $x = -4$ to check.",
    },
    "Quadratic inequalities": {
      points: [
        "Rearrange so that one side is $0$, then solve the equation to find the critical values: for $x^2 + 2x - 15 > 0$, $(x + 5)(x - 3) = 0$ gives $x = -5$ and $x = 3$.",
        "Sketch the graph and read off where it is above or below the $x$-axis. The U-shaped curve $y = (x + 5)(x - 3)$ is above the axis outside the roots, so $x < -5$ or $x > 3$.",
        "If $a < 0$ the curve is upside down: $6 + x - x^2 = (3 - x)(2 + x) > 0$ between the roots, so $-2 < x < 3$.",
        "If $x$ is in a denominator, multiply both sides by $x^2$, which is always positive. Do not multiply by $x$, because it might be negative. For example, $\\dfrac{10}{x} > 2$ becomes $10x > 2x^2$, so $2x(x - 5) < 0$ and $0 < x < 5$.",
        "Exam tip: write two separate regions with \"or\" (in set notation, $\\{x : x < -5\\} \\cup \\{x : x > 3\\}$) and one region as a single double inequality, such as $\\{x : -2 < x < 3\\}$.",
      ],
      watchOut:
        "Do not divide both sides by $x$, because $x$ might be negative: $x^2 < 4x$ becomes $x^2 - 4x < 0$, so $x(x - 4) < 0$ and $0 < x < 4$, not just $x < 4$.",
    },
    "Regions on graphs": {
      points: [
        "$y > f(x)$ is the region above the graph of $y = f(x)$, and $y < f(x)$ is the region below it. Draw the boundary dashed for $<$ or $>$ and solid for $\\leq$ or $\\geq$.",
        "For a line such as $2x + 3y < 6$, either rearrange for $y$ or test a point not on the line: at $(0, 0)$, $0 < 6$ is true, so the region is on the same side as the origin.",
        "Example: $y > x^2 - 4$ and $y < x + 2$ hold between the curve and the line. They meet where $x^2 - 4 = x + 2$, so $(x + 2)(x - 3) = 0$, at $(-2, 0)$ and $(3, 5)$.",
        "Exam tip: when asked for the inequalities that define a region $R$, give one for each boundary, and check them with a point inside $R$.",
      ],
      watchOut:
        "Reverse the sign when dividing by a negative coefficient of $y$: $6 - 2y > x$ gives $-2y > x - 6$, so $y < \\dfrac{6 - x}{2}$, the region below the line.",
    },
  },

  // ── Graphs and transformations ───────────────────────────────────────────
  "graphs-transformations": {
    "Cubic and quartic graphs": {
      points: [
        "The coefficient of the highest power fixes the ends. A cubic with a positive $x^3$ term goes from bottom left to top right, and with a negative one from top left to bottom right. A quartic with a positive $x^4$ term has both ends up, and with a negative one both ends down.",
        "Each factor gives a root. A single factor such as $(x + 1)$ means the curve crosses the $x$-axis there, and a squared factor such as $(x - 2)^2$ means it touches the axis there and turns.",
        "Example: $y = (x + 1)(x - 2)^2$ is a positive cubic that crosses at $x = -1$, touches at $x = 2$ and meets the $y$-axis at $(0, 4)$, since $1 \\times (-2)^2 = 4$.",
        "Exam tip: label every point where the curve meets the axes with its coordinates. Turning points are not needed unless the question asks for them.",
      ],
      watchOut:
        "A factor such as $(2 - x)$ makes the leading coefficient negative: $y = (2 - x)(x + 1)(x + 3)$ has a $-x^3$ term, so it goes from top left to bottom right.",
    },
    "Reciprocal graphs": {
      points: [
        "An asymptote is a line that a curve gets closer and closer to but never meets. Both $y = \\dfrac{k}{x}$ and $y = \\dfrac{k}{x^2}$ have asymptotes $x = 0$ and $y = 0$.",
        "$y = \\dfrac{k}{x}$ has two branches: in the first and third quadrants if $k > 0$, and in the second and fourth if $k < 0$.",
        "$y = \\dfrac{k}{x^2}$ is symmetrical in the $y$-axis because $x^2$ is never negative: both branches are above the $x$-axis if $k > 0$, and both below if $k < 0$.",
        "Translated reciprocal graphs have moved asymptotes: $y = \\dfrac{1}{x - 2}$ has asymptotes $x = 2$ and $y = 0$, and $y = \\dfrac{1}{x} + 3$ has asymptotes $x = 0$ and $y = 3$. Give their equations on a sketch.",
      ],
      watchOut:
        "Do not draw a branch of $y = \\dfrac{1}{x^2}$ below the $x$-axis: $x^2 > 0$ for every $x \\neq 0$, so $y$ is always positive.",
    },
    "Proportional relationships": {
      points: [
        "\"$y$ is directly proportional to $x$\" is written $y \\propto x$ and means $y = kx$ for a constant $k$. Its graph is a straight line through the origin with gradient $k$.",
        "Proportion can be to a power or a reciprocal: $y \\propto x^2$ means $y = kx^2$, and \"$y$ is inversely proportional to $x$\" means $y = \\dfrac{k}{x}$, which has the $x$-axis and $y$-axis as asymptotes.",
        "Find $k$ from one pair of values, then use the equation. If $P \\propto r^2$ and $P = 45$ when $r = 3$, then $45 = 9k$, so $k = 5$ and $P = 5r^2$. When $r = 4$, $P = 80$.",
        "To see what a change does, compare the two values: if $y \\propto \\dfrac{1}{x^2}$ and $x$ is doubled, $y$ is divided by $2^2 = 4$, whatever $k$ is.",
      ],
      watchOut:
        "A straight line is only direct proportion if it goes through the origin: $y = 3x + 2$ is linear, but $y$ is not directly proportional to $x$.",
    },
    "Points of intersection": {
      points: [
        "The graphs of $y = f(x)$ and $y = g(x)$ meet where $f(x) = g(x)$, so the number of meeting points on a sketch is the number of real solutions of that equation.",
        "To find the points, put the two expressions equal and rearrange to $= 0$: $x^3 = 4x$ gives $x(x - 2)(x + 2) = 0$, so the curves $y = x^3$ and $y = 4x$ meet at $(0, 0)$, $(2, 8)$ and $(-2, -8)$.",
        "With a reciprocal graph, multiply through by $x$ (which is never $0$ on the curve): $\\dfrac{2}{x} = x + 1$ gives $x^2 + x - 2 = 0$, so $x = 1$ or $x = -2$, at $(1, 2)$ and $(-2, -1)$.",
        "Exam tip: \"hence state the number of real solutions\" usually wants you to count the meeting points on your sketch, not to solve the equation.",
      ],
      watchOut:
        "A point of intersection needs both coordinates: after finding $x$, substitute into the simpler equation to find $y$.",
    },
    "Translations": {
      points: [
        "$y = f(x) + a$ is a translation of $a$ units in the positive $y$-direction: the point $(p, q)$ moves to $(p, q + a)$.",
        "$y = f(x + a)$ is a translation of $a$ units in the negative $x$-direction: $(p, q)$ moves to $(p - a, q)$. So $y = (x - 3)^2$ is $y = x^2$ moved $3$ to the right, with its vertex at $(3, 0)$.",
        "To find the equation, replace every $x$ in $f(x)$: if $f(x) = x(x - 2)^2$ then $f(x + 2) = (x + 2)x^2$, so the roots $0$ and $2$ move to $-2$ and $0$.",
        "Asymptotes move too: $y = \\dfrac{1}{x + 2}$ has vertical asymptote $x = -2$, and $y = \\dfrac{1}{x} + 2$ has horizontal asymptote $y = 2$. After a horizontal translation, work out the new $y$-intercept again: for $y = f(x + 2)$ it is at $y = f(2)$.",
      ],
      watchOut:
        "Replace every $x$, not just add a number on the end: if $f(x) = x^3$ then $f(x + 2) = (x + 2)^3$, not $x^3 + 2$.",
    },
    "Stretches and reflections": {
      points: [
        "$y = af(x)$ is a stretch parallel to the $y$-axis with scale factor $a$: $(p, q)$ moves to $(p, aq)$, and points on the $x$-axis stay where they are.",
        "$y = f(ax)$ is a stretch parallel to the $x$-axis with scale factor $\\dfrac{1}{a}$: $(p, q)$ moves to $\\left(\\dfrac{p}{a}, q\\right)$, and the point on the $y$-axis stays where it is.",
        "$y = -f(x)$ reflects the graph in the $x$-axis, so $(p, q)$ moves to $(p, -q)$; $y = f(-x)$ reflects it in the $y$-axis, so $(p, q)$ moves to $(-p, q)$.",
        "Example: if $y = f(x)$ has a maximum at $(4, 6)$, then $y = 3f(x)$ has a maximum at $(4, 18)$, $y = f(2x)$ at $(2, 6)$, $y = f(-x)$ at $(-4, 6)$, and $y = -f(x)$ has a minimum at $(4, -6)$.",
      ],
      watchOut:
        "When asked to describe a transformation fully, give its type, its direction and its size, for example \"a stretch parallel to the $x$-axis with scale factor $\\dfrac{1}{2}$\", not just \"a stretch\".",
    },
  },

  // ── Algebraic methods ────────────────────────────────────────────────────
  "algebraic-methods": {
    "Algebraic fractions": {
      points: [
        "An algebraic fraction is simplified by factorising the numerator and denominator fully, then cancelling any factor (a whole bracket or term multiplying everything) that appears in both.",
        "Example: $\\dfrac{x^2 + 5x + 6}{x^2 - 4} = \\dfrac{(x + 2)(x + 3)}{(x + 2)(x - 2)} = \\dfrac{x + 3}{x - 2}$, and $\\dfrac{2x^2 - 7x + 3}{4x^2 - 1} = \\dfrac{(2x - 1)(x - 3)}{(2x - 1)(2x + 1)} = \\dfrac{x - 3}{2x + 1}$.",
        "Look for a bracket written the other way round: $3 - x = -(x - 3)$, so $\\dfrac{x^2 - 9}{3 - x} = \\dfrac{(x - 3)(x + 3)}{-(x - 3)} = -(x + 3)$.",
        "When the denominator is a single term, divide every term on the top by it: $\\dfrac{6x^3 + 3x^2 - 9x}{3x} = 2x^2 + x - 3$.",
      ],
      watchOut:
        "Every term on the top must be divided: $\\dfrac{x^2 + 3}{x} = x + \\dfrac{3}{x}$, not $x + 3$.",
    },
    "Expanding and factorising": {
      points: [
        "To expand three brackets, multiply two of them first, then multiply the result by the third: $(x + 1)(x - 2) = x^2 - x - 2$, and $(x^2 - x - 2)(x + 3) = x^3 + 2x^2 - 5x - 6$.",
        "Check an expansion by putting in a value: at $x = 1$, $(2)(-1)(4) = -8$ and $1 + 2 - 5 - 6 = -8$.",
        "To factorise, take out any common factor first, then look for a quadratic or a difference of two squares, $a^2 - b^2 = (a - b)(a + b)$: $x^3 - 9x = x(x^2 - 9) = x(x - 3)(x + 3)$.",
        "\"Factorise completely\" means none of the factors can be factorised any further.",
      ],
      watchOut:
        "Stopping too early loses marks: $x(x^2 - 9)$ is not fully factorised, because $x^2 - 9 = (x - 3)(x + 3)$.",
    },
    "Dividing polynomials": {
      points: [
        "In algebraic long division, divide the leading term, multiply the divisor by the result, subtract, and bring down the next term; repeat until no terms are left. Write in any missing powers with a zero coefficient.",
        "Example: $(x^3 + 2x^2 - 5x - 6) \\div (x + 1)$. Dividing $x^3$ by $x$ gives $x^2$, leaving $x^2 - 5x$; then $+x$ leaves $-6x - 6$; then $-6$ leaves $0$. So the quotient is $x^2 + x - 6 = (x + 3)(x - 2)$.",
        "Missing terms: write $x^3 - 7x + 6$ as $x^3 + 0x^2 - 7x + 6$. Dividing by $(x - 1)$ gives $x^2 + x - 6$, and you can check by expanding $(x - 1)(x^2 + x - 6)$.",
        "If the last subtraction does not leave $0$, what is left is the remainder. Dividing $x^3 - 4x^2 + 3x + 7$ by $(x - 2)$ gives $x^2 - 2x - 1$ with remainder $5$, so $x^3 - 4x^2 + 3x + 7 = (x - 2)(x^2 - 2x - 1) + 5$. Check with $x = 2$: the bracket $(x - 2)$ is $0$, so $f(2)$ equals the remainder, and $8 - 16 + 6 + 7 = 5$.",
      ],
      watchOut:
        "Subtract the whole line, not just its first term: $(x^2 - 5x) - (x^2 + x) = -6x$, not $-4x$.",
    },
    "The factor theorem": {
      points: [
        "The factor theorem: $(x - p)$ is a factor of the polynomial $f(x)$ exactly when $f(p) = 0$. More generally, $(ax - b)$ is a factor exactly when $f\\left(\\dfrac{b}{a}\\right) = 0$.",
        "To show a factor, substitute and state the conclusion: for $f(x) = x^3 - 7x + 6$, $f(1) = 1 - 7 + 6 = 0$, so $(x - 1)$ is a factor.",
        "To factorise a cubic fully, find one root by trying factors of the constant term, divide, then factorise the quadratic: $x^3 - 7x + 6 = (x - 1)(x^2 + x - 6) = (x - 1)(x + 3)(x - 2)$.",
        "With an unknown coefficient, a given factor gives an equation: if $(x + 2)$ is a factor of $x^3 + ax^2 - 4x + 4$, then $f(-2) = -8 + 4a + 8 + 4 = 0$, so $a = -1$.",
      ],
      watchOut:
        "For a factor such as $(2x - 1)$, test the value that makes it zero, $f\\left(\\dfrac{1}{2}\\right)$, not $f(1)$ or $f(2)$.",
    },
  },

  // ── Straight lines ───────────────────────────────────────────────────────
  "straight-lines": {
    "Equations of straight lines": {
      points: [
        "A straight line can be written as $y = mx + c$ (gradient $m$, $y$-intercept $c$), as $y - y_1 = m(x - x_1)$ (gradient $m$ through $(x_1, y_1)$), or as $ax + by + c = 0$. Vertical lines are $x = k$ and horizontal lines $y = k$.",
        "Through two points, find the gradient first: through $(1, 4)$ and $(3, 10)$, $m = \\dfrac{10 - 4}{3 - 1} = 3$, so $y - 4 = 3(x - 1)$, which is $y = 3x + 1$.",
        "To give $ax + by + c = 0$ with integer coefficients, clear the fractions: $y = -\\dfrac{2}{3}x + 4$ becomes $3y = -2x + 12$, so $2x + 3y - 12 = 0$.",
        "To find where a line crosses the axes, put $x = 0$ for the $y$-intercept and $y = 0$ for the $x$-intercept.",
      ],
      watchOut:
        "Rearrange to $y = mx + c$ before reading off the gradient: $2x + 3y - 12 = 0$ gives $y = -\\dfrac{2}{3}x + 4$, so the gradient is $-\\dfrac{2}{3}$, not $2$.",
    },
    "Parallel and perpendicular lines": {
      points: [
        "Parallel lines have equal gradients. Perpendicular lines have gradients that multiply to $-1$, so if one has gradient $m$, the other has gradient $-\\dfrac{1}{m}$: a gradient of $\\dfrac{3}{4}$ gives a perpendicular gradient of $-\\dfrac{4}{3}$.",
        "Example: the line through $(2, -1)$ perpendicular to $y = 2x + 5$ has gradient $-\\dfrac{1}{2}$, so $y + 1 = -\\dfrac{1}{2}(x - 2)$, which is $y = -\\dfrac{1}{2}x$, or $x + 2y = 0$.",
        "To show two lines are perpendicular, find both gradients and show that their product is $-1$. A horizontal and a vertical line are also perpendicular, though a vertical line has no gradient.",
        "The shortest distance from a point to a line is along the perpendicular. For $P(1, 6)$ and $y = 2x - 1$, the perpendicular through $P$ is $y - 6 = -\\dfrac{1}{2}(x - 1)$. It meets the line at $(3, 5)$, so the distance is $\\sqrt{(3 - 1)^2 + (5 - 6)^2} = \\sqrt{5}$.",
      ],
      watchOut:
        "Find the given line's gradient correctly first: $3x + 2y = 7$ has gradient $-\\dfrac{3}{2}$, so a perpendicular line has gradient $\\dfrac{2}{3}$.",
    },
    "Length and midpoint of a line segment": {
      points: [
        "By Pythagoras, the distance from $(x_1, y_1)$ to $(x_2, y_2)$ is $\\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$. From $A(1, 2)$ to $B(7, 10)$ it is $\\sqrt{36 + 64} = 10$; give non-square answers as simplified surds, such as $\\sqrt{45} = 3\\sqrt{5}$.",
        "The midpoint is the mean of the coordinates: the midpoint of $AB$ is $\\left(\\dfrac{1 + 7}{2}, \\dfrac{2 + 10}{2}\\right) = (4, 6)$. If you know the midpoint $M$ and one end $A$, the other end is $B = 2M - A$, done for each coordinate.",
        "The perpendicular bisector of $AB$ passes through its midpoint at right angles to it. $AB$ has gradient $\\dfrac{4}{3}$, so the bisector has gradient $-\\dfrac{3}{4}$: $y - 6 = -\\dfrac{3}{4}(x - 4)$, or $3x + 4y - 36 = 0$.",
      ],
      watchOut:
        "A negative difference squared is positive: $(-3 - 3)^2 = (-6)^2 = 36$. On a calculator, type the brackets, because $-6^2$ gives $-36$.",
    },
    "Modelling with straight lines": {
      points: [
        "In a linear model $y = mx + c$, the gradient $m$ is the rate of change of $y$ per unit of $x$, and $c$ is the value of $y$ when $x = 0$. A taxi fare $C = 2.5 + 1.8d$ pounds for $d$ miles is a fixed charge of £2.50 plus £1.80 per mile.",
        "To build a model from two data points, find the gradient and then $c$. A spring is $12$ cm long with a $2$ kg mass and $18$ cm with $5$ kg, so it stretches $\\dfrac{6}{3} = 2$ cm per kg and $L = 2w + 8$, giving a natural length of $8$ cm.",
        "If $y$ is directly proportional to $x$, the model is $y = kx$, a line through the origin.",
        "Exam tip: interpret the gradient and intercept in the context, with units, and comment on whether the model works beyond the data: a real spring would not stretch like this forever.",
      ],
      watchOut:
        "Do not just say \"the gradient is $2$\": say what it means, such as \"the length increases by $2$ cm for each extra kilogram\".",
    },
  },

  // ── Circles ──────────────────────────────────────────────────────────────
  circles: {
    "Equation of a circle": {
      points: [
        "Every point $(x, y)$ on a circle is distance $r$ from the centre $(a, b)$, so by Pythagoras the circle is $(x - a)^2 + (y - b)^2 = r^2$. A circle centred at the origin is $x^2 + y^2 = r^2$.",
        "Example: the circle with centre $(3, -2)$ and radius $5$ is $(x - 3)^2 + (y + 2)^2 = 25$.",
        "Given a diameter $AB$ with $A(-1, 4)$ and $B(5, -4)$: the centre is the midpoint $(2, 0)$ and the radius is half of $AB = \\sqrt{36 + 64} = 10$, so the circle is $(x - 2)^2 + y^2 = 25$.",
        "Substitute a point to test it: on $(x - 2)^2 + y^2 = 25$, the point $(5, 4)$ gives $9 + 16 = 25$, so it lies on the circle, and $(1, 1)$ gives $2 < 25$, so it lies inside.",
        "Compare distances with radii. If a point is a distance $d$ from the centre and $d > r$, its shortest distance to the circle is $d - r$. Two circles with radii $r_1$ and $r_2$ and centres a distance $d$ apart touch externally when $d = r_1 + r_2$, touch internally when $d$ is the difference of the radii, and do not meet when $d > r_1 + r_2$, or when $d$ is less than the difference.",
      ],
      watchOut:
        "The right-hand side is the radius squared: a radius of $2\\sqrt{5}$ gives $r^2 = 20$, not $10$ or $2\\sqrt{5}$.",
    },
    "Completing the square to find centre and radius": {
      points: [
        "An equation such as $x^2 + y^2 + 6x - 8y - 11 = 0$ is a circle. Group the $x$ terms and the $y$ terms, and complete the square on each.",
        "$x^2 + 6x = (x + 3)^2 - 9$ and $y^2 - 8y = (y - 4)^2 - 16$, so $(x + 3)^2 + (y - 4)^2 = 9 + 16 + 11 = 36$: the centre is $(-3, 4)$ and the radius is $6$.",
        "The coefficients of $x^2$ and $y^2$ must be equal; if they are both $2$, divide the whole equation by $2$ first.",
        "The right-hand side must be positive to give a circle. For $x^2 + y^2 - 4x + 2y + k = 0$: $(x - 2)^2 + (y + 1)^2 = 5 - k$, so $k < 5$.",
      ],
      watchOut:
        "A constant changes sign when it moves across the equals sign: the $-11$ becomes $+11$, so $r^2 = 9 + 16 + 11$, not $9 + 16 - 11$.",
    },
    "Tangents and normals to circles": {
      points: [
        "A tangent touches the circle at one point and is perpendicular to the radius there. The normal at that point is perpendicular to the tangent, so it lies along the radius and passes through the centre.",
        "Method: find the gradient of the radius from the centre to the point, take the negative reciprocal, and use $y - y_1 = m(x - x_1)$.",
        "Example: $(x - 1)^2 + (y - 2)^2 = 25$ at $P(4, 6)$. The radius has gradient $\\dfrac{6 - 2}{4 - 1} = \\dfrac{4}{3}$, so the tangent has gradient $-\\dfrac{3}{4}$: $y - 6 = -\\dfrac{3}{4}(x - 4)$, or $3x + 4y - 36 = 0$.",
        "From a point outside the circle, the tangent, the radius and the line to the centre make a right-angled triangle: from $(10, 2)$ to the circle above, the tangent length is $\\sqrt{9^2 - 5^2} = \\sqrt{56} = 2\\sqrt{14}$.",
      ],
      watchOut:
        "Use the gradient from the centre to the point, not from the origin: they are the same only when the circle is centred at $(0, 0)$.",
    },
    "Intersections of lines and circles": {
      points: [
        "To find where a line meets a circle, substitute the line into the circle's equation, solve the quadratic, and find each matching value from the line.",
        "Example: $x^2 + y^2 = 25$ and $y = x + 1$. Then $x^2 + (x + 1)^2 = 25$, so $2x^2 + 2x - 24 = 0$, $x^2 + x - 12 = 0$ and $(x + 4)(x - 3) = 0$, giving $(3, 4)$ and $(-4, -3)$.",
        "The discriminant of that quadratic tells you how they meet: positive means two points, zero means the line is a tangent, negative means it misses. For $y = x + k$ to touch $x^2 + y^2 = 8$: $2x^2 + 2kx + k^2 - 8 = 0$ needs $4k^2 - 8(k^2 - 8) = 0$, so $64 - 4k^2 = 0$ and $k = \\pm 4$.",
        "The length of the chord is the distance between the two points: from $(3, 4)$ to $(-4, -3)$ it is $\\sqrt{49 + 49} = 7\\sqrt{2}$.",
      ],
      watchOut:
        "Expand the squared bracket properly: $(x + k)^2 = x^2 + 2kx + k^2$, not $x^2 + k^2$.",
    },
    "Circle properties": {
      points: [
        "Three facts to use with coordinates: the angle in a semicircle is $90^\\circ$, the perpendicular from the centre to a chord bisects the chord, and a tangent is perpendicular to the radius.",
        "If the angle at $C$ in triangle $ABC$ is $90^\\circ$, then $AB$ is a diameter of the circle through $A$, $B$ and $C$. For $A(-1, 0)$, $B(5, 0)$ and $C(2, 3)$, $AC$ has gradient $1$ and $BC$ has gradient $-1$, so $AB$ is a diameter and the centre is its midpoint $(2, 0)$.",
        "The centre of the circle through three points is where the perpendicular bisectors of two of the chords meet. For $(0, 0)$, $(6, 0)$ and $(0, 4)$ these are $x = 3$ and $y = 2$, so the centre is $(3, 2)$ and the radius is $\\sqrt{13}$.",
        "The radius, the distance from the centre to a chord, and half the chord make a right-angled triangle: with radius $5$ and distance $3$, half the chord is $4$, so the chord is $8$ long.",
      ],
      watchOut:
        "Do not assume a right angle or a diameter from a diagram: show it, for example by showing the product of two gradients is $-1$, and then state the property you are using.",
    },
  },
};

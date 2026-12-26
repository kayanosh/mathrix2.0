import type { SectionNotes } from "../types";

export const SECTIONS: SectionNotes = {
  // ── Binomial expansion ───────────────────────────────────────────────────
  "binomial-y12": {
    "Pascal's triangle": {
      points: [
        "Pascal's triangle starts with $1$ at the top; every row begins and ends with $1$, and each number inside is the sum of the two numbers just above it. From the row $1, 4, 6, 4, 1$ the next row is $1, 5, 10, 10, 5, 1$.",
        "The row that starts $1, n, \\dots$ has $n + 1$ numbers and gives the coefficients of $(a + b)^n$. The powers of $a$ go down from $n$ to $0$ while the powers of $b$ go up from $0$ to $n$, so in every term the two powers add up to $n$.",
        "Example: $(2 + x)^3$ uses the row $1, 3, 3, 1$, so $(2 + x)^3 = 2^3 + 3(2^2)x + 3(2)x^2 + x^3 = 8 + 12x + 6x^2 + x^3$.",
        "Pascal's triangle is quick for small powers such as $n = 3, 4, 5$. For larger $n$, or when you only need one term, use $\\binom{n}{r}$ instead of writing out lots of rows.",
      ],
      watchOut:
        "Using the wrong row: $(1 + x)^4$ needs the row $1, 4, 6, 4, 1$, which has five numbers, not the row $1, 3, 3, 1$. The row for power $n$ always has $n + 1$ entries.",
    },
    "Factorial notation and nCr": {
      points: [
        "$n!$ (\"$n$ factorial\") is $n \\times (n - 1) \\times \\dots \\times 2 \\times 1$, so $5! = 120$, and by definition $0! = 1$. Factorials cancel neatly: $\\dfrac{10!}{8!} = 10 \\times 9 = 90$.",
        "$\\binom{n}{r} = \\dfrac{n!}{r!\\,(n - r)!}$, also written ${}^nC_r$, is the number of ways of choosing $r$ things from $n$. It is also entry number $r$ in row $n$ of Pascal's triangle, counting from $r = 0$: $\\binom{5}{2} = \\dfrac{5!}{2!\\,3!} = 10$.",
        "Useful facts: $\\binom{n}{0} = \\binom{n}{n} = 1$, $\\binom{n}{1} = n$, and $\\binom{n}{r} = \\binom{n}{n - r}$, so $\\binom{8}{6} = \\binom{8}{2} = 28$.",
        "When $n$ is unknown, write $\\binom{n}{2} = \\dfrac{n(n - 1)}{2}$. For example, if $\\binom{n}{2} = 28$ then $n(n - 1) = 56$, so $n^2 - n - 56 = 0$, $(n - 8)(n + 7) = 0$ and $n = 8$.",
      ],
      watchOut:
        "Cancelling factorials wrongly: $\\dfrac{10!}{8!}$ is $10 \\times 9 = 90$, not $\\dfrac{10}{8}$ or $2!$. Also remember $0! = 1$, not $0$, which is why $\\binom{n}{0} = 1$.",
    },
    "Expanding (a + bx)^n": {
      points: [
        "For a positive integer $n$, $(a + b)^n = a^n + \\binom{n}{1}a^{n-1}b + \\binom{n}{2}a^{n-2}b^2 + \\dots + b^n$, which has $n + 1$ terms. For $(a + bx)^n$, the second term in the bracket is the whole of $bx$, sign included.",
        "Example, first three terms of $(2 - 3x)^4$: $2^4 + \\binom{4}{1}(2^3)(-3x) + \\binom{4}{2}(2^2)(-3x)^2 = 16 - 96x + 216x^2$.",
        "When $a = 1$ the powers of $a$ disappear: $(1 + bx)^n = 1 + n(bx) + \\dfrac{n(n - 1)}{2}(bx)^2 + \\dots$",
        "\"In ascending powers of $x$\" means start with the constant and go up. If asked for the first three terms, stop at $x^2$ and simplify each coefficient fully.",
      ],
      watchOut:
        "Write each power of the second term in a bracket: $(-3x)^2 = 9x^2$. Writing $-3x^2$ loses both the square of $3$ and the change of sign.",
    },
    "Finding a coefficient": {
      points: [
        "The term in $x^r$ in $(a + bx)^n$ is $\\binom{n}{r}a^{n-r}(bx)^r$, so you can find one coefficient without the whole expansion. In $(1 - 2x)^6$ the coefficient of $x^3$ is $\\binom{6}{3}(-2)^3 = 20 \\times (-8) = -160$.",
        "Another example: in $(2 + x)^7$ the term in $x^3$ is $\\binom{7}{3}(2^4)x^3 = 35 \\times 16x^3 = 560x^3$, so the coefficient is $560$.",
        "If a coefficient is given, set up an equation for the unknown. If the coefficient of $x^2$ in $(1 + kx)^6$ is $60$ and $k > 0$, then $\\binom{6}{2}k^2 = 15k^2 = 60$, so $k^2 = 4$ and $k = 2$.",
        "For a product such as $(1 + 3x)(1 - x)^5$, expand $(1 - x)^5 = 1 - 5x + 10x^2 + \\dots$, then collect every way of making $x^2$: $1 \\times 10x^2 + 3x \\times (-5x) = -5x^2$, so the coefficient is $-5$. For $(1 + px)(1 - x)^5$ it is $10 - 5p$, so if you are told it is $-20$, then $p = 6$.",
        "For a bracket such as $\\left(x^2 + \\dfrac{2}{x}\\right)^6$, write the general term and collect the powers of $x$: $\\binom{6}{r}(x^2)^{6 - r}\\left(\\dfrac{2}{x}\\right)^r$ has the power $x^{12 - 3r}$. The constant term needs $12 - 3r = 0$, so $r = 4$, and it is $\\binom{6}{4} \\times 2^4 = 15 \\times 16 = 240$.",
      ],
      watchOut:
        "The term in $x^r$ uses $\\binom{n}{r}$ and is the $(r + 1)$th term: the term in $x^3$ is the fourth term, so it needs $\\binom{n}{3}$, not $\\binom{n}{4}$.",
    },
    "Estimating with a binomial expansion": {
      points: [
        "To estimate a power such as $0.98^5$, choose $x$ so that the bracket equals the number: $1 - 2x = 0.98$ gives $x = 0.01$. Then substitute that $x$ into the expansion of $(1 - 2x)^5$.",
        "$(1 - 2x)^5 = 1 - 10x + 40x^2 - 80x^3 + \\dots$, so $0.98^5 \\approx 1 - 0.1 + 0.004 - 0.00008 = 0.90392$, which agrees with the true value $0.903920\\dots$ to five decimal places.",
        "This works because $x$ is small, so $x^2, x^3, \\dots$ are tiny and the later terms barely change the answer. With a larger $x$, such as $0.5$, the first few terms would give a poor estimate.",
        "To judge an estimate, find the percentage error: $\\dfrac{|\\text{estimate} - \\text{true value}|}{\\text{true value}} \\times 100\\%$. Show the value of $x$ you substitute, as that step earns a mark.",
      ],
      watchOut:
        "Substituting the wrong value: for $0.98^5$ from $(1 - 2x)^5$, $x$ is $0.01$ (from solving $1 - 2x = 0.98$), not $0.98$ or $0.02$.",
    },
  },

  // ── Trigonometric ratios and graphs ──────────────────────────────────────
  "trig-y12": {
    "The cosine rule": {
      points: [
        "In any triangle with side $a$ opposite angle $A$, $a^2 = b^2 + c^2 - 2bc\\cos A$, where $b$ and $c$ are the two sides that meet at $A$. Use it when you know two sides and the angle between them, or all three sides.",
        "To find a side: with $b = 5$, $c = 7$ and $A = 60^\\circ$, $a^2 = 25 + 49 - 70\\cos 60^\\circ = 74 - 35 = 39$, so $a = \\sqrt{39} \\approx 6.24$.",
        "To find an angle, rearrange to $\\cos A = \\dfrac{b^2 + c^2 - a^2}{2bc}$. For sides $4, 5, 6$, the largest angle is opposite $6$: $\\cos A = \\dfrac{16 + 25 - 36}{40} = \\dfrac{1}{8}$, so $A \\approx 82.8^\\circ$.",
        "A negative value of $\\cos A$ means the angle is obtuse, and $\\cos^{-1}$ gives it directly, so there is only one answer when you find an angle from three sides. Keep unrounded values in your calculator until the final answer.",
        "If you know two sides and an angle that is not between them, the cosine rule gives a quadratic in the third side. With $A = 60^\\circ$, $a = 7$ and $b = 8$: $49 = 64 + c^2 - 8c$, so $c^2 - 8c + 15 = 0$ and $c = 3$ or $c = 5$. Two positive roots mean two possible triangles.",
      ],
      watchOut:
        "Working out $(b^2 + c^2 - 2bc) \\times \\cos A$: the cosine only multiplies $2bc$. Find $2bc\\cos A$ first, then subtract it from $b^2 + c^2$.",
    },
    "The sine rule and the ambiguous case": {
      points: [
        "The sine rule is $\\dfrac{a}{\\sin A} = \\dfrac{b}{\\sin B} = \\dfrac{c}{\\sin C}$, or $\\dfrac{\\sin A}{a} = \\dfrac{\\sin B}{b} = \\dfrac{\\sin C}{c}$, which is easier for finding an angle. You need one complete pair: a side and the angle opposite it.",
        "To find a side: if $A = 40^\\circ$, $a = 8$ and $B = 65^\\circ$, then $b = \\dfrac{8\\sin 65^\\circ}{\\sin 40^\\circ} \\approx 11.3$.",
        "Finding an angle can give two triangles, because $\\sin B = \\sin(180^\\circ - B)$. With $A = 30^\\circ$, $a = 6$ and $b = 10$: $\\sin B = \\dfrac{10\\sin 30^\\circ}{6} = \\dfrac{5}{6}$, so $B \\approx 56.4^\\circ$ or $B \\approx 123.6^\\circ$, and both work since $30^\\circ + 123.6^\\circ < 180^\\circ$.",
        "If the known angle is opposite the longer of the two known sides, the angle you find must be smaller than it, so it is acute and there is only one triangle.",
        "To see when there are two triangles, take an acute angle $A$, the side $b$ next to it and the side $a$ opposite it. The shortest distance from $C$ to the line $AB$ is $b\\sin A$. So there are two triangles when $b\\sin A < a < b$, one right-angled triangle when $a = b\\sin A$, one triangle when $a \\geqslant b$, and none when $a < b\\sin A$.",
      ],
      watchOut:
        "Always test $180^\\circ - B$ as well as the calculator's value. Reject it only if, added to the angle you already know, it makes $180^\\circ$ or more, not just because it is obtuse.",
    },
    "Area of a triangle": {
      points: [
        "Area $= \\dfrac{1}{2}ab\\sin C$, where $C$ is the angle between sides $a$ and $b$. It works for any triangle, and for a right angle it becomes $\\dfrac{1}{2} \\times$ base $\\times$ height since $\\sin 90^\\circ = 1$.",
        "Example: sides $6$ cm and $9$ cm with $50^\\circ$ between them give area $= \\dfrac{1}{2} \\times 6 \\times 9 \\times \\sin 50^\\circ \\approx 20.7$ cm$^2$.",
        "Given the area, you can find the angle, but there may be two answers: if two sides are $6$ and $10$ and the area is $15$, then $30\\sin C = 15$, $\\sin C = \\dfrac{1}{2}$ and $C = 30^\\circ$ or $150^\\circ$.",
        "Many questions combine the rules: use the cosine or sine rule to find the angle you need, then the area formula. With an exact value, such as $\\sin 60^\\circ = \\dfrac{\\sqrt{3}}{2}$, give the area as a surd if asked.",
      ],
      watchOut:
        "Using an angle that is not between the two sides you have: find the included angle first, from the angle sum or the sine rule, then use $\\dfrac{1}{2}ab\\sin C$.",
    },
    "Graphs of sine, cosine and tangent": {
      points: [
        "$y = \\sin x$ is $0$ at $0^\\circ, 180^\\circ, 360^\\circ$, has maximum $1$ at $90^\\circ$ and minimum $-1$ at $270^\\circ$. $y = \\cos x$ has maximum $1$ at $0^\\circ$ and $360^\\circ$, minimum $-1$ at $180^\\circ$, and is $0$ at $90^\\circ$ and $270^\\circ$. Both repeat every $360^\\circ$.",
        "$y = \\tan x$ is $0$ at $0^\\circ, 180^\\circ, 360^\\circ$, passes through $(45^\\circ, 1)$, repeats every $180^\\circ$, and has vertical asymptotes at $x = 90^\\circ, 270^\\circ, \\dots$ where $\\cos x = 0$.",
        "The graphs show the symmetries you use to solve equations: $\\sin(180^\\circ - x) = \\sin x$, $\\cos(360^\\circ - x) = \\cos x$, $\\cos(-x) = \\cos x$, $\\sin(-x) = -\\sin x$ and $\\tan(x + 180^\\circ) = \\tan x$.",
        "For a sketch over another range, such as $-360^\\circ \\leq x \\leq 360^\\circ$, repeat the shape using the period. Label where the graph meets the axes and the coordinates of maximum and minimum points.",
      ],
      watchOut:
        "Drawing $y = \\tan x$ as a wave between $-1$ and $1$: it has no maximum or minimum, takes every value, and has vertical asymptotes every $180^\\circ$, starting at $x = 90^\\circ$.",
    },
    "Transforming trigonometric graphs": {
      points: [
        "Outside the function: $y = a\\sin x$ is a vertical stretch with scale factor $a$, so the amplitude is $|a|$; $y = \\sin x + d$ moves the graph up by $d$; $y = -\\sin x$ reflects it in the $x$-axis.",
        "Inside the function: $y = \\sin bx$ is a horizontal stretch with scale factor $\\dfrac{1}{b}$, so the period is $\\dfrac{360^\\circ}{b}$ (for $y = \\cos 3x$ it is $120^\\circ$); $y = \\sin(x + c)$ is a translation of $c$ to the left; $y = \\sin(-x)$ reflects in the $y$-axis.",
        "Track key points through the change. For $y = \\cos(x + 30^\\circ)$ with $0^\\circ \\leq x \\leq 360^\\circ$: the minimum is where $x + 30^\\circ = 180^\\circ$, at $(150^\\circ, -1)$; the maximum is where $x + 30^\\circ = 360^\\circ$, at $(330^\\circ, 1)$; and the $y$-intercept is $\\cos 30^\\circ = \\dfrac{\\sqrt{3}}{2}$.",
        "$y = \\tan bx$ has period $\\dfrac{180^\\circ}{b}$, and its asymptotes move too. $y = \\tan 2x$ has period $90^\\circ$ and asymptotes where $2x = 90^\\circ, 270^\\circ, \\dots$, so for $0^\\circ \\leqslant x \\leqslant 360^\\circ$ they are $x = 45^\\circ$, $135^\\circ$, $225^\\circ$ and $315^\\circ$.",
      ],
      watchOut:
        "Changes inside the bracket do the opposite of what they look like: $y = \\sin(x - 45^\\circ)$ moves $45^\\circ$ to the right, and $y = \\sin 3x$ has period $120^\\circ$, not $1080^\\circ$.",
    },
  },

  // ── Trigonometric identities and equations ───────────────────────────────
  "trig-identities-y12": {
    "Angles in all four quadrants": {
      points: [
        "Angles are measured anticlockwise from the positive $x$-axis (negative angles go clockwise). The point at angle $\\theta$ on the unit circle is $(\\cos\\theta, \\sin\\theta)$, and $\\tan\\theta = \\dfrac{\\sin\\theta}{\\cos\\theta}$, so the signs follow from the quadrant.",
        "Signs (CAST): from $0^\\circ$ to $90^\\circ$ all are positive, from $90^\\circ$ to $180^\\circ$ only $\\sin$, from $180^\\circ$ to $270^\\circ$ only $\\tan$, and from $270^\\circ$ to $360^\\circ$ only $\\cos$.",
        "To find a ratio of any angle, find the acute angle it makes with the $x$-axis, then fix the sign from the quadrant. $210^\\circ$ makes $30^\\circ$ in the third quadrant, so $\\sin 210^\\circ = -\\sin 30^\\circ = -\\dfrac{1}{2}$; $135^\\circ$ makes $45^\\circ$ in the second, so $\\tan 135^\\circ = -1$.",
        "This gives rules such as $\\sin(180^\\circ - \\theta) = \\sin\\theta$, $\\sin(180^\\circ + \\theta) = -\\sin\\theta$ and $\\cos(360^\\circ - \\theta) = \\cos\\theta$.",
      ],
      watchOut:
        "Getting the size right but the sign wrong: $\\cos 120^\\circ = -\\dfrac{1}{2}$, not $\\dfrac{1}{2}$, because cosine is negative in the second quadrant. Decide the acute angle and the sign as two separate steps.",
    },
    "Exact values": {
      points: [
        "Half of an equilateral triangle with side $2$ has sides $1$, $\\sqrt{3}$ and $2$ and angles $30^\\circ$ and $60^\\circ$: so $\\sin 30^\\circ = \\dfrac{1}{2}$, $\\cos 30^\\circ = \\dfrac{\\sqrt{3}}{2}$, $\\tan 30^\\circ = \\dfrac{1}{\\sqrt{3}}$, and $\\sin 60^\\circ = \\dfrac{\\sqrt{3}}{2}$, $\\cos 60^\\circ = \\dfrac{1}{2}$, $\\tan 60^\\circ = \\sqrt{3}$.",
        "A right-angled isosceles triangle with sides $1$, $1$ and $\\sqrt{2}$ gives $\\sin 45^\\circ = \\cos 45^\\circ = \\dfrac{1}{\\sqrt{2}} = \\dfrac{\\sqrt{2}}{2}$ and $\\tan 45^\\circ = 1$. From the graphs, $\\sin 0^\\circ = 0$, $\\cos 0^\\circ = 1$, $\\sin 90^\\circ = 1$, $\\cos 90^\\circ = 0$, and $\\tan 90^\\circ$ is undefined.",
        "Combine these with the quadrant signs: $\\sin 240^\\circ = -\\dfrac{\\sqrt{3}}{2}$, $\\cos 135^\\circ = -\\dfrac{\\sqrt{2}}{2}$ and $\\tan 330^\\circ = -\\dfrac{1}{\\sqrt{3}}$.",
        "\"Exact\" means surds and fractions, not decimals: a triangle with sides $4$ and $6$ and $60^\\circ$ between them has area $\\dfrac{1}{2} \\times 4 \\times 6 \\times \\dfrac{\\sqrt{3}}{2} = 6\\sqrt{3}$.",
      ],
      watchOut:
        "Mixing up $\\sin 30^\\circ$ and $\\sin 60^\\circ$: in the $1, \\sqrt{3}, 2$ triangle the larger angle, $60^\\circ$, faces the larger short side, $\\sqrt{3}$, so $\\sin 60^\\circ = \\dfrac{\\sqrt{3}}{2}$. A decimal such as $0.866$ is not exact.",
    },
    "The two identities": {
      points: [
        "$\\tan\\theta \\equiv \\dfrac{\\sin\\theta}{\\cos\\theta}$ (where $\\cos\\theta \\neq 0$) and $\\sin^2\\theta + \\cos^2\\theta \\equiv 1$, which comes from Pythagoras on the unit circle. The sign $\\equiv$ means true for every value of $\\theta$; rearrange as $\\sin^2\\theta = 1 - \\cos^2\\theta$ or $\\cos^2\\theta = 1 - \\sin^2\\theta$.",
        "Use them to find one ratio from another. If $\\sin\\theta = \\dfrac{3}{5}$ and $\\theta$ is obtuse, then $\\cos^2\\theta = 1 - \\dfrac{9}{25} = \\dfrac{16}{25}$, so $\\cos\\theta = -\\dfrac{4}{5}$ and $\\tan\\theta = -\\dfrac{3}{4}$.",
        "To prove an identity, start with one side (usually the more complicated one) and work until you reach the other. For example, $(\\sin\\theta + \\cos\\theta)^2 = \\sin^2\\theta + 2\\sin\\theta\\cos\\theta + \\cos^2\\theta = 1 + 2\\sin\\theta\\cos\\theta$.",
        "Useful moves in proofs: write $\\tan\\theta$ as $\\dfrac{\\sin\\theta}{\\cos\\theta}$, put fractions over a common denominator, and replace $\\sin^2\\theta + \\cos^2\\theta$ by $1$.",
      ],
      watchOut:
        "Taking only the positive square root: $\\cos^2\\theta = \\dfrac{16}{25}$ gives $\\cos\\theta = \\pm\\dfrac{4}{5}$, and the quadrant of $\\theta$ decides which sign is right.",
    },
    "Solving simple equations": {
      points: [
        "The calculator gives one value, the principal value: $\\sin^{-1}$ and $\\tan^{-1}$ give an angle from $-90^\\circ$ to $90^\\circ$, and $\\cos^{-1}$ from $0^\\circ$ to $180^\\circ$. Use the graph or CAST to find every other solution in the range.",
        "For $\\cos x = -0.4$ with $0^\\circ \\leq x \\leq 360^\\circ$: $x = \\cos^{-1}(-0.4) \\approx 113.6^\\circ$ and $x = 360^\\circ - 113.6^\\circ = 246.4^\\circ$. For $\\tan x = 2$ with $-180^\\circ \\leq x \\leq 180^\\circ$: $x \\approx 63.4^\\circ$ and $63.4^\\circ - 180^\\circ = -116.6^\\circ$.",
        "If both $\\sin x$ and $\\cos x$ appear to the first power, divide to get $\\tan x$: $\\sin x = 3\\cos x$ gives $\\tan x = 3$, so $x \\approx 71.6^\\circ$ or $251.6^\\circ$ for $0^\\circ \\leq x < 360^\\circ$. (This is safe here: if $\\cos x = 0$ then $\\sin x = \\pm 1$, which does not satisfy the equation.)",
        "For a multiple angle, change the range first. For $\\sin 2x = \\dfrac{\\sqrt{3}}{2}$ with $0^\\circ \\leq x < 360^\\circ$, solve for $0^\\circ \\leq 2x < 720^\\circ$: $2x = 60^\\circ, 120^\\circ, 420^\\circ, 480^\\circ$, so $x = 30^\\circ, 60^\\circ, 210^\\circ, 240^\\circ$.",
      ],
      watchOut:
        "When $\\sin^{-1}$ gives a negative angle outside the range, use it rather than give it: $\\sin x = -0.5$ gives $-30^\\circ$, and the solutions in $0^\\circ \\leq x \\leq 360^\\circ$ are $180^\\circ + 30^\\circ = 210^\\circ$ and $360^\\circ - 30^\\circ = 330^\\circ$.",
    },
    "Harder equations and quadratics in trigonometry": {
      points: [
        "For $\\sin(x + 30^\\circ) = 0.5$ with $0^\\circ \\leq x < 360^\\circ$, let $u = x + 30^\\circ$, so $30^\\circ \\leq u < 390^\\circ$. Then $u = 30^\\circ$ or $150^\\circ$, and subtracting $30^\\circ$ gives $x = 0^\\circ$ or $120^\\circ$.",
        "Treat a quadratic in $\\cos x$ like a quadratic in $c$, where $c = \\cos x$:$2\\cos^2 x - \\cos x - 1 = 0$ gives $(2\\cos x + 1)(\\cos x - 1) = 0$, so $\\cos x = -\\dfrac{1}{2}$ or $\\cos x = 1$. For $0^\\circ \\leq x \\leq 360^\\circ$, $x = 0^\\circ, 120^\\circ, 240^\\circ, 360^\\circ$.",
        "If $\\sin^2 x$ and $\\cos x$ both appear, use $\\sin^2 x = 1 - \\cos^2 x$ to get one function. $2\\sin^2 x + 3\\cos x = 3$ becomes $2 - 2\\cos^2 x + 3\\cos x = 3$, so $2\\cos^2 x - 3\\cos x + 1 = 0$, $(2\\cos x - 1)(\\cos x - 1) = 0$ and $x = 0^\\circ, 60^\\circ, 300^\\circ, 360^\\circ$.",
        "Reject impossible roots with a reason: $\\sin x = 2$ has no solutions because $-1 \\leq \\sin x \\leq 1$. Never divide by $\\sin x$ or $\\cos x$ when it could be $0$; factorise it out instead.",
      ],
      watchOut:
        "Square-rooting without $\\pm$: $\\tan^2 x = 3$ gives $\\tan x = \\sqrt{3}$ or $\\tan x = -\\sqrt{3}$, so in $0^\\circ \\leq x < 360^\\circ$ there are four solutions, $60^\\circ, 120^\\circ, 240^\\circ, 300^\\circ$.",
    },
  },

  // ── Vectors in two dimensions ────────────────────────────────────────────
  "vectors-2d": {
    "Vector notation": {
      points: [
        "A vector has size and direction; a scalar has only size. Vectors are printed in bold, $\\mathbf{a}$, underlined when handwritten, or written $\\overrightarrow{AB}$ for the vector from $A$ to $B$. $2\\mathbf{i} - 3\\mathbf{j}$ is the same as the column vector with $2$ on top and $-3$ underneath.",
        "Add, subtract and multiply by a scalar one component at a time. With $\\mathbf{a} = 2\\mathbf{i} + 3\\mathbf{j}$ and $\\mathbf{b} = \\mathbf{i} - 4\\mathbf{j}$, $2\\mathbf{a} - \\mathbf{b} = 4\\mathbf{i} + 6\\mathbf{j} - \\mathbf{i} + 4\\mathbf{j} = 3\\mathbf{i} + 10\\mathbf{j}$.",
        "Joining routes end to end gives the triangle law: $\\overrightarrow{AB} + \\overrightarrow{BC} = \\overrightarrow{AC}$. The vector $-\\mathbf{a}$ has the same size as $\\mathbf{a}$ but the opposite direction, so $\\overrightarrow{BA} = -\\overrightarrow{AB}$.",
        "The parallelogram law gives the same sum. If $\\mathbf{a}$ and $\\mathbf{b}$ are two sides of a parallelogram from the same corner, the diagonal from that corner is $\\mathbf{a} + \\mathbf{b}$. The other diagonal, from the end of $\\mathbf{b}$ to the end of $\\mathbf{a}$, is $\\mathbf{a} - \\mathbf{b}$.",
        "Vectors are parallel when one is a scalar multiple of the other: $6\\mathbf{i} - 9\\mathbf{j} = 3(2\\mathbf{i} - 3\\mathbf{j})$, so these two are parallel.",
      ],
      watchOut:
        "When subtracting, change the sign of both components: $(2\\mathbf{i} + 3\\mathbf{j}) - (\\mathbf{i} - 4\\mathbf{j}) = \\mathbf{i} + 7\\mathbf{j}$, not $\\mathbf{i} - \\mathbf{j}$.",
    },
    "Magnitude and direction": {
      points: [
        "The magnitude of $\\mathbf{a} = p\\mathbf{i} + q\\mathbf{j}$ is $|\\mathbf{a}| = \\sqrt{p^2 + q^2}$, by Pythagoras: $|5\\mathbf{i} - 12\\mathbf{j}| = \\sqrt{25 + 144} = 13$. A unit vector has magnitude $1$, and the unit vector in the direction of $\\mathbf{a}$ is $\\dfrac{\\mathbf{a}}{|\\mathbf{a}|} = \\dfrac{1}{13}(5\\mathbf{i} - 12\\mathbf{j})$.",
        "For direction, sketch the vector and use a right-angled triangle. $5\\mathbf{i} - 12\\mathbf{j}$ points right and down, and $\\tan^{-1}\\left(\\dfrac{12}{5}\\right) \\approx 67.4^\\circ$, so it makes $67.4^\\circ$ below the positive $x$-axis.",
        "Going the other way, a vector of magnitude $r$ at angle $\\theta$ above the positive $x$-axis is $r\\cos\\theta\\,\\mathbf{i} + r\\sin\\theta\\,\\mathbf{j}$: magnitude $10$ at $30^\\circ$ gives $5\\sqrt{3}\\,\\mathbf{i} + 5\\mathbf{j}$.",
        "For a vector of given magnitude in a given direction, scale the unit vector: magnitude $26$ in the direction of $5\\mathbf{i} - 12\\mathbf{j}$ is $2(5\\mathbf{i} - 12\\mathbf{j}) = 10\\mathbf{i} - 24\\mathbf{j}$.",
      ],
      watchOut:
        "A negative component still adds to the magnitude: $|5\\mathbf{i} - 12\\mathbf{j}| = \\sqrt{5^2 + (-12)^2} = 13$, not $\\sqrt{25 - 144}$.",
    },
    "Position vectors": {
      points: [
        "The position vector of a point $A$ is $\\overrightarrow{OA} = \\mathbf{a}$, the vector from the origin $O$ to $A$. The point $A(3, -1)$ has position vector $3\\mathbf{i} - \\mathbf{j}$.",
        "The vector between two points is end minus start: $\\overrightarrow{AB} = \\mathbf{b} - \\mathbf{a}$. With $A(3, -1)$ and $B(7, 2)$, $\\overrightarrow{AB} = 4\\mathbf{i} + 3\\mathbf{j}$, and the distance $AB = \\sqrt{16 + 9} = 5$.",
        "The midpoint $M$ of $AB$ has position vector $\\dfrac{1}{2}(\\mathbf{a} + \\mathbf{b})$, here $5\\mathbf{i} + \\dfrac{1}{2}\\mathbf{j}$. For a point $P$ further along, go to $A$ and then a fraction of $\\overrightarrow{AB}$: $\\overrightarrow{OP} = \\mathbf{a} + k\\overrightarrow{AB}$.",
      ],
      watchOut:
        "Using the ratio as the fraction: if $AP : PB = 1 : 3$ then $P$ is $\\dfrac{1}{4}$ of the way along, so $\\overrightarrow{AP} = \\dfrac{1}{4}\\overrightarrow{AB}$, not $\\dfrac{1}{3}\\overrightarrow{AB}$.",
    },
    "Solving geometric problems": {
      points: [
        "Write each vector you need as a route through known vectors. In triangle $OAB$ with $\\overrightarrow{OA} = \\mathbf{a}$ and $\\overrightarrow{OB} = \\mathbf{b}$, the midpoint $M$ of $AB$ has $\\overrightarrow{OM} = \\mathbf{a} + \\dfrac{1}{2}(\\mathbf{b} - \\mathbf{a}) = \\dfrac{1}{2}\\mathbf{a} + \\dfrac{1}{2}\\mathbf{b}$.",
        "To show three points are collinear, show two of the vectors between them are parallel and share a point. For $A(1, 2)$, $B(3, 5)$ and $C(7, 11)$: $\\overrightarrow{AB} = 2\\mathbf{i} + 3\\mathbf{j}$ and $\\overrightarrow{BC} = 4\\mathbf{i} + 6\\mathbf{j} = 2\\overrightarrow{AB}$.",
        "If $\\mathbf{a}$ and $\\mathbf{b}$ are not parallel and $\\lambda\\mathbf{a} + \\mu\\mathbf{b} = 3\\mathbf{a} - 2\\mathbf{b}$, then $\\lambda = 3$ and $\\mu = -2$. So to find where two lines cross, write the vector to the crossing point two ways, with an unknown in each, and equate the coefficients of $\\mathbf{a}$ and of $\\mathbf{b}$.",
        "Example: in triangle $OAB$, $M$ and $N$ are the midpoints of $OA$ and $OB$, and $AN$ and $BM$ meet at $X$. Along $AN$, $\\overrightarrow{OX} = \\mathbf{a} + s\\left(\\dfrac{1}{2}\\mathbf{b} - \\mathbf{a}\\right)$, and along $BM$, $\\overrightarrow{OX} = \\mathbf{b} + t\\left(\\dfrac{1}{2}\\mathbf{a} - \\mathbf{b}\\right)$. Equating coefficients, $1 - s = \\dfrac{1}{2}t$ and $\\dfrac{1}{2}s = 1 - t$, so $s = t = \\dfrac{2}{3}$ and $\\overrightarrow{OX} = \\dfrac{1}{3}\\mathbf{a} + \\dfrac{1}{3}\\mathbf{b}$.",
      ],
      watchOut:
        "Showing $\\overrightarrow{AB}$ and $\\overrightarrow{BC}$ are parallel is not enough to prove collinearity: you must also say they share the point $B$, so $A$, $B$ and $C$ lie on one straight line.",
    },
    "Modelling with vectors": {
      points: [
        "Displacement, velocity, acceleration and force are vectors; distance and speed are scalars. Speed is the magnitude of the velocity: a velocity of $(4\\mathbf{i} - \\mathbf{j})$ km h$^{-1}$ gives speed $\\sqrt{17} \\approx 4.12$ km h$^{-1}$.",
        "At constant velocity $\\mathbf{v}$, the position after time $t$ is $\\mathbf{r} = \\mathbf{r}_0 + t\\mathbf{v}$, where $\\mathbf{r}_0$ is the start. A ship starting at $(2\\mathbf{i} + 3\\mathbf{j})$ km with velocity $(4\\mathbf{i} - \\mathbf{j})$ km h$^{-1}$ is at $2\\mathbf{i} + 3\\mathbf{j} + 3(4\\mathbf{i} - \\mathbf{j}) = 14\\mathbf{i}$ km after $3$ hours.",
        "The resultant of several forces is their sum, and an object in equilibrium has resultant zero. If $\\mathbf{F}_1 = (3\\mathbf{i} + 2\\mathbf{j})$ N, $\\mathbf{F}_2 = (-5\\mathbf{i} + 4\\mathbf{j})$ N and the three forces balance, then $\\mathbf{F}_3 = -(\\mathbf{F}_1 + \\mathbf{F}_2) = (2\\mathbf{i} - 6\\mathbf{j})$ N.",
        "When $\\mathbf{i}$ points east and $\\mathbf{j}$ north, a sketch turns a vector into a bearing. $5\\mathbf{i} - 12\\mathbf{j}$ points east and south, at $\\tan^{-1}\\dfrac{12}{5} = 67.4^\\circ$ below east, so its bearing is $90^\\circ + 67.4^\\circ = 157.4^\\circ$.",
        "Going back from a bearing, a distance $d$ on a bearing of $\\theta$ is $d\\sin\\theta\\,\\mathbf{i} + d\\cos\\theta\\,\\mathbf{j}$. So $10$ km on a bearing of $150^\\circ$ is $10\\sin 150^\\circ\\,\\mathbf{i} + 10\\cos 150^\\circ\\,\\mathbf{j} = 5\\mathbf{i} - 5\\sqrt{3}\\,\\mathbf{j}$.",
      ],
      watchOut:
        "Leaving out the starting position: the position after $t$ hours is $\\mathbf{r}_0 + t\\mathbf{v}$, not just $t\\mathbf{v}$, unless the object starts at the origin.",
    },
  },

  // ── Differentiation ──────────────────────────────────────────────────────
  "differentiation-y12": {
    "Differentiating from first principles": {
      points: [
        "The gradient of the chord from $(x, f(x))$ to $(x + h, f(x + h))$ is $\\dfrac{f(x + h) - f(x)}{h}$. As $h \\to 0$ the chord becomes the tangent, so $f'(x) = \\lim_{h \\to 0} \\dfrac{f(x + h) - f(x)}{h}$.",
        "For $f(x) = x^2$: $\\dfrac{(x + h)^2 - x^2}{h} = \\dfrac{2xh + h^2}{h} = 2x + h$, and as $h \\to 0$ this tends to $2x$, so $f'(x) = 2x$.",
        "For $f(x) = x^3$: $(x + h)^3 - x^3 = 3x^2h + 3xh^2 + h^3$, so the chord gradient is $3x^2 + 3xh + h^2$, which tends to $3x^2$ as $h \\to 0$.",
        "For a proof, show every step: expand, cancel, divide by $h$, then say \"as $h \\to 0$\". You may also be asked for chord gradients with numbers: on $y = x^2$, the chord from $x = 2$ to $x = 2.1$ has gradient $\\dfrac{4.41 - 4}{0.1} = 4.1$, getting closer to $4$ as the chord shrinks.",
      ],
      watchOut:
        "Replace every $x$ when you write $f(x + h)$: for $f(x) = x^2 + 5x$, $f(x + h) = (x + h)^2 + 5(x + h)$, not $(x + h)^2 + 5x$.",
    },
    "Differentiating powers of x": {
      points: [
        "If $y = x^n$ then $\\dfrac{dy}{dx} = nx^{n-1}$: multiply by the power, then reduce the power by one. A constant multiple stays ($y = 4x^3$ gives $12x^2$), a constant term differentiates to $0$, and you differentiate a sum term by term.",
        "Write roots and fractions as powers first: $y = \\dfrac{4}{\\sqrt{x}} = 4x^{-\\frac{1}{2}}$ gives $\\dfrac{dy}{dx} = -2x^{-\\frac{3}{2}}$.",
        "Expand brackets and split fractions before differentiating: $(x + 2)(x - 5) = x^2 - 3x - 10$ gives $2x - 3$, and $\\dfrac{x^2 + 3}{x} = x + 3x^{-1}$ gives $1 - 3x^{-2}$.",
        "$\\dfrac{dy}{dx}$ or $f'(x)$ is the gradient function; substitute a value of $x$ for the gradient there. For $y = x^3 - 4x$ at $x = 2$, the gradient is $3(2)^2 - 4 = 8$.",
        "$\\dfrac{dy}{dx}$ is also the rate of change of $y$ with respect to $x$. If a tank holds $V = 200 - 12t + t^2$ litres after $t$ minutes, for $0 \\leqslant t \\leqslant 6$, then $\\dfrac{dV}{dt} = 2t - 12$. When $t = 2$ this is $-8$, so the volume is falling at $8$ litres per minute.",
      ],
      watchOut:
        "Differentiating the top and bottom of a fraction separately: $\\dfrac{x^2 + 3}{x}$ does not give $\\dfrac{2x}{1}$. Split it into $x + 3x^{-1}$ first, and expand any product of brackets.",
    },
    "Tangents and normals": {
      points: [
        "The tangent at a point touches the curve there and has gradient $m = f'(a)$. The normal is perpendicular to the tangent, so its gradient is $-\\dfrac{1}{m}$.",
        "Method: find the $y$-coordinate if it is not given, find the gradient from $\\dfrac{dy}{dx}$, then use $y - y_1 = m(x - x_1)$. For $y = x^3 - 2x$ at $x = 1$: $y = -1$ and $\\dfrac{dy}{dx} = 3x^2 - 2 = 1$, so the tangent is $y = x - 2$ and the normal is $y = -x$.",
        "Questions often ask for the form $ax + by + c = 0$ with integers $a$, $b$, $c$. The normal with gradient $-\\dfrac{1}{4}$ through $(2, 3)$ is $y - 3 = -\\dfrac{1}{4}(x - 2)$, which becomes $x + 4y - 14 = 0$.",
        "To find where the gradient has a given value, set $\\dfrac{dy}{dx}$ equal to it and solve for $x$, then find $y$ from the curve's equation.",
        "To find where a tangent meets the curve again, set the two equations equal. The tangent touches at $x = a$, so $(x - a)^2$ is a factor. For $y = x^3 - 2x$ and its tangent $y = x - 2$ at $x = 1$: $x^3 - 3x + 2 = (x - 1)^2(x + 2) = 0$, so they meet again at $(-2, -4)$. For the area of a triangle made with the axes, find where the line crosses each axis.",
      ],
      watchOut:
        "The normal's gradient is the negative reciprocal of the tangent's: if the tangent's gradient is $4$, the normal's is $-\\dfrac{1}{4}$, not $-4$ or $\\dfrac{1}{4}$.",
    },
    "Increasing and decreasing functions": {
      points: [
        "A function is increasing on an interval if its gradient is positive there, $f'(x) > 0$, and decreasing if $f'(x) < 0$. So the question becomes an inequality in $f'(x)$.",
        "Example: $f(x) = x^3 - 12x$ has $f'(x) = 3x^2 - 12$. It is decreasing where $3x^2 - 12 < 0$, so $x^2 < 4$ and $-2 < x < 2$, and increasing for $x < -2$ or $x > 2$.",
        "To show a function is increasing for all $x$, show $f'(x)$ is always positive, often by completing the square. For $f(x) = x^3 - 3x^2 + 5x$, $f'(x) = 3x^2 - 6x + 5 = 3(x - 1)^2 + 2$, which is at least $2$ because $(x - 1)^2 \\geq 0$.",
      ],
      watchOut:
        "Solving $x^2 < 4$ as just $x < 2$: it means $-2 < x < 2$. Sketch the quadratic $f'(x)$ to see which side of its roots is positive or negative.",
    },
    "Stationary points and the second derivative": {
      points: [
        "A stationary point is where $\\dfrac{dy}{dx} = 0$. Differentiating again gives the second derivative $\\dfrac{d^2y}{dx^2}$, or $f''(x)$, which is the rate of change of the gradient. At a stationary point, if it is positive the point is a minimum, and if negative a maximum.",
        "Example: $y = x^3 - 3x^2 - 9x + 5$ gives $\\dfrac{dy}{dx} = 3x^2 - 6x - 9 = 3(x - 3)(x + 1) = 0$, so $x = 3$ or $x = -1$. Then $\\dfrac{d^2y}{dx^2} = 6x - 6$ is $12$ at $x = 3$, a minimum at $(3, -22)$, and $-12$ at $x = -1$, a maximum at $(-1, 10)$.",
        "If $\\dfrac{d^2y}{dx^2} = 0$ the test fails, so check the sign of the gradient just either side. For $y = x^3$ at $x = 0$ the gradient is positive on both sides, so it is a point of inflection; for $y = x^4$ at $x = 0$ the gradient goes from negative to positive, so it is a minimum.",
        "Use the stationary points to sketch the curve and to count solutions. $y = x^3 - 3x^2 - 9x + 5$ goes up to its maximum at $(-1, 10)$, down to its minimum at $(3, -22)$, then up again, so the line $y = k$ meets it three times when $-22 < k < 10$.",
      ],
      watchOut:
        "Stopping at the $x$-values: a stationary point needs both coordinates, so substitute each $x$ into the curve's equation for $y$, not into $\\dfrac{dy}{dx}$, which would just give $0$.",
    },
    "Sketching gradient functions": {
      points: [
        "The graph of $y = f'(x)$ shows the gradient of $y = f(x)$ at each $x$. Where $f$ has a stationary point, $f'(x) = 0$, so the gradient graph meets the $x$-axis there.",
        "Where $f$ is increasing the graph of $f'$ is above the $x$-axis, and where $f$ is decreasing it is below. The steeper the curve, the further the gradient graph is from the axis.",
        "Example: a cubic with a maximum at $x = -1$ and a minimum at $x = 3$ goes up, down, then up. So $y = f'(x)$ is a parabola that crosses the $x$-axis at $-1$ and $3$, positive outside them and negative between.",
        "The power goes down by one: a cubic's gradient graph is a quadratic, a quadratic's is a straight line, and a straight line's is horizontal. If $y = f(x)$ has a horizontal asymptote, the gradient graph gets close to the $x$-axis.",
      ],
      watchOut:
        "The $x$-intercepts of $y = f'(x)$ come from the stationary points of $y = f(x)$, not from where $y = f(x)$ crosses the $x$-axis. The $y$-values of $f$ do not matter at all, only its gradient.",
    },
    "Optimisation problems": {
      points: [
        "Steps: write the quantity to be maximised or minimised, use the given constraint to write it in one variable, differentiate and set equal to $0$, solve, then use the second derivative to show whether it is a maximum or a minimum.",
        "Example: an open box has a square base of side $x$ cm, height $h$ cm and volume $32$ cm$^3$. Then $x^2h = 32$, so the surface area is $A = x^2 + 4xh = x^2 + \\dfrac{128}{x}$.",
        "Then $\\dfrac{dA}{dx} = 2x - \\dfrac{128}{x^2} = 0$ gives $x^3 = 64$ and $x = 4$. Since $\\dfrac{d^2A}{dx^2} = 2 + \\dfrac{256}{x^3} = 6 > 0$, this is a minimum, and the least surface area is $16 + 32 = 48$ cm$^2$.",
        "The first part usually says \"show that $A = \\dots$\". If you cannot do it, still use the given expression for the later parts, which carry most of the marks.",
      ],
      watchOut:
        "Not answering the question asked: if it asks for the minimum area, give $A = 48$ cm$^2$, not just $x = 4$. Reject values that make no sense in context, such as negative lengths.",
    },
  },

  // ── Integration ──────────────────────────────────────────────────────────
  "integration-y12": {
    "Integrating powers of x": {
      points: [
        "Integration undoes differentiation: $\\displaystyle\\int x^n\\,dx = \\dfrac{x^{n+1}}{n + 1} + c$ for $n \\neq -1$. Add one to the power, then divide by the new power, and integrate a sum term by term.",
        "Example: $\\displaystyle\\int (6x^2 - 4x + 3)\\,dx = 2x^3 - 2x^2 + 3x + c$.",
        "Write roots and fractions as powers first: $\\displaystyle\\int \\left(\\dfrac{3}{x^2} + \\sqrt{x}\\right)dx = \\displaystyle\\int (3x^{-2} + x^{\\frac{1}{2}})\\,dx = -3x^{-1} + \\dfrac{2}{3}x^{\\frac{3}{2}} + c$. Expand brackets and split fractions in the same way.",
        "Check by differentiating your answer: you should get back to what you integrated. The rule cannot work for $n = -1$, since it would mean dividing by $0$.",
      ],
      watchOut:
        "Dividing by a fractional power wrongly: $\\displaystyle\\int x^{\\frac{1}{2}}\\,dx = \\dfrac{x^{\\frac{3}{2}}}{\\frac{3}{2}} = \\dfrac{2}{3}x^{\\frac{3}{2}}$, not $\\dfrac{3}{2}x^{\\frac{3}{2}}$. Dividing by $\\dfrac{3}{2}$ means multiplying by $\\dfrac{2}{3}$.",
    },
    "Finding the equation of a curve": {
      points: [
        "If you know $\\dfrac{dy}{dx}$ (or $f'(x)$), integrating gives $y$ up to a constant $c$. Every value of $c$ gives a curve with the same gradient, each a vertical translation of the others.",
        "A point on the curve fixes $c$. If $\\dfrac{dy}{dx} = 3x^2 - 2$ and the curve passes through $(1, 4)$, then $y = x^3 - 2x + c$, so $4 = 1 - 2 + c$, $c = 5$ and $y = x^3 - 2x + 5$.",
        "Get $\\dfrac{dy}{dx}$ into powers of $x$ first: $f'(x) = (x - 1)(x + 3) = x^2 + 2x - 3$ gives $f(x) = \\dfrac{x^3}{3} + x^2 - 3x + c$.",
      ],
      watchOut:
        "Substitute the point into the integrated equation for $y$, not into $\\dfrac{dy}{dx}$, and keep the $+\\,c$ until you have found it.",
    },
    "Definite integrals": {
      points: [
        "A definite integral has limits: $\\displaystyle\\int_a^b f(x)\\,dx = \\Big[F(x)\\Big]_a^b = F(b) - F(a)$, where $F$ is an integral of $f$. The constant cancels, so leave it out, and the answer is a number.",
        "Example: $\\displaystyle\\int_1^3 (2x + 1)\\,dx = \\left[x^2 + x\\right]_1^3 = (9 + 3) - (1 + 1) = 10$.",
        "Bracket both substitutions, especially with negative limits: $\\displaystyle\\int_{-1}^2 x^2\\,dx = \\left[\\dfrac{x^3}{3}\\right]_{-1}^2 = \\dfrac{8}{3} - \\left(-\\dfrac{1}{3}\\right) = 3$.",
        "With an unknown limit, form an equation: $\\displaystyle\\int_1^k 2x\\,dx = 15$ gives $k^2 - 1 = 15$, so $k = 4$ (taking $k > 1$). Show the integrated bracket and the substitution, as a calculator answer alone may get no marks.",
      ],
      watchOut:
        "Substituting the limits before integrating: $\\displaystyle\\int_1^3 x^2\\,dx$ is not $3^2 - 1^2$. Integrate to $\\dfrac{x^3}{3}$ first, giving $9 - \\dfrac{1}{3} = \\dfrac{26}{3}$.",
    },
    "Areas under curves": {
      points: [
        "The area between a curve above the $x$-axis, the $x$-axis and the lines $x = a$ and $x = b$ is $\\displaystyle\\int_a^b y\\,dx$. If the region is bounded by the curve and the axis, the limits are where the curve crosses the axis, found by solving $y = 0$.",
        "Example: $y = (x + 1)(3 - x) = 3 + 2x - x^2$ crosses at $x = -1$ and $x = 3$, so the area is $\\left[3x + x^2 - \\dfrac{x^3}{3}\\right]_{-1}^3 = 9 - \\left(-\\dfrac{5}{3}\\right) = \\dfrac{32}{3}$.",
        "Below the $x$-axis the integral is negative: $\\displaystyle\\int_0^4 (x^2 - 4x)\\,dx = -\\dfrac{32}{3}$, so that area is $\\dfrac{32}{3}$.",
        "If the region is partly above and partly below, split it at the root. For $y = x(x - 2)$ from $0$ to $3$: $\\displaystyle\\int_0^2 = -\\dfrac{4}{3}$ and $\\displaystyle\\int_2^3 = \\dfrac{4}{3}$, so the total area is $\\dfrac{8}{3}$, even though $\\displaystyle\\int_0^3 = 0$.",
      ],
      watchOut:
        "Giving a negative number as an area: an integral of $-\\dfrac{32}{3}$ means an area of $\\dfrac{32}{3}$ below the axis. Sketch the curve first so you know which parts are below.",
    },
    "Areas between curves and lines": {
      points: [
        "The area between two graphs from $x = a$ to $x = b$ is $\\displaystyle\\int_a^b (\\text{upper} - \\text{lower})\\,dx$. This works wherever the region is, even below the $x$-axis.",
        "First find where they meet. $y = x^2$ and $y = 2x$ meet where $x^2 = 2x$, so $x = 0$ or $2$, and between them the line is on top: area $= \\displaystyle\\int_0^2 (2x - x^2)\\,dx = \\left[x^2 - \\dfrac{x^3}{3}\\right]_0^2 = 4 - \\dfrac{8}{3} = \\dfrac{4}{3}$.",
        "You can also add or subtract simple shapes: the triangle under $y = 2x$ from $0$ to $2$ has area $\\dfrac{1}{2} \\times 2 \\times 4 = 4$, and the area under $y = x^2$ is $\\dfrac{8}{3}$, which again leaves $\\dfrac{4}{3}$.",
        "For a shaded region bounded by a curve, a line and an axis, sketch it, mark the intersection points, and split it into pieces you can find by integration or by triangles and trapezia.",
      ],
      watchOut:
        "Subtracting the wrong way round gives a negative answer. Check which graph is on top by testing a value between the meeting points: at $x = 1$, $2x = 2$ is above $x^2 = 1$.",
    },
  },

  // ── Exponentials and logarithms ──────────────────────────────────────────
  "exponentials-logs": {
    "Exponential functions and e^x": {
      points: [
        "$y = a^x$ with $a > 0$ passes through $(0, 1)$, is always positive and has the asymptote $y = 0$. It increases if $a > 1$ and decreases if $0 < a < 1$, and $y = a^{-x}$ is the reflection of $y = a^x$ in the $y$-axis.",
        "$e \\approx 2.718$ is the number for which the gradient of $y = e^x$ equals $e^x$ at every point. More generally, $y = e^{kx}$ has $\\dfrac{dy}{dx} = ke^{kx}$: $y = 5e^{-2x}$ gives $\\dfrac{dy}{dx} = -10e^{-2x}$.",
        "Transformations move the key features: $y = e^x - 4$ has asymptote $y = -4$, meets the $y$-axis at $-3$ and crosses the $x$-axis where $e^x = 4$, at $x = \\ln 4$.",
      ],
      watchOut:
        "Using $e^0 = 0$: in fact $e^0 = 1$, so $y = e^x + 1$ meets the $y$-axis at $2$, and its asymptote is $y = 1$, not $y = 0$.",
    },
    "Logarithms and the laws of logarithms": {
      points: [
        "$\\log_a b = x$ means $a^x = b$, so a log answers \"what power?\": $\\log_2 32 = 5$ and $\\log_3 \\dfrac{1}{9} = -2$. You can only take the log of a positive number, and $\\log_a a = 1$, $\\log_a 1 = 0$.",
        "Laws: $\\log_a x + \\log_a y = \\log_a (xy)$, $\\log_a x - \\log_a y = \\log_a \\left(\\dfrac{x}{y}\\right)$ and $k\\log_a x = \\log_a (x^k)$. For example $2\\log 5 + \\log 4 - \\log 2 = \\log\\left(\\dfrac{25 \\times 4}{2}\\right) = \\log 50$, and $\\log_2 40 - \\log_2 5 = \\log_2 8 = 3$.",
        "To solve an equation with logs, combine into one log, then undo it. $\\log_2 x + \\log_2 (x + 2) = 3$ gives $x(x + 2) = 2^3 = 8$, so $(x + 4)(x - 2) = 0$ and $x = 2$; reject $x = -4$, since $\\log_2(-4)$ does not exist.",
      ],
      watchOut:
        "Treating a fraction of logs as the log of a fraction: $\\dfrac{\\log 8}{\\log 2}$ is not $\\log 4$. The quotient law is $\\log 8 - \\log 2 = \\log 4$, while $\\dfrac{\\log 8}{\\log 2} = \\dfrac{3\\log 2}{\\log 2} = 3$.",
    },
    "Solving equations with exponentials": {
      points: [
        "To solve $a^x = b$, take logs of both sides and use the power law: $3^x = 20$ gives $x\\ln 3 = \\ln 20$, so $x = \\dfrac{\\ln 20}{\\ln 3} \\approx 2.73$. Leave it in this form if an exact answer is asked for.",
        "With $x$ on both sides, take logs and collect the $x$ terms: $2^{x+1} = 5^x$ gives $(x + 1)\\ln 2 = x\\ln 5$, so $x(\\ln 5 - \\ln 2) = \\ln 2$ and $x = \\dfrac{\\ln 2}{\\ln 5 - \\ln 2} \\approx 0.756$.",
        "Look for a hidden quadratic: $4^x = (2^x)^2$, so with $u = 2^x$, $4^x - 6(2^x) + 8 = 0$ becomes $u^2 - 6u + 8 = 0$. Then $u = 2$ or $4$, so $x = 1$ or $x = 2$.",
      ],
      watchOut:
        "Taking logs before getting the power on its own: for $3^x + 3 = 10$, first write $3^x = 7$, then take logs. The log of a sum does not split into $\\log 3^x + \\log 3$.",
    },
    "Natural logarithms": {
      points: [
        "$\\ln x$ means $\\log_e x$ and is the inverse of $e^x$: $e^{\\ln x} = x$ for $x > 0$, and $\\ln(e^x) = x$. Also $\\ln 1 = 0$ and $\\ln e = 1$; $y = \\ln x$ passes through $(1, 0)$, has asymptote $x = 0$, and exists only for $x > 0$.",
        "Use each to undo the other: $e^{2x} = 7$ gives $2x = \\ln 7$, so $x = \\dfrac{1}{2}\\ln 7$; and $\\ln(x + 1) = 3$ gives $x + 1 = e^3$, so $x = e^3 - 1$.",
        "All the laws of logs hold for $\\ln$: $\\ln x + \\ln 4 = 2$ gives $\\ln 4x = 2$, so $x = \\dfrac{e^2}{4}$.",
        "Quadratics in $e^x$: $e^{2x} - 2e^x - 15 = 0$ factorises as $(e^x - 5)(e^x + 3) = 0$. So $e^x = 5$ and $x = \\ln 5$, while $e^x = -3$ has no solution because $e^x > 0$.",
      ],
      watchOut:
        "Dividing before taking logs: $e^{2x} = 7$ does not give $x = \\ln\\dfrac{7}{2}$. Take $\\ln$ first to get $2x = \\ln 7$, then divide by $2$.",
    },
    "Logarithms to estimate parameters": {
      points: [
        "If $y = ax^n$, then $\\log y = n\\log x + \\log a$. Plotting $\\log y$ against $\\log x$ gives a straight line with gradient $n$ and vertical intercept $\\log a$: a line $\\log y = 1.5\\log x + 0.3$ means $n = 1.5$ and $a = 10^{0.3} \\approx 2.00$.",
        "If $y = kb^x$, then $\\log y = x\\log b + \\log k$. Plotting $\\log y$ against $x$ gives gradient $\\log b$ and intercept $\\log k$: gradient $0.2$ and intercept $0.7$ mean $b = 10^{0.2} \\approx 1.58$ and $k = 10^{0.7} \\approx 5.01$.",
        "The same works with $\\ln$: if $\\ln y = 0.4x + 1.2$ then $y = e^{1.2}e^{0.4x}$, so $y \\approx 3.32e^{0.4x}$.",
        "Which graph is straight tells you the model: a straight line for $\\log y$ against $\\log x$ means a power law, and for $\\log y$ against $x$ an exponential.",
      ],
      watchOut:
        "Using the intercept as the constant itself: if the intercept is $\\log a = 0.3$, then $a = 10^{0.3} \\approx 2.00$, not $0.3$. Likewise the gradient of a $\\log y$ against $x$ graph is $\\log b$, so $b = 10^{\\text{gradient}}$.",
    },
    "Exponential modelling": {
      points: [
        "In the model $y = Ae^{kt}$, $A$ is the value when $t = 0$; $k > 0$ means growth and $k < 0$ means decay. The rate of change is $\\dfrac{dy}{dt} = kAe^{kt} = ky$, so it is proportional to the amount present.",
        "Example: a population $P = 200e^{0.05t}$ after $t$ years starts at $200$, and when $t = 10$, $P = 200e^{0.5} \\approx 330$. It doubles when $e^{0.05t} = 2$, at $t = \\dfrac{\\ln 2}{0.05} \\approx 13.9$ years, and at $t = 10$ it is growing at $\\dfrac{dP}{dt} = 10e^{0.5} \\approx 16.5$ per year.",
        "To find the constants from data, use the value at $t = 0$ for $A$, then another reading for $k$: if $y = 50$ at $t = 0$ and $y = 80$ at $t = 4$, then $50e^{4k} = 80$, so $k = \\dfrac{1}{4}\\ln 1.6 \\approx 0.118$.",
        "Some models have an added constant. In $\\theta = 20 + 65e^{-0.04t}$, $e^{-0.04t}$ gets close to $0$ as $t$ gets large, so the temperature gets close to $20$. The starting value is $20 + 65 = 85$, not $65$. This improves on $\\theta = 85e^{-0.04t}$, which would cool to $0$, below room temperature.",
        "Questions often ask for a limitation: real growth cannot go on forever (a population runs out of food or space), so predictions far outside the data are unreliable.",
      ],
      watchOut:
        "Rounding $k$ too early: keep $k = \\dfrac{1}{4}\\ln 1.6$ in your calculator, because a rounded $k$ is multiplied by large values of $t$ and the error grows.",
    },
  },
};

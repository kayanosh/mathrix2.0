import type { TopicNotes } from "./types";

/** A circle drawn as many short straight lines, all one colour: a graph's curves can only be functions of x. */
function circleOutline(cx: number, cy: number, r: number, n = 72): Array<{ from: [number, number]; to: [number, number] }> {
  const at = (i: number): [number, number] => [cx + r * Math.cos((2 * Math.PI * i) / n), cy + r * Math.sin((2 * Math.PI * i) / n)];
  return Array.from({ length: n }, (_, i) => ({ from: at(i), to: at(i + 1) }));
}

export const NOTES: Record<string, TopicNotes> = {
  // ── Proof ────────────────────────────────────────────────────────────────
  "proof-y12": {
    ideas: [
      "Proof by deduction: start from known facts or definitions and reach the statement by logical steps. Write an even number as $2n$ and an odd number as $2n + 1$, where $n$ is an integer.",
      "Proof by exhaustion: split the statement into a finite set of cases that covers every possibility (for example $n$ even and $n$ odd), and prove each case.",
      "Disproof by counter-example: one example where the statement is false is enough to show it is not always true.",
      "To show an expression is always positive, complete the square: $x^2 - 6x + 10 = (x - 3)^2 + 1 \\geq 1 > 0$ for all real $x$.",
      "Use $\\Rightarrow$ (implies) and $\\Leftrightarrow$ (if and only if) correctly, and end with a sentence that states what has been proved.",
    ],
    mistakes: [
      "Checking a few examples does not prove a statement for all values: only a general argument, or exhaustion over every case, counts.",
      "Using the same letter for two different numbers, such as writing two odd numbers as $2n + 1$ and $2n + 1$ instead of $2n + 1$ and $2m + 1$.",
      "Leaving out the concluding statement, which often loses the final mark.",
    ],
  },

  // ── Indices and surds ────────────────────────────────────────────────────
  "indices-surds": {
    ideas: [
      "Laws of indices: $a^m \\times a^n = a^{m+n}$, $a^m \\div a^n = a^{m-n}$ and $(a^m)^n = a^{mn}$, with $a^0 = 1$ for $a \\neq 0$.",
      "Negative and fractional powers: $a^{-n} = \\dfrac{1}{a^n}$, $a^{\\frac{1}{n}} = \\sqrt[n]{a}$ and $a^{\\frac{m}{n}} = \\left(\\sqrt[n]{a}\\right)^m$. Take the root first to keep numbers small: $8^{\\frac{2}{3}} = 2^2 = 4$.",
      "Simplify surds with $\\sqrt{ab} = \\sqrt{a}\\sqrt{b}$, taking out the largest square factor: $\\sqrt{72} = \\sqrt{36}\\sqrt{2} = 6\\sqrt{2}$.",
      "Rationalise $\\dfrac{1}{\\sqrt{a}}$ by multiplying top and bottom by $\\sqrt{a}$, and $\\dfrac{1}{a + \\sqrt{b}}$ by multiplying by $a - \\sqrt{b}$, since $(a + \\sqrt{b})(a - \\sqrt{b}) = a^2 - b$.",
      "Before differentiating or integrating, write roots and fractions as powers of $x$: $\\dfrac{3}{\\sqrt{x}} = 3x^{-\\frac{1}{2}}$.",
    ],
    mistakes: [
      "Writing $\\sqrt{a + b} = \\sqrt{a} + \\sqrt{b}$, which is false: $\\sqrt{9 + 16} = 5$, not $7$.",
      "Applying a power to only part of a bracket: $(3x)^2 = 9x^2$, not $3x^2$.",
      "Treating a negative power as a negative number: $2^{-3} = \\dfrac{1}{8}$, not $-8$.",
    ],
  },

  // ── Quadratics ───────────────────────────────────────────────────────────
  quadratics: {
    ideas: [
      "Solve $ax^2 + bx + c = 0$ by factorising or with the formula $x = \\dfrac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$.",
      "Completing the square: $x^2 + bx + c = \\left(x + \\dfrac{b}{2}\\right)^2 - \\left(\\dfrac{b}{2}\\right)^2 + c$. For $ax^2 + bx + c$, take out the factor $a$ from the $x$ terms first.",
      "If $y = a(x + p)^2 + q$, the turning point is $(-p, q)$ and the line of symmetry is $x = -p$: a minimum if $a > 0$, a maximum if $a < 0$.",
      "The discriminant $b^2 - 4ac$: if $b^2 - 4ac > 0$ there are two distinct real roots, if $b^2 - 4ac = 0$ one repeated root, and if $b^2 - 4ac < 0$ no real roots.",
      "To sketch a quadratic, show its shape, where it meets the axes (put $x = 0$, then $y = 0$) and its turning point.",
      "A disguised quadratic such as $x^4 - 5x^2 + 4 = 0$ or $x - 5\\sqrt{x} + 6 = 0$ becomes a quadratic with $u = x^2$ or $u = \\sqrt{x}$; then go back to $x$.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [-1, 5],
          yRange: [-2, 6],
          curves: [{ expr: "x^2 - 4x + 3", label: "y = x² − 4x + 3" }],
          points: [
            { x: 1, y: 0, label: "(1, 0)" },
            { x: 3, y: 0, label: "(3, 0)" },
            { x: 0, y: 3, label: "(0, 3)" },
            { x: 2, y: -1, label: "min (2, −1)" },
          ],
          asymptotes: { x: [2] },
        },
        caption:
          "$y = x^2 - 4x + 3 = (x - 2)^2 - 1$: roots $x = 1$ and $x = 3$, $y$-intercept $3$, and minimum point $(2, -1)$ on the dashed line of symmetry $x = 2$.",
      },
    ],
    mistakes: [
      "Using the wrong sign for $b$ or $c$ in the formula or discriminant: write down $a$, $b$ and $c$ with their signs first.",
      "When completing the square on $2x^2 + 12x + 5$, forgetting to multiply the subtracted term by the factor: it is $2(x + 3)^2 - 18 + 5$, not $2(x + 3)^2 - 9 + 5$.",
      "Stopping at the values of $u$ after a substitution, or keeping impossible values such as $\\sqrt{x} = -2$.",
    ],
  },

  // ── Equations and inequalities ───────────────────────────────────────────
  "equations-inequalities": {
    ideas: [
      "Solve linear simultaneous equations by elimination or substitution; the solution is the point where the two lines meet.",
      "For one linear and one quadratic equation, rearrange the linear one for $x$ or $y$ and substitute it into the quadratic, then pair each $x$ with its $y$.",
      "After substituting, the discriminant of the quadratic tells you how a line and curve meet: $b^2 - 4ac > 0$ two points, $b^2 - 4ac = 0$ the line is a tangent, $b^2 - 4ac < 0$ they do not meet.",
      "When you multiply or divide an inequality by a negative number, reverse the inequality sign.",
      "For a quadratic inequality, find the critical values, sketch the graph and read off the answer: with $a < b$, $(x - a)(x - b) < 0$ for $a < x < b$, and $(x - a)(x - b) > 0$ for $x < a$ or $x > b$.",
      "Regions: $y > f(x)$ is above the curve and $y < f(x)$ below it; draw a dashed line for $<$ or $>$ and a solid line for $\\leq$ or $\\geq$.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [-4, 5],
          yRange: [-8, 8],
          curves: [{ expr: "x^2 - x - 6", label: "y = x² − x − 6" }],
          points: [
            { x: -2, y: 0, label: "(−2, 0)" },
            { x: 3, y: 0, label: "(3, 0)" },
          ],
          shade: { curve: 0, from: -2, toX: 3 },
        },
        caption:
          "$x^2 - x - 6 = (x + 2)(x - 3) < 0$ where the curve is below the $x$-axis (shaded), so the solution is $-2 < x < 3$; it is $> 0$ for $x < -2$ or $x > 3$.",
      },
    ],
    mistakes: [
      "Forgetting to reverse the sign after multiplying or dividing by a negative number.",
      "Writing $x < -2$ or $x > 3$ as one inequality such as $-2 > x > 3$; write \"$x < -2$ or $x > 3$\", or $\\{x : x < -2\\} \\cup \\{x : x > 3\\}$.",
      "Not finding the matching $y$ value for each $x$ when solving simultaneous equations.",
    ],
  },

  // ── Graphs and transformations ───────────────────────────────────────────
  "graphs-transformations": {
    ideas: [
      "To sketch a cubic or quartic, factorise to find the roots, find the $y$-intercept, and use the sign of the leading coefficient for the shape at each end. A squared factor $(x - a)^2$ means the graph touches the $x$-axis at $x = a$.",
      "$y = \\dfrac{k}{x}$ and $y = \\dfrac{k}{x^2}$ have asymptotes $x = 0$ and $y = 0$. For $k > 0$, $y = \\dfrac{k}{x}$ lies in the first and third quadrants and $y = \\dfrac{k}{x^2}$ in the first and second.",
      "The curves $y = f(x)$ and $y = g(x)$ meet where $f(x) = g(x)$, so the number of intersections is the number of real solutions of that equation.",
      "Translations: $y = f(x) + a$ moves the graph by $\\begin{pmatrix} 0 \\\\ a \\end{pmatrix}$ (up $a$), and $y = f(x + a)$ moves it by $\\begin{pmatrix} -a \\\\ 0 \\end{pmatrix}$ (left $a$).",
      "Stretches: $y = af(x)$ is a vertical stretch with scale factor $a$, and $y = f(ax)$ is a horizontal stretch with scale factor $\\dfrac{1}{a}$. Reflections: $y = -f(x)$ in the $x$-axis and $y = f(-x)$ in the $y$-axis.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [-3, 6.5],
          yRange: [-4, 4],
          curves: [
            { expr: "x^3 - 3x", label: "y = f(x)" },
            { expr: "(x - 3)^3 - 3(x - 3)", label: "y = f(x − 3)" },
          ],
          points: [
            { x: -1, y: 2, label: "(−1, 2)" },
            { x: 1, y: -2, label: "(1, −2)" },
            { x: 2, y: 2, label: "(2, 2)" },
            { x: 4, y: -2, label: "(4, −2)" },
          ],
        },
        caption:
          "$y = f(x)$ with $f(x) = x^3 - 3x$, and $y = f(x - 3)$: every point moves $3$ to the right, so the maximum $(-1, 2)$ goes to $(2, 2)$ and the minimum $(1, -2)$ goes to $(4, -2)$.",
      },
    ],
    mistakes: [
      "Moving $y = f(x + a)$ to the right instead of the left: a change inside the bracket acts on $x$ the opposite way to what it looks like.",
      "Giving $y = f(2x)$ a scale factor of $2$ instead of $\\dfrac{1}{2}$.",
      "Leaving out where the curve meets the axes, or the equations of its asymptotes, on a sketch.",
    ],
  },

  // ── Algebraic methods ────────────────────────────────────────────────────
  "algebraic-methods": {
    ideas: [
      "Simplify an algebraic fraction by factorising the top and bottom fully, then cancelling common factors: $\\dfrac{x^2 - 9}{x^2 + 3x} = \\dfrac{(x + 3)(x - 3)}{x(x + 3)} = \\dfrac{x - 3}{x}$.",
      "Expand by multiplying every term in one bracket by every term in the other, then collect like terms. Factorise by taking out any common factor first, then factorising what is left: $2x^3 + 5x^2 - 3x = x(2x^2 + 5x - 3) = x(2x - 1)(x + 3)$.",
      "Divide a polynomial by a linear factor such as $(x \\pm p)$ or $(2x - 1)$ using long division, writing in any missing powers with a zero coefficient, e.g. $x^3 + 0x^2 - 7x + 6$.",
      "The factor theorem: if $f(p) = 0$ then $(x - p)$ is a factor of $f(x)$, and if $(x - p)$ is a factor then $f(p) = 0$. For $(ax - b)$, test $f\\left(\\dfrac{b}{a}\\right) = 0$.",
      "To factorise a cubic fully, find a root by trying factors of the constant term, divide by the matching factor, then factorise the quadratic that is left.",
      "If a polynomial has unknown coefficients and given factors, use the factor theorem to make equations, then solve them simultaneously.",
    ],
    mistakes: [
      "Cancelling terms instead of factors, such as cancelling the $x$ in $\\dfrac{x + 3}{x}$.",
      "Testing $f(3)$ for the factor $(x + 3)$: it is a factor when $f(-3) = 0$.",
      "Leaving out a missing power, such as the $x^2$ term, when setting out long division.",
    ],
  },

  // ── Straight lines ───────────────────────────────────────────────────────
  "straight-lines": {
    ideas: [
      "The gradient between $(x_1, y_1)$ and $(x_2, y_2)$ is $m = \\dfrac{y_2 - y_1}{x_2 - x_1}$. A line is $y = mx + c$, or $y - y_1 = m(x - x_1)$ through $(x_1, y_1)$ with gradient $m$.",
      "You may be asked for a line in the form $ax + by + c = 0$, where $a$, $b$ and $c$ are integers.",
      "Parallel lines have equal gradients. Perpendicular lines have gradients that multiply to $-1$, so $m_2 = -\\dfrac{1}{m_1}$.",
      "The length of the segment from $(x_1, y_1)$ to $(x_2, y_2)$ is $\\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$, and its midpoint is $\\left(\\dfrac{x_1 + x_2}{2}, \\dfrac{y_1 + y_2}{2}\\right)$.",
      "In a linear model, the gradient is the rate of change (such as cost per mile) and the intercept is the starting value; say whether the model still works outside the data.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [-2, 10],
          yRange: [-1, 7.1],
          curves: [
            { expr: "2x + 1", label: "y = 2x + 1" },
            { expr: "-0.5x + 6", label: "y = −½x + 6" },
          ],
          points: [{ x: 2, y: 5, label: "(2, 5)" }],
        },
        caption:
          "$y = 2x + 1$ and $y = -\\tfrac{1}{2}x + 6$ are perpendicular because $2 \\times \\left(-\\tfrac{1}{2}\\right) = -1$. They meet at $(2, 5)$.",
      },
    ],
    mistakes: [
      "Taking the perpendicular gradient as $-m$ or $\\dfrac{1}{m}$ instead of $-\\dfrac{1}{m}$.",
      "Subtracting the coordinates in a different order on the top and bottom of the gradient fraction.",
      "Not giving the equation as $ax + by + c = 0$ with integer coefficients when the question asks for it.",
    ],
  },

  // ── Circles ──────────────────────────────────────────────────────────────
  circles: {
    ideas: [
      "A circle with centre $(a, b)$ and radius $r$ has equation $(x - a)^2 + (y - b)^2 = r^2$.",
      "Complete the square in $x$ and in $y$ to find the centre and radius: $x^2 - 4x + y^2 + 6y = 12$ becomes $(x - 2)^2 + (y + 3)^2 = 25$, so the centre is $(2, -3)$ and the radius is $5$.",
      "A tangent is perpendicular to the radius at the point where it touches, so its gradient is $-\\dfrac{1}{m}$, where $m$ is the radius's gradient. The normal at that point passes through the centre.",
      "To find where a line meets a circle, substitute the line into the circle's equation. The discriminant of the quadratic shows if the line crosses ($b^2 - 4ac > 0$), is a tangent ($b^2 - 4ac = 0$) or misses ($b^2 - 4ac < 0$).",
      "The perpendicular bisector of a chord passes through the centre, and the angle in a semicircle is $90^\\circ$. The centre of the circle through three points is where the perpendicular bisectors of two chords meet.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [-6, 12],
          yRange: [-5, 7.16],
          curves: [{ expr: "(35 - 3x)/4", label: "tangent", domain: [2.5, 11] }],
          lines: [...circleOutline(2, 1, 5), { from: [2, 1], to: [5, 5] }],
          points: [
            { x: 2, y: 1, label: "C(2, 1)" },
            { x: 5, y: 5, label: "P(5, 5)" },
          ],
        },
        caption:
          "The circle $(x - 2)^2 + (y - 1)^2 = 25$, centre $C(2, 1)$. The radius $CP$ has gradient $\\tfrac{4}{3}$, so the tangent at $P(5, 5)$ has gradient $-\\tfrac{3}{4}$ and equation $3x + 4y = 35$.",
      },
    ],
    mistakes: [
      "Getting the signs of the centre wrong: $(x + 3)^2 + (y - 1)^2 = 16$ has centre $(-3, 1)$.",
      "Giving $r^2$ as the radius: $(x - a)^2 + (y - b)^2 = 16$ has radius $4$, not $16$.",
      "Using the radius's gradient for the tangent instead of its negative reciprocal.",
    ],
  },

  // ── Binomial expansion ───────────────────────────────────────────────────
  "binomial-y12": {
    ideas: [
      "Pascal's triangle gives the coefficients of $(a + b)^n$: each number is the sum of the two above it, and row $1, 4, 6, 4, 1$ is for $n = 4$.",
      "$n! = n \\times (n - 1) \\times \\dots \\times 2 \\times 1$, and ${}^nC_r = \\dbinom{n}{r} = \\dfrac{n!}{r!\\,(n - r)!}$ is the number of ways of choosing $r$ things from $n$.",
      "For a positive integer $n$: $(a + b)^n = a^n + \\dbinom{n}{1}a^{n-1}b + \\dbinom{n}{2}a^{n-2}b^2 + \\dots + \\dbinom{n}{r}a^{n-r}b^r + \\dots + b^n$.",
      "The term in $x^r$ in $(a + bx)^n$ is $\\dbinom{n}{r}a^{n-r}(bx)^r$. Keep all of $(bx)^r$, including its sign, when finding a coefficient.",
      "To estimate, choose $x$ so the bracket becomes the number you need: $1.02^8$ is $(1 + 2x)^8$ with $x = 0.01$. This works because $x$ is small, so the higher powers are negligible.",
    ],
    mistakes: [
      "Raising only $x$ to the power: $(2x)^3 = 8x^3$, not $2x^3$.",
      "Losing negative signs: in $(1 - 3x)^5$ the second term is $-3x$, so the odd powers of $x$ have negative coefficients.",
      "Giving the whole term, $-270x^3$, when the question asks for the coefficient, $-270$.",
    ],
  },

  // ── Trigonometric ratios and graphs ──────────────────────────────────────
  "trig-y12": {
    ideas: [
      "Cosine rule: $a^2 = b^2 + c^2 - 2bc\\cos A$, or $\\cos A = \\dfrac{b^2 + c^2 - a^2}{2bc}$. Use it with two sides and the angle between them, or with three sides.",
      "Sine rule: $\\dfrac{a}{\\sin A} = \\dfrac{b}{\\sin B} = \\dfrac{c}{\\sin C}$. Use it when you know a side and the angle opposite it.",
      "The ambiguous case: since $\\sin\\theta = \\sin(180^\\circ - \\theta)$, finding an angle with the sine rule can give two triangles, with angles $\\theta$ and $180^\\circ - \\theta$, if the angle sum allows both.",
      "Area of a triangle $= \\dfrac{1}{2}ab\\sin C$, using two sides and the angle between them.",
      "$y = \\sin x$ and $y = \\cos x$ have period $360^\\circ$ and range $-1 \\leq y \\leq 1$. $y = \\tan x$ has period $180^\\circ$ and asymptotes at $x = 90^\\circ, 270^\\circ, \\dots$",
      "$y = a\\sin x$ is a vertical stretch (amplitude $|a|$), $y = \\sin bx$ a horizontal stretch with scale factor $\\dfrac{1}{b}$ (period $\\dfrac{360^\\circ}{b}$), and $y = \\sin(x + c)$ a translation $c$ to the left.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [-20, 380],
          yRange: [-1.5, 1.5],
          axes: { x: "x°" },
          curves: [
            { expr: "sin(pi*x/180)", label: "y = sin x" },
            { expr: "cos(pi*x/180)", label: "y = cos x" },
          ],
          points: [
            { x: 90, y: 1, label: "(90°, 1)" },
            { x: 180, y: 0, label: "180°" },
            { x: 270, y: -1, label: "(270°, −1)" },
            { x: 360, y: 0, label: "360°" },
          ],
        },
        caption:
          "$y = \\sin x$ and $y = \\cos x$ for $0^\\circ \\leq x \\leq 360^\\circ$: both have period $360^\\circ$ and range $-1 \\leq y \\leq 1$, and $y = \\cos x$ is $y = \\sin x$ translated $90^\\circ$ to the left.",
      },
      {
        picture: {
          type: "graph",
          xRange: [-20, 380],
          yRange: [-5, 5],
          axes: { x: "x°" },
          curves: [{ expr: "tan(pi*x/180)", label: "y = tan x" }],
          points: [
            { x: 45, y: 1, label: "(45°, 1)" },
            { x: 180, y: 0, label: "(180°, 0)" },
          ],
          asymptotes: { x: [90, 270] },
        },
        caption:
          "$y = \\tan x$ has period $180^\\circ$, passes through $(45^\\circ, 1)$ and $(180^\\circ, 0)$, and has vertical asymptotes at $x = 90^\\circ$ and $x = 270^\\circ$, where $\\cos x = 0$.",
      },
    ],
    mistakes: [
      "Leaving the calculator in radians when the question is in degrees.",
      "Missing the second, obtuse angle in the ambiguous case of the sine rule.",
      "Thinking $y = \\sin 2x$ has period $720^\\circ$: its period is $180^\\circ$.",
    ],
  },

  // ── Trigonometric identities and equations ───────────────────────────────
  "trig-identities-y12": {
    ideas: [
      "Use the CAST diagram or the graphs for signs in each quadrant: all positive from $0^\\circ$ to $90^\\circ$, only $\\sin$ from $90^\\circ$ to $180^\\circ$, only $\\tan$ from $180^\\circ$ to $270^\\circ$, and only $\\cos$ from $270^\\circ$ to $360^\\circ$.",
      "Exact values: $\\sin 30^\\circ = \\cos 60^\\circ = \\dfrac{1}{2}$, $\\sin 45^\\circ = \\cos 45^\\circ = \\dfrac{\\sqrt{2}}{2}$, $\\sin 60^\\circ = \\cos 30^\\circ = \\dfrac{\\sqrt{3}}{2}$; $\\tan 30^\\circ = \\dfrac{1}{\\sqrt{3}}$, $\\tan 45^\\circ = 1$, $\\tan 60^\\circ = \\sqrt{3}$.",
      "The two identities are $\\tan\\theta \\equiv \\dfrac{\\sin\\theta}{\\cos\\theta}$ and $\\sin^2\\theta + \\cos^2\\theta \\equiv 1$. Use them to prove identities and to write an equation in one function.",
      "To solve, find the calculator's value, then the others in the range: if $\\sin x = k$ then $180^\\circ - x$ also works, if $\\cos x = k$ then $360^\\circ - x$, and $\\tan x = k$ repeats every $180^\\circ$.",
      "For $\\sin 2x = k$ with $0^\\circ \\leq x < 360^\\circ$, solve for $2x$ in $0^\\circ \\leq 2x < 720^\\circ$, then halve every answer.",
      "Solve a quadratic in $\\sin x$ by factorising: $2\\sin^2 x - \\sin x - 1 = 0$ gives $(2\\sin x + 1)(\\sin x - 1) = 0$. Use $\\sin^2 x = 1 - \\cos^2 x$ first if both $\\sin$ and $\\cos$ appear.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [-20, 380],
          yRange: [-1.5, 1.5],
          axes: { x: "x°" },
          curves: [
            { expr: "sin(pi*x/180)", label: "y = sin x" },
            { expr: "0.5", label: "y = 0.5", dashed: true },
          ],
          points: [
            { x: 30, y: 0.5, label: "30°" },
            { x: 150, y: 0.5, label: "150°" },
          ],
        },
        caption:
          "Solving $\\sin x = 0.5$ for $0^\\circ \\leq x \\leq 360^\\circ$: the line $y = 0.5$ meets $y = \\sin x$ twice, at $x = 30^\\circ$ (the calculator's value) and $x = 180^\\circ - 30^\\circ = 150^\\circ$.",
      },
    ],
    mistakes: [
      "Dividing both sides by $\\sin x$ or $\\cos x$, which loses the solutions where it equals $0$: factorise instead.",
      "Giving only the calculator's value and missing the other solutions in the range.",
      "Not changing the range for $\\sin 2x$ or $\\cos(x + 30^\\circ)$, so solutions are missed or lie outside the range.",
    ],
  },

  // ── Vectors in two dimensions ────────────────────────────────────────────
  "vectors-2d": {
    ideas: [
      "A vector has magnitude and direction. Write it as $3\\mathbf{i} - 2\\mathbf{j}$ or $\\begin{pmatrix} 3 \\\\ -2 \\end{pmatrix}$, where $\\mathbf{i}$ and $\\mathbf{j}$ are unit vectors in the $x$- and $y$-directions.",
      "The magnitude of $\\mathbf{a} = p\\mathbf{i} + q\\mathbf{j}$ is $|\\mathbf{a}| = \\sqrt{p^2 + q^2}$, and the unit vector in its direction is $\\dfrac{\\mathbf{a}}{|\\mathbf{a}|}$. For its direction, sketch it and use $\\tan\\theta = \\dfrac{q}{p}$ to find the angle.",
      "The position vector of $A$ is $\\overrightarrow{OA} = \\mathbf{a}$, and $\\overrightarrow{AB} = \\mathbf{b} - \\mathbf{a}$, so the distance $AB = |\\mathbf{b} - \\mathbf{a}|$.",
      "Two vectors are parallel if one is a scalar multiple of the other; $A$, $B$ and $C$ are collinear if $\\overrightarrow{AB} = k\\overrightarrow{BC}$. In geometric problems, find a vector two ways and equate the coefficients of non-parallel vectors.",
      "In modelling, displacement, velocity, acceleration and force are vectors. Speed is the magnitude of the velocity, and the resultant force is the sum of the forces.",
    ],
    mistakes: [
      "Finding $\\overrightarrow{AB}$ as $\\mathbf{a} - \\mathbf{b}$ instead of $\\mathbf{b} - \\mathbf{a}$.",
      "Giving the angle straight from $\\tan^{-1}$ without a sketch, so it is in the wrong quadrant or measured from the wrong axis.",
      "Giving a velocity vector when the question asks for speed, which is a number.",
    ],
  },

  // ── Differentiation ──────────────────────────────────────────────────────
  "differentiation-y12": {
    ideas: [
      "From first principles: $f'(x) = \\displaystyle\\lim_{h \\to 0} \\dfrac{f(x + h) - f(x)}{h}$. Expand, simplify, divide by $h$, then let $h \\to 0$.",
      "If $y = x^n$ then $\\dfrac{dy}{dx} = nx^{n-1}$ for any real $n$. Differentiate term by term, and a constant differentiates to $0$; write roots and fractions as powers first.",
      "At $x = a$ the tangent has gradient $m = f'(a)$ and the normal has gradient $-\\dfrac{1}{m}$; use $y - y_1 = m(x - x_1)$ for their equations.",
      "$f(x)$ is increasing where $f'(x) > 0$ and decreasing where $f'(x) < 0$.",
      "Stationary points are where $\\dfrac{dy}{dx} = 0$. If $\\dfrac{d^2y}{dx^2} > 0$ it is a minimum and if $\\dfrac{d^2y}{dx^2} < 0$ a maximum; if it is $0$, check the gradient on each side.",
      "Optimisation: use the constraint to write the quantity in one variable, set its derivative equal to $0$, and use the second derivative to show it is a maximum or a minimum.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [-1, 6],
          yRange: [-3, 8],
          curves: [{ expr: "x^2 - 4x + 5", label: "y = x² − 4x + 5" }],
          lines: [{ from: [1, -2], to: [5, 6], label: "y = 2x − 4" }],
          points: [
            { x: 3, y: 2, label: "P(3, 2)" },
            { x: 2, y: 1, label: "min (2, 1)" },
          ],
        },
        caption:
          "For $y = x^2 - 4x + 5$, $\\dfrac{dy}{dx} = 2x - 4$. At $P(3, 2)$ the gradient is $2$, so the tangent is $y = 2x - 4$; at the minimum $(2, 1)$ the gradient is $0$.",
      },
    ],
    mistakes: [
      "Differentiating $\\dfrac{1}{x^2}$ as $\\dfrac{1}{2x}$ instead of writing it as $x^{-2}$ to get $-2x^{-3}$.",
      "Using the gradient function $\\dfrac{dy}{dx}$ in the tangent's equation instead of its value at the point.",
      "In a first-principles proof, putting $h = 0$ before dividing by $h$, or not writing the limit as $h \\to 0$.",
    ],
  },

  // ── Integration ──────────────────────────────────────────────────────────
  "integration-y12": {
    ideas: [
      "Integration reverses differentiation: $\\displaystyle\\int x^n \\, dx = \\dfrac{x^{n+1}}{n+1} + c$ for $n \\neq -1$. Integrate term by term, after writing roots and fractions as powers.",
      "Add $+\\,c$ to every indefinite integral. Given $\\dfrac{dy}{dx}$ and a point on the curve, integrate, then substitute the point to find $c$.",
      "A definite integral: $\\displaystyle\\int_a^b f(x)\\,dx = \\Big[F(x)\\Big]_a^b = F(b) - F(a)$, where $F$ is an integral of $f$; no $+\\,c$ is needed.",
      "The area between a curve and the $x$-axis from $x = a$ to $x = b$ is $\\displaystyle\\int_a^b y\\,dx$. A region below the $x$-axis gives a negative integral, so find each part separately and add their sizes.",
      "For the area between a curve and a line, find where they meet, then integrate (top $-$ bottom), or add or subtract the areas of triangles and trapezia.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [-1, 5],
          yRange: [-1, 5],
          curves: [{ expr: "4x - x^2", label: "y = 4x − x²" }],
          points: [
            { x: 4, y: 0, label: "(4, 0)" },
            { x: 2, y: 4, label: "(2, 4)" },
          ],
          shade: { curve: 0, from: 0, toX: 4 },
        },
        caption:
          "The shaded area is $\\displaystyle\\int_0^4 (4x - x^2)\\,dx = \\left[2x^2 - \\dfrac{x^3}{3}\\right]_0^4 = 32 - \\dfrac{64}{3} = \\dfrac{32}{3}$.",
      },
      {
        picture: {
          type: "graph",
          xRange: [-1, 5],
          yRange: [-1, 5],
          curves: [
            { expr: "4x - x^2", label: "y = 4x − x²" },
            { expr: "x", label: "y = x" },
          ],
          points: [{ x: 3, y: 3, label: "(3, 3)" }],
          shade: { curve: 0, from: 0, toX: 3, to: 1 },
        },
        caption:
          "The curve and the line $y = x$ meet at $x = 0$ and $x = 3$. The area between them is $\\displaystyle\\int_0^3 \\big((4x - x^2) - x\\big)\\,dx = \\left[\\dfrac{3x^2}{2} - \\dfrac{x^3}{3}\\right]_0^3 = \\dfrac{9}{2}$.",
      },
    ],
    mistakes: [
      "Integrating straight across a root when part of the region is below the $x$-axis, so the positive and negative parts cancel.",
      "Forgetting $+\\,c$, which then makes it impossible to find the equation of the curve.",
      "Making sign errors with the lower limit: put $F(a)$ in a bracket before subtracting it.",
    ],
  },

  // ── Exponentials and logarithms ──────────────────────────────────────────
  "exponentials-logs": {
    ideas: [
      "$y = a^x$ (with $a > 0$) passes through $(0, 1)$ and has asymptote $y = 0$. For $y = e^{kx}$, where $e \\approx 2.718$, the gradient is $\\dfrac{dy}{dx} = ke^{kx}$.",
      "$\\log_a b = x$ means $a^x = b$. Laws: $\\log_a x + \\log_a y = \\log_a (xy)$, $\\log_a x - \\log_a y = \\log_a \\left(\\dfrac{x}{y}\\right)$ and $k\\log_a x = \\log_a (x^k)$; also $\\log_a a = 1$ and $\\log_a 1 = 0$.",
      "Solve $a^x = b$ by taking logs of both sides: $x = \\dfrac{\\ln b}{\\ln a}$. An equation such as $e^{2x} - 5e^x + 6 = 0$ is a quadratic in $e^x$.",
      "$\\ln x = \\log_e x$ is the inverse of $e^x$: $e^{\\ln x} = x$ and $\\ln(e^x) = x$, so $y = \\ln x$ is the reflection of $y = e^x$ in $y = x$.",
      "If $y = ax^n$ then $\\log y = n\\log x + \\log a$: a straight line with gradient $n$ and intercept $\\log a$. If $y = kb^x$ then $\\log y = x\\log b + \\log k$: a straight line with gradient $\\log b$.",
      "In the model $y = Ae^{kt}$, $A$ is the value when $t = 0$; it grows if $k > 0$ and decays if $k < 0$, and its rate of change $\\dfrac{dy}{dt} = ky$ is proportional to $y$.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [-4, 6],
          yRange: [-3, 3.75],
          curves: [
            { expr: "e^x", label: "y = eˣ" },
            { expr: "ln(x)", label: "y = ln x" },
            { expr: "x", label: "y = x", dashed: true },
          ],
          points: [
            { x: 0, y: 1, label: "(0, 1)" },
            { x: 1, y: 0, label: "(1, 0)" },
          ],
        },
        caption:
          "$y = e^x$ passes through $(0, 1)$ with asymptote $y = 0$; $y = \\ln x$ passes through $(1, 0)$ with asymptote $x = 0$. They are inverse functions, so each is the reflection of the other in $y = x$.",
      },
    ],
    mistakes: [
      "Writing $\\log(a + b) = \\log a + \\log b$: the laws only split products and quotients.",
      "Keeping impossible solutions such as $e^x = -2$, or taking the log of a negative number.",
      "For $y = ax^n$, plotting $\\log y$ against $x$ instead of $\\log y$ against $\\log x$.",
    ],
  },
};

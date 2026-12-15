/**
 * Revision notes for the Year 13 Pure topics. See ./types.ts for the format.
 */
import type { TopicNotes } from "./types";

const PI = Math.PI;
const ROOT2_OVER_2 = Math.SQRT2 / 2;

export const NOTES: Record<string, TopicNotes> = {
  // ── Proof by contradiction ────────────────────────────────────────────────
  "proof-y13": {
    ideas: [
      "Proof by contradiction: assume the statement is false, follow logical steps until you reach something impossible (a contradiction), then conclude that the original statement must be true.",
      "Write the negation carefully: the opposite of \"there is no greatest even number\" is \"there is a greatest even number $n$\", and then $n + 2$ is a greater even number, a contradiction.",
      "You will need: if $n^2$ is even then $n$ is even. Prove it by showing that if $n$ is odd, $n = 2k + 1$, then $n^2 = 4k^2 + 4k + 1 = 2(2k^2 + 2k) + 1$ is odd.",
      "$\\sqrt{2}$ is irrational: assume $\\sqrt{2} = \\dfrac{a}{b}$ with integers $a, b$ having no common factors. Then $a^2 = 2b^2$, so $a$ is even; write $a = 2k$, so $b^2 = 2k^2$ and $b$ is even too, contradicting \"no common factors\".",
      "There are infinitely many primes: assume there are finitely many, $p_1, p_2, \\ldots, p_n$, and let $N = p_1p_2\\cdots p_n + 1$. $N$ leaves remainder $1$ when divided by every $p_i$, so either $N$ is prime or it has a prime factor not on the list: a contradiction either way.",
      "Other common ones: a rational plus an irrational is irrational (if $a + b = c$ with $a, c$ rational then $b = c - a$ is rational), and there are no integers $a, b$ with $a^2 - 4b = 2$.",
    ],
    mistakes: [
      "Not stating the assumption clearly at the start, or negating the statement wrongly: the opposite of \"all\" is \"at least one is not\".",
      "In the $\\sqrt{2}$ proof, forgetting to say that $\\dfrac{a}{b}$ is in its simplest form, so there is nothing for \"both even\" to contradict.",
      "Claiming $p_1p_2\\cdots p_n + 1$ must itself be prime: it need not be, as $2 \\times 3 \\times 5 \\times 7 \\times 11 \\times 13 + 1 = 30031 = 59 \\times 509$.",
    ],
  },

  // ── Algebraic fractions and partial fractions ─────────────────────────────
  "partial-fractions": {
    ideas: [
      "Simplify an algebraic fraction by factorising fully and cancelling common factors; add or subtract over a common denominator, and divide by multiplying by the reciprocal.",
      "Distinct linear factors: write $\\dfrac{5x + 1}{(x - 1)(x + 2)} \\equiv \\dfrac{A}{x - 1} + \\dfrac{B}{x + 2}$, multiply through to get $5x + 1 \\equiv A(x + 2) + B(x - 1)$, then substitute $x = 1$ and $x = -2$: $A = 2$, $B = 3$.",
      "Repeated factor: $\\dfrac{f(x)}{(x + 1)^2(x - 3)} \\equiv \\dfrac{A}{x + 1} + \\dfrac{B}{(x + 1)^2} + \\dfrac{C}{x - 3}$. Substitute $x = -1$ and $x = 3$ for $B$ and $C$, then compare coefficients (say of $x^2$) or substitute $x = 0$ to find $A$.",
      "An improper fraction (degree of numerator $\\geq$ degree of denominator) must be divided first, by algebraic division or by writing $F(x) \\equiv Q(x) \\times \\text{divisor} + \\text{remainder}$, giving a polynomial plus a proper fraction.",
      "Partial fractions are a tool: you use them to expand with the binomial theorem and to integrate, since each part integrates to a logarithm.",
    ],
    mistakes: [
      "Leaving out the $\\dfrac{A}{x + 1}$ term when there is a repeated factor $(x + 1)^2$.",
      "Splitting an improper fraction into partial fractions without dividing first.",
      "Cancelling terms instead of factors, for example writing $\\dfrac{x + 6}{x + 2} = 3$.",
    ],
  },

  // ── Functions and graphs ──────────────────────────────────────────────────
  functions: {
    ideas: [
      "The modulus $|x|$ is the size of $x$: $|x| = x$ for $x \\geq 0$ and $|x| = -x$ for $x < 0$. To solve $|f(x)| = g(x)$, sketch both graphs, solve $f(x) = g(x)$ and $-f(x) = g(x)$, and check each answer in the original equation.",
      "A function maps every input in its domain to exactly one output; it is one-to-one or many-to-one. The range is the set of all outputs.",
      "Composite function: $fg(x) = f(g(x))$, so apply $g$ first, then $f$.",
      "Only a one-to-one function has an inverse. Find $f^{-1}$ by writing $y = f(x)$ and rearranging for $x$; the domain of $f^{-1}$ is the range of $f$, and $y = f^{-1}(x)$ is the reflection of $y = f(x)$ in the line $y = x$.",
      "$y = |f(x)|$: reflect any part of the graph below the $x$-axis in the $x$-axis. $y = f(|x|)$: keep the graph for $x \\geq 0$ and reflect that part in the $y$-axis.",
      "Combining transformations: $f(x + a)$ is a translation by $\\begin{pmatrix} -a \\\\ 0 \\end{pmatrix}$, $f(ax)$ a stretch parallel to the $x$-axis with scale factor $\\dfrac{1}{a}$, $af(x)$ a stretch parallel to the $y$-axis with scale factor $a$. Track key points: on $y = 2f(x - 1) + 3$, $(p, q)$ moves to $(p + 1, 2q + 3)$.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [-1, 5],
          yRange: [-2, 5],
          curves: [{ expr: "x^2 - 4x + 3", dashed: true }, { expr: "abs(x^2 - 4x + 3)" }],
          points: [
            { x: 1, y: 0, label: "(1, 0)" },
            { x: 3, y: 0, label: "(3, 0)" },
            { x: 2, y: -1, label: "(2, −1)" },
            { x: 2, y: 1, label: "(2, 1)" },
          ],
        },
        caption:
          "The dashed curve is $y = f(x) = x^2 - 4x + 3$ and the solid curve is $y = |f(x)|$. The part below the $x$-axis between $x = 1$ and $x = 3$ is reflected up, so the minimum $(2, -1)$ becomes $(2, 1)$.",
      },
      {
        picture: {
          type: "graph",
          xRange: [-3, 4],
          yRange: [-3, 4],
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
          "$f(x) = e^x$ and its inverse $f^{-1}(x) = \\ln x$ are reflections of each other in $y = x$: the point $(0, 1)$ on $f$ becomes $(1, 0)$ on $f^{-1}$, and the range of $f$, $y > 0$, is the domain of $f^{-1}$.",
      },
    ],
    mistakes: [
      "Working out $fg(x)$ as $g(f(x))$: the function nearest $x$ is applied first.",
      "Solving only one case of a modulus equation, or not rejecting a solution that fails the original equation.",
      "Giving the domain of $f^{-1}$ as the domain of $f$ instead of the range of $f$, or confusing $f^{-1}(x)$ with $\\dfrac{1}{f(x)}$.",
    ],
  },

  // ── Sequences and series ──────────────────────────────────────────────────
  "sequences-series": {
    ideas: [
      "Arithmetic (constant difference $d$): $u_n = a + (n - 1)d$ and $S_n = \\dfrac{n}{2}\\left(2a + (n - 1)d\\right) = \\dfrac{n}{2}(a + l)$, where $l$ is the last term.",
      "Geometric (constant ratio $r$): $u_n = ar^{n - 1}$ and $S_n = \\dfrac{a(1 - r^n)}{1 - r}$, $r \\neq 1$. For questions like \"find the least $n$ with $S_n > 1000$\", use logarithms.",
      "A geometric series converges only when $|r| < 1$, and then its sum to infinity is $S_\\infty = \\dfrac{a}{1 - r}$.",
      "Sigma notation: $\\displaystyle\\sum_{r = 1}^{n} u_r = u_1 + u_2 + \\cdots + u_n$. The sum $\\displaystyle\\sum_{r = k}^{n} u_r$ has $n - k + 1$ terms, and $\\displaystyle\\sum_{r = 1}^{n} r = \\dfrac{1}{2}n(n + 1)$ is an arithmetic series.",
      "A recurrence relation $u_{n + 1} = f(u_n)$ gives each term from the one before. A sequence is increasing if $u_{n + 1} > u_n$ for all $n$, decreasing if $u_{n + 1} < u_n$, and periodic with order $k$ if $u_{n + k} = u_n$.",
      "Modelling: a constant amount of change gives an arithmetic sequence, a constant percentage change gives a geometric one (a $5\\%$ rise each year is $r = 1.05$). Check whether the first year is $n = 1$ or $n = 0$.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [0, 8],
          yRange: [0, 2.5],
          axes: { x: "n", y: "Sₙ" },
          ticks: true,
          curves: [{ expr: "2", label: "S∞ = 2", dashed: true }],
          points: [
            { x: 1, y: 1, label: "S₁" },
            { x: 2, y: 1.5, label: "S₂" },
            { x: 3, y: 1.75, label: "S₃" },
            { x: 4, y: 1.875, label: "S₄" },
            { x: 5, y: 1.9375, label: "S₅" },
          ],
        },
        caption:
          "The sums $S_n$ of $1 + \\dfrac{1}{2} + \\dfrac{1}{4} + \\cdots$ get closer and closer to $S_\\infty = \\dfrac{1}{1 - \\frac{1}{2}} = 2$ but never reach it, because $|r| = \\dfrac{1}{2} < 1$.",
      },
    ],
    mistakes: [
      "Using $S_\\infty = \\dfrac{a}{1 - r}$ when $|r| \\geq 1$, where the series has no sum to infinity.",
      "Forgetting to reverse the inequality when dividing by $\\ln r$ with $0 < r < 1$, which is negative.",
      "Being one out in counting terms, such as using $ar^n$ for the $n$th term or $n - k$ terms in $\\displaystyle\\sum_{r = k}^{n}$.",
    ],
  },

  // ── The general binomial expansion ────────────────────────────────────────
  "binomial-y13": {
    ideas: [
      "For any rational $n$: $(1 + x)^n = 1 + nx + \\dfrac{n(n - 1)}{2!}x^2 + \\dfrac{n(n - 1)(n - 2)}{3!}x^3 + \\cdots$. When $n$ is negative or a fraction this never stops, and it is valid only for $|x| < 1$.",
      "Two to know: $(1 + x)^{-1} = 1 - x + x^2 - x^3 + \\cdots$ and $(1 - x)^{-1} = 1 + x + x^2 + x^3 + \\cdots$, both for $|x| < 1$.",
      "For $(1 + bx)^n$, replace $x$ by $bx$ (in brackets) and the expansion is valid for $|bx| < 1$, that is $|x| < \\dfrac{1}{|b|}$.",
      "For $(a + bx)^n$, take out $a^n$ first: $(a + bx)^n = a^n\\left(1 + \\dfrac{b}{a}x\\right)^n$, valid for $|x| < \\left|\\dfrac{a}{b}\\right|$. For example $(4 + x)^{\\frac{1}{2}} = 2\\left(1 + \\dfrac{x}{4}\\right)^{\\frac{1}{2}}$, valid for $|x| < 4$.",
      "To approximate a value such as $\\sqrt{4.04}$, choose $x$ inside the range of validity ($x = 0.04$ here) and substitute it into the first few terms.",
      "With partial fractions: split the fraction first, expand each part, then add. The result is valid only where every part's expansion is valid, so take the narrower range.",
    ],
    mistakes: [
      "Taking out $a$ instead of $a^n$, such as writing $(4 + x)^{\\frac{1}{2}} = 4\\left(1 + \\dfrac{x}{4}\\right)^{\\frac{1}{2}}$.",
      "Not bracketing $bx$: in $(1 - 2x)^{-3}$ the $x^2$ term is $\\dfrac{(-3)(-4)}{2!}(-2x)^2 = 24x^2$, not $6 \\times (-2x^2)$.",
      "Stating the validity of $(1 + bx)^n$ as $|x| < 1$ instead of $|x| < \\dfrac{1}{|b|}$.",
    ],
  },

  // ── Radians ───────────────────────────────────────────────────────────────
  radians: {
    ideas: [
      "$\\pi$ radians $= 180^\\circ$, so $1$ radian $\\approx 57.3^\\circ$. Know $\\dfrac{\\pi}{6} = 30^\\circ$, $\\dfrac{\\pi}{4} = 45^\\circ$, $\\dfrac{\\pi}{3} = 60^\\circ$ and $\\dfrac{\\pi}{2} = 90^\\circ$, and set your calculator to radians.",
      "Arc length: $s = r\\theta$, with $\\theta$ in radians.",
      "Area of a sector: $A = \\dfrac{1}{2}r^2\\theta$. Area of a segment = sector $-$ triangle $= \\dfrac{1}{2}r^2(\\theta - \\sin\\theta)$.",
      "Small-angle approximations, for $\\theta$ in radians: $\\sin\\theta \\approx \\theta$, $\\tan\\theta \\approx \\theta$ and $\\cos\\theta \\approx 1 - \\dfrac{\\theta^2}{2}$.",
      "Trigonometric equations in radians have solutions in intervals such as $0 \\leq x < 2\\pi$, usually given exactly as multiples of $\\pi$: $\\sin x = \\dfrac{1}{2}$ gives $x = \\dfrac{\\pi}{6}, \\dfrac{5\\pi}{6}$.",
    ],
    mistakes: [
      "Using an angle in degrees in $s = r\\theta$ or $A = \\dfrac{1}{2}r^2\\theta$.",
      "Approximating $\\cos 2\\theta$ as $1 - \\dfrac{2\\theta^2}{2}$ instead of $1 - \\dfrac{(2\\theta)^2}{2} = 1 - 2\\theta^2$.",
      "Leaving the calculator in degree mode for a question in radians.",
    ],
  },

  // ── Trigonometric functions ───────────────────────────────────────────────
  "trig-functions": {
    ideas: [
      "$\\sec x = \\dfrac{1}{\\cos x}$, $\\operatorname{cosec} x = \\dfrac{1}{\\sin x}$ and $\\cot x = \\dfrac{1}{\\tan x} = \\dfrac{\\cos x}{\\sin x}$. Each is undefined where its denominator is $0$.",
      "$y = \\sec x$ has asymptotes where $\\cos x = 0$ ($x = \\dfrac{\\pi}{2} + n\\pi$) and $y = \\operatorname{cosec} x$ where $\\sin x = 0$ ($x = n\\pi$); both have period $2\\pi$ and take no values between $-1$ and $1$. $y = \\cot x$ has asymptotes at $x = n\\pi$ and period $\\pi$.",
      "Two identities, from dividing $\\sin^2 x + \\cos^2 x = 1$ by $\\cos^2 x$ or by $\\sin^2 x$: $1 + \\tan^2 x = \\sec^2 x$ and $1 + \\cot^2 x = \\operatorname{cosec}^2 x$.",
      "To solve an equation such as $\\sec x = 2$, turn it into $\\cos x = \\dfrac{1}{2}$; use the identities to turn a mix like $\\tan^2 x$ and $\\sec x$ into a quadratic in one function.",
      "Inverse functions: $\\arcsin x$ has domain $-1 \\leq x \\leq 1$ and range $-\\dfrac{\\pi}{2} \\leq \\arcsin x \\leq \\dfrac{\\pi}{2}$; $\\arccos x$ has domain $-1 \\leq x \\leq 1$ and range $0 \\leq \\arccos x \\leq \\pi$; $\\arctan x$ has domain all real $x$ and range $-\\dfrac{\\pi}{2} < \\arctan x < \\dfrac{\\pi}{2}$.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [-2, 7],
          yRange: [-4, 4],
          curves: [{ expr: "sec(x)" }, { expr: "cos(x)", dashed: true }],
          points: [
            { x: 0, y: 1, label: "(0, 1)" },
            { x: PI, y: -1, label: "(π, −1)" },
            { x: 2 * PI, y: 1, label: "(2π, 1)" },
          ],
        },
        caption:
          "The solid curve is $y = \\sec x$ and the dashed curve is $y = \\cos x$. Where $\\cos x = \\pm 1$ they touch; where $\\cos x = 0$, at $x = \\dfrac{\\pi}{2}$ and $x = \\dfrac{3\\pi}{2}$, $\\sec x$ has vertical asymptotes.",
      },
      {
        picture: {
          type: "graph",
          xRange: [-2, 2],
          yRange: [-2, 2],
          curves: [
            { expr: "arcsin(x)", domain: [-1, 1] },
            { expr: "sin(x)", domain: [-PI / 2, PI / 2], dashed: true },
          ],
          lines: [{ from: [-2, -2], to: [1.8, 1.8], label: "y = x" }],
          points: [
            { x: 1, y: PI / 2, label: "(1, π/2)" },
            { x: -1, y: -PI / 2, label: "(−1, −π/2)" },
          ],
        },
        caption:
          "The solid curve is $y = \\arcsin x$, the reflection in $y = x$ of $y = \\sin x$ for $-\\dfrac{\\pi}{2} \\leq x \\leq \\dfrac{\\pi}{2}$ (dashed). Its domain is $-1 \\leq x \\leq 1$ and its range is $-\\dfrac{\\pi}{2} \\leq y \\leq \\dfrac{\\pi}{2}$.",
      },
    ],
    mistakes: [
      "Mixing up the reciprocals: $\\sec x$ goes with $\\cos x$ and $\\operatorname{cosec} x$ with $\\sin x$ (look at the third letter).",
      "Confusing $\\sin^{-1} x$ (which is $\\arcsin x$) with $(\\sin x)^{-1} = \\operatorname{cosec} x$.",
      "Giving an angle outside the range of an inverse function, such as $\\arccos\\left(-\\dfrac{1}{2}\\right) = -\\dfrac{\\pi}{3}$ instead of $\\dfrac{2\\pi}{3}$.",
    ],
  },

  // ── Trigonometry and modelling ────────────────────────────────────────────
  "trig-further": {
    ideas: [
      "Addition formulae: $\\sin(A \\pm B) = \\sin A\\cos B \\pm \\cos A\\sin B$, $\\cos(A \\pm B) = \\cos A\\cos B \\mp \\sin A\\sin B$ and $\\tan(A \\pm B) = \\dfrac{\\tan A \\pm \\tan B}{1 \\mp \\tan A\\tan B}$.",
      "Double-angle formulae: $\\sin 2A = 2\\sin A\\cos A$, $\\cos 2A = \\cos^2 A - \\sin^2 A = 2\\cos^2 A - 1 = 1 - 2\\sin^2 A$ and $\\tan 2A = \\dfrac{2\\tan A}{1 - \\tan^2 A}$. Choose the form of $\\cos 2A$ that leaves only one function.",
      "Solving: change the interval to match the angle. For $\\sin 2x = \\dfrac{1}{2}$ with $0 \\leq x < 2\\pi$, solve for $2x$ in $0 \\leq 2x < 4\\pi$, which gives four values of $x$.",
      "$a\\cos\\theta + b\\sin\\theta = R\\cos(\\theta - \\alpha)$ with $R = \\sqrt{a^2 + b^2}$: expand and compare coefficients, $R\\cos\\alpha = a$ and $R\\sin\\alpha = b$, so $\\tan\\alpha = \\dfrac{b}{a}$. The same method gives the forms $R\\sin(\\theta \\pm \\alpha)$ and $R\\cos(\\theta + \\alpha)$.",
      "Proving an identity: start from one side (usually the more complicated) and work step by step to the other, using $\\equiv$; never treat it as an equation by doing the same thing to both sides.",
      "Modelling: $R\\cos(\\theta - \\alpha)$ has maximum $R$ when $\\theta = \\alpha$ and minimum $-R$ when $\\theta - \\alpha = \\pi$; use this to find greatest and least values of a model, such as the height of a tide, and when they occur.",
    ],
    mistakes: [
      "Writing $\\sin(A + B) = \\sin A + \\sin B$, or $\\sin 2A = 2\\sin A$.",
      "Not changing the interval for $2x$ or $x - \\alpha$, and so missing solutions.",
      "Guessing $\\tan\\alpha = \\dfrac{a}{b}$ instead of comparing coefficients, giving the wrong $\\alpha$.",
    ],
  },

  // ── Parametric equations ──────────────────────────────────────────────────
  parametric: {
    ideas: [
      "A curve given parametrically has $x = f(t)$ and $y = g(t)$: each value of the parameter $t$ gives a point $(x, y)$, and a restricted domain for $t$ gives only part of a curve.",
      "To find the Cartesian equation, eliminate $t$: rearrange one equation for $t$ and substitute into the other. The domain of the Cartesian equation is the range of $x = f(t)$.",
      "With trigonometric parameters use an identity: $x = 3\\cos t$, $y = 3\\sin t$ gives $x^2 + y^2 = 9$; $x = \\sec t$, $y = \\tan t$ gives $y^2 = x^2 - 1$ from $1 + \\tan^2 t = \\sec^2 t$.",
      "To sketch, make a table of $t$, $x$ and $y$, plot the points and join them in order of increasing $t$.",
      "Intersections: for the $y$-axis set $x = 0$, for the $x$-axis set $y = 0$, and for a line such as $y = 2x + 1$ substitute $x(t)$ and $y(t)$; solve for $t$, then find the coordinates.",
      "Modelling: $t$ is often time, such as a ball with $x = 20t$, $y = 15t - 4.9t^2$; it lands when $y = 0$, and the model holds only for the values of $t$ that make sense.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [-2, 2],
          yRange: [-2, 2],
          curves: [{ expr: "1 - 2x^2", domain: [-1, 1] }],
          points: [
            { x: 0, y: 1, label: "t = 0: (0, 1)" },
            { x: 0.5, y: 0.5, label: "t = π/6: (½, ½)" },
            { x: 1, y: -1, label: "t = π/2: (1, −1)" },
            { x: -1, y: -1, label: "t = −π/2: (−1, −1)" },
          ],
        },
        caption:
          "The curve $x = \\sin t$, $y = \\cos 2t$ for $-\\dfrac{\\pi}{2} \\leq t \\leq \\dfrac{\\pi}{2}$. Using $\\cos 2t = 1 - 2\\sin^2 t$ gives $y = 1 - 2x^2$, but only for $-1 \\leq x \\leq 1$, because $x = \\sin t$ can't be bigger than $1$.",
      },
    ],
    mistakes: [
      "Giving the value of $t$ when the question asks for the coordinates of a point.",
      "Leaving out the domain of the Cartesian equation, such as $x \\geq 0$ when $x = t^2$.",
      "Using the wrong form of $\\cos 2t$, so that $t$ is not eliminated completely.",
    ],
  },

  // ── Further differentiation ───────────────────────────────────────────────
  "differentiation-y13": {
    ideas: [
      "With $x$ in radians: $\\dfrac{d}{dx}(\\sin kx) = k\\cos kx$ and $\\dfrac{d}{dx}(\\cos kx) = -k\\sin kx$. Also $\\dfrac{d}{dx}(e^{kx}) = ke^{kx}$, $\\dfrac{d}{dx}(a^{kx}) = ka^{kx}\\ln a$ and $\\dfrac{d}{dx}(\\ln x) = \\dfrac{1}{x}$.",
      "The other trigonometric functions: $\\tan kx \\to k\\sec^2 kx$, $\\sec x \\to \\sec x\\tan x$, $\\operatorname{cosec} x \\to -\\operatorname{cosec} x\\cot x$ and $\\cot x \\to -\\operatorname{cosec}^2 x$; each comes from the quotient rule.",
      "Chain rule: $\\dfrac{dy}{dx} = \\dfrac{dy}{du} \\times \\dfrac{du}{dx}$, and $\\dfrac{dy}{dx} = \\dfrac{1}{dx/dy}$. It links rates of change: $\\dfrac{dV}{dt} = \\dfrac{dV}{dr} \\times \\dfrac{dr}{dt}$.",
      "Product rule for $y = uv$: $\\dfrac{dy}{dx} = u\\dfrac{dv}{dx} + v\\dfrac{du}{dx}$. Quotient rule for $y = \\dfrac{u}{v}$: $\\dfrac{dy}{dx} = \\dfrac{v\\frac{du}{dx} - u\\frac{dv}{dx}}{v^2}$.",
      "Parametric: $\\dfrac{dy}{dx} = \\dfrac{dy/dt}{dx/dt}$. Implicit: differentiate every term with respect to $x$, so $y^2 \\to 2y\\dfrac{dy}{dx}$ and $xy \\to x\\dfrac{dy}{dx} + y$, then collect the $\\dfrac{dy}{dx}$ terms.",
      "A curve is concave where $f''(x) \\leq 0$ and convex where $f''(x) \\geq 0$. A point of inflection is where the curve changes between the two, so $f''(x)$ changes sign; $f''(x) = 0$ alone is not enough.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [-1, 3.5],
          yRange: [-2, 4.5],
          curves: [{ expr: "x^3 - 3x^2 + 3" }],
          lines: [{ from: [0.5, 2.5], to: [1.5, -0.5] }],
          points: [
            { x: 0, y: 3, label: "Max (0, 3)" },
            { x: 1, y: 1, label: "Inflection (1, 1)" },
            { x: 2, y: -1, label: "Min (2, −1)" },
          ],
        },
        caption:
          "$y = x^3 - 3x^2 + 3$ has $\\dfrac{d^2y}{dx^2} = 6x - 6$, which changes sign at $x = 1$: the curve is concave for $x < 1$ and convex for $x > 1$, so $(1, 1)$ is a point of inflection. The tangent there, gradient $-3$, crosses the curve.",
      },
    ],
    mistakes: [
      "Forgetting the chain rule factor, such as writing $\\dfrac{d}{dx}(e^{3x}) = e^{3x}$ or $\\dfrac{d}{dx}(\\sin 2x) = \\cos 2x$.",
      "Writing the quotient rule's numerator the wrong way round, $u\\dfrac{dv}{dx} - v\\dfrac{du}{dx}$, which changes the sign.",
      "In implicit differentiation, forgetting the $\\dfrac{dy}{dx}$ on terms in $y$, or not using the product rule on $xy$.",
    ],
  },

  // ── Numerical methods ─────────────────────────────────────────────────────
  "numerical-methods": {
    ideas: [
      "If $f$ is continuous on $[a, b]$ and $f(a)$ and $f(b)$ have opposite signs, there is a root between $a$ and $b$. To show a root is $1.32$ to 2 d.p., show a sign change between $f(1.315)$ and $f(1.325)$.",
      "A sign change can mislead: an asymptote (like $y = \\dfrac{1}{x}$ at $x = 0$) gives a sign change with no root, and two roots close together or a curve touching the axis gives a root with no sign change.",
      "Iteration: rearrange $f(x) = 0$ into $x = g(x)$ and use $x_{n + 1} = g(x_n)$. It converges to the root $\\alpha$ if $|g'(x)| < 1$ near $\\alpha$, giving a staircase diagram ($0 < g' < 1$) or a cobweb diagram ($-1 < g' < 0$).",
      "Newton-Raphson: $x_{n + 1} = x_n - \\dfrac{f(x_n)}{f'(x_n)}$. It fails if $f'(x_n) = 0$ (a horizontal tangent) and may go to a different root if $x_0$ is near a stationary point.",
      "Trapezium rule: $\\displaystyle\\int_a^b y\\,dx \\approx \\dfrac{h}{2}\\left[y_0 + 2(y_1 + y_2 + \\cdots + y_{n - 1}) + y_n\\right]$ with $h = \\dfrac{b - a}{n}$. It overestimates for a convex curve and underestimates for a concave one; more strips give a better estimate.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [0, 2.5],
          yRange: [-2, 6],
          curves: [{ expr: "x^3 - x - 1" }],
          points: [
            { x: 1, y: -1, label: "f(1) = −1" },
            { x: 1.324717957244746, y: 0, label: "α" },
            { x: 2, y: 5, label: "f(2) = 5" },
          ],
        },
        caption:
          "$f(x) = x^3 - x - 1$ is continuous, $f(1) = -1 < 0$ and $f(2) = 5 > 0$, so the curve must cross the $x$-axis between them: there is a root $\\alpha$ with $1 < \\alpha < 2$ ($\\alpha \\approx 1.325$).",
      },
      {
        picture: {
          type: "graph",
          xRange: [0, 3.5],
          yRange: [0, 2.2],
          ticks: true,
          curves: [{ expr: "1/x", domain: [0.45, 3.5] }],
          shade: { curve: 0, from: 1, toX: 3 },
          lines: [
            { from: [1, 0], to: [1, 1] },
            { from: [1.5, 0], to: [1.5, 2 / 3] },
            { from: [2, 0], to: [2, 0.5] },
            { from: [2.5, 0], to: [2.5, 0.4] },
            { from: [3, 0], to: [3, 1 / 3] },
            { from: [1, 1], to: [1.5, 2 / 3] },
            { from: [1.5, 2 / 3], to: [2, 0.5] },
            { from: [2, 0.5], to: [2.5, 0.4] },
            { from: [2.5, 0.4], to: [3, 1 / 3] },
          ],
        },
        caption:
          "Four trapezia under $y = \\dfrac{1}{x}$ from $x = 1$ to $x = 3$ ($h = 0.5$) give $0.25\\left[1 + 2\\left(\\frac{2}{3} + \\frac{1}{2} + \\frac{2}{5}\\right) + \\frac{1}{3}\\right] \\approx 1.117$. The curve is convex, so the tops of the trapezia lie above it and this overestimates the shaded area, $\\ln 3 \\approx 1.099$.",
      },
    ],
    mistakes: [
      "Mixing up strips and ordinates: $n$ strips need $n + 1$ values of $y$, and $h = \\dfrac{b - a}{n}$.",
      "Showing a sign change without concluding \"sign change and $f$ is continuous, so there is a root\".",
      "Working in degrees when $f(x)$ contains trigonometric functions: these methods need radians.",
    ],
  },

  // ── Further integration ───────────────────────────────────────────────────
  "integration-y13": {
    ideas: [
      "Standard integrals: $\\displaystyle\\int e^x\\,dx = e^x + c$, $\\displaystyle\\int \\dfrac{1}{x}\\,dx = \\ln|x| + c$, $\\displaystyle\\int \\cos x\\,dx = \\sin x + c$, $\\displaystyle\\int \\sin x\\,dx = -\\cos x + c$, $\\displaystyle\\int \\sec^2 x\\,dx = \\tan x + c$. For $f(ax + b)$, divide by $a$: $\\displaystyle\\int \\cos(3x + 1)\\,dx = \\dfrac{1}{3}\\sin(3x + 1) + c$.",
      "Reverse chain rule: $\\displaystyle\\int \\dfrac{f'(x)}{f(x)}\\,dx = \\ln|f(x)| + c$ and $\\displaystyle\\int f'(x)[f(x)]^n\\,dx = \\dfrac{[f(x)]^{n + 1}}{n + 1} + c$. Use identities first for $\\sin^2 x = \\dfrac{1}{2}(1 - \\cos 2x)$, $\\cos^2 x = \\dfrac{1}{2}(1 + \\cos 2x)$ and $\\tan^2 x = \\sec^2 x - 1$, and partial fractions for fractions like $\\dfrac{3}{(x + 1)(x - 2)} = \\dfrac{1}{x - 2} - \\dfrac{1}{x + 1}$.",
      "Substitution: given $u = g(x)$, replace $dx$ using $\\dfrac{du}{dx}$, write everything in terms of $u$, and for a definite integral change the limits to values of $u$.",
      "Integration by parts: $\\displaystyle\\int u\\dfrac{dv}{dx}\\,dx = uv - \\int v\\dfrac{du}{dx}\\,dx$. Choose $u$ as the part that gets simpler when differentiated (usually the power of $x$), but take $u = \\ln x$ whenever $\\ln x$ appears; for $\\displaystyle\\int \\ln x\\,dx$ use $\\dfrac{dv}{dx} = 1$.",
      "Area between two curves: $\\displaystyle\\int_a^b (y_{\\text{top}} - y_{\\text{bottom}})\\,dx$. An integral is negative for area below the $x$-axis, and $\\displaystyle\\int_a^b y\\,dx = \\lim_{\\delta x \\to 0}\\sum_{x = a}^{b} y\\,\\delta x$. For a parametric curve, area $= \\displaystyle\\int y\\dfrac{dx}{dt}\\,dt$.",
      "Differential equations: separate the variables, $\\displaystyle\\int \\dfrac{1}{g(y)}\\,dy = \\int f(x)\\,dx$, add $+\\,c$ straight away and use the initial condition. \"The rate of decrease of $P$ is proportional to $P$\" means $\\dfrac{dP}{dt} = -kP$, giving $P = Ae^{-kt}$.",
    ],
    pictures: [
      {
        picture: {
          type: "graph",
          xRange: [0, 6.3],
          yRange: [-1.5, 1.5],
          curves: [
            { expr: "sin(x)", label: "y = sin x" },
            { expr: "cos(x)", label: "y = cos x" },
          ],
          shade: { curve: 0, to: 1, from: PI / 4, toX: (5 * PI) / 4 },
          points: [
            { x: PI / 4, y: ROOT2_OVER_2, label: "(π/4, √2/2)" },
            { x: (5 * PI) / 4, y: -ROOT2_OVER_2, label: "(5π/4, −√2/2)" },
          ],
        },
        caption:
          "The curves meet where $\\tan x = 1$, at $x = \\dfrac{\\pi}{4}$ and $x = \\dfrac{5\\pi}{4}$, and $\\sin x$ is on top between them, so the shaded area is $\\displaystyle\\int_{\\pi/4}^{5\\pi/4} (\\sin x - \\cos x)\\,dx = \\big[-\\cos x - \\sin x\\big]_{\\pi/4}^{5\\pi/4} = 2\\sqrt{2}$.",
      },
    ],
    mistakes: [
      "Forgetting to divide by $a$ for $f(ax + b)$, or writing $\\displaystyle\\int \\sin x\\,dx = \\cos x$.",
      "In substitution, not replacing $dx$ or not changing the limits to values of $u$.",
      "Adding the constant only at the end of a differential equation: $\\ln y = kt + c$ gives $y = Ae^{kt}$, not $y = e^{kt} + c$.",
    ],
  },

  // ── Vectors in three dimensions ───────────────────────────────────────────
  "vectors-3d": {
    ideas: [
      "In 3D a point is $(x, y, z)$ and a vector is $a\\mathbf{i} + b\\mathbf{j} + c\\mathbf{k} = \\begin{pmatrix} a \\\\ b \\\\ c \\end{pmatrix}$, where $\\mathbf{i}$, $\\mathbf{j}$, $\\mathbf{k}$ are unit vectors along the $x$-, $y$- and $z$-axes.",
      "Magnitude: $|a\\mathbf{i} + b\\mathbf{j} + c\\mathbf{k}| = \\sqrt{a^2 + b^2 + c^2}$. The distance between $(x_1, y_1, z_1)$ and $(x_2, y_2, z_2)$ is $\\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2 + (z_2 - z_1)^2}$, and a unit vector in the direction of $\\mathbf{a}$ is $\\dfrac{\\mathbf{a}}{|\\mathbf{a}|}$.",
      "The angle $\\theta_x$ between $\\mathbf{a} = x\\mathbf{i} + y\\mathbf{j} + z\\mathbf{k}$ and the positive $x$-axis has $\\cos\\theta_x = \\dfrac{x}{|\\mathbf{a}|}$; the same goes for the $y$- and $z$-axes.",
      "$\\overrightarrow{AB} = \\mathbf{b} - \\mathbf{a}$, and the midpoint of $AB$ has position vector $\\dfrac{1}{2}(\\mathbf{a} + \\mathbf{b})$. Vectors are parallel if one is a multiple of the other; $A$, $B$, $C$ are collinear if $\\overrightarrow{AB} = k\\overrightarrow{BC}$ (parallel with $B$ in common).",
      "Geometric problems: write the same vector in two ways and compare the coefficients of $\\mathbf{i}$, $\\mathbf{j}$ and $\\mathbf{k}$ to find unknowns.",
      "Mechanics: forces, velocities and accelerations in 3D add as vectors; the resultant is the sum of the forces, and $\\mathbf{F} = m\\mathbf{a}$ holds for each component.",
    ],
    mistakes: [
      "Working out $\\overrightarrow{AB}$ as $\\mathbf{a} - \\mathbf{b}$ instead of $\\mathbf{b} - \\mathbf{a}$.",
      "Getting the magnitude wrong by squaring a negative component as negative, or leaving out the $\\mathbf{k}$ component.",
      "Showing two vectors are parallel but not that they share a point when proving three points are collinear.",
    ],
  },
};

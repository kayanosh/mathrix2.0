import type { SectionNotes } from "../types";

export const SECTIONS: SectionNotes = {
  // ── Parametric equations ──────────────────────────────────────────────────
  parametric: {
    "Parametric equations": {
      points: [
        "In parametric form, $x$ and $y$ are each given in terms of a third variable, the parameter (usually $t$ or $\\theta$). Each value of the parameter gives one point $(x, y)$ on the curve.",
        "To find a Cartesian equation, make $t$ the subject of the simpler equation and substitute it into the other: $x = 2t + 1$, $y = t^2$ gives $t = \\dfrac{x - 1}{2}$, so $y = \\dfrac{(x - 1)^2}{4}$.",
        "The domain of the Cartesian equation is the set of values $x$ can take: with $x = \\ln t$, $y = t^2 - 2$ for $t > 0$, $t = e^x$ gives $y = e^{2x} - 2$ for all real $x$, and the range is $y > -2$.",
        "Exam tip: questions often say \"find a Cartesian equation in the form $y = f(x)$, stating the domain of $f$\". The domain is a separate mark, so always work it out from the restriction on $t$.",
      ],
      watchOut:
        "Don't forget that a restricted $t$ restricts $x$: with $x = t^2 + 1$, the Cartesian equation only holds for $x \\geq 1$, even though the formula for $y$ works for every $x$.",
    },
    "Using trigonometric identities": {
      points: [
        "When $x$ and $y$ are trigonometric functions of $t$, eliminate $t$ with an identity rather than with inverse trig functions. Make $\\cos t$ and $\\sin t$ the subjects, then use $\\cos^2 t + \\sin^2 t = 1$.",
        "For example, $x = 2\\cos t + 1$, $y = 3\\sin t$ gives $\\cos t = \\dfrac{x - 1}{2}$ and $\\sin t = \\dfrac{y}{3}$, so $\\dfrac{(x - 1)^2}{4} + \\dfrac{y^2}{9} = 1$.",
        "With a double angle, pick the form of the identity that matches the other equation: $x = 1 + \\sin t$, $y = \\cos 2t$ uses $\\cos 2t = 1 - 2\\sin^2 t$, giving $y = 1 - 2(x - 1)^2$ for $0 \\leq x \\leq 2$.",
        "With $\\sec$ and $\\tan$ use $1 + \\tan^2 t = \\sec^2 t$, and with $\\operatorname{cosec}$ and $\\cot$ use $1 + \\cot^2 t = \\operatorname{cosec}^2 t$: $x = \\cot t$, $y = \\operatorname{cosec} t$ gives $y^2 = 1 + x^2$.",
      ],
      watchOut:
        "Choosing the wrong version of $\\cos 2t$ leaves a $t$ behind: if $x$ is in terms of $\\sin t$, use $\\cos 2t = 1 - 2\\sin^2 t$, not $2\\cos^2 t - 1$. And remember $x = \\sin t$ can only take values from $-1$ to $1$.",
    },
    "Curve sketching": {
      points: [
        "To sketch a parametric curve, make a table of values of $t$, work out $x$ and $y$ for each, plot the points and join them in order of increasing $t$.",
        "For example, $x = t^2$, $y = 2t$ for $-2 \\leq t \\leq 2$ gives the points $(4, -4)$, $(1, -2)$, $(0, 0)$, $(1, 2)$, $(4, 4)$: part of the parabola $y^2 = 4x$, ending at $(4, \\pm 4)$.",
        "Use the Cartesian equation to recognise the shape: $x = a + r\\cos t$, $y = b + r\\sin t$ is the circle $(x - a)^2 + (y - b)^2 = r^2$, and for $0 \\leq t \\leq \\pi$ it is only the top half, because $\\sin t \\geq 0$ there.",
        "Mark where the curve meets the axes and where it starts and stops; the end points of a restricted domain should be shown clearly.",
      ],
      watchOut:
        "Don't sketch the whole Cartesian curve when $t$ is restricted: $x = t^2$ can never be negative, so a curve with $x = t^2$ lies entirely in $x \\geq 0$.",
    },
    "Points of intersection": {
      points: [
        "To find where a curve meets the $y$-axis, solve $x(t) = 0$; for the $x$-axis, solve $y(t) = 0$. Then substitute each value of $t$ to get the coordinates.",
        "For example, $x = t - 2$, $y = t^2 - 9$ meets the $y$-axis when $t = 2$, at $(0, -5)$, and the $x$-axis when $t = \\pm 3$, at $(1, 0)$ and $(-5, 0)$.",
        "For a line, substitute $x(t)$ and $y(t)$ into its equation and solve for $t$: the curve $x = t^2$, $y = 2t$ meets $y = x - 3$ where $2t = t^2 - 3$, so $(t - 3)(t + 1) = 0$, giving the points $(9, 6)$ and $(1, -2)$.",
        "To count the points where a line meets a curve, use the discriminant. $y = x + k$ meets $x = t^2$, $y = 2t$ where $t^2 - 2t + k = 0$, so it touches the curve when $4 - 4k = 0$, $k = 1$. If $t$ is restricted, check the end points as well: for $0 \\leq t \\leq 3$, $k = 2t - t^2$ is $0$ at $t = 0$, rises to $1$ at $t = 1$ and falls to $-3$ at $t = 3$, so there are two points only when $0 \\leq k < 1$.",
        "Only keep values of $t$ inside the given domain, and with trigonometric parameters find every solution in that interval.",
      ],
      watchOut:
        "Finding $t$ is only halfway: the question wants coordinates, so substitute each value of $t$ back into both $x(t)$ and $y(t)$.",
    },
    "Modelling with parametric equations": {
      points: [
        "In a model, $t$ is often time and $(x, y)$ is a position. For a ball, $x = 12t$, $y = 2 + 9t - 5t^2$ (in metres, $t$ in seconds) gives its horizontal distance and height.",
        "You may have to form the equations. An object moves with constant velocity from $(2, 9)$ at $t = 0$ to $(14, 5)$ at $t = 4$. In each unit of time $x$ changes by $\\dfrac{14 - 2}{4} = 3$ and $y$ by $\\dfrac{5 - 9}{4} = -1$, so $x = 2 + 3t$, $y = 9 - t$ for $0 \\leq t \\leq 4$.",
        "Answer by solving for $t$ first: it lands when $y = 0$, so $5t^2 - 9t - 2 = 0$, $(5t + 1)(t - 2) = 0$ and $t = 2$, so it lands $x = 24$ m away. Its greatest height is at $t = 0.9$, where $y = 6.05$ m.",
        "Circular motion uses sine and cosine: a seat on a wheel with $x = 10\\sin\\left(\\dfrac{\\pi t}{6}\\right)$, $y = 12 - 10\\cos\\left(\\dfrac{\\pi t}{6}\\right)$ moves on the circle $x^2 + (y - 12)^2 = 100$ and goes round once every $12$ units of time.",
        "State a sensible domain for $t$ (here $0 \\leq t \\leq 2$ for the ball), give answers in context with units, and be ready to criticise the model, for example that it ignores air resistance.",
      ],
      watchOut:
        "Reject values of $t$ that make no sense, like the negative root $t = -\\dfrac{1}{5}$ above, and say why you rejected them.",
    },
  },

  // ── Further differentiation ───────────────────────────────────────────────
  "differentiation-y13": {
    "Differentiating sin x and cos x": {
      points: [
        "With $x$ in radians, $\\dfrac{d}{dx}(\\sin x) = \\cos x$ and $\\dfrac{d}{dx}(\\cos x) = -\\sin x$; more generally $\\sin kx \\to k\\cos kx$ and $\\cos kx \\to -k\\sin kx$.",
        "From first principles, $\\dfrac{\\sin(x + h) - \\sin x}{h} = \\sin x\\left(\\dfrac{\\cos h - 1}{h}\\right) + \\cos x\\left(\\dfrac{\\sin h}{h}\\right)$. As $h \\to 0$, $\\dfrac{\\cos h - 1}{h} \\to 0$ and $\\dfrac{\\sin h}{h} \\to 1$, so the limit is $\\cos x$.",
        "Example: $y = 3\\sin 2x - \\cos 5x$ gives $\\dfrac{dy}{dx} = 6\\cos 2x + 5\\sin 5x$.",
      ],
      watchOut:
        "The minus sign belongs to the derivative of $\\cos$, not $\\sin$: $\\dfrac{d}{dx}(\\cos x) = -\\sin x$. These results only hold in radians, so never use degrees in calculus.",
    },
    "Differentiating exponentials and logarithms": {
      points: [
        "$\\dfrac{d}{dx}(e^{kx}) = ke^{kx}$ and $\\dfrac{d}{dx}(\\ln x) = \\dfrac{1}{x}$. Since $\\ln kx = \\ln k + \\ln x$, $\\dfrac{d}{dx}(\\ln 3x) = \\dfrac{1}{x}$ as well.",
        "For any base $a > 0$, $a^x = e^{x\\ln a}$, so $\\dfrac{d}{dx}(a^{kx}) = ka^{kx}\\ln a$: for example $\\dfrac{d}{dx}(5^{2x}) = 2 \\times 5^{2x}\\ln 5$.",
        "Use the laws of logs before differentiating: $y = \\ln(x^4) = 4\\ln x$ gives $\\dfrac{dy}{dx} = \\dfrac{4}{x}$, and $y = \\ln\\sqrt{x} = \\dfrac{1}{2}\\ln x$ gives $\\dfrac{dy}{dx} = \\dfrac{1}{2x}$.",
      ],
      watchOut:
        "The power rule needs a constant power: $\\dfrac{d}{dx}(2^x)$ is $2^x\\ln 2$, not $x \\times 2^{x - 1}$.",
    },
    "The chain rule": {
      points: [
        "For a function of a function, $y = f(g(x))$, differentiate the outside and multiply by the derivative of the inside: $\\dfrac{dy}{dx} = \\dfrac{dy}{du} \\times \\dfrac{du}{dx}$ with $u = g(x)$.",
        "Examples: $(3x^2 - 1)^5 \\to 5(3x^2 - 1)^4 \\times 6x = 30x(3x^2 - 1)^4$; $e^{x^2} \\to 2xe^{x^2}$; $\\sin^3 x = (\\sin x)^3 \\to 3\\sin^2 x\\cos x$.",
        "For a log, $\\dfrac{d}{dx}\\ln f(x) = \\dfrac{f'(x)}{f(x)}$, so $\\dfrac{d}{dx}\\ln(\\cos x) = \\dfrac{-\\sin x}{\\cos x} = -\\tan x$.",
        "If $x$ is given in terms of $y$, use $\\dfrac{dy}{dx} = \\dfrac{1}{dx/dy}$: $x = y^3 + y$ gives $\\dfrac{dx}{dy} = 3y^2 + 1$, so $\\dfrac{dy}{dx} = \\dfrac{1}{3y^2 + 1}$.",
      ],
      watchOut:
        "Don't stop after differentiating the outside: $\\dfrac{d}{dx}(e^{x^2})$ is $2xe^{x^2}$, not $e^{x^2}$. Also tell $\\sin^3 x$ (the cube of $\\sin x$) apart from $\\sin(x^3)$, whose derivative is $3x^2\\cos(x^3)$.",
    },
    "The product rule": {
      points: [
        "For a product $y = uv$, $\\dfrac{dy}{dx} = u\\dfrac{dv}{dx} + v\\dfrac{du}{dx}$: keep one factor, differentiate the other, and add.",
        "Example: $y = x^2e^{3x}$ has $u = x^2$, $v = e^{3x}$, so $\\dfrac{dy}{dx} = 3x^2e^{3x} + 2xe^{3x} = xe^{3x}(3x + 2)$.",
        "Factorise the answer, especially when finding stationary points: $xe^{3x}(3x + 2) = 0$ gives $x = 0$ or $x = -\\dfrac{2}{3}$, since $e^{3x}$ is never zero.",
        "It often combines with the chain rule: $y = x(2x + 1)^4$ gives $(2x + 1)^4 + 8x(2x + 1)^3 = (2x + 1)^3(10x + 1)$.",
      ],
      watchOut:
        "The derivative of a product is not the product of the derivatives: $\\dfrac{d}{dx}(x^2e^{3x})$ is not $2x \\times 3e^{3x}$.",
    },
    "The quotient rule": {
      points: [
        "For $y = \\dfrac{u}{v}$, $\\dfrac{dy}{dx} = \\dfrac{v\\frac{du}{dx} - u\\frac{dv}{dx}}{v^2}$. The bottom is the denominator squared.",
        "Example: $y = \\dfrac{x}{x^2 + 1}$ gives $\\dfrac{(x^2 + 1) \\times 1 - x \\times 2x}{(x^2 + 1)^2} = \\dfrac{1 - x^2}{(x^2 + 1)^2}$.",
        "Simplify by taking out common factors: $y = \\dfrac{e^{2x}}{x}$ gives $\\dfrac{2xe^{2x} - e^{2x}}{x^2} = \\dfrac{e^{2x}(2x - 1)}{x^2}$, so the only stationary point is at $x = \\dfrac{1}{2}$.",
        "A fraction is zero only when its numerator is zero, so for stationary points set the numerator equal to $0$ and check the denominator isn't zero there.",
      ],
      watchOut:
        "The numerator's order matters because of the minus sign: it is $v\\dfrac{du}{dx} - u\\dfrac{dv}{dx}$, starting with the denominator $v$. Swapping it changes the sign of the whole answer.",
    },
    "Differentiating trigonometric functions": {
      points: [
        "The quotient rule gives $\\dfrac{d}{dx}(\\tan x) = \\dfrac{\\cos^2 x + \\sin^2 x}{\\cos^2 x} = \\sec^2 x$. Writing $\\sec x = (\\cos x)^{-1}$ and using the chain rule gives $\\dfrac{d}{dx}(\\sec x) = \\sec x\\tan x$.",
        "Similarly $\\dfrac{d}{dx}(\\operatorname{cosec} x) = -\\operatorname{cosec} x\\cot x$ and $\\dfrac{d}{dx}(\\cot x) = -\\operatorname{cosec}^2 x$.",
        "With the chain rule: $\\sec 3x \\to 3\\sec 3x\\tan 3x$, $\\tan^2 x \\to 2\\tan x\\sec^2 x$.",
        "For inverse functions, differentiate the other way round: if $x = \\sin y$, then $\\dfrac{dx}{dy} = \\cos y = \\sqrt{1 - x^2}$ (for $-\\dfrac{\\pi}{2} < y < \\dfrac{\\pi}{2}$), so $\\dfrac{dy}{dx} = \\dfrac{1}{\\sqrt{1 - x^2}}$.",
      ],
      watchOut:
        "The derivatives of the \"co\" functions, $\\cos$, $\\operatorname{cosec}$ and $\\cot$, all have a minus sign; leaving it out is the most common slip here.",
    },
    "Parametric differentiation": {
      points: [
        "If $x$ and $y$ are both functions of $t$, then $\\dfrac{dy}{dx} = \\dfrac{dy/dt}{dx/dt}$, an answer in terms of $t$.",
        "Example: $x = t^2$, $y = t^3 - 3t$ gives $\\dfrac{dy}{dx} = \\dfrac{3t^2 - 3}{2t}$. At $t = 2$ the point is $(4, 2)$ and the gradient is $\\dfrac{9}{4}$, so the tangent is $y - 2 = \\dfrac{9}{4}(x - 4)$.",
        "Stationary points are where $\\dfrac{dy}{dt} = 0$ (with $\\dfrac{dx}{dt} \\neq 0$): here $t = \\pm 1$, giving $(1, -2)$ and $(1, 2)$. The tangent is vertical where $\\dfrac{dx}{dt} = 0$.",
        "For a normal, use gradient $-\\dfrac{1}{m}$ where $m$ is the gradient of the tangent, then $y - y_1 = m(x - x_1)$ with the point's coordinates.",
      ],
      watchOut:
        "If you are given a point $(x, y)$, first find the value of $t$ there and substitute that into $\\dfrac{dy}{dx}$; substituting the $x$-coordinate in place of $t$ gives a wrong gradient.",
    },
    "Implicit differentiation": {
      points: [
        "When $x$ and $y$ are mixed in one equation, differentiate every term with respect to $x$. A term in $y$ is differentiated by the chain rule: $\\dfrac{d}{dx}(y^2) = 2y\\dfrac{dy}{dx}$ and $\\dfrac{d}{dx}(e^{2y}) = 2e^{2y}\\dfrac{dy}{dx}$.",
        "Use the product rule on mixed terms: $\\dfrac{d}{dx}(xy) = x\\dfrac{dy}{dx} + y$. A constant on its own differentiates to $0$.",
        "Example: $x^2 + xy + y^2 = 7$ gives $2x + x\\dfrac{dy}{dx} + y + 2y\\dfrac{dy}{dx} = 0$, so $\\dfrac{dy}{dx} = -\\dfrac{2x + y}{x + 2y}$. At $(1, 2)$ the gradient is $-\\dfrac{4}{5}$.",
        "For stationary points, set the numerator of $\\dfrac{dy}{dx}$ to zero (here $y = -2x$) and substitute that back into the curve's equation to find the points.",
        "The tangent is parallel to the $y$-axis where the denominator of $\\dfrac{dy}{dx}$ is zero and the numerator is not. Here that is $x = -2y$. Substituting into the curve gives $4y^2 - 2y^2 + y^2 = 7$, so $3y^2 = 7$, and each value of $y$ gives one point.",
      ],
      watchOut:
        "Every term in $y$ must pick up a $\\dfrac{dy}{dx}$, and $xy$ needs the product rule: writing $\\dfrac{d}{dx}(xy) = \\dfrac{dy}{dx}$ or $y$ alone loses marks.",
    },
    "Using second derivatives": {
      points: [
        "A curve is convex on an interval where $f''(x) \\geq 0$ (it bends upwards, like $y = x^2$) and concave where $f''(x) \\leq 0$ (it bends downwards).",
        "To show a curve is convex everywhere, show $f''(x)$ can't be negative: $f(x) = e^x + x^2$ has $f''(x) = e^x + 2 > 0$ for all $x$.",
        "A point of inflection is where the curve changes from concave to convex or back, so $f''(x)$ changes sign. For $y = x^3 - 6x^2 + 5$, $\\dfrac{d^2y}{dx^2} = 6x - 12$ changes sign at $x = 2$, so $(2, -11)$ is a point of inflection.",
        "If $f'(x) = 0$ as well, it is a stationary point of inflection, like $(0, 0)$ on $y = x^3$.",
      ],
      watchOut:
        "$f''(x) = 0$ alone does not give a point of inflection: $y = x^4$ has $f''(0) = 0$ but $f''(x) = 12x^2$ doesn't change sign, so $(0, 0)$ is a minimum. Always check the sign either side.",
    },
    "Rates of change": {
      points: [
        "Connected rates of change are linked by the chain rule. Write the rate you want as a product of rates you know: $\\dfrac{dr}{dt} = \\dfrac{dr}{dV} \\times \\dfrac{dV}{dt}$.",
        "Example: a sphere's volume $V = \\dfrac{4}{3}\\pi r^3$ grows at $10\\text{ cm}^3\\text{ s}^{-1}$. Then $\\dfrac{dV}{dr} = 4\\pi r^2 = 100\\pi$ when $r = 5$, so $\\dfrac{dr}{dt} = \\dfrac{10}{100\\pi} = \\dfrac{1}{10\\pi} \\approx 0.0318\\text{ cm s}^{-1}$.",
        "You may need to form a differential equation from words: \"$A$ increases at a rate proportional to $\\sqrt{A}$\" means $\\dfrac{dA}{dt} = k\\sqrt{A}$, and \"$V$ decreases at a rate proportional to $V$\" means $\\dfrac{dV}{dt} = -kV$, with $k > 0$.",
      ],
      watchOut:
        "Differentiate first and substitute the particular value afterwards: putting $r = 5$ into $V$ before differentiating leaves a constant whose derivative is $0$. A quantity that is decreasing needs a negative rate.",
    },
  },

  // ── Numerical methods ─────────────────────────────────────────────────────
  "numerical-methods": {
    "Locating roots": {
      points: [
        "A root of $f(x) = 0$ is a value of $x$ where the curve $y = f(x)$ crosses the $x$-axis. If $f$ is continuous on $[a, b]$ and $f(a)$, $f(b)$ have opposite signs, there is at least one root between $a$ and $b$.",
        "Example: $f(x) = x^3 - 2x - 5$ has $f(2) = -1$ and $f(3) = 16$, so there is a root between $2$ and $3$. To show the root is $2.09$ to 2 d.p., check $f(2.085) \\approx -0.106$ and $f(2.095) \\approx 0.005$.",
        "Write a full conclusion for the mark: \"there is a sign change and $f$ is continuous on the interval, so there is a root in it\".",
        "A sign change can mislead: $f(x) = \\dfrac{1}{x - 2}$ changes sign between $1$ and $3$ but has no root (it has an asymptote), and $f(x) = (x - 1)^2$ has a root at $x = 1$ with no sign change.",
      ],
      watchOut:
        "To show a root is correct to 2 d.p., test the bounds $f(2.085)$ and $f(2.095)$, not $f(2.08)$ and $f(2.10)$, and always state that $f$ is continuous.",
    },
    Iteration: {
      points: [
        "Rearrange $f(x) = 0$ into the form $x = g(x)$, then use $x_{n + 1} = g(x_n)$ from a starting value $x_0$. If the values settle down, they converge to a root.",
        "Example: $x^3 - 2x - 5 = 0$ rearranges to $x = \\sqrt[3]{2x + 5}$. With $x_0 = 2$: $x_1 = \\sqrt[3]{9} \\approx 2.0801$, $x_2 \\approx 2.0924$, $x_3 \\approx 2.0942$, approaching the root $2.0946$ (4 d.p.).",
        "It converges if $|g'(x)| < 1$ near the root. In a diagram, $0 < g'(x) < 1$ gives a staircase and $-1 < g'(x) < 0$ gives a cobweb. The rearrangement $x = \\dfrac{x^3 - 5}{2}$ has $g'(x) = \\dfrac{3x^2}{2} > 1$ near the root, so it moves away.",
        "To draw the diagram, sketch $y = x$ and $y = g(x)$ and mark $x_0$ on the $x$-axis. Go vertically to $y = g(x)$, then horizontally to $y = x$: the $x$-coordinate there is $x_1$. Go vertically to $y = g(x)$ again, horizontally to $y = x$ for $x_2$, and so on. Mark $x_1$ and $x_2$ on the $x$-axis.",
        "Exam tip: keep full calculator accuracy (use the ANS key) and round only when you write each value down.",
      ],
      watchOut:
        "Don't type in rounded values for the next step; rounding $x_1$ before using it can change later digits. For \"show that\" rearrangements, show every step of the algebra.",
    },
    "The Newton-Raphson method": {
      points: [
        "Newton-Raphson follows the tangent at $x_n$ down to the $x$-axis: $x_{n + 1} = x_n - \\dfrac{f(x_n)}{f'(x_n)}$.",
        "Example: $f(x) = x^3 - 2x - 5$, $f'(x) = 3x^2 - 2$, $x_0 = 2$: $x_1 = 2 - \\dfrac{-1}{10} = 2.1$, then $x_2 = 2.1 - \\dfrac{0.061}{11.23} \\approx 2.0946$. It usually converges much faster than a simple iteration.",
        "It fails if $f'(x_n) = 0$, because the tangent is horizontal and never meets the $x$-axis. A starting value near a stationary point can send the next value a long way off, possibly to a different root.",
        "Use radians whenever $f(x)$ has trigonometric functions, and differentiate carefully, since a wrong $f'(x)$ spoils every step.",
      ],
      watchOut:
        "The fraction is $\\dfrac{f(x_n)}{f'(x_n)}$, with $f$ on top, and it is subtracted; writing it upside down or adding it gives nonsense.",
    },
    "The trapezium rule": {
      points: [
        "The trapezium rule estimates $\\displaystyle\\int_a^b y\\,dx$ by splitting the area into $n$ strips of width $h = \\dfrac{b - a}{n}$: $\\displaystyle\\int_a^b y\\,dx \\approx \\dfrac{h}{2}\\left[y_0 + 2(y_1 + \\cdots + y_{n - 1}) + y_n\\right]$.",
        "Make a table of the $n + 1$ values of $x$ and $y$ first. For $\\displaystyle\\int_0^1 \\dfrac{1}{1 + x^2}\\,dx$ with 4 strips, $h = 0.25$ and $y = 1, 0.9412, 0.8, 0.64, 0.5$.",
        "Then $0.125\\left[1 + 2(0.9412 + 0.8 + 0.64) + 0.5\\right] \\approx 0.7828$, close to the exact value $\\dfrac{\\pi}{4} \\approx 0.7854$.",
        "More strips (smaller $h$) give a better estimate. Keep at least one more decimal place in the table than the answer needs.",
        "Rectangles give limits that an area must lie between. If the curve is increasing, rectangles as high as the left-hand side of each strip are too small and those as high as the right-hand side are too big: $h(y_0 + \\cdots + y_{n - 1}) < \\text{area} < h(y_1 + \\cdots + y_n)$. For $y = 2^x$ from $0$ to $3$ with $h = 1$, $1 + 2 + 4 < \\text{area} < 2 + 4 + 8$, so the area is between $7$ and $14$. For a decreasing curve the two sums swap over.",
      ],
      watchOut:
        "$n$ strips need $n + 1$ values of $y$: with 4 strips from $0$ to $1$, $h = 0.25$, not $0.2$. Only the first and last $y$ values are not doubled.",
    },
    "Applications to modelling": {
      points: [
        "Numerical methods are used when a model gives an equation that can't be solved algebraically. If the amount of a drug is $10te^{-t/2}$ mg after $t$ hours, finding when it falls to $2$ mg means solving $10te^{-t/2} = 2$.",
        "Locate the root first: $f(t) = 10te^{-t/2} - 2$ has $f(7) \\approx 0.114$ and $f(8) \\approx -0.535$, so it happens between 7 and 8 hours. Then improve it with iteration or Newton-Raphson.",
        "The trapezium rule can use data from a table, such as speeds recorded every 10 seconds, to estimate the area under a speed-time graph, which is the distance travelled.",
        "Answer in context with units, and say whether the answer is sensible: a model may hold only for some values of $t$.",
      ],
      watchOut:
        "An equation from a model can have more than one root: here there is also one near $t = 0.2$, when the drug level is rising. Pick the root that answers the question asked, and reject any that make no sense, like negative times.",
    },
  },

  // ── Further integration ───────────────────────────────────────────────────
  "integration-y13": {
    "Integrating standard functions": {
      points: [
        "Each standard integral reverses a derivative: $\\displaystyle\\int x^n\\,dx = \\dfrac{x^{n + 1}}{n + 1} + c$ ($n \\neq -1$), $\\displaystyle\\int \\dfrac{1}{x}\\,dx = \\ln|x| + c$, $\\displaystyle\\int e^x\\,dx = e^x + c$.",
        "Trigonometric ones: $\\displaystyle\\int \\cos x\\,dx = \\sin x + c$, $\\displaystyle\\int \\sin x\\,dx = -\\cos x + c$, $\\displaystyle\\int \\sec^2 x\\,dx = \\tan x + c$, $\\displaystyle\\int \\sec x\\tan x\\,dx = \\sec x + c$, $\\displaystyle\\int \\operatorname{cosec}^2 x\\,dx = -\\cot x + c$, $\\displaystyle\\int \\operatorname{cosec} x\\cot x\\,dx = -\\operatorname{cosec} x + c$.",
        "Example: $\\displaystyle\\int \\left(3e^x + \\dfrac{2}{x} - \\sin x\\right)dx = 3e^x + 2\\ln|x| + \\cos x + c$.",
        "Split a fraction over a single term first: $\\displaystyle\\int \\dfrac{x^2 + 1}{x}\\,dx = \\int \\left(x + \\dfrac{1}{x}\\right)dx = \\dfrac{x^2}{2} + \\ln|x| + c$.",
      ],
      watchOut:
        "The power rule fails for $x^{-1}$ (it would divide by zero): $\\displaystyle\\int \\dfrac{1}{x}\\,dx = \\ln|x| + c$. And $\\displaystyle\\int \\sin x\\,dx$ is $-\\cos x$, with a minus sign.",
    },
    "Integrating f(ax + b)": {
      points: [
        "If $\\displaystyle\\int f(x)\\,dx = F(x) + c$, then $\\displaystyle\\int f(ax + b)\\,dx = \\dfrac{1}{a}F(ax + b) + c$: integrate as normal, then divide by the coefficient of $x$.",
        "Examples: $\\displaystyle\\int e^{4x - 1}\\,dx = \\dfrac{1}{4}e^{4x - 1} + c$; $\\displaystyle\\int \\dfrac{1}{2x + 3}\\,dx = \\dfrac{1}{2}\\ln|2x + 3| + c$; $\\displaystyle\\int (3x - 2)^5\\,dx = \\dfrac{(3x - 2)^6}{18} + c$.",
        "Check by differentiating: the chain rule multiplies by $a$, which cancels the $\\dfrac{1}{a}$.",
      ],
      watchOut:
        "Divide by $a$, don't multiply: $\\displaystyle\\int \\cos 3x\\,dx = \\dfrac{1}{3}\\sin 3x + c$. This only works when the inside is linear; $\\displaystyle\\int e^{x^2}\\,dx$ can't be done this way.",
    },
    "Using trigonometric identities": {
      points: [
        "Some trigonometric expressions can't be integrated directly, so rewrite them with an identity first.",
        "Squares of $\\sin$ and $\\cos$ use the double angle formula: $\\sin^2 x = \\dfrac{1}{2}(1 - \\cos 2x)$, so $\\displaystyle\\int \\sin^2 x\\,dx = \\dfrac{x}{2} - \\dfrac{\\sin 2x}{4} + c$. Likewise $\\displaystyle\\int_0^{\\pi/2} \\cos^2 x\\,dx = \\left[\\dfrac{x}{2} + \\dfrac{\\sin 2x}{4}\\right]_0^{\\pi/2} = \\dfrac{\\pi}{4}$.",
        "Squares of $\\tan$ and $\\cot$ use $\\tan^2 x = \\sec^2 x - 1$ and $\\cot^2 x = \\operatorname{cosec}^2 x - 1$: $\\displaystyle\\int \\tan^2 x\\,dx = \\tan x - x + c$.",
        "Products like $\\sin x\\cos x = \\dfrac{1}{2}\\sin 2x$ give $\\displaystyle\\int \\sin x\\cos x\\,dx = -\\dfrac{1}{4}\\cos 2x + c$.",
      ],
      watchOut:
        "$\\displaystyle\\int \\sin^2 x\\,dx$ is not $\\dfrac{\\sin^3 x}{3}$: that would need a $\\cos x$ factor. Use the identity, and take care with its sign.",
    },
    "Reverse chain rule": {
      points: [
        "Look for a function multiplied by (a multiple of) its own derivative: $\\displaystyle\\int \\dfrac{f'(x)}{f(x)}\\,dx = \\ln|f(x)| + c$ and $\\displaystyle\\int f'(x)[f(x)]^n\\,dx = \\dfrac{[f(x)]^{n + 1}}{n + 1} + c$.",
        "Examples: $\\displaystyle\\int \\dfrac{2x}{x^2 + 1}\\,dx = \\ln(x^2 + 1) + c$, and $\\displaystyle\\int \\tan x\\,dx = \\int \\dfrac{\\sin x}{\\cos x}\\,dx = -\\ln|\\cos x| + c = \\ln|\\sec x| + c$.",
        "Method: guess the answer, differentiate it, then adjust the constant. For $\\displaystyle\\int x(x^2 + 1)^4\\,dx$, try $(x^2 + 1)^5$, which differentiates to $10x(x^2 + 1)^4$, so the answer is $\\dfrac{(x^2 + 1)^5}{10} + c$.",
        "Also $\\displaystyle\\int \\cos x\\sin^3 x\\,dx = \\dfrac{\\sin^4 x}{4} + c$ and $\\displaystyle\\int xe^{x^2}\\,dx = \\dfrac{1}{2}e^{x^2} + c$.",
      ],
      watchOut:
        "You can only adjust by a constant factor. $\\displaystyle\\int (x^2 + 1)^4\\,dx$ is not $\\dfrac{(x^2 + 1)^5}{10x}$, because there is no $x$ outside the bracket to match the derivative; expand it instead.",
    },
    "Integration by substitution": {
      points: [
        "Substitution changes the variable to make an integral simpler. Given $u = g(x)$: find $\\dfrac{du}{dx}$ and replace $dx$, write everything else in terms of $u$, integrate, then substitute back.",
        "Example: $\\displaystyle\\int x\\sqrt{2x + 1}\\,dx$ with $u = 2x + 1$ has $x = \\dfrac{u - 1}{2}$ and $dx = \\dfrac{1}{2}du$, so it becomes $\\dfrac{1}{4}\\displaystyle\\int (u^{3/2} - u^{1/2})\\,du = \\dfrac{1}{10}(2x + 1)^{5/2} - \\dfrac{1}{6}(2x + 1)^{3/2} + c$.",
        "For a definite integral, change the limits to values of $u$ and don't substitute back: $\\displaystyle\\int_0^1 x(x^2 + 1)^3\\,dx$ with $u = x^2 + 1$ becomes $\\dfrac{1}{2}\\displaystyle\\int_1^2 u^3\\,du = \\dfrac{15}{8}$.",
        "Trigonometric substitutions work too: $x = \\sin\\theta$ turns $\\displaystyle\\int_0^1 \\sqrt{1 - x^2}\\,dx$ into $\\displaystyle\\int_0^{\\pi/2} \\cos^2\\theta\\,d\\theta = \\dfrac{\\pi}{4}$.",
        "If no substitution is given, try $u =$ the expression inside the root, bracket or denominator, and check that everything left can be written in terms of $u$. For $\\displaystyle\\int \\dfrac{x^3}{(x^2 + 1)^2}\\,dx$ use $u = x^2 + 1$: $x^3\\,dx = x^2 \\times x\\,dx = \\dfrac{1}{2}(u - 1)\\,du$, so it becomes $\\dfrac{1}{2}\\displaystyle\\int \\left(\\dfrac{1}{u} - \\dfrac{1}{u^2}\\right)du$.",
      ],
      watchOut:
        "Don't leave $dx$ in a $u$ integral or keep the old limits: every $x$, the $dx$ and both limits must be changed before you integrate.",
    },
    "Integration by parts": {
      points: [
        "Integration by parts reverses the product rule: $\\displaystyle\\int u\\dfrac{dv}{dx}\\,dx = uv - \\int v\\dfrac{du}{dx}\\,dx$. Choose $u$ to be the part that gets simpler when differentiated.",
        "Example: $\\displaystyle\\int xe^{2x}\\,dx$ with $u = x$, $v = \\dfrac{1}{2}e^{2x}$ gives $\\dfrac{1}{2}xe^{2x} - \\displaystyle\\int \\dfrac{1}{2}e^{2x}\\,dx = \\dfrac{1}{2}xe^{2x} - \\dfrac{1}{4}e^{2x} + c$.",
        "When there is a $\\ln x$, let $u = \\ln x$: $\\displaystyle\\int x^2\\ln x\\,dx = \\dfrac{x^3}{3}\\ln x - \\int \\dfrac{x^2}{3}\\,dx = \\dfrac{x^3}{3}\\ln x - \\dfrac{x^3}{9} + c$, and $\\displaystyle\\int \\ln x\\,dx = x\\ln x - x + c$ (using $\\dfrac{dv}{dx} = 1$).",
        "With $x^2$ you may need parts twice: $\\displaystyle\\int x^2e^x\\,dx = x^2e^x - 2\\int xe^x\\,dx = x^2e^x - 2xe^x + 2e^x + c$. For definite integrals, use $\\big[uv\\big]_a^b - \\displaystyle\\int_a^b v\\dfrac{du}{dx}\\,dx$.",
      ],
      watchOut:
        "When using parts twice, keep the second integral in a bracket: $x^2e^x - 2(xe^x - e^x)$, so the last term is $+2e^x$, not $-2e^x$.",
    },
    "Partial fractions": {
      points: [
        "Split a fraction with a factorised denominator into partial fractions, then integrate each part to a log: $\\dfrac{5x + 1}{(x - 1)(x + 1)} = \\dfrac{3}{x - 1} + \\dfrac{2}{x + 1}$, so its integral is $3\\ln|x - 1| + 2\\ln|x + 1| + c$.",
        "A repeated factor integrates with the power rule, not to a log: $\\displaystyle\\int \\dfrac{1}{(x + 1)^2}\\,dx = -\\dfrac{1}{x + 1} + c$.",
        "If the numerator's degree is at least the denominator's, divide first: $\\dfrac{x^2}{x^2 - 1} = 1 + \\dfrac{1}{x^2 - 1} = 1 + \\dfrac{1}{2(x - 1)} - \\dfrac{1}{2(x + 1)}$.",
        "Use log laws to give a definite answer as a single log: $\\displaystyle\\int_2^3 \\left(\\dfrac{3}{x - 1} + \\dfrac{2}{x + 1}\\right)dx = 7\\ln 2 - 2\\ln 3 = \\ln\\dfrac{128}{9}$.",
      ],
      watchOut:
        "Divide by the coefficient of $x$ in a linear denominator: $\\displaystyle\\int \\dfrac{2}{3x + 1}\\,dx = \\dfrac{2}{3}\\ln|3x + 1| + c$, not $2\\ln|3x + 1| + c$.",
    },
    "Finding areas": {
      points: [
        "The area between a curve and the $x$-axis is $\\displaystyle\\int_a^b y\\,dx$, but an integral counts area below the axis as negative. Find where the curve crosses the axis and integrate each part separately.",
        "Example: $y = x^2 - 2x$ has $\\displaystyle\\int_0^2 y\\,dx = -\\dfrac{4}{3}$ and $\\displaystyle\\int_2^3 y\\,dx = \\dfrac{4}{3}$, so the area from $0$ to $3$ is $\\dfrac{8}{3}$, although $\\displaystyle\\int_0^3 y\\,dx = 0$.",
        "Between two curves, integrate top minus bottom between the intersections: $y = 4 - x^2$ and $y = x + 2$ meet at $x = -2$ and $x = 1$, and $\\displaystyle\\int_{-2}^1 (2 - x - x^2)\\,dx = \\dfrac{9}{2}$.",
        "For a parametric curve, area $= \\displaystyle\\int y\\dfrac{dx}{dt}\\,dt$ with limits in $t$: $x = t^2$, $y = 2t$ for $0 \\leq t \\leq 2$ gives $\\displaystyle\\int_0^2 4t^2\\,dt = \\dfrac{32}{3}$.",
      ],
      watchOut:
        "In a parametric area the limits must be values of $t$, not $x$: above, $x$ runs from $0$ to $4$ but $t$ runs from $0$ to $2$.",
    },
    "The trapezium rule": {
      points: [
        "The trapezium rule, $\\displaystyle\\int_a^b y\\,dx \\approx \\dfrac{h}{2}\\left[y_0 + 2(y_1 + \\cdots + y_{n - 1}) + y_n\\right]$, estimates an integral you can't (or aren't asked to) find exactly.",
        "Example: $\\displaystyle\\int_0^2 2^x\\,dx$ with 4 strips ($h = 0.5$) uses $y = 1, \\sqrt{2}, 2, 2\\sqrt{2}, 4$ and gives about $4.371$. The exact value is $\\dfrac{3}{\\ln 2} \\approx 4.328$, so the percentage error is about $1.0\\%$.",
        "For a convex curve ($f''(x) > 0$) the trapezia sit above the curve, so the rule overestimates; for a concave curve it underestimates. Here $\\dfrac{d^2}{dx^2}(2^x) = (\\ln 2)^2\\,2^x > 0$, which explains the overestimate.",
        "To improve the estimate, use more strips; halving $h$ roughly quarters the error for a smooth curve.",
      ],
      watchOut:
        "When asked whether the estimate is too big or too small, give a reason based on the shape of the curve (convex or concave), not just \"because it is an estimate\".",
    },
    "Solving differential equations": {
      points: [
        "A first-order differential equation $\\dfrac{dy}{dx} = f(x)g(y)$ can be solved by separating the variables: $\\displaystyle\\int \\dfrac{1}{g(y)}\\,dy = \\int f(x)\\,dx$.",
        "Example: $\\dfrac{dy}{dx} = xy$ gives $\\displaystyle\\int \\dfrac{1}{y}\\,dy = \\int x\\,dx$, so $\\ln|y| = \\dfrac{x^2}{2} + c$ and $y = Ae^{x^2/2}$. If $y = 2$ when $x = 0$, then $A = 2$ and $y = 2e^{x^2/2}$.",
        "You may need to take out a common factor before you can separate. $\\dfrac{dy}{dx} = xy + 2y$ is $\\dfrac{dy}{dx} = y(x + 2)$, so $\\displaystyle\\int \\dfrac{1}{y}\\,dy = \\int (x + 2)\\,dx$ and $y = Ae^{\\frac{1}{2}x^2 + 2x}$.",
        "Add one constant as soon as you integrate. With logs, write it as $\\ln A$ to combine: $\\ln y = \\dfrac{x^2}{2} + \\ln A$ gives $y = Ae^{x^2/2}$ in one step.",
        "The answer with $c$ (or $A$) is the general solution; using a given condition to find the constant gives the particular solution. Different values of $A$ give a family of solution curves: for $\\dfrac{dy}{dx} = xy$ they all have the shape of $y = Ae^{x^2/2}$, each crossing the $y$-axis at its own $A$, and none of them meet.",
      ],
      watchOut:
        "Exponentiating $\\ln y = \\dfrac{x^2}{2} + c$ gives $y = e^c e^{x^2/2} = Ae^{x^2/2}$, not $y = e^{x^2/2} + c$.",
    },
    "Modelling with differential equations": {
      points: [
        "Turn the words into an equation first: \"rate of change\" means a derivative with respect to time, and \"proportional to\" brings in a constant $k$. A body cooling in a room at $20^\\circ$C follows $\\dfrac{dT}{dt} = -k(T - 20)$.",
        "Solve by separating: $\\ln(T - 20) = -kt + c$, so $T = 20 + Ae^{-kt}$. With $T = 90$ at $t = 0$, $A = 70$; if $T = 55$ at $t = 5$, then $e^{-5k} = \\dfrac{1}{2}$ and $k = \\dfrac{\\ln 2}{5} \\approx 0.139$.",
        "Two pieces of information are usually needed: one for the constant of integration and one for $k$.",
        "If the rate is for a volume but the question is about depth, use the chain rule first: $\\dfrac{dV}{dt} = \\dfrac{dV}{dh} \\times \\dfrac{dh}{dt}$. A tank with a base area of $5$ m² loses water at $2\\sqrt{h}$ m³ per hour. $V = 5h$, so $5\\dfrac{dh}{dt} = -2\\sqrt{h}$ and $\\dfrac{dh}{dt} = -0.4\\sqrt{h}$, which separates. In a cone $V$ is proportional to $h^3$, so $\\dfrac{dV}{dh}$ is proportional to $h^2$.",
        "Interpret the result: as $t \\to \\infty$, $e^{-kt} \\to 0$ so $T \\to 20$, the room temperature. Be ready to say why the model might fail, for example if the room temperature changes.",
      ],
      watchOut:
        "A quantity that is decreasing needs a negative rate: \"decreases at a rate proportional to $P$\" is $\\dfrac{dP}{dt} = -kP$ with $k > 0$, not $\\dfrac{dP}{dt} = kP$.",
    },
    "Integration as the limit of a sum": {
      points: [
        "Split the area under $y = f(x)$ from $a$ to $b$ into thin rectangles of width $\\delta x$ and height $f(x)$. Their total area tends to the integral as they get thinner: $\\displaystyle\\int_a^b f(x)\\,dx = \\lim_{\\delta x \\to 0}\\sum_{x = a}^{b} f(x)\\,\\delta x$.",
        "To evaluate such a limit, rewrite it as an integral with the same limits: $\\displaystyle\\lim_{\\delta x \\to 0}\\sum_{x = 1}^{4} 2x\\,\\delta x = \\int_1^4 2x\\,dx = \\big[x^2\\big]_1^4 = 15$.",
        "Another: $\\displaystyle\\lim_{\\delta x \\to 0}\\sum_{x = 0}^{9} \\sqrt{x}\\,\\delta x = \\int_0^9 \\sqrt{x}\\,dx = \\left[\\dfrac{2}{3}x^{3/2}\\right]_0^9 = 18$.",
      ],
      watchOut:
        "Don't try to add up the sum term by term: replace $\\sum$ by $\\displaystyle\\int$ and $\\delta x$ by $dx$, keep the limits, and integrate.",
    },
  },

  // ── Vectors in three dimensions ───────────────────────────────────────────
  "vectors-3d": {
    "3D coordinates": {
      points: [
        "A point in three dimensions has coordinates $(x, y, z)$, measured along three axes at right angles to each other.",
        "The distance between $(x_1, y_1, z_1)$ and $(x_2, y_2, z_2)$ is $\\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2 + (z_2 - z_1)^2}$: from $A(1, -2, 3)$ to $B(4, 2, 3)$ it is $\\sqrt{9 + 16 + 0} = 5$.",
        "Unknowns can be found from a distance: if $P(2, k, 1)$ and $Q(4, 3, -1)$ are $3$ apart, $4 + (3 - k)^2 + 4 = 9$, so $(3 - k)^2 = 1$ and $k = 2$ or $k = 4$.",
        "The midpoint of $AB$ is $\\left(\\dfrac{x_1 + x_2}{2}, \\dfrac{y_1 + y_2}{2}, \\dfrac{z_1 + z_2}{2}\\right)$.",
      ],
      watchOut:
        "Take care subtracting negative coordinates: from $z = -1$ to $z = 3$ the difference is $4$, so it contributes $16$, not $4$.",
    },
    "Vectors in 3D": {
      points: [
        "A 3D vector is written $a\\mathbf{i} + b\\mathbf{j} + c\\mathbf{k}$, or as the column vector $(a, b, c)$, where $\\mathbf{i}$, $\\mathbf{j}$, $\\mathbf{k}$ are unit vectors along the $x$-, $y$- and $z$-axes. You add, subtract and multiply by scalars one component at a time.",
        "Its magnitude is $\\sqrt{a^2 + b^2 + c^2}$: $\\mathbf{a} = 2\\mathbf{i} - \\mathbf{j} + 2\\mathbf{k}$ has $|\\mathbf{a}| = 3$, so a unit vector in its direction is $\\dfrac{1}{3}(2\\mathbf{i} - \\mathbf{j} + 2\\mathbf{k})$.",
        "The angle with an axis uses that component over the magnitude: the angle between $\\mathbf{a}$ above and the positive $z$-axis has $\\cos\\theta = \\dfrac{2}{3}$, so $\\theta \\approx 48.2^\\circ$.",
        "Vectors are parallel if one is a multiple of the other: $-4\\mathbf{i} + 6\\mathbf{j} - 2\\mathbf{k} = -2(2\\mathbf{i} - 3\\mathbf{j} + \\mathbf{k})$. And $\\overrightarrow{AB} = \\mathbf{b} - \\mathbf{a}$: from $A(1, 0, 2)$ to $B(3, -1, 5)$ it is $2\\mathbf{i} - \\mathbf{j} + 3\\mathbf{k}$.",
      ],
      watchOut:
        "Keep the sign of the component when finding an angle with an axis: the angle between $\\mathbf{i} - 2\\mathbf{j} + 2\\mathbf{k}$ and the $y$-axis has $\\cos\\theta = -\\dfrac{2}{3}$, an obtuse angle of about $131.8^\\circ$.",
    },
    "Solving geometric problems": {
      points: [
        "Three points are collinear if $\\overrightarrow{AB}$ is a multiple of $\\overrightarrow{BC}$, since they then share point $B$. For $A(1, 2, 3)$, $B(3, 3, 1)$, $C(7, 5, -3)$: $\\overrightarrow{AB} = 2\\mathbf{i} + \\mathbf{j} - 2\\mathbf{k}$ and $\\overrightarrow{BC} = 2\\overrightarrow{AB}$.",
        "In a parallelogram $ABCD$, $\\overrightarrow{AD} = \\overrightarrow{BC}$, so $\\mathbf{d} = \\mathbf{a} + \\mathbf{c} - \\mathbf{b}$: with $A(1, 0, 2)$, $B(4, 1, 0)$, $C(5, 3, 1)$, the fourth vertex is $D(2, 2, 3)$.",
        "To find unknowns, compare the coefficients of $\\mathbf{i}$, $\\mathbf{j}$ and $\\mathbf{k}$: if $p(\\mathbf{i} + 2\\mathbf{j}) + q(\\mathbf{j} - \\mathbf{k}) = 3\\mathbf{i} + 4\\mathbf{j} + 2\\mathbf{k}$, then $p = 3$, $2p + q = 4$ so $q = -2$, and the $\\mathbf{k}$ terms check: $-q = 2$.",
        "If $P$ divides $AB$ so that $AP : PB = 2 : 1$, then $\\overrightarrow{OP} = \\mathbf{a} + \\dfrac{2}{3}(\\mathbf{b} - \\mathbf{a}) = \\dfrac{1}{3}\\mathbf{a} + \\dfrac{2}{3}\\mathbf{b}$. To find where $OP$ meets $AM$, with $M$ the midpoint of $OB$, write the point $X$ along each line: $\\lambda\\left(\\dfrac{1}{3}\\mathbf{a} + \\dfrac{2}{3}\\mathbf{b}\\right) = \\mathbf{a} + \\mu\\left(\\dfrac{1}{2}\\mathbf{b} - \\mathbf{a}\\right)$. As $\\mathbf{a}$ and $\\mathbf{b}$ are not parallel, their coefficients must match: $\\dfrac{1}{3}\\lambda = 1 - \\mu$ and $\\dfrac{2}{3}\\lambda = \\dfrac{1}{2}\\mu$, so $\\lambda = \\dfrac{3}{5}$ and $\\mu = \\dfrac{4}{5}$.",
        "To classify a triangle, find its three side lengths: equal sides show it is isosceles, and $a^2 + b^2 = c^2$ shows a right angle.",
      ],
      watchOut:
        "Parallel is not enough for collinear: say that the two vectors share a point as well, for example \"$\\overrightarrow{AB}$ and $\\overrightarrow{BC}$ are parallel and share $B$\".",
    },
    "Application to mechanics": {
      points: [
        "Forces, velocities and accelerations in 3D are vectors, and they add component by component. Forces $2\\mathbf{i} + \\mathbf{j} - 3\\mathbf{k}$ N and $-\\mathbf{i} + 4\\mathbf{j} + \\mathbf{k}$ N have resultant $\\mathbf{i} + 5\\mathbf{j} - 2\\mathbf{k}$ N, of magnitude $\\sqrt{30} \\approx 5.48$ N.",
        "Newton's second law, $\\mathbf{F} = m\\mathbf{a}$, works for vectors: that resultant acting on a $2$ kg particle gives $\\mathbf{a} = 0.5\\mathbf{i} + 2.5\\mathbf{j} - \\mathbf{k}$ m s$^{-2}$.",
        "A particle in equilibrium has a resultant force of zero, so a missing force is minus the sum of the others.",
        "With constant velocity $\\mathbf{v}$, position is $\\mathbf{r} = \\mathbf{r}_0 + \\mathbf{v}t$: $\\mathbf{r} = (\\mathbf{i} + 2\\mathbf{j}) + t(3\\mathbf{i} - \\mathbf{j} + 2\\mathbf{k})$ gives $7\\mathbf{i} + 4\\mathbf{k}$ at $t = 2$, and the speed is $|\\mathbf{v}| = \\sqrt{14}$ m s$^{-1}$. With constant acceleration, use $\\mathbf{v} = \\mathbf{u} + \\mathbf{a}t$ and $\\mathbf{r} = \\mathbf{r}_0 + \\mathbf{u}t + \\dfrac{1}{2}\\mathbf{a}t^2$.",
        "To find the least distance between two moving objects, write $AB^2$ as a quadratic in $t$ and complete the square. If $\\overrightarrow{AB} = (3 - t)\\mathbf{i} + (t + 1)\\mathbf{j} + 2\\mathbf{k}$, then $AB^2 = 2t^2 - 4t + 14 = 2(t - 1)^2 + 12$, so the least distance is $\\sqrt{12} = 2\\sqrt{3}$, when $t = 1$.",
      ],
      watchOut:
        "Speed is the magnitude of the velocity, a number, and velocity is a vector: if asked for speed, give $\\sqrt{3^2 + 1^2 + 2^2}$, not $3\\mathbf{i} - \\mathbf{j} + 2\\mathbf{k}$.",
    },
  },
};

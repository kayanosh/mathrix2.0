/**
 * A-level Maths formulae: which must be learnt and which are given in the
 * exam's formula booklet.
 *
 * The "learn" list is the Department for Education's list of formulae
 * students are expected to know (Mathematics AS and A level subject content),
 * which all four boards use. The rest that the course needs are in the
 * booklet; each board's own booklet is linked as the final word.
 */
export interface Formula {
  name: string;
  /** KaTeX, in $…$ or $$…$$, as InlineMath renders it. */
  tex: string;
  /** Year 13 only (not needed for AS). */
  y13?: boolean;
}

export interface FormulaSection {
  strand: "Pure" | "Mechanics" | "Statistics";
  heading: string;
  learn: Formula[];
  given: Formula[];
}

export const FORMULA_SECTIONS: FormulaSection[] = [
  {
    strand: "Pure",
    heading: "Algebra, indices and logarithms",
    learn: [
      { name: "Laws of indices", tex: "$a^x a^y = a^{x+y}$, $\\quad a^x \\div a^y = a^{x-y}$, $\\quad (a^x)^y = a^{xy}$" },
      { name: "Quadratic formula", tex: "$ax^2 + bx + c = 0 \\quad\\Rightarrow\\quad x = \\dfrac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$" },
      { name: "Logarithms", tex: "$x = a^n \\iff n = \\log_a x$ (for $a > 0$, $x > 0$)" },
      {
        name: "Laws of logarithms",
        tex: "$\\log_a x + \\log_a y = \\log_a (xy)$, $\\quad \\log_a x - \\log_a y = \\log_a \\left(\\dfrac{x}{y}\\right)$, $\\quad k \\log_a x = \\log_a (x^k)$",
      },
    ],
    given: [
      { name: "Change of base", tex: "$\\log_a x = \\dfrac{\\log_b x}{\\log_b a}$" },
      { name: "Exponentials", tex: "$e^{x \\ln a} = a^x$" },
      {
        name: "Binomial expansion, $n$ a positive whole number",
        tex: "$(a+b)^n = a^n + \\binom{n}{1} a^{n-1} b + \\binom{n}{2} a^{n-2} b^2 + \\dots + \\binom{n}{r} a^{n-r} b^r + \\dots + b^n$, where $\\binom{n}{r} = {}^nC_r = \\dfrac{n!}{r!(n-r)!}$",
      },
      {
        name: "Binomial expansion, any rational $n$",
        tex: "$(1+x)^n = 1 + nx + \\dfrac{n(n-1)}{1 \\times 2} x^2 + \\dots + \\dfrac{n(n-1)\\cdots(n-r+1)}{1 \\times 2 \\times \\cdots \\times r} x^r + \\dots$ for $|x| < 1$",
        y13: true,
      },
    ],
  },
  {
    strand: "Pure",
    heading: "Coordinate geometry and sequences",
    learn: [
      { name: "Straight line through $(x_1, y_1)$ with gradient $m$", tex: "$y - y_1 = m(x - x_1)$" },
      { name: "Perpendicular lines", tex: "gradients $m_1$ and $m_2$ with $m_1 m_2 = -1$" },
      { name: "Arithmetic sequence, $n$th term", tex: "$u_n = a + (n-1)d$", y13: true },
      { name: "Geometric sequence, $n$th term", tex: "$u_n = a r^{n-1}$", y13: true },
    ],
    given: [
      { name: "Arithmetic series", tex: "$S_n = \\tfrac12 n(a + l) = \\tfrac12 n\\left[2a + (n-1)d\\right]$", y13: true },
      { name: "Geometric series", tex: "$S_n = \\dfrac{a(1 - r^n)}{1 - r}$, $\\quad S_\\infty = \\dfrac{a}{1 - r}$ for $|r| < 1$", y13: true },
    ],
  },
  {
    strand: "Pure",
    heading: "Trigonometry and measurement",
    learn: [
      { name: "Sine rule", tex: "$\\dfrac{a}{\\sin A} = \\dfrac{b}{\\sin B} = \\dfrac{c}{\\sin C}$" },
      { name: "Cosine rule", tex: "$a^2 = b^2 + c^2 - 2bc \\cos A$" },
      { name: "Area of a triangle", tex: "$\\tfrac12 ab \\sin C$" },
      { name: "Identities", tex: "$\\cos^2 A + \\sin^2 A = 1$, $\\quad \\tan A = \\dfrac{\\sin A}{\\cos A}$" },
      { name: "More identities", tex: "$\\sec^2 A = 1 + \\tan^2 A$, $\\quad \\operatorname{cosec}^2 A = 1 + \\cot^2 A$", y13: true },
      {
        name: "Double angles",
        tex: "$\\sin 2A = 2 \\sin A \\cos A$, $\\quad \\cos 2A = \\cos^2 A - \\sin^2 A$, $\\quad \\tan 2A = \\dfrac{2 \\tan A}{1 - \\tan^2 A}$",
        y13: true,
      },
      { name: "Circle", tex: "$C = 2\\pi r = \\pi d$, $\\quad A = \\pi r^2$" },
      { name: "Arc and sector, $\\theta$ in radians", tex: "$s = r\\theta$, $\\quad A = \\tfrac12 r^2 \\theta$", y13: true },
    ],
    given: [
      { name: "Compound angles", tex: "$\\sin(A \\pm B) = \\sin A \\cos B \\pm \\cos A \\sin B$", y13: true },
      { name: "", tex: "$\\cos(A \\pm B) = \\cos A \\cos B \\mp \\sin A \\sin B$", y13: true },
      { name: "", tex: "$\\tan(A \\pm B) = \\dfrac{\\tan A \\pm \\tan B}{1 \\mp \\tan A \\tan B}$", y13: true },
      { name: "Small angles, $\\theta$ in radians", tex: "$\\sin \\theta \\approx \\theta$, $\\quad \\cos \\theta \\approx 1 - \\dfrac{\\theta^2}{2}$, $\\quad \\tan \\theta \\approx \\theta$", y13: true },
      { name: "Sphere", tex: "surface area $4\\pi r^2$, $\\quad$ volume $\\tfrac43 \\pi r^3$" },
      { name: "Cone", tex: "curved surface area $\\pi r l$, $\\quad$ volume $\\tfrac13 \\pi r^2 h$" },
    ],
  },
  {
    strand: "Pure",
    heading: "Differentiation",
    learn: [
      { name: "Powers", tex: "$\\dfrac{d}{dx}\\left(x^n\\right) = n x^{n-1}$" },
      { name: "Exponentials", tex: "$\\dfrac{d}{dx}\\left(e^{kx}\\right) = k e^{kx}$" },
      { name: "Logarithms", tex: "$\\dfrac{d}{dx}(\\ln x) = \\dfrac{1}{x}$", y13: true },
      { name: "Sine and cosine", tex: "$\\dfrac{d}{dx}(\\sin kx) = k \\cos kx$, $\\quad \\dfrac{d}{dx}(\\cos kx) = -k \\sin kx$", y13: true },
      { name: "Product rule", tex: "$\\dfrac{d}{dx}\\big(f(x)g(x)\\big) = f'(x)g(x) + f(x)g'(x)$", y13: true },
      { name: "Chain rule", tex: "$\\dfrac{d}{dx}\\big(f(g(x))\\big) = f'(g(x))\\,g'(x)$", y13: true },
    ],
    given: [
      { name: "From first principles", tex: "$f'(x) = \\lim\\limits_{h \\to 0} \\dfrac{f(x+h) - f(x)}{h}$" },
      { name: "Quotient rule", tex: "$\\dfrac{d}{dx}\\left(\\dfrac{f(x)}{g(x)}\\right) = \\dfrac{f'(x)g(x) - f(x)g'(x)}{\\big(g(x)\\big)^2}$", y13: true },
      {
        name: "More derivatives",
        tex: "$\\tan kx \\to k \\sec^2 kx$, $\\quad \\sec x \\to \\sec x \\tan x$, $\\quad \\cot x \\to -\\operatorname{cosec}^2 x$, $\\quad \\operatorname{cosec} x \\to -\\operatorname{cosec} x \\cot x$",
        y13: true,
      },
    ],
  },
  {
    strand: "Pure",
    heading: "Integration and numerical methods",
    learn: [
      { name: "Powers", tex: "$\\displaystyle\\int x^n \\, dx = \\dfrac{x^{n+1}}{n+1} + c$, $n \\ne -1$" },
      { name: "Exponentials and $\\tfrac1x$", tex: "$\\displaystyle\\int e^{kx} \\, dx = \\dfrac{1}{k} e^{kx} + c$, $\\quad \\displaystyle\\int \\dfrac{1}{x} \\, dx = \\ln|x| + c$", y13: true },
      {
        name: "Sine and cosine",
        tex: "$\\displaystyle\\int \\cos kx \\, dx = \\dfrac{1}{k} \\sin kx + c$, $\\quad \\displaystyle\\int \\sin kx \\, dx = -\\dfrac{1}{k} \\cos kx + c$",
        y13: true,
      },
      { name: "Reverse chain rule", tex: "$\\displaystyle\\int f'(g(x))\\,g'(x) \\, dx = f(g(x)) + c$", y13: true },
      { name: "Area under a curve ($y \\ge 0$)", tex: "$\\displaystyle\\int_a^b y \\, dx$" },
    ],
    given: [
      { name: "Integration by parts", tex: "$\\displaystyle\\int u \\dfrac{dv}{dx} \\, dx = uv - \\int v \\dfrac{du}{dx} \\, dx$", y13: true },
      { name: "", tex: "$\\displaystyle\\int \\dfrac{f'(x)}{f(x)} \\, dx = \\ln|f(x)| + c$, $\\quad \\displaystyle\\int \\tan x \\, dx = \\ln|\\sec x| + c$, $\\quad \\displaystyle\\int \\cot x \\, dx = \\ln|\\sin x| + c$", y13: true },
      {
        name: "Trapezium rule, $h = \\dfrac{b-a}{n}$",
        tex: "$\\displaystyle\\int_a^b y \\, dx \\approx \\tfrac12 h\\left\\{(y_0 + y_n) + 2(y_1 + y_2 + \\dots + y_{n-1})\\right\\}$",
        y13: true,
      },
      { name: "Newton–Raphson", tex: "$x_{n+1} = x_n - \\dfrac{f(x_n)}{f'(x_n)}$", y13: true },
    ],
  },
  {
    strand: "Pure",
    heading: "Vectors",
    learn: [{ name: "Magnitude", tex: "$|x\\mathbf{i} + y\\mathbf{j} + z\\mathbf{k}| = \\sqrt{x^2 + y^2 + z^2}$" }],
    given: [],
  },
  {
    strand: "Mechanics",
    heading: "Forces and motion",
    learn: [
      { name: "Weight", tex: "$W = mg$" },
      { name: "Newton's second law", tex: "$F = ma$" },
      { name: "Friction", tex: "$F \\le \\mu R$", y13: true },
      { name: "Moment of a force", tex: "force $\\times$ perpendicular distance", y13: true },
      {
        name: "Variable acceleration",
        tex: "$v = \\dfrac{dr}{dt}$, $\\quad a = \\dfrac{dv}{dt} = \\dfrac{d^2 r}{dt^2}$, $\\quad r = \\displaystyle\\int v \\, dt$, $\\quad v = \\displaystyle\\int a \\, dt$",
      },
    ],
    given: [
      {
        name: "Constant acceleration",
        tex: "$v = u + at$, $\\quad s = ut + \\tfrac12 at^2$, $\\quad s = vt - \\tfrac12 at^2$, $\\quad s = \\tfrac12(u + v)t$, $\\quad v^2 = u^2 + 2as$",
      },
      { name: "In vectors", tex: "$\\mathbf{v} = \\mathbf{u} + \\mathbf{a}t$, $\\quad \\mathbf{s} = \\mathbf{u}t + \\tfrac12 \\mathbf{a}t^2$", y13: true },
    ],
  },
  {
    strand: "Statistics",
    heading: "Data, probability and distributions",
    learn: [
      { name: "Mean", tex: "$\\bar{x} = \\dfrac{\\sum x}{n}$ or $\\dfrac{\\sum fx}{\\sum f}$" },
      { name: "Standard deviation", tex: "$\\sqrt{\\dfrac{\\sum (x - \\bar{x})^2}{n}} = \\sqrt{\\dfrac{\\sum x^2}{n} - \\bar{x}^2}$" },
      { name: "Complement", tex: "$P(A') = 1 - P(A)$" },
      { name: "Standard normal", tex: "$Z = \\dfrac{X - \\mu}{\\sigma}$ where $X \\sim N(\\mu, \\sigma^2)$", y13: true },
    ],
    given: [
      { name: "Either or both", tex: "$P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$" },
      { name: "Conditional probability", tex: "$P(A \\cap B) = P(A)\\,P(B \\mid A)$", y13: true },
      { name: "Binomial $B(n, p)$", tex: "$P(X = x) = \\binom{n}{x} p^x (1-p)^{n-x}$, $\\quad$ mean $np$, $\\quad$ variance $np(1-p)$" },
      { name: "Sample mean", tex: "$\\bar{X} \\sim N\\left(\\mu, \\dfrac{\\sigma^2}{n}\\right)$ for a random sample of $n$ from $N(\\mu, \\sigma^2)$", y13: true },
      { name: "Tables", tex: "binomial cumulative probabilities, normal percentage points, critical values of the correlation coefficient" },
    ],
  },
];

/** Each board's own formula booklet, or the page it is on. */
export const FORMULA_BOOKLETS: Array<{ board: string; url: string; label: string }> = [
  { board: "AQA", url: "https://cdn.sanity.io/files/p28bar15/green/a5e21641e173612f3fb199ebb38e1d799beae17b.pdf", label: "AQA formulae and statistical tables (PDF)" },
  {
    board: "Edexcel",
    url: "https://qualifications.pearson.com/en/qualifications/edexcel-a-levels/mathematics-2017.coursematerials.html",
    label: "Edexcel's Mathematical Formulae and Statistical Tables, on pearson.com",
  },
  { board: "OCR A", url: "https://www.ocr.org.uk/qualifications/as-and-a-level/mathematics-a-h230-h240-from-2017/", label: "OCR A's formulae booklet, on ocr.org.uk" },
  { board: "OCR B (MEI)", url: "https://www.ocr.org.uk/qualifications/as-and-a-level/mathematics-b-mei-h630-h640-from-2017/", label: "OCR B (MEI)'s formulae and tables, on ocr.org.uk" },
];

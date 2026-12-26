import type { SectionNotes } from "../types";

export const SECTIONS: SectionNotes = {
  // ── Proof by contradiction ────────────────────────────────────────────────
  "proof-y13": {
    "Proof by contradiction": {
      points: [
        "To prove a statement by contradiction, assume that the statement is false, reason correctly from that assumption until you reach something impossible, and conclude that the assumption was wrong, so the statement is true.",
        "Start by writing the negation exactly. \"There are no integers $a$ and $b$ with $21a + 14b = 1$\" becomes \"assume there are integers $a$ and $b$ with $21a + 14b = 1$\". Then $7(3a + 2b) = 1$, so $3a + 2b = \\dfrac{1}{7}$, but $3a + 2b$ is an integer: a contradiction.",
        "Factorising often gives the contradiction. To show there are no positive integers $x, y$ with $x^2 - y^2 = 1$, assume there are: then $(x - y)(x + y) = 1$, so both factors equal $1$, giving $x = 1$ and $y = 0$, which is not positive.",
        "Exam tip: a full proof has three parts: the assumption stated clearly, the steps to a contradiction, and a final sentence saying the contradiction shows the original statement is true.",
      ],
      watchOut:
        "Checking a few examples is not a proof. You must assume the negation in general (any integers $a$ and $b$, not $a = 1$, $b = 2$) and show that it can never hold.",
    },
    "Irrationality proofs": {
      points: [
        "A number is rational if it can be written as $\\dfrac{a}{b}$ with $a$ and $b$ integers and $b \\neq 0$; irrational means it cannot. To prove a number is irrational, assume it equals $\\dfrac{a}{b}$ in its simplest form (no common factors) and find a contradiction.",
        "Know the $\\sqrt{2}$ proof in full. Assume $\\sqrt{2} = \\dfrac{a}{b}$ in its simplest form. Then $a^2 = 2b^2$, so $a^2$ is even and so $a$ is even. Write $a = 2k$: then $4k^2 = 2b^2$, so $b^2 = 2k^2$ and $b$ is even too. So $a$ and $b$ share the factor $2$, which contradicts the simplest form. So $\\sqrt{2}$ is irrational.",
        "That proof uses \"if $a^2$ is even then $a$ is even\". For $\\sqrt{3}$ you need \"if $3$ divides $a^2$ then $3$ divides $a$\": if not, $a = 3k \\pm 1$ and $a^2 = 9k^2 \\pm 6k + 1 = 3(3k^2 \\pm 2k) + 1$, which is not a multiple of $3$.",
        "Other irrationals use the same idea. To show $\\log_2 3$ is irrational, assume $\\log_2 3 = \\dfrac{a}{b}$ with $a, b$ positive integers; then $2^{\\frac{a}{b}} = 3$, so $2^a = 3^b$, but $2^a$ is even and $3^b$ is odd.",
        "A rational number plus an irrational number is irrational: if $q$ is rational, $x$ irrational and $q + x = r$ were rational, then $x = r - q$ would be rational, a contradiction.",
      ],
      watchOut:
        "Don't copy the $\\sqrt{2}$ proof word for word for $\\sqrt{3}$: \"even\" must become \"a multiple of $3$\", and you must justify that $3$ dividing $a^2$ means $3$ divides $a$.",
    },
    "Infinitely many primes": {
      points: [
        "Assume there are only finitely many primes and list all of them: $p_1, p_2, \\ldots, p_n$. Then form the number $N = p_1 p_2 \\cdots p_n + 1$.",
        "Dividing $N$ by any prime on the list leaves remainder $1$, so no prime on the list is a factor of $N$. But $N > 1$, so $N$ has at least one prime factor (possibly $N$ itself), and that prime is not on the list.",
        "This contradicts the assumption that the list contained every prime, so there are infinitely many primes. For example $2 \\times 3 \\times 5 \\times 7 + 1 = 211$ happens to be prime, while $2 \\times 3 \\times 5 \\times 7 \\times 11 \\times 13 + 1 = 30031 = 59 \\times 509$ is not, but $59$ and $509$ are new primes either way.",
      ],
      watchOut:
        "Don't conclude that $N$ itself is prime; it need not be. The correct conclusion is that $N$ has a prime factor that is not on the list.",
    },
  },

  // ── Algebraic fractions and partial fractions ─────────────────────────────
  "partial-fractions": {
    "Simplifying algebraic fractions": {
      points: [
        "Factorise the numerator and the denominator fully, then cancel factors common to both: $\\dfrac{x^2 - 9}{x^2 + x - 6} = \\dfrac{(x - 3)(x + 3)}{(x + 3)(x - 2)} = \\dfrac{x - 3}{x - 2}$.",
        "To multiply, multiply numerators and denominators, cancelling first; to divide, multiply by the reciprocal of the second fraction: $\\dfrac{x + 1}{x - 2} \\div \\dfrac{x^2 - 1}{x^2 - 4} = \\dfrac{x + 1}{x - 2} \\times \\dfrac{(x - 2)(x + 2)}{(x - 1)(x + 1)} = \\dfrac{x + 2}{x - 1}$.",
        "If a fraction has fractions inside it, multiply its top and bottom by the lowest common denominator: multiplying $\\dfrac{1 + \\frac{1}{x}}{1 - \\frac{1}{x^2}}$ through by $x^2$ gives $\\dfrac{x^2 + x}{x^2 - 1} = \\dfrac{x(x + 1)}{(x - 1)(x + 1)} = \\dfrac{x}{x - 1}$.",
        "Look out for a factor of $-1$: $\\dfrac{2 - x}{x^2 - 4} = \\dfrac{-(x - 2)}{(x - 2)(x + 2)} = -\\dfrac{1}{x + 2}$.",
      ],
      watchOut:
        "Cancel only whole factors. $\\dfrac{x^2 + 4}{x + 2}$ does not simplify to $x + 2$, because $x^2 + 4$ does not factorise; only $x^2 - 4 = (x - 2)(x + 2)$ does.",
    },
    "Adding and subtracting algebraic fractions": {
      points: [
        "Write every fraction over the lowest common denominator: factorise each denominator, then take every different factor, each to its highest power.",
        "Multiply each numerator by whatever its denominator is missing, then combine: $\\dfrac{3}{x + 1} - \\dfrac{2}{x - 1} = \\dfrac{3(x - 1) - 2(x + 1)}{(x + 1)(x - 1)} = \\dfrac{x - 5}{(x + 1)(x - 1)}$.",
        "When denominators share a factor, don't just multiply them together: since $x^2 - 4 = (x - 2)(x + 2)$, $\\dfrac{1}{x^2 - 4} + \\dfrac{1}{x + 2} = \\dfrac{1 + (x - 2)}{(x - 2)(x + 2)} = \\dfrac{x - 1}{(x - 2)(x + 2)}$.",
        "Exam tip: \"simplify fully\" means factorising the final numerator too and cancelling any factor it shares with the denominator.",
      ],
      watchOut:
        "When subtracting, bracket the whole second numerator: $-2(x + 1) = -2x - 2$, not $-2x + 2$. A dropped minus sign here is the most common error.",
    },
    "Partial fractions": {
      points: [
        "Partial fractions reverse adding fractions: a proper fraction whose denominator is a product of different linear factors is split into one fraction for each factor, such as $\\dfrac{A}{x - 1} + \\dfrac{B}{x + 3}$. Factorise the denominator first.",
        "Method: write $\\dfrac{x + 7}{(x - 1)(x + 3)} \\equiv \\dfrac{A}{x - 1} + \\dfrac{B}{x + 3}$ and multiply through: $x + 7 \\equiv A(x + 3) + B(x - 1)$. Put $x = 1$: $8 = 4A$, so $A = 2$. Put $x = -3$: $4 = -4B$, so $B = -1$.",
        "With three linear factors, use three constants and substitute the value that makes each factor zero. You can also compare coefficients of $x^2$, $x$ and the constant term, which is useful when substitution gets awkward.",
        "Check your answer by substituting a value such as $x = 0$ into both sides: $\\dfrac{7}{-3}$ and $\\dfrac{2}{-1} - \\dfrac{1}{3} = -\\dfrac{7}{3}$ agree.",
      ],
      watchOut:
        "For a factor like $(2x - 1)$, substitute $x = \\dfrac{1}{2}$, the value that makes it zero, not $x = 1$.",
    },
    "Repeated factors": {
      points: [
        "A repeated factor $(ax + b)^2$ needs two fractions, $\\dfrac{A}{ax + b} + \\dfrac{B}{(ax + b)^2}$, together with one fraction for each other factor.",
        "Example: $\\dfrac{4x^2 - 3x + 5}{(x - 1)^2(x + 2)} \\equiv \\dfrac{A}{x - 1} + \\dfrac{B}{(x - 1)^2} + \\dfrac{C}{x + 2}$, so $4x^2 - 3x + 5 \\equiv A(x - 1)(x + 2) + B(x + 2) + C(x - 1)^2$.",
        "Substitute to find two constants: $x = 1$ gives $6 = 3B$, so $B = 2$; $x = -2$ gives $27 = 9C$, so $C = 3$. Then compare coefficients of $x^2$: $4 = A + C$, so $A = 1$.",
      ],
      watchOut:
        "When you multiply through by $(x - 1)^2(x + 2)$, the $\\dfrac{A}{x - 1}$ term becomes $A(x - 1)(x + 2)$: one factor of $(x - 1)$ is left over, so it is not just $A(x + 2)$.",
    },
    "Algebraic division": {
      points: [
        "A fraction is improper when the degree of the numerator is at least the degree of the denominator. Divide first to write it as a polynomial plus a proper fraction: $\\dfrac{x^2 + 3x + 5}{x + 1} = x + 2 + \\dfrac{3}{x + 1}$, since $x^2 + 3x + 5 = (x + 1)(x + 2) + 3$.",
        "Instead of long division you can write numerator $\\equiv$ quotient $\\times$ divisor $+$ remainder and compare coefficients, where the remainder has lower degree than the divisor: $x^3 + 2x^2 + 3 \\equiv (Ax + B)(x^2 + 1) + Cx + D$ gives $A = 1$, $B = 2$, $C = -1$, $D = 1$.",
        "So $\\dfrac{x^3 + 2x^2 + 3}{x^2 + 1} = x + 2 + \\dfrac{1 - x}{x^2 + 1}$. With partial fractions, divide first, then split the proper part: $\\dfrac{x^2}{x^2 - 1} = 1 + \\dfrac{1}{x^2 - 1} = 1 + \\dfrac{1}{2(x - 1)} - \\dfrac{1}{2(x + 1)}$.",
      ],
      watchOut:
        "In long division, write in any missing powers with zero coefficients, such as $x^3 + 0x^2 - 2x + 1$, so the columns line up and no term is lost.",
    },
  },

  // ── Functions and graphs ──────────────────────────────────────────────────
  functions: {
    "The modulus function": {
      points: [
        "$|x|$ is the non-negative size of $x$. The graph of $y = |ax + b|$ is a V shape with its vertex on the $x$-axis at $x = -\\dfrac{b}{a}$. More generally, $y = a|x - b| + c$ has its vertex at $(b, c)$: $y = 5 - 2|x + 1|$ is an upside-down V with its highest point at $(-1, 5)$.",
        "To solve $|f(x)| = g(x)$, solve $f(x) = g(x)$ and $-f(x) = g(x)$. For $|2x - 1| = x + 4$: $2x - 1 = x + 4$ gives $x = 5$, and $-(2x - 1) = x + 4$ gives $x = -1$; both check.",
        "Always check in the original equation, because $g(x)$ must not be negative. For $|x - 3| = 2x$: $x - 3 = 2x$ gives $x = -3$, but then $|{-6}| = 6 \\neq -6$, so reject it; $-(x - 3) = 2x$ gives $x = 1$, which works.",
        "Inequalities: $|x - 2| < 3$ means $-3 < x - 2 < 3$, so $-1 < x < 5$. For harder ones such as $|f(x)| > g(x)$, sketch both graphs, find where they cross, and read off where one is above the other. With a modulus on both sides, neither side is negative, so you can square: $|x - 3| < |2x|$ gives $x^2 - 6x + 9 < 4x^2$, so $(x + 3)(x - 1) > 0$ and $x < -3$ or $x > 1$.",
        "To count where a line meets a V, compare it with the line through the vertex and with lines parallel to each arm. $y = 2|x - 3| + 1$ has its vertex at $(3, 1)$ and arms of gradient $\\pm 2$. The line $y = kx$ passes through the vertex when $k = \\dfrac{1}{3}$ and is parallel to the right-hand arm when $k = 2$, so it meets the graph twice when $\\dfrac{1}{3} < k < 2$.",
      ],
      watchOut:
        "A solution of one case is not automatically a solution of the modulus equation: substitute each answer back into $|f(x)| = g(x)$ and reject any that make the right-hand side negative.",
    },
    "Functions and mappings": {
      points: [
        "A mapping is a function if every input in the domain gives exactly one output. A function is one-to-one if each output comes from only one input, and many-to-one otherwise; a one-to-many mapping, such as $x \\mapsto \\pm\\sqrt{x}$, is not a function.",
        "The domain is the set of inputs and the range is the set of outputs. For $f(x) = x^2 - 4x + 1$, $x \\in \\mathbb{R}$, complete the square: $f(x) = (x - 2)^2 - 3$, so the range is $f(x) \\geq -3$.",
        "Exclude any inputs that don't work: $g(x) = \\dfrac{1}{x - 3}$ needs $x \\neq 3$, and its range is $g(x) \\neq 0$. To find a range on a restricted domain, sketch the graph over that domain only.",
      ],
      watchOut:
        "Describe the range in terms of $f(x)$ (or $y$), not $x$: write $f(x) \\geq -3$, not $x \\geq -3$.",
    },
    "Composite functions": {
      points: [
        "$fg(x) = f(g(x))$: apply $g$ first, then $f$. With $f(x) = 2x + 1$ and $g(x) = x^2$, $fg(x) = 2x^2 + 1$ and $gf(x) = (2x + 1)^2$, so in general $fg \\neq gf$.",
        "To evaluate, work from the inside out: $fg(3) = f(9) = 19$. To solve $fg(x) = 19$, form the composite and solve: $2x^2 + 1 = 19$ gives $x = \\pm 3$.",
        "$fg$ only exists where $g(x)$ lies in the domain of $f$. To find the range of $fg$, put the range of $g$ into $f$.",
        "$f^2(x)$ means $ff(x)$: here $f^2(x) = 2(2x + 1) + 1 = 4x + 3$.",
      ],
      watchOut:
        "$f^2(x)$ is $f(f(x))$, not $\\left(f(x)\\right)^2$: for $f(x) = 2x + 1$ it is $4x + 3$, not $(2x + 1)^2$.",
    },
    "Inverse functions": {
      points: [
        "$f^{-1}$ undoes $f$: $f^{-1}f(x) = x$. It exists only if $f$ is one-to-one, so a many-to-one function needs its domain restricted first.",
        "Method: write $y = f(x)$, rearrange for $x$, then replace $y$ with $x$. For $f(x) = \\dfrac{2x + 3}{x - 1}$, $x > 1$: $y(x - 1) = 2x + 3$, so $x(y - 2) = y + 3$ and $f^{-1}(x) = \\dfrac{x + 3}{x - 2}$.",
        "The domain of $f^{-1}$ is the range of $f$. Here $f(x) = 2 + \\dfrac{5}{x - 1} > 2$ for $x > 1$, so $f^{-1}$ has domain $x > 2$. The graph of $y = f^{-1}(x)$ is the reflection of $y = f(x)$ in $y = x$.",
        "When $f$ is increasing, every point where the graphs of $f$ and $f^{-1}$ meet lies on the line $y = x$, so you can find them by solving $f(x) = x$. (A decreasing function's graphs can also meet away from $y = x$.)",
      ],
      watchOut:
        "When rearranging gives $\\pm$, choose the sign using the range of $f^{-1}$, which is the domain of $f$: for $f(x) = (x - 2)^2 - 3$, $x \\geq 2$, the inverse is $f^{-1}(x) = 2 + \\sqrt{x + 3}$, $x \\geq -3$, with the plus sign.",
    },
    "y = |f(x)| and y = f(|x|)": {
      points: [
        "$y = |f(x)|$: keep the parts of $y = f(x)$ on or above the $x$-axis and reflect the parts below it in the $x$-axis, so the graph never goes below the $x$-axis.",
        "$y = f(|x|)$: keep the part of $y = f(x)$ for $x \\geq 0$, delete the rest, and reflect the kept part in the $y$-axis, so the graph is symmetrical about the $y$-axis.",
        "Example with $f(x) = x^2 - 4x + 3$: $y = f(|x|)$ crosses the $x$-axis at $\\pm 1$ and $\\pm 3$ and has minimum points $(\\pm 2, -1)$, while $y = |f(x)|$ has a maximum $(2, 1)$ between $x = 1$ and $x = 3$.",
        "Use the sketch to count solutions: $|x^2 - 4x + 3| = k$ has four solutions for $0 < k < 1$, three for $k = 1$ and two for $k > 1$.",
      ],
      watchOut:
        "Don't mix the two up: $y = f(|x|)$ can go below the $x$-axis (it is about reflecting the right-hand half in the $y$-axis), while $y = |f(x)|$ never can.",
    },
    "Combining transformations": {
      points: [
        "Changes outside the function act on $y$: $f(x) + a$ moves up $a$, $af(x)$ stretches parallel to the $y$-axis by scale factor $a$, $-f(x)$ reflects in the $x$-axis. Changes inside act on $x$, the opposite way: $f(x + a)$ moves left $a$, $f(ax)$ stretches parallel to the $x$-axis by scale factor $\\dfrac{1}{a}$, $f(-x)$ reflects in the $y$-axis.",
        "Track key points. If $y = f(x)$ has a maximum at $(2, 5)$, then $y = 3f(x - 1) - 2$ has it at $(3, 13)$: add $1$ to $x$, then multiply $y$ by $3$ and subtract $2$.",
        "For an inside change like $f(2x + 6)$, solve \"inside $=$ old $x$\": $2x + 6 = 2$ gives $x = -2$, so $(2, 5)$ moves to $(-2, 5)$. As transformations, that is a stretch by scale factor $\\dfrac{1}{2}$ parallel to the $x$-axis followed by a translation $3$ units left.",
        "Exam tip: describe each transformation fully, with its type, direction and size, for example \"a stretch parallel to the $y$-axis, scale factor $3$\", and give them in an order that works.",
      ],
      watchOut:
        "In $y = f(2x + 6)$, if you stretch first, the translation is $3$ units left, not $6$, because $2x + 6 = 2(x + 3)$.",
    },
  },

  // ── Sequences and series ──────────────────────────────────────────────────
  "sequences-series": {
    "Arithmetic sequences and series": {
      points: [
        "An arithmetic sequence adds the same common difference $d$ each time, so $u_n = a + (n - 1)d$. For $5, 8, 11, \\ldots$, $u_{20} = 5 + 19 \\times 3 = 62$.",
        "The sum of the first $n$ terms is $S_n = \\dfrac{n}{2}\\left(2a + (n - 1)d\\right)$, or $\\dfrac{n}{2}(a + l)$ when you know the last term $l$: here $S_{20} = 10(5 + 62) = 670$.",
        "Two facts give simultaneous equations: $u_3 = 11$ and $u_8 = 26$ mean $a + 2d = 11$ and $a + 7d = 26$, so $5d = 15$, $d = 3$ and $a = 5$.",
        "You may be asked to prove the sum formula: write $S_n$ forwards and backwards, add the two lines so each pair of terms totals $2a + (n - 1)d$, giving $2S_n = n\\left(2a + (n - 1)d\\right)$.",
      ],
      watchOut:
        "Don't mix up $u_n$ and $S_n$: \"the 10th term\" is $a + 9d$, \"the sum of the first 10 terms\" is $S_{10}$. When you solve for $n$, it must be a positive integer, so reject any other root.",
    },
    "Geometric sequences and series": {
      points: [
        "A geometric sequence multiplies by the same common ratio $r = \\dfrac{u_{n + 1}}{u_n}$ each time, so $u_n = ar^{n - 1}$. For $3, 6, 12, \\ldots$, $u_{10} = 3 \\times 2^9 = 1536$.",
        "The sum of the first $n$ terms is $S_n = \\dfrac{a(1 - r^n)}{1 - r}$, or equivalently $\\dfrac{a(r^n - 1)}{r - 1}$, which is tidier when $r > 1$: here $S_{10} = \\dfrac{3(2^{10} - 1)}{2 - 1} = 3069$.",
        "Know the proof of this formula. Write $S_n = a + ar + ar^2 + \\cdots + ar^{n - 1}$ and multiply by $r$: $rS_n = ar + ar^2 + \\cdots + ar^{n - 1} + ar^n$. Subtract, and every term cancels except two: $S_n(1 - r) = a - ar^n$. So $S_n = \\dfrac{a(1 - r^n)}{1 - r}$, as long as $r \\neq 1$.",
        "To find $r$ from two terms, divide them: $u_2 = 12$ and $u_5 = 96$ give $r^3 = 8$, so $r = 2$ and $a = 6$.",
        "For the first term over $1000$, solve $3 \\times 2^{n - 1} > 1000$ with logs: $n - 1 > \\dfrac{\\ln 333.3}{\\ln 2} = 8.38$, so $n = 10$. Check: $u_9 = 768$ and $u_{10} = 1536$.",
      ],
      watchOut:
        "Only $r$ is raised to the power: $ar^{n - 1}$ is not $(ar)^{n - 1}$, so the 10th term above is $3 \\times 2^9$, not $6^9$.",
    },
    "Sum to infinity": {
      points: [
        "When $|r| < 1$, $r^n$ gets closer and closer to $0$ as $n$ grows, so $S_n$ approaches $S_\\infty = \\dfrac{a}{1 - r}$. The series is then convergent; if $|r| \\geq 1$ it has no sum to infinity.",
        "Example: $24 + 12 + 6 + \\cdots$ has $S_\\infty = \\dfrac{24}{1 - \\frac{1}{2}} = 48$. If the sum to infinity is $4$ times the first term, then $\\dfrac{a}{1 - r} = 4a$, so $1 - r = \\dfrac{1}{4}$ and $r = \\dfrac{3}{4}$.",
        "When $r$ contains $x$, the condition $|r| < 1$ gives the values of $x$ for which the series converges: $1 + 2x + 4x^2 + \\cdots$ has $r = 2x$, so it converges for $|x| < \\dfrac{1}{2}$, with sum $\\dfrac{1}{1 - 2x}$.",
      ],
      watchOut:
        "Take care with a negative ratio: for $9 - 3 + 1 - \\cdots$, $r = -\\dfrac{1}{3}$, so $1 - r = \\dfrac{4}{3}$ and $S_\\infty = \\dfrac{27}{4}$, not $\\dfrac{9}{\\frac{2}{3}}$.",
    },
    "Sigma notation": {
      points: [
        "$\\displaystyle\\sum_{r = 1}^{n} f(r)$ means substitute $r = 1, 2, \\ldots, n$ and add: $\\displaystyle\\sum_{r = 1}^{5} (2r + 1) = 3 + 5 + 7 + 9 + 11 = 35$.",
        "Write out the first few terms to see the type of series. $\\displaystyle\\sum_{r = 1}^{10} (3r - 1)$ is arithmetic with first term $2$ and last term $29$, so it is $5(2 + 29) = 155$; $\\displaystyle\\sum_{r = 1}^{8} 2^r$ is geometric with $a = 2$, $r = 2$, so it is $2(2^8 - 1) = 510$.",
        "$\\displaystyle\\sum_{r = k}^{n}$ has $n - k + 1$ terms. You can also subtract: $\\displaystyle\\sum_{r = 11}^{20} r = \\sum_{r = 1}^{20} r - \\sum_{r = 1}^{10} r = 210 - 55 = 155$.",
      ],
      watchOut:
        "Check where $r$ starts: $\\displaystyle\\sum_{r = 0}^{5} 2^r$ has six terms and first term $2^0 = 1$, so it is $63$.",
    },
    "Recurrence relations": {
      points: [
        "A recurrence relation such as $u_{n + 1} = 2u_n - 1$ with $u_1 = 3$ gives each term from the one before: $u_2 = 5$, $u_3 = 9$, $u_4 = 17$.",
        "With an unknown constant, build the terms in terms of it: $u_{n + 1} = ku_n + 2$, $u_1 = 1$ gives $u_2 = k + 2$ and $u_3 = k^2 + 2k + 2$. If $u_3 = 10$, then $k^2 + 2k - 8 = 0$, so $k = 2$ or $k = -4$.",
        "A periodic sequence repeats: $u_{n + 1} = \\dfrac{1}{1 - u_n}$ with $u_1 = 2$ gives $2, -1, \\dfrac{1}{2}, 2, \\ldots$, order $3$. Sum a periodic sequence in blocks: $\\displaystyle\\sum_{r = 1}^{30} u_r = 10\\left(2 - 1 + \\dfrac{1}{2}\\right) = 15$.",
        "If a sequence converges to a limit $L$, then $L$ satisfies $L = f(L)$: for $u_{n + 1} = 0.5u_n + 3$, $L = 0.5L + 3$, so $L = 6$.",
      ],
      watchOut:
        "Check which term you start from: if you are given $u_1$, then $u_5$ needs four steps, but if you are given $u_0$, it needs five.",
    },
    "Modelling with series": {
      points: [
        "A fixed amount of change each time gives an arithmetic model; a fixed percentage change gives a geometric one, with $r = 1.05$ for a $5$ per cent rise and $r = 0.85$ for a $15$ per cent fall.",
        "Arithmetic example: a salary of £20 000 rising by £800 a year. Year $n$ pays $20\\,000 + 800(n - 1)$, and the total over $10$ years is $S_{10} = 5(40\\,000 + 7200) = $ £236 000.",
        "Geometric example: a population of $5000$ growing by $3$ per cent a year is $5000 \\times 1.03^n$ after $n$ years. It passes $8000$ when $1.03^n > 1.6$, so $n > \\dfrac{\\ln 1.6}{\\ln 1.03} = 15.9$: after $16$ years.",
        "Repeated payments make a series. £500 is paid in at the start of each year and earns $3$ per cent a year. At the end of year $n$ the first payment has grown for $n$ years and the last for one year, so the total is $500(1.03 + 1.03^2 + \\cdots + 1.03^n) = \\dfrac{500 \\times 1.03(1.03^n - 1)}{0.03}$. It first passes £6000 when $1.03^n > 1.3495$, at the end of year $11$. Doses of a medicine work in the same way, with $r < 1$.",
        "Exam tip: you may be asked to criticise a model, for example that a population cannot grow by the same percentage for ever.",
      ],
      watchOut:
        "Be clear whether you need the amount in year $n$ or after $n$ years: if the first year's amount is $a$, year $n$ has $ar^{n - 1}$, but a starting amount $a$ grown for $n$ full years is $ar^n$.",
    },
  },

  // ── The general binomial expansion ────────────────────────────────────────
  "binomial-y13": {
    "Expanding (1 + x)^n": {
      points: [
        "For any rational $n$, $(1 + x)^n = 1 + nx + \\dfrac{n(n - 1)}{2!}x^2 + \\dfrac{n(n - 1)(n - 2)}{3!}x^3 + \\cdots$. If $n$ is a positive integer it stops; otherwise it goes on for ever and is valid only for $|x| < 1$.",
        "Example: $(1 + x)^{\\frac{1}{2}} = 1 + \\dfrac{1}{2}x + \\dfrac{\\frac{1}{2} \\times \\left(-\\frac{1}{2}\\right)}{2}x^2 + \\dfrac{\\frac{1}{2} \\times \\left(-\\frac{1}{2}\\right) \\times \\left(-\\frac{3}{2}\\right)}{6}x^3 + \\cdots = 1 + \\dfrac{1}{2}x - \\dfrac{1}{8}x^2 + \\dfrac{1}{16}x^3 - \\cdots$.",
        "With a negative power: $(1 + x)^{-2} = 1 - 2x + 3x^2 - 4x^3 + \\cdots$. For $(1 + kx)^n$ replace $x$ with $(kx)$: $(1 + 2x)^{-1} = 1 - 2x + 4x^2 - 8x^3 + \\cdots$.",
        "Exam tip: questions usually ask for terms \"up to and including the term in $x^3$\"; give each coefficient as a simplified fraction.",
      ],
      watchOut:
        "Count down carefully from a negative $n$: for $n = -\\dfrac{1}{2}$, $n - 1 = -\\dfrac{3}{2}$ and $n - 2 = -\\dfrac{5}{2}$, not $\\dfrac{1}{2}$ and $\\dfrac{3}{2}$.",
    },
    "Expanding (a + bx)^n": {
      points: [
        "The expansion needs a $1$ in the bracket, so take out $a^n$: $(a + bx)^n = a^n\\left(1 + \\dfrac{b}{a}x\\right)^n$.",
        "Example: $(4 - x)^{-\\frac{1}{2}} = 4^{-\\frac{1}{2}}\\left(1 - \\dfrac{x}{4}\\right)^{-\\frac{1}{2}} = \\dfrac{1}{2}\\left(1 + \\dfrac{x}{8} + \\dfrac{3x^2}{128} + \\cdots\\right) = \\dfrac{1}{2} + \\dfrac{x}{16} + \\dfrac{3x^2}{256} + \\cdots$.",
        "Unknown constants: if the coefficient of $x$ in $(1 + kx)^{-2}$ is $6$, then $-2k = 6$, so $k = -3$, and the coefficient of $x^2$ is $3k^2 = 27$.",
        "To expand a product like $(1 + x)(1 - 2x)^{-1}$, expand the bracket with the power first, then multiply out and collect terms up to the power you need.",
      ],
      watchOut:
        "Work out $a^n$ correctly for negative and fractional $n$: $4^{-\\frac{1}{2}} = \\dfrac{1}{2}$, not $-2$ or $2$.",
    },
    "Validity of an expansion": {
      points: [
        "When $n$ is a positive integer the expansion is finite and true for all $x$. Otherwise, $(1 + kx)^n$ is valid for $|kx| < 1$, and $(a + bx)^n$ for $\\left|\\dfrac{bx}{a}\\right| < 1$, that is $|x| < \\left|\\dfrac{a}{b}\\right|$.",
        "Example: $(2 + 3x)^{-1} = \\dfrac{1}{2}\\left(1 + \\dfrac{3x}{2}\\right)^{-1}$ is valid for $\\left|\\dfrac{3x}{2}\\right| < 1$, so $|x| < \\dfrac{2}{3}$, which you can also write as $-\\dfrac{2}{3} < x < \\dfrac{2}{3}$.",
        "Outside the range the terms grow and the series does not add up to the right value: at $x = 2$, $(1 + x)^{-1} = \\dfrac{1}{3}$, but $1 - 2 + 4 - 8 + \\cdots$ never settles.",
        "To approximate, choose a small $x$ inside the range: $x = 0.02$ in $(1 + x)^{\\frac{1}{2}} \\approx 1 + \\dfrac{x}{2} - \\dfrac{x^2}{8}$ gives $\\sqrt{1.02} \\approx 1.00995$.",
      ],
      watchOut:
        "Never substitute a value of $x$ outside the range of validity: estimating $\\sqrt{5}$ from $(1 + x)^{\\frac{1}{2}}$ with $x = 4$ gives nonsense, because $|4| > 1$.",
    },
    "Using partial fractions": {
      points: [
        "To expand a fraction such as $\\dfrac{3}{(1 - x)(1 + 2x)}$, split it first: $\\dfrac{3}{(1 - x)(1 + 2x)} \\equiv \\dfrac{1}{1 - x} + \\dfrac{2}{1 + 2x}$.",
        "Write each part as a power and expand: $(1 - x)^{-1} = 1 + x + x^2 + \\cdots$ and $2(1 + 2x)^{-1} = 2 - 4x + 8x^2 - \\cdots$, so the fraction is $3 - 3x + 9x^2 + \\cdots$.",
        "For a factor like $(2 + x)$, take out the $2$: $\\dfrac{1}{2 + x} = \\dfrac{1}{2}\\left(1 + \\dfrac{x}{2}\\right)^{-1}$.",
        "The sum is valid only where both expansions are: here $|x| < 1$ and $|x| < \\dfrac{1}{2}$, so the expansion is valid for $|x| < \\dfrac{1}{2}$.",
      ],
      watchOut:
        "Give the narrower range of validity: $|x| < 1$ and $|x| < \\dfrac{1}{2}$ together mean $|x| < \\dfrac{1}{2}$, not $|x| < 1$.",
    },
  },

  // ── Radians ───────────────────────────────────────────────────────────────
  radians: {
    "Radian measure": {
      points: [
        "One radian is the angle at the centre of a circle made by an arc whose length equals the radius. A full turn is $2\\pi$ radians, so $\\pi$ radians $= 180^\\circ$.",
        "To convert degrees to radians multiply by $\\dfrac{\\pi}{180}$, and radians to degrees multiply by $\\dfrac{180}{\\pi}$: $135^\\circ = \\dfrac{3\\pi}{4}$, and $2.5$ radians $\\approx 143.2^\\circ$.",
        "Know the exact values in radians: $\\sin\\dfrac{\\pi}{6} = \\dfrac{1}{2}$, $\\cos\\dfrac{\\pi}{4} = \\dfrac{\\sqrt{2}}{2}$, $\\tan\\dfrac{\\pi}{3} = \\sqrt{3}$. Graphs of $\\sin x$ and $\\cos x$ have period $2\\pi$ and $\\tan x$ has period $\\pi$.",
        "Solving in radians works as in degrees: $\\sin x = \\dfrac{\\sqrt{3}}{2}$ for $0 \\leq x < 2\\pi$ gives $x = \\dfrac{\\pi}{3}$ and $\\pi - \\dfrac{\\pi}{3} = \\dfrac{2\\pi}{3}$.",
      ],
      watchOut:
        "If the interval is in radians, give the answers in radians, as exact multiples of $\\pi$ where possible ($\\dfrac{\\pi}{3}$, not $1.047$ or $60^\\circ$), and keep the calculator in radian mode.",
    },
    "Arc length": {
      points: [
        "Arc length $s = r\\theta$, with $\\theta$ in radians. It comes from the arc being the fraction $\\dfrac{\\theta}{2\\pi}$ of the circumference $2\\pi r$.",
        "Example: a sector with radius $6$ cm and angle $0.8$ radians has arc length $6 \\times 0.8 = 4.8$ cm, and its perimeter is $6 + 6 + 4.8 = 16.8$ cm.",
        "Rearrange to find the angle: an arc of length $10$ cm on a circle of radius $4$ cm has $\\theta = \\dfrac{10}{4} = 2.5$ radians.",
      ],
      watchOut:
        "The perimeter of a sector is the arc plus two radii, $2r + r\\theta$, not the arc alone.",
    },
    "Areas of sectors and segments": {
      points: [
        "Area of a sector $= \\dfrac{1}{2}r^2\\theta$, with $\\theta$ in radians: radius $6$ and angle $0.8$ give $\\dfrac{1}{2} \\times 36 \\times 0.8 = 14.4$.",
        "A segment is a sector minus the triangle, whose area is $\\dfrac{1}{2}r^2\\sin\\theta$, so the segment's area is $\\dfrac{1}{2}r^2(\\theta - \\sin\\theta)$. With $r = 6$ and $\\theta = \\dfrac{\\pi}{3}$: $18\\left(\\dfrac{\\pi}{3} - \\dfrac{\\sqrt{3}}{2}\\right) = 6\\pi - 9\\sqrt{3} \\approx 3.26$.",
        "Split a harder region into sectors, triangles and kites. If the tangents at $A$ and $B$ meet at $T$, each tangent is at right angles to the radius, so the kite $OATB$ is two right-angled triangles. With $r = 6$ and angle $AOB = \\dfrac{\\pi}{3}$, $AT = 6\\tan\\dfrac{\\pi}{6} = 2\\sqrt{3}$, so the kite has area $12\\sqrt{3}$ and the region between the tangents and the arc is $12\\sqrt{3} - 6\\pi$. For two overlapping circles, draw the common chord: the overlap is two segments, one from each circle.",
        "Exam questions often combine these with the cosine rule or with triangles, or ask you to show an angle satisfies an equation such as $\\theta - \\sin\\theta = 0.5$ and then solve it numerically.",
      ],
      watchOut:
        "For the major sector or major segment use the reflex angle $2\\pi - \\theta$, not $\\theta$.",
    },
    "Small angle approximations": {
      points: [
        "When $\\theta$ is small and in radians: $\\sin\\theta \\approx \\theta$, $\\tan\\theta \\approx \\theta$ and $\\cos\\theta \\approx 1 - \\dfrac{\\theta^2}{2}$. With $\\theta = 0.1$: $\\sin 0.1 = 0.0998\\ldots$ and $\\cos 0.1 = 0.99500\\ldots$, against $0.1$ and $0.995$.",
        "Replace the whole angle: $\\sin 3\\theta \\approx 3\\theta$ and $\\cos 4\\theta \\approx 1 - \\dfrac{(4\\theta)^2}{2} = 1 - 8\\theta^2$.",
        "Example: for small $\\theta$, $\\dfrac{1 - \\cos 4\\theta}{\\theta\\sin\\theta} \\approx \\dfrac{8\\theta^2}{\\theta^2} = 8$.",
        "They are also used to differentiate from first principles, since for small $h$, $\\dfrac{\\sin h}{h} \\approx 1$ and $\\dfrac{\\cos h - 1}{h} \\approx -\\dfrac{h}{2}$, which tends to $0$.",
      ],
      watchOut:
        "The approximations only work in radians: for $5^\\circ$, first convert to $\\dfrac{\\pi}{36} \\approx 0.0873$, so $\\sin 5^\\circ \\approx 0.0873$, not $5$.",
    },
  },

  // ── Trigonometric functions ───────────────────────────────────────────────
  "trig-functions": {
    "Secant, cosecant and cotangent": {
      points: [
        "$\\sec x = \\dfrac{1}{\\cos x}$, $\\operatorname{cosec} x = \\dfrac{1}{\\sin x}$ and $\\cot x = \\dfrac{\\cos x}{\\sin x}$, which equals $\\dfrac{1}{\\tan x}$ wherever $\\tan x$ is defined and not zero.",
        "Exact values come from the ones you know: $\\sec\\dfrac{\\pi}{3} = 2$, $\\operatorname{cosec}\\dfrac{\\pi}{6} = 2$, $\\cot\\dfrac{\\pi}{4} = 1$, $\\sec\\dfrac{2\\pi}{3} = \\dfrac{1}{-\\frac{1}{2}} = -2$ and $\\operatorname{cosec}\\dfrac{5\\pi}{4} = -\\sqrt{2}$.",
        "Given one ratio, draw a right-angled triangle: if $\\tan x = \\dfrac{3}{4}$ with $x$ acute, the sides are $3$, $4$, $5$, so $\\cot x = \\dfrac{4}{3}$, $\\sec x = \\dfrac{5}{4}$ and $\\operatorname{cosec} x = \\dfrac{5}{3}$. Then adjust the signs for the quadrant.",
      ],
      watchOut:
        "$\\cot x$ is defined where $\\sin x \\neq 0$, so $\\cot\\dfrac{\\pi}{2} = \\dfrac{\\cos\\frac{\\pi}{2}}{\\sin\\frac{\\pi}{2}} = 0$, even though $\\tan\\dfrac{\\pi}{2}$ does not exist.",
    },
    "Graphs of sec, cosec and cot": {
      points: [
        "$y = \\sec x$: period $2\\pi$, symmetrical about the $y$-axis, asymptotes where $\\cos x = 0$ ($x = \\dfrac{\\pi}{2} + n\\pi$), a minimum point at $(0, 1)$ and a maximum point at $(\\pi, -1)$. Its range is $y \\leq -1$ or $y \\geq 1$.",
        "$y = \\operatorname{cosec} x$: period $2\\pi$, asymptotes at $x = n\\pi$, a minimum at $\\left(\\dfrac{\\pi}{2}, 1\\right)$ and a maximum at $\\left(\\dfrac{3\\pi}{2}, -1\\right)$, same range as $\\sec x$.",
        "$y = \\cot x$: period $\\pi$, asymptotes at $x = n\\pi$, crosses the $x$-axis at $x = \\dfrac{\\pi}{2} + n\\pi$, and decreases between each pair of asymptotes.",
        "Transformations apply as usual: $y = 3\\operatorname{cosec} 2x$ has asymptotes at $x = \\dfrac{n\\pi}{2}$ and range $y \\leq -3$ or $y \\geq 3$.",
      ],
      watchOut:
        "Where $\\cos x$ has a maximum, $\\sec x$ has a minimum, and the other way round: $(0, 1)$ is a minimum point of $y = \\sec x$, not a maximum.",
    },
    "Using sec, cosec and cot": {
      points: [
        "Turn the equation into $\\sin$, $\\cos$ or $\\tan$: $\\operatorname{cosec} x = 2$ for $0 \\leq x \\leq 2\\pi$ means $\\sin x = \\dfrac{1}{2}$, so $x = \\dfrac{\\pi}{6}, \\dfrac{5\\pi}{6}$.",
        "$\\cot x = 2$ means $\\tan x = \\dfrac{1}{2}$, so for $0 \\leq x < 2\\pi$, $x = 0.464$ or $0.464 + \\pi = 3.61$ (to 3 s.f.).",
        "To simplify, write everything in $\\sin$ and $\\cos$: $\\sin x\\cot x = \\cos x$ and $\\sec x\\cot x = \\dfrac{1}{\\cos x} \\times \\dfrac{\\cos x}{\\sin x} = \\operatorname{cosec} x$.",
      ],
      watchOut:
        "Square roots give two signs: $\\sec^2 x = 4$ means $\\cos x = \\pm\\dfrac{1}{2}$, giving $x = \\dfrac{\\pi}{3}, \\dfrac{2\\pi}{3}, \\dfrac{4\\pi}{3}, \\dfrac{5\\pi}{3}$ for $0 \\leq x < 2\\pi$, not just two answers.",
    },
    "Trigonometric identities": {
      points: [
        "Dividing $\\sin^2 x + \\cos^2 x \\equiv 1$ by $\\cos^2 x$ gives $\\tan^2 x + 1 \\equiv \\sec^2 x$; dividing by $\\sin^2 x$ gives $1 + \\cot^2 x \\equiv \\operatorname{cosec}^2 x$.",
        "Use them to make a quadratic in one function. Solve $2\\tan^2 x + \\sec x = 1$ for $0 \\leq x < 2\\pi$: $2(\\sec^2 x - 1) + \\sec x = 1$, so $2\\sec^2 x + \\sec x - 3 = 0$ and $(2\\sec x + 3)(\\sec x - 1) = 0$.",
        "Then $\\sec x = 1$ gives $x = 0$, and $\\sec x = -\\dfrac{3}{2}$ gives $\\cos x = -\\dfrac{2}{3}$, so $x = 2.30$ or $3.98$ (to 3 s.f.).",
        "They also prove identities: $\\sec^2 x - \\operatorname{cosec}^2 x \\equiv (1 + \\tan^2 x) - (1 + \\cot^2 x) \\equiv \\tan^2 x - \\cot^2 x$.",
      ],
      watchOut:
        "When finding one function from another, choose the sign from the quadrant: if $\\sec x = 3$ and $\\dfrac{3\\pi}{2} < x < 2\\pi$, then $\\tan^2 x = 8$ but $\\tan x = -2\\sqrt{2}$, because $\\tan x$ is negative there.",
    },
    "Inverse trigonometric functions": {
      points: [
        "$\\sin x$, $\\cos x$ and $\\tan x$ are many-to-one, so each is restricted to a one-to-one piece before it is inverted: $\\sin x$ to $-\\dfrac{\\pi}{2} \\leq x \\leq \\dfrac{\\pi}{2}$, $\\cos x$ to $0 \\leq x \\leq \\pi$, $\\tan x$ to $-\\dfrac{\\pi}{2} < x < \\dfrac{\\pi}{2}$. Each inverse's graph is the reflection of that piece in $y = x$.",
        "Know the three graphs. $y = \\arcsin x$ has domain $-1 \\leq x \\leq 1$ and rises from $\\left(-1, -\\dfrac{\\pi}{2}\\right)$ through the origin to $\\left(1, \\dfrac{\\pi}{2}\\right)$. $y = \\arccos x$ has the same domain and falls from $(-1, \\pi)$ through $\\left(0, \\dfrac{\\pi}{2}\\right)$ to $(1, 0)$. $y = \\arctan x$ is defined for every real $x$ and rises through the origin between the asymptotes $y = -\\dfrac{\\pi}{2}$ and $y = \\dfrac{\\pi}{2}$.",
        "Every answer must lie in the range of the inverse: $\\arcsin\\left(-\\dfrac{1}{2}\\right) = -\\dfrac{\\pi}{6}$, $\\arccos\\left(-\\dfrac{\\sqrt{2}}{2}\\right) = \\dfrac{3\\pi}{4}$ and $\\arctan\\sqrt{3} = \\dfrac{\\pi}{3}$.",
        "Use a triangle for combinations: $\\arccos\\dfrac{3}{5}$ is an acute angle with $\\cos = \\dfrac{3}{5}$, so $\\tan\\left(\\arccos\\dfrac{3}{5}\\right) = \\dfrac{4}{3}$. In general $\\cos(\\arcsin x) = \\sqrt{1 - x^2}$, positive because $\\arcsin x$ lies between $-\\dfrac{\\pi}{2}$ and $\\dfrac{\\pi}{2}$.",
      ],
      watchOut:
        "$\\sin(\\arcsin x) = x$ for $-1 \\leq x \\leq 1$, but $\\arcsin(\\sin x) = x$ only for $-\\dfrac{\\pi}{2} \\leq x \\leq \\dfrac{\\pi}{2}$: $\\arcsin\\left(\\sin\\dfrac{5\\pi}{6}\\right) = \\arcsin\\dfrac{1}{2} = \\dfrac{\\pi}{6}$.",
    },
  },

  // ── Trigonometry and modelling ────────────────────────────────────────────
  "trig-further": {
    "Addition formulae": {
      points: [
        "$\\sin(A \\pm B) \\equiv \\sin A\\cos B \\pm \\cos A\\sin B$, $\\cos(A \\pm B) \\equiv \\cos A\\cos B \\mp \\sin A\\sin B$, $\\tan(A \\pm B) \\equiv \\dfrac{\\tan A \\pm \\tan B}{1 \\mp \\tan A\\tan B}$.",
        "Exact values: $\\sin 75^\\circ = \\sin(45^\\circ + 30^\\circ) = \\dfrac{\\sqrt{2}}{2} \\times \\dfrac{\\sqrt{3}}{2} + \\dfrac{\\sqrt{2}}{2} \\times \\dfrac{1}{2} = \\dfrac{\\sqrt{6} + \\sqrt{2}}{4}$, and $\\tan 15^\\circ = \\tan(45^\\circ - 30^\\circ) = 2 - \\sqrt{3}$.",
        "With given ratios: if $\\sin A = \\dfrac{3}{5}$ and $\\cos B = \\dfrac{5}{13}$, both acute, then $\\cos A = \\dfrac{4}{5}$ and $\\sin B = \\dfrac{12}{13}$, so $\\sin(A + B) = \\dfrac{15}{65} + \\dfrac{48}{65} = \\dfrac{63}{65}$.",
        "To solve $\\sin\\left(x + \\dfrac{\\pi}{6}\\right) = 2\\cos x$, expand: $\\dfrac{\\sqrt{3}}{2}\\sin x + \\dfrac{1}{2}\\cos x = 2\\cos x$, so $\\dfrac{\\sqrt{3}}{2}\\sin x = \\dfrac{3}{2}\\cos x$ and $\\tan x = \\sqrt{3}$.",
        "To prove $\\sin(A + B)$ for acute angles, draw a triangle with a perpendicular of height $h$ splitting one angle into $A$ and $B$. If the sides next to the angle are $a$ and $b$, then $h = a\\cos A = b\\cos B$. Its area is $\\dfrac{1}{2}ab\\sin(A + B)$, and the two parts are $\\dfrac{1}{2}ah\\sin A$ and $\\dfrac{1}{2}bh\\sin B$. Writing $h = b\\cos B$ in the first and $h = a\\cos A$ in the second, then dividing by $\\dfrac{1}{2}ab$, gives the formula.",
      ],
      watchOut:
        "In the cosine formula the sign flips: $\\cos(A + B) = \\cos A\\cos B - \\sin A\\sin B$ and $\\cos(A - B) = \\cos A\\cos B + \\sin A\\sin B$.",
    },
    "Double-angle formulae": {
      points: [
        "Put $B = A$ in the addition formulae: $\\sin 2A \\equiv 2\\sin A\\cos A$, $\\cos 2A \\equiv \\cos^2 A - \\sin^2 A \\equiv 2\\cos^2 A - 1 \\equiv 1 - 2\\sin^2 A$, $\\tan 2A \\equiv \\dfrac{2\\tan A}{1 - \\tan^2 A}$.",
        "Pick the form of $\\cos 2x$ that matches the rest of the equation. $\\cos 2x = \\sin x$ becomes $1 - 2\\sin^2 x = \\sin x$, so $(2\\sin x - 1)(\\sin x + 1) = 0$, and for $0 \\leq x < 2\\pi$, $x = \\dfrac{\\pi}{6}, \\dfrac{5\\pi}{6}, \\dfrac{3\\pi}{2}$.",
        "If $\\tan x = \\dfrac{3}{4}$ with $x$ acute, then $\\sin 2x = 2 \\times \\dfrac{3}{5} \\times \\dfrac{4}{5} = \\dfrac{24}{25}$, $\\cos 2x = \\dfrac{16}{25} - \\dfrac{9}{25} = \\dfrac{7}{25}$ and $\\tan 2x = \\dfrac{24}{7}$.",
        "For half angles, replace $A$ by $\\dfrac{x}{2}$: $\\sin x \\equiv 2\\sin\\dfrac{x}{2}\\cos\\dfrac{x}{2}$ and $\\cos x \\equiv 2\\cos^2\\dfrac{x}{2} - 1 \\equiv 1 - 2\\sin^2\\dfrac{x}{2}$. If $\\cos x = \\dfrac{7}{25}$ with $x$ acute, then $2\\cos^2\\dfrac{x}{2} = \\dfrac{32}{25}$, so $\\cos\\dfrac{x}{2} = \\dfrac{4}{5}$, positive because $\\dfrac{x}{2}$ is acute too.",
        "Rearranged, $\\sin^2 x \\equiv \\dfrac{1}{2}(1 - \\cos 2x)$ and $\\cos^2 x \\equiv \\dfrac{1}{2}(1 + \\cos 2x)$: you need these later to integrate $\\sin^2 x$ and $\\cos^2 x$.",
      ],
      watchOut:
        "Don't divide both sides by $\\sin x$: in $2\\sin x\\cos x = \\sin x$ you lose the solutions of $\\sin x = 0$. Factorise instead: $\\sin x(2\\cos x - 1) = 0$.",
    },
    "Solving trigonometric equations": {
      points: [
        "Aim for one trigonometric function of one angle, using identities if needed, then solve it. If there are two functions of the same angle, divide to get $\\tan$: $2\\sin x = 3\\cos x$ gives $\\tan x = \\dfrac{3}{2}$.",
        "For a changed angle, change the interval first. For $\\cos\\left(x - \\dfrac{\\pi}{3}\\right) = \\dfrac{1}{2}$ with $0 \\leq x < 2\\pi$, solve for $x - \\dfrac{\\pi}{3}$ in $-\\dfrac{\\pi}{3} \\leq x - \\dfrac{\\pi}{3} < \\dfrac{5\\pi}{3}$: it is $-\\dfrac{\\pi}{3}$ or $\\dfrac{\\pi}{3}$, so $x = 0$ or $\\dfrac{2\\pi}{3}$.",
        "Exam tip: give the answers in the units of the interval (radians if it is in terms of $\\pi$), exactly where possible, and use a sketch to check you have the right number of solutions.",
      ],
      watchOut:
        "Squaring both sides can create false solutions, so check every answer in the original equation and reject any that do not work.",
    },
    "Simplifying a cos x ± b sin x": {
      points: [
        "$a\\cos x + b\\sin x$ can be written as a single wave such as $R\\cos(x - \\alpha)$, with $R > 0$ and $\\alpha$ acute. Expand and compare: $3\\cos x + 4\\sin x \\equiv R\\cos x\\cos\\alpha + R\\sin x\\sin\\alpha$, so $R\\cos\\alpha = 3$ and $R\\sin\\alpha = 4$.",
        "Then $R = \\sqrt{3^2 + 4^2} = 5$ and $\\tan\\alpha = \\dfrac{4}{3}$, so $\\alpha = 0.927$ (to 3 s.f.), giving $3\\cos x + 4\\sin x \\equiv 5\\cos(x - 0.927)$.",
        "This gives greatest and least values: $5\\cos(x - 0.927)$ has maximum $5$ when $x = 0.927$ and minimum $-5$ when $x = 0.927 + \\pi$. So $\\dfrac{1}{3\\cos x + 4\\sin x + 10}$ has maximum $\\dfrac{1}{10 - 5} = \\dfrac{1}{5}$.",
        "And it solves equations: $3\\cos x + 4\\sin x = 2$ for $0 \\leq x < 2\\pi$ gives $\\cos(x - 0.927) = 0.4$, so $x - 0.927 = 1.159$ or $2\\pi - 1.159$, and $x = 2.09$ or $6.05$ (to 3 s.f.).",
      ],
      watchOut:
        "Expand the exact form you are given before comparing: $R\\cos(x + \\alpha) = R\\cos x\\cos\\alpha - R\\sin x\\sin\\alpha$, so $3\\cos x - 4\\sin x = R\\cos(x + \\alpha)$ gives $R\\sin\\alpha = 4$, not $-4$.",
    },
    "Proving trigonometric identities": {
      points: [
        "Start from one side, usually the more complicated, and work line by line to the other, writing $\\equiv$. Useful moves: write everything in $\\sin$ and $\\cos$, combine fractions, use $\\sin^2 x + \\cos^2 x \\equiv 1$ and the double-angle formulae, and factorise.",
        "Example: $\\dfrac{1 - \\cos 2x}{\\sin 2x} \\equiv \\dfrac{1 - (1 - 2\\sin^2 x)}{2\\sin x\\cos x} \\equiv \\dfrac{2\\sin^2 x}{2\\sin x\\cos x} \\equiv \\dfrac{\\sin x}{\\cos x} \\equiv \\tan x$.",
        "Example: $\\operatorname{cosec} x - \\sin x \\equiv \\dfrac{1 - \\sin^2 x}{\\sin x} \\equiv \\dfrac{\\cos^2 x}{\\sin x} \\equiv \\cos x\\cot x$.",
        "Exam tip: these are \"show that\" questions, so every step must be written out; the final line must match the given result exactly.",
      ],
      watchOut:
        "Don't treat an identity as an equation by cross-multiplying or doing the same thing to both sides. If you get stuck, simplify each side separately to the same expression and say so.",
    },
    "Modelling with trigonometric functions": {
      points: [
        "$\\sin kt$ and $\\cos kt$ have period $\\dfrac{2\\pi}{k}$ (in radians), so they model things that repeat, such as tides or temperatures. In $D = 6 + 2.5\\cos\\left(\\dfrac{\\pi t}{6}\\right)$, the period is $12$ hours.",
        "Read greatest and least values from $\\cos = \\pm 1$: here the depth is greatest, $8.5$ m, at $t = 0$ and $t = 12$, and least, $3.5$ m, at $t = 6$.",
        "To find when $D = 7$: $\\cos\\left(\\dfrac{\\pi t}{6}\\right) = 0.4$, so $\\dfrac{\\pi t}{6} = 1.159$ and $t = 2.21$ hours, about 2:13 am. With a form like $10 + 3\\cos t + 4\\sin t$, write it as $10 + 5\\cos(t - 0.927)$ first.",
        "Exam tip: you may be asked for a limitation, such as that real tides do not repeat exactly the same every day.",
      ],
      watchOut:
        "Convert decimal hours properly: $2.21$ hours is $2$ hours and $0.21 \\times 60 \\approx 13$ minutes, not $2$ hours $21$ minutes. Keep the calculator in radians when the model uses radians.",
    },
  },
};

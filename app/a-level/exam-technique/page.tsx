import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Clock } from "lucide-react";
import ALevelHeader from "@/components/alevel/ALevelHeader";
import InlineMath from "@/components/InlineMath";
import { EDEXCEL_AS_PAPERS } from "@/lib/alevel/exams";
import { ALEVEL_BOARDS, BOARD_PAPERS } from "@/lib/alevel/syllabus";

export const metadata = {
  title: "A-level Maths exam technique · Mathrix",
  description: "How A-level Maths papers are set out and marked, how to pace them, what the command words want, and a plan from first diagnostic to final mock.",
};

const COMMANDS: Array<[string, string]> = [
  ["Show that", "The answer is given, so the marks are all for the steps. Don't skip any, and finish by writing the given result exactly as it's printed."],
  ["Hence", "Use the part before. Another method may earn nothing."],
  ["Hence, or otherwise", "The part before is the quick way, but any correct method is allowed."],
  ["Prove", "Start from facts, not from the thing you're proving. Say why each step is true, and end with a sentence that says what has been shown."],
  ["Find the exact value", "Leave surds, $\\pi$, $e$ and logs in the answer. A decimal loses the mark."],
  ["Solutions relying on calculator technology are not acceptable", "Write the algebra: the factorising, the formula with numbers in, or the integration before the limits."],
  ["Sketch", "Shape first, then label every intercept, turning point and asymptote you're asked for. No scale needed."],
  ["State", "Write it down. No working wanted."],
  ["Interpret, in context", "Name the quantity, the number and its units: \"the value falls by about £1200 each year\", not \"the gradient is negative\"."],
];

const MARKS: Array<[string, string]> = [
  ["M marks are for method", "You get them for a correct method even if a number is wrong, but only if it can be seen. Write the formula, then put the numbers in."],
  ["A marks are for accuracy", "They usually need the method mark first. So a right answer with no working can lose marks on a question that asks for it."],
  ["B marks stand alone", "One fact, such as a correct value or a labelled intercept."],
  ["Follow-through", "A slip early on needn't cost the rest. Carry on with your own value, and show what you did with it."],
];

const SECTIONS: Array<{ title: string; points: string[] }> = [
  {
    title: "Pure",
    points: [
      "Check the interval for a trigonometric equation, and whether it's in degrees or radians, before you start. Calculus with trigonometry is always in radians.",
      "Put $+c$ on every indefinite integral, and find it if you're given a point.",
      "After solving a log, surd or modulus equation, put your answers back in: one may not work.",
      "In a proof by contradiction, start with \"Assume, for a contradiction, that …\" and finish by saying what is contradicted.",
    ],
  },
  {
    title: "Statistics",
    points: [
      "In a hypothesis test write both hypotheses with $p$, $\\mu$ or $\\rho$, the distribution you're using, the probability or critical region, and a conclusion in context. Say \"there is evidence that\", never \"this proves\".",
      "Say which distribution you're using and its parameters, then the calculator's answer. That earns the method mark if a number is mistyped.",
      "Compare two sets of data with one average and one measure of spread, both in context.",
      "Know your board's large data set: its variables, units and gaps. You don't learn its values.",
    ],
  },
  {
    title: "Mechanics",
    points: [
      "Draw a clear force diagram, even if one is printed, and mark the positive direction.",
      "Say which direction you're resolving in, or which point you're taking moments about.",
      "With $g = 9.8$ m s$^{-2}$, give the final answer to 2 or 3 significant figures, and keep more in your working.",
      "Modelling questions want the assumption and what it does: \"the string is inextensible, so both particles have the same acceleration\".",
    ],
  },
];

const PLAN: Array<{ step: string; body: string; links: Array<[string, string]> }> = [
  { step: "Find the gaps", body: "Take the Pure, Statistics and Mechanics diagnostics for your year.", links: [["Pure", "/a-level/check-in?focus=pure"], ["Statistics", "/a-level/check-in?focus=statistics"], ["Mechanics", "/a-level/check-in?focus=mechanics"]] },
  { step: "Close them", body: "Read the lesson for each topic it names, practise it, then sit its topic exam.", links: [["Revision lessons", "/a-level/revision"], ["Topics", "/a-level/topics"]] },
  { step: "Join topics up", body: "Work through the Challenge questions if you're aiming at A or A*.", links: [["Challenge", "/a-level/challenge"]] },
  { step: "Practise under time", body: "Sit a full mock of each paper. Mr Mathrix marks it, method marks included, and names the topics that cost you most.", links: [["Mock papers", "/a-level/mocks"]] },
  { step: "Put it right", body: "Redo every question you got wrong, then do real past papers from your board.", links: [["My mistakes", "/a-level/mistakes"], ["Past papers", "/a-level/past-papers"]] },
  { step: "Final run", body: "About a week before, sit all your papers' last mock (Mock 3), on the days and at the times of the real ones, with only what you're allowed in the exam.", links: [["Mock papers", "/a-level/mocks"]] },
];

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold text-gray-900">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

const time = (minutes: number) => `${Math.floor(minutes / 60)} hour${minutes >= 120 ? "s" : ""}${minutes % 60 ? ` ${minutes % 60}` : ""}`;

/** How the papers work, how they're marked, and how to prepare for them. */
export default function ALevelExamTechniquePage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <p className="text-sm font-semibold text-indigo-600">A-level Maths</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-gray-900">Exam technique</h1>
        <p className="mt-2 max-w-2xl text-gray-600">How the papers are set out and marked, and how to get every mark you&apos;ve earned.</p>

        <Card title="From first diagnostic to final mock">
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PLAN.map((p, i) => (
              <li key={p.step} className="rounded-2xl border border-gray-200 p-4">
                <p className="flex items-center gap-2 font-semibold text-gray-900">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">{i + 1}</span>
                  {p.step}
                </p>
                <p className="mt-1.5 text-sm text-gray-600">{p.body}</p>
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                  {p.links.map(([name, href]) => (
                    <Link key={name} href={href} className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:underline">
                      {name} <ArrowRight size={13} />
                    </Link>
                  ))}
                </p>
              </li>
            ))}
          </ol>
        </Card>

        <Card title="Your papers">
          <div className="overflow-x-auto rounded-2xl border border-gray-200">
            <table className="w-full text-left text-sm sm:min-w-[34rem]">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-2.5 py-2.5 font-semibold sm:px-4">Board</th>
                  <th className="px-2.5 py-2.5 font-semibold sm:px-4">Paper</th>
                  <th className="px-2.5 py-2.5 font-semibold sm:px-4">Marks</th>
                  <th className="px-2.5 py-2.5 font-semibold sm:px-4">Time</th>
                </tr>
              </thead>
              <tbody>
                {EDEXCEL_AS_PAPERS.map((p) => (
                  <tr key={`as-${p.paper}`} className="border-t border-gray-100">
                    <td className="px-2.5 py-2 sm:px-4 text-gray-600">Edexcel AS 8MA0</td>
                    <td className="px-2.5 py-2 sm:px-4 font-medium">
                      Paper {p.paper}: {p.name}
                    </td>
                    <td className="px-2.5 py-2 sm:px-4">{p.marks}</td>
                    <td className="px-2.5 py-2 sm:px-4">{time(p.minutes)}</td>
                  </tr>
                ))}
                {ALEVEL_BOARDS.flatMap((b) =>
                  BOARD_PAPERS[b].papers.map((p) => (
                    <tr key={`${b}-${p.paper}`} className="border-t border-gray-100">
                      <td className="px-2.5 py-2 sm:px-4 text-gray-600">
                        {b} {BOARD_PAPERS[b].code}
                      </td>
                      <td className="px-2.5 py-2 sm:px-4 font-medium">{p.name.startsWith("Paper") ? `${p.name}: ${p.strands.join(" and ")}` : `Paper ${p.paper}: ${p.name}`}</td>
                      <td className="px-2.5 py-2 sm:px-4">{p.marks}</td>
                      <td className="px-2.5 py-2 sm:px-4">{time(p.minutes)}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Pace">
          <div className="flex gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 text-indigo-950">
            <Clock size={18} className="mt-0.5 shrink-0 text-indigo-600" />
            <p>
              100 marks in 2 hours is 1.2 minutes a mark. Aim for a mark a minute: a 6-mark question gets 6 minutes, and you have about 20
              minutes at the end to check and go back. Stuck for two minutes with nothing to write? Leave a gap and move on. In a paper on
              Statistics and Mechanics, give each section its own half of the time.
            </p>
          </div>
        </Card>

        <Card title="How it's marked">
          <dl className="grid gap-3 sm:grid-cols-2">
            {MARKS.map(([name, body]) => (
              <div key={name} className="rounded-2xl border border-gray-200 p-4">
                <dt className="font-semibold text-gray-900">{name}</dt>
                <dd className="mt-1 text-sm text-gray-600">{body}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card title="What the words mean">
          <dl className="divide-y divide-gray-100 rounded-2xl border border-gray-200">
            {COMMANDS.map(([word, body]) => (
              <div key={word} className="grid gap-1 px-4 py-3 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-4">
                <dt className="font-semibold text-gray-900">{word}</dt>
                <dd className="text-sm text-gray-700">
                  <InlineMath text={body} />
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {SECTIONS.map((s) => (
            <section key={s.title} className="rounded-2xl border border-gray-200 p-4">
              <h2 className="font-bold text-gray-900">{s.title}</h2>
              <ul className="mt-2 space-y-2 text-sm text-gray-700">
                {s.points.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" aria-hidden />
                    <span className="min-w-0">
                      <InlineMath text={p} />
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <Card title="Your calculator">
          <p className="max-w-3xl text-gray-700">
            You can use one in every paper on this course. Know how to find binomial and normal probabilities, the inverse normal, the mean and
            standard deviation of a list, and the roots of a quadratic or cubic for checking. Set it to radians for Year 13 calculus and back to
            degrees for triangles and forces. Keep full values in its memory: round only the final answer.
          </p>
        </Card>
      </main>
    </div>
  );
}

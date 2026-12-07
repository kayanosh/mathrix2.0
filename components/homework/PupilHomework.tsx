"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import HomeworkRunner, { type RunnerQuestion, type RunnerResult } from "@/components/homework/HomeworkRunner";

interface Data {
  homework: { id: string; kind?: "questions" | "learn"; title: string; topicId?: string; topicName: string; dueDate: string | null };
  questions: RunnerQuestion[];
  attempts: number;
  best: { score: number; total: number } | null;
  first?: { score: number; total: number } | null;
  /** The pupil's last go, to look back over: what they wrote and what was right. */
  review?: { attemptNo: number; score: number; total: number; results: Array<{ id: string; question: string; response: string; correct: boolean; answer: string }> } | null;
  /** A skill to learn: which stars are earned. */
  learn?: { done: boolean; starred: number; total: number; skills: Array<{ skill: string; starred: boolean }> };
  canTryAgain: boolean;
}

type State = "loading" | "ready" | "signed_out" | "missing";

/**
 * A pupil doing one piece of homework. `home` is where they go back to: the
 * KS2 page for primary pupils, the homework list for everyone else.
 */
export default function PupilHomework({ id, home }: { id: string; home: "/ks2" | "/homework" }) {
  const router = useRouter();
  const [state, setState] = useState<State>("loading");
  const [data, setData] = useState<Data | null>(null);
  const [started, setStarted] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(`/api/homework/${encodeURIComponent(id)}`)
      .then(async (res) => ({ res, body: await res.json().catch(() => null) }))
      .then(({ res, body }) => {
        if (!live) return;
        if (res.status === 401) setState("signed_out");
        else if (!res.ok || (!Array.isArray(body?.questions) && !body?.learn)) setState("missing");
        else {
          setData(body);
          setState("ready");
        }
      })
      .catch(() => live && setState("missing"));
    return () => {
      live = false;
    };
  }, [id]);

  async function handIn(answers: Array<{ id: string; response: string }>): Promise<RunnerResult> {
    const res = await fetch(`/api/homework/${encodeURIComponent(id)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || "Could not hand in your homework. Try again.");
    return body;
  }

  const doneBefore = !!data && !data.learn && data.attempts > 0 && !started;
  const nextSkill = data?.learn?.skills.find((sk) => !sk.starred)?.skill ?? data?.learn?.skills[0]?.skill;

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-indigo-50/40 to-white px-4 py-6 text-slate-900">
      <div className="mx-auto max-w-xl">
        <Link href={home} className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600">
          <ArrowLeft size={16} /> My homework
        </Link>
      </div>

      <div className="mt-5">
        {state === "loading" && (
          <div className="flex justify-center py-20">
            <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
          </div>
        )}

        {state === "signed_out" && (
          <Card title="Sign in first" body="Sign in to your class to do your homework.">
            <Link href={home === "/ks2" ? "/ks2/login" : "/join"} className="rounded-2xl bg-indigo-600 px-5 py-3 text-base font-bold text-white hover:bg-indigo-700">
              Sign in
            </Link>
          </Card>
        )}

        {state === "missing" && (
          <Card title="We could not find that homework" body="It may have been taken away by your teacher.">
            <Link href={home} className="rounded-2xl bg-indigo-600 px-5 py-3 text-base font-bold text-white hover:bg-indigo-700">
              Back to my homework
            </Link>
          </Card>
        )}

        {/* A skill to learn: the lesson is where the work is done. */}
        {state === "ready" && data?.learn && (
          <Card
            title={data.homework.title}
            body={
              data.learn.done
                ? "You have earned the star. Well done!"
                : data.learn.total === 1
                  ? "Work through the lesson, then pass the Mastery Quiz to earn the star."
                  : `Earn a star for each skill. You have ${data.learn.starred} of ${data.learn.total} so far.`
            }
          >
            <ul className="mb-1 w-full space-y-2 text-left">
              {data.learn.skills.map((sk) => (
                <li key={sk.skill} className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-lg font-semibold ${sk.starred ? "bg-amber-50 text-amber-900" : "bg-slate-50 text-slate-700"}`}>
                  <span aria-hidden>{sk.starred ? "⭐" : "⚪"}</span> {sk.skill}
                  <span className="sr-only">{sk.starred ? ": star earned" : ": star not earned yet"}</span>
                </li>
              ))}
            </ul>
            {data.homework.topicId && (
              <Link
                href={`/ks2/topic/${data.homework.topicId}${nextSkill ? `?skill=${encodeURIComponent(nextSkill)}` : ""}`}
                className="rounded-2xl bg-indigo-600 px-5 py-3 text-lg font-bold text-white hover:bg-indigo-700"
              >
                {data.learn.done ? "Open the lesson" : "Go to the lesson"}
              </Link>
            )}
          </Card>
        )}

        {state === "ready" && data && doneBefore && (
          <>
            <Card
              title={data.homework.title}
              body={`You have handed this in. Your best score is ${data.best?.score ?? 0} out of ${data.best?.total ?? data.questions.length}.`}
            >
              {data.review && (
                <button
                  type="button"
                  onClick={() => setShowAnswers((open) => !open)}
                  aria-expanded={showAnswers}
                  className="rounded-2xl border-2 border-indigo-200 bg-white px-5 py-3 text-base font-bold text-indigo-700 hover:bg-indigo-50"
                >
                  {showAnswers ? "Hide my answers" : "See my answers"}
                </button>
              )}
              {data.canTryAgain && (
                <button type="button" onClick={() => setStarted(true)} className="rounded-2xl border-2 border-indigo-200 bg-white px-5 py-3 text-base font-bold text-indigo-700 hover:bg-indigo-50">
                  Try it again
                </button>
              )}
              <Link href={home} className="rounded-2xl bg-indigo-600 px-5 py-3 text-base font-bold text-white hover:bg-indigo-700">
                Back to my homework
              </Link>
            </Card>

            {showAnswers && data.review && (
              <div className="mx-auto mt-4 max-w-xl">
                <p className="text-base font-bold text-slate-700">
                  {data.attempts > 1 ? `Your last go (number ${data.review.attemptNo}): ` : "Your answers: "}
                  {data.review.score} out of {data.review.total}
                </p>
                <ol className="mt-2 space-y-2.5">
                  {data.review.results.map((r, i) => (
                    <li key={r.id} className={`rounded-2xl border-2 px-4 py-3 ${r.correct ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50"}`}>
                      <p className="text-lg font-semibold text-slate-900">
                        <span aria-hidden>{r.correct ? "✅ " : "❌ "}</span>
                        {i + 1}. {r.question}
                      </p>
                      <p className="mt-1 text-base text-slate-700">
                        You wrote: <span className="font-semibold">{r.response || "nothing"}</span>
                        <span className="sr-only">{r.correct ? " (right)" : " (wrong)"}</span>
                      </p>
                      {!r.correct && (
                        <p className="text-base text-slate-700">
                          The answer: <span className="font-semibold text-emerald-700">{r.answer}</span>
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </>
        )}

        {state === "ready" && data && !data.learn && !doneBefore && (
          <HomeworkRunner title={data.homework.title} questions={data.questions} onSubmit={handIn} onDone={() => router.push(home)} />
        )}
      </div>
    </div>
  );
}

function Card({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-xl rounded-3xl bg-white p-7 text-center shadow-sm ring-1 ring-indigo-100">
      <p className="text-xl font-extrabold text-slate-900">{title}</p>
      <p className="mt-2 text-slate-600">{body}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}

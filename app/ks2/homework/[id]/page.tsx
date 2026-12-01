"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import HomeworkRunner, { type RunnerQuestion, type RunnerResult } from "@/components/homework/HomeworkRunner";

interface Data {
  homework: { id: string; title: string; topicName: string; dueDate: string | null };
  questions: RunnerQuestion[];
  attempts: number;
  best: { score: number; total: number } | null;
  canTryAgain: boolean;
}

type State = "loading" | "ready" | "signed_out" | "missing";

/** A pupil doing one piece of homework. */
export default function PupilHomeworkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [state, setState] = useState<State>("loading");
  const [data, setData] = useState<Data | null>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(`/api/homework/${encodeURIComponent(id)}`)
      .then(async (res) => ({ res, body: await res.json().catch(() => null) }))
      .then(({ res, body }) => {
        if (!live) return;
        if (res.status === 401) setState("signed_out");
        else if (!res.ok || !Array.isArray(body?.questions)) setState("missing");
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

  const doneBefore = !!data && data.attempts > 0 && !started;

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-indigo-50/40 to-white px-4 py-6 text-slate-900">
      <div className="mx-auto max-w-xl">
        <Link href="/ks2" className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600">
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
            <Link href="/ks2/login" className="rounded-2xl bg-indigo-600 px-5 py-3 text-base font-bold text-white hover:bg-indigo-700">
              Sign in
            </Link>
          </Card>
        )}

        {state === "missing" && (
          <Card title="We could not find that homework" body="It may have been taken away by your teacher.">
            <Link href="/ks2" className="rounded-2xl bg-indigo-600 px-5 py-3 text-base font-bold text-white hover:bg-indigo-700">
              Back to my homework
            </Link>
          </Card>
        )}

        {state === "ready" && data && doneBefore && (
          <Card
            title={data.homework.title}
            body={`You have handed this in. Your best score is ${data.best?.score ?? 0} out of ${data.best?.total ?? data.questions.length}.`}
          >
            {data.canTryAgain && (
              <button type="button" onClick={() => setStarted(true)} className="rounded-2xl border-2 border-indigo-200 bg-white px-5 py-3 text-base font-bold text-indigo-700 hover:bg-indigo-50">
                Try it again
              </button>
            )}
            <Link href="/ks2" className="rounded-2xl bg-indigo-600 px-5 py-3 text-base font-bold text-white hover:bg-indigo-700">
              Back to my homework
            </Link>
          </Card>
        )}

        {state === "ready" && data && !doneBefore && (
          <HomeworkRunner title={data.homework.title} questions={data.questions} onSubmit={handIn} onDone={() => router.push("/ks2")} />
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

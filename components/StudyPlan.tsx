"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Circle, Clock, Compass, Flame, Sparkles, Sprout } from "lucide-react";
import type { PlanTask, StudyPlan as Plan, TaskKind } from "@/lib/study-plan";

type Load = { kind: "loading" } | { kind: "none" } | { kind: "signed-out" } | { kind: "ready"; plan: Plan };

const KIND: Record<TaskKind, { Icon: typeof Circle; tone: string; label: string }> = {
  help: { Icon: AlertTriangle, tone: "text-red-600 bg-red-50", label: "Needs help" },
  review: { Icon: Clock, tone: "text-amber-600 bg-amber-50", label: "Refresher" },
  practise: { Icon: Sprout, tone: "text-blue-600 bg-blue-50", label: "Practise" },
  new: { Icon: Sparkles, tone: "text-indigo-600 bg-indigo-50", label: "New" },
  start: { Icon: Compass, tone: "text-indigo-600 bg-indigo-50", label: "Start here" },
};

function Task({ task }: { task: PlanTask }) {
  const { Icon, tone, label } = KIND[task.kind];
  return (
    <li className={`flex gap-3 rounded-xl border p-3 ${task.complete ? "border-green-200 bg-green-50/50" : "border-gray-200 bg-white"}`}>
      <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${task.complete ? "text-green-600 bg-green-100" : tone}`}>
        {task.complete ? <CheckCircle2 size={18} /> : <Icon size={17} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500">{label}</span>
        <span className={`block font-semibold ${task.complete ? "text-gray-500 line-through" : "text-gray-900"}`}>{task.title}</span>
        <span className="block text-sm text-gray-600">{task.detail}</span>
        {task.kind !== "start" && (
          <span className="mt-2 flex items-center gap-2" aria-label={`${task.done} of ${task.target} answered`}>
            <span className="h-1.5 w-28 overflow-hidden rounded-full bg-gray-100">
              <span className="block h-full rounded-full bg-green-500" style={{ width: `${(task.done / task.target) * 100}%` }} />
            </span>
            <span className="text-xs text-gray-500">
              {task.done} of {task.target}
            </span>
          </span>
        )}
      </span>
      {!task.complete && (
        <Link href={task.href} className="self-center shrink-0 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
          {task.done > 0 ? "Carry on" : "Start"}
        </Link>
      )}
    </li>
  );
}

/**
 * Today's study plan: a few tasks made from the student's learning record,
 * ticked off by their answers today. `compact` is for the top of another page.
 */
export default function StudyPlan({ compact = false }: { compact?: boolean }) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        // The level the student chose (the tutor's level picker): an A-level student with no answers starts at the A-level check-in.
        let alevel = false;
        try {
          alevel = localStorage.getItem("mathrix_tier") === "A-Level";
        } catch {
          /* storage blocked */
        }
        const res = await fetch(alevel ? "/api/study-plan?level=A-Level" : "/api/study-plan", { cache: "no-store" });
        if (cancelled) return;
        if (res.status === 401) return setLoad({ kind: "signed-out" });
        const data = res.ok ? await res.json() : null;
        if (cancelled) return;
        if (!data || data.setupNeeded || !data.plan || data.plan.tasks.length === 0) setLoad({ kind: "none" });
        else setLoad({ kind: "ready", plan: data.plan as Plan });
      } catch {
        if (!cancelled) setLoad({ kind: "none" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (load.kind === "signed-out" && !compact) {
    return (
      <div className="rounded-2xl border border-gray-200 p-6 text-center">
        <p className="text-gray-700">Sign in to get a study plan made from your answers.</p>
        <Link href="/" className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700">
          Sign in
        </Link>
      </div>
    );
  }
  if (load.kind !== "ready") return null;

  const { plan } = load;
  const finished = plan.tasks.filter((t) => t.complete).length;
  const allDone = finished === plan.tasks.length;

  return (
    <section className={compact ? "mb-10" : ""} aria-labelledby="study-plan-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="study-plan-heading" className={`${compact ? "text-lg" : "text-xl"} font-semibold text-gray-900`}>
            Today&apos;s plan
          </h2>
          <p className="text-sm text-gray-500">
            {allDone
              ? "All done for today. Brilliant work: come back tomorrow for a new plan."
              : `${finished} of ${plan.tasks.length} done · made from your answers, and it updates as you go.`}
          </p>
        </div>
        {plan.streak > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-sm font-semibold text-orange-700">
            <Flame size={15} /> {plan.streak} day{plan.streak === 1 ? "" : "s"} in a row
          </span>
        )}
      </div>
      <ol className="mt-4 space-y-2.5">
        {plan.tasks.map((task, i) => (
          <Task key={`${task.kind}-${task.topicKey ?? i}`} task={task} />
        ))}
      </ol>
      {compact && (
        <Link href="/plan" className="mt-3 inline-block text-sm font-semibold text-indigo-600 hover:text-indigo-800">
          Open today&apos;s plan
        </Link>
      )}
    </section>
  );
}

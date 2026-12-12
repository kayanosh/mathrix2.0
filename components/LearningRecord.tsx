"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, Sprout } from "lucide-react";
import type { TopicStatus, TopicSummary } from "@/lib/learning-record";

interface RecordTopic extends TopicSummary {
  name: string;
  level: string;
  href: string;
}

type Load = { kind: "loading" } | { kind: "none" } | { kind: "ready"; topics: RecordTopic[] };

const GROUPS: { status: TopicStatus; title: string; blurb: string; Icon: typeof AlertTriangle; tone: string }[] = [
  {
    status: "struggling",
    title: "Needs help now",
    blurb: "Most recent answers here were wrong. Go back over the method with Mr Mathrix, then try a few easier questions.",
    Icon: AlertTriangle,
    tone: "border-red-200 bg-red-50 text-red-800",
  },
  {
    status: "review",
    title: "Due for a refresher",
    blurb: "You had these, but it's been a while. A few questions now stops them slipping.",
    Icon: Clock,
    tone: "border-amber-200 bg-amber-50 text-amber-800",
  },
  {
    status: "learning",
    title: "Getting there",
    blurb: "Keep practising until most answers come out right.",
    Icon: Sprout,
    tone: "border-blue-200 bg-blue-50 text-blue-800",
  },
  {
    status: "secure",
    title: "Secure",
    blurb: "Most recent answers right. These will come back for a refresher later.",
    Icon: CheckCircle2,
    tone: "border-green-200 bg-green-50 text-green-800",
  },
];

function ago(iso: string): string {
  const days = Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  return weeks === 1 ? "a week ago" : `${weeks} weeks ago`;
}

/**
 * The student's learning record on the progress page: every topic they have
 * answered questions on, anywhere on Mathrix and on any device, grouped by
 * what to do next.
 */
export default function LearningRecord() {
  const [load, setLoad] = useState<Load>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/learning-record", { cache: "no-store" });
        const data = res.ok ? await res.json() : null;
        if (cancelled) return;
        if (!data || data.setupNeeded || !Array.isArray(data.topics) || data.topics.length === 0) setLoad({ kind: "none" });
        else setLoad({ kind: "ready", topics: data.topics as RecordTopic[] });
      } catch {
        if (!cancelled) setLoad({ kind: "none" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (load.kind !== "ready") return null;
  const { topics } = load;
  const count = (s: TopicStatus) => topics.filter((t) => t.status === s).length;

  return (
    <section className="mb-10" aria-labelledby="learning-record-heading">
      <h2 id="learning-record-heading" className="text-lg font-semibold text-gray-900">
        Your learning record
      </h2>
      <p className="mt-1 text-sm text-gray-500">
        Every topic you&apos;ve answered questions on, on any device: topics by grade, the grade test, the question bank and KS2.
      </p>

      <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Topics practised", value: topics.length },
          { label: "Secure", value: count("secure") },
          { label: "Due a refresher", value: count("review") },
          { label: "Need help", value: count("struggling") },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-gray-200 p-3">
            <dt className="text-xs text-gray-500">{s.label}</dt>
            <dd className="text-2xl font-bold text-gray-900">{s.value}</dd>
          </div>
        ))}
      </dl>

      {GROUPS.map(({ status, title, blurb, Icon, tone }) => {
        const list = topics.filter((t) => t.status === status);
        if (list.length === 0) return null;
        return (
          <div key={status} className={`mt-5 rounded-2xl border p-4 ${tone}`}>
            <h3 className="flex items-center gap-2 font-semibold">
              <Icon size={18} /> {title} ({list.length})
            </h3>
            <p className="mt-1 text-sm opacity-90">{blurb}</p>
            <ul className="mt-3 divide-y divide-black/5 rounded-xl bg-white text-gray-900">
              {list.map((t) => (
                <li key={t.topicKey} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium truncate">{t.name}</span>
                    <span className="block text-xs text-gray-500">
                      {t.level} · {Math.round(t.recentAccuracy * 100)}% of the last {t.recentCount} right · {ago(t.lastAt)}
                    </span>
                  </span>
                  <Link href={t.href} className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">
                    {status === "secure" ? "Practise" : status === "struggling" ? "Get help" : "Practise now"}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}

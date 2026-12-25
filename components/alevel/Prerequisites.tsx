import Link from "next/link";
import { prerequisitesOf } from "@/lib/alevel/prerequisites";

/** What to know before a topic: links to the earlier A-level topics and GCSE topics it builds on. */
export default function Prerequisites({ topicId, title = "Before you start" }: { topicId: string; title?: string }) {
  const { alevel, gcse } = prerequisitesOf(topicId);
  if (alevel.length + gcse.length === 0) return null;
  const chip = "inline-block rounded-full bg-white px-3 py-1 text-sm font-medium text-gray-700 ring-1 ring-gray-200 hover:text-indigo-700 hover:ring-indigo-300";
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4">
      <h2 className="text-sm font-bold text-gray-900">{title}</h2>
      <p className="mt-1 text-sm text-gray-600">This topic builds on these. If one feels shaky, go back to it first.</p>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {alevel.map((t) => (
          <li key={t.id}>
            <Link href={`/a-level/revision/${t.id}`} className={chip}>
              {t.name}
            </Link>
          </li>
        ))}
        {gcse.map((t) => (
          <li key={t.id}>
            <Link href={`/grades/${t.id}`} className={chip}>
              {t.name} <span className="text-xs text-gray-400">GCSE</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

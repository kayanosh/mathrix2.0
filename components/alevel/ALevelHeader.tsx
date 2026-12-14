import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** The course's main parts, linked from the top of every A-level page. */
const COURSE_LINKS = [
  { href: "/a-level/topics", label: "Topics" },
  { href: "/a-level/mocks", label: "Mocks" },
  { href: "/a-level/past-papers", label: "Past papers" },
  { href: "/a-level/formulae", label: "Formulae" },
];

/** The top of every A-level page. */
export default function ALevelHeader({ back = { href: "/", label: "Back to Mathrix" } }: { back?: { href: string; label: string } }) {
  return (
    <header className="print-hide border-b border-gray-100 px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
      <Link href={back.href} className="flex min-h-[44px] shrink-0 items-center gap-2 text-[15px] text-blue-600 hover:text-blue-700 font-semibold">
        <ArrowLeft size={16} /> {back.label}
      </Link>
      <nav aria-label="A-level Maths" className="hidden md:flex items-center gap-1">
        {COURSE_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900">
            {l.label}
          </Link>
        ))}
      </nav>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Mathrix" className="h-6 sm:h-8" />
    </header>
  );
}

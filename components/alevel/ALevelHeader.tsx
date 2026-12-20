"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/** The course's main parts, linked from the top of every A-level page. */
const COURSE_LINKS = [
  { href: "/a-level/topics", label: "Topics" },
  { href: "/a-level/grades", label: "By grade" },
  { href: "/a-level/revision", label: "Revision" },
  { href: "/a-level/mocks", label: "Mocks" },
  { href: "/a-level/past-papers", label: "Past papers" },
  { href: "/a-level/formulae", label: "Formulae" },
];

/** The top of every A-level page: back, the course's parts (the current one marked), and the logo. On a phone the parts scroll in a row underneath. */
export default function ALevelHeader({ back = { href: "/", label: "Back to Mathrix" } }: { back?: { href: string; label: string } }) {
  const path = usePathname() ?? "";
  const links = COURSE_LINKS.map((l) => {
    const here = path === l.href || path.startsWith(`${l.href}/`);
    return (
      <Link
        key={l.href}
        href={l.href}
        aria-current={here ? "page" : undefined}
        className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
          here ? "bg-indigo-50 text-indigo-700" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
        }`}
      >
        {l.label}
      </Link>
    );
  });
  return (
    <header className="print-hide sticky top-0 z-30 border-b border-gray-100 bg-white/95 backdrop-blur">
      <div className="px-4 sm:px-8 py-3 flex items-center justify-between gap-4">
        <Link href={back.href} className="flex min-h-[44px] shrink-0 items-center gap-2 text-[15px] text-blue-600 hover:text-blue-700 font-semibold">
          <ArrowLeft size={16} /> {back.label}
        </Link>
        <nav aria-label="A-level Maths" className="hidden lg:flex items-center gap-1">
          {links}
        </nav>
        <Link href="/a-level" aria-label="A-level Maths home" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Mathrix" className="h-6 sm:h-8" />
        </Link>
      </div>
      {/* On a phone the parts scroll sideways; the fade at the edge says there are more. */}
      <div className="relative lg:hidden">
        <nav aria-label="A-level Maths" className="flex gap-1 overflow-x-auto px-3 pb-2 pr-10 [scrollbar-width:none]">
          {links}
        </nav>
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white to-transparent" />
      </div>
    </header>
  );
}

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** The top of every A-level page. */
export default function ALevelHeader({ back = { href: "/", label: "Back to Mathrix" } }: { back?: { href: string; label: string } }) {
  return (
    <header className="print-hide border-b border-gray-100 px-4 sm:px-8 py-4 flex items-center justify-between">
      <Link href={back.href} className="flex min-h-[44px] items-center gap-2 text-[15px] text-blue-600 hover:text-blue-700 font-semibold">
        <ArrowLeft size={16} /> {back.label}
      </Link>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Mathrix" className="h-6 sm:h-8" />
    </header>
  );
}

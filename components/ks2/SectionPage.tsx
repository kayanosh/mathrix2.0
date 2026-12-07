"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, GraduationCap, TrendingUp } from "lucide-react";
import { KS2_SECTIONS, type KS2Section } from "@/lib/ks2";
import SectionBrowser from "@/components/ks2/SectionBrowser";

const SECTION_EMOJI: Record<KS2Section, string> = {
  curriculum: "📚",
  sats: "📝",
  eleven_plus: "🎯",
};

interface Props {
  section: KS2Section;
}

export default function SectionPage({ section }: Props) {
  const meta = KS2_SECTIONS.find((s) => s.id === section);
  const [school, setSchool] = useState<{ name: string } | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((me) => live && setSchool(me?.school ?? null))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const title =
    section === "curriculum" && school ? `${school.name} · ${meta?.label ?? "Curriculum"}` : meta?.label ?? "KS2";

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/60 to-white text-gray-900">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4">
        <Link href="/" className="flex min-h-[44px] items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center">
            <GraduationCap size={16} className="text-white" />
          </div>
          <span className="font-bold text-gray-900">Mathrix · KS2</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/ks2/progress" className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-white px-4 text-[15px] font-bold text-indigo-600 shadow-sm ring-1 ring-indigo-100 hover:ring-indigo-300 transition-all">
            <TrendingUp size={14} /> My Progress
          </Link>
          <Link href="/" className="flex min-h-[44px] items-center rounded-full px-3.5 text-[15px] font-semibold text-gray-500 hover:text-gray-900 transition-colors">
            Home
          </Link>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 pb-16">
        <Link href="/ks2" className="inline-flex min-h-[44px] items-center gap-1.5 text-base text-indigo-600 hover:text-indigo-800 font-bold mb-3">
          <ArrowLeft size={16} /> Back to KS2
        </Link>

        {/* Header */}
        <div className="flex items-center gap-3 mb-2">
          <span className="text-3xl">{SECTION_EMOJI[section]}</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{title}</h1>
        </div>
        <p className="text-gray-500 mb-6 text-lg">{meta?.blurb}</p>

        <SectionBrowser section={section} />
      </main>
    </div>
  );
}

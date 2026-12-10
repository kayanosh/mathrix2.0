import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Patrick_Hand, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

// The one hand Mr Mathrix writes in, everywhere: the answer on the chat's
// paper and the narrated whiteboard lesson alike. Open, even letters that read
// easily at length; Caveat, which the lesson used to be written in, was too
// cramped for a page of working. It reaches the page as --font-hand, set on
// <html> below: written in globals.css, the build dropped it, as Tailwind
// treats --font-* names as its own.
const paperHand = Patrick_Hand({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-paper",
  display: "swap",
});

// The site's typeface. Until now the page asked for "Inter" without loading it,
// so every device showed its own system font: one look on a Mac, another on a
// school Chromebook, another on Windows. This one is served with the site, has
// real bold weights, and is the same everywhere. Handwriting is kept for where
// the teacher is writing.
const brand = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-brand",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mathrix — AI Tutor for GCSE & A-Level",
  description:
    "Step-by-step AI tutoring for GCSE and A-Level students. Visual algebra, worked examples, and exam-focused explanations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`h-full ${paperHand.variable} ${brand.variable}`}
      style={{ "--font-hand": "var(--font-paper), 'Segoe Print', 'Bradley Hand', cursive" } as CSSProperties}
    >
      <body className="h-full bg-white text-gray-900 antialiased">
        {children}
      </body>
    </html>
  );
}

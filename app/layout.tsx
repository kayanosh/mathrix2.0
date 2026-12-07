import type { Metadata } from "next";
import { Caveat, Patrick_Hand, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
  display: "swap",
});

// The hand an answer is written in on the chat's paper: handwriting, but with
// open, even letters that read easily at length. Caveat is too cramped for a
// page of working.
const paperHand = Patrick_Hand({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-paper",
  display: "swap",
});

// The site's typeface. Until now the page asked for "Inter" without loading it,
// so every device showed its own system font: one look on a Mac, another on a
// school Chromebook, another on Windows. This one is served with the site, has
// real bold weights, and is the same everywhere. Handwriting (Caveat) is kept
// for the whiteboard lesson, where a teacher is writing.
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
    <html lang="en" className={`h-full ${caveat.variable} ${paperHand.variable} ${brand.variable}`}>
      <body className="h-full bg-white text-gray-900 antialiased">
        {children}
      </body>
    </html>
  );
}

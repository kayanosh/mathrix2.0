"use client";

import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";

export type PageState = "loading" | "ready" | "signed_out" | "forbidden" | "setup" | "missing";

interface Props {
  title: string;
  back: { href: string; label: string };
  state: PageState;
  /** Links shown on the right of the bar. */
  actions?: React.ReactNode;
  wide?: boolean;
  /** What to say to someone who is signed in but not allowed here. */
  forbiddenText?: string;
  /** What to say when the database script this page needs has not been run. */
  setupText?: string;
  children: React.ReactNode;
}

/** What a response's status means for the page showing it. */
export function stateFor(status: number, body: { setupNeeded?: boolean } | null): PageState {
  if (status === 401) return "signed_out";
  if (status === 403) return "forbidden";
  if (status === 503 && body?.setupNeeded) return "setup";
  if (status === 404) return "missing";
  return "ready";
}

/** The frame every teacher page sits in, and what it says when the page cannot be shown. */
export default function TeacherShell({ title, back, state, actions, wide = false, forbiddenText, setupText, children }: Props) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <nav className="print-hide flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6">
        <Link href={back.href} className="flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800">
          <ArrowLeft size={16} /> {back.label}
        </Link>
        <p className="hidden truncate text-sm font-bold text-slate-700 sm:block">{title}</p>
        <div className="flex items-center gap-2">{actions}</div>
      </nav>

      <main className={`mx-auto px-4 py-7 sm:px-6 ${wide ? "max-w-6xl" : "max-w-4xl"}`}>
        {state === "loading" && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
          </div>
        )}
        {state === "signed_out" && (
          <Notice title="Sign in first" body="Sign in with your teacher account, then come back to this page.">
            <Link href="/" className="font-semibold text-indigo-600 hover:underline">
              Go to sign in
            </Link>
          </Notice>
        )}
        {state === "forbidden" && (
          <Notice
            title={forbiddenText ? "Not for this account" : "Teacher access only"}
            body={
              forbiddenText ??
              "Your account has not been approved as a teacher yet. Ask the person who runs Mathrix for your school to approve the email you signed in with."
            }
          />
        )}
        {state === "setup" && (
          <Notice
            title={setupText ? "Not switched on yet" : "Homework is not switched on yet"}
            body={
              setupText ??
              "The database needs one script run before classes and homework can be used: scripts/sql/homework.sql, in the Supabase SQL editor."
            }
          />
        )}
        {state === "missing" && <Notice title="Not found" body="This page does not exist, or it belongs to another teacher." />}
        {state === "ready" && children}
      </main>
    </div>
  );
}

function Notice({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center">
      <p className="text-lg font-bold text-slate-900">{title}</p>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{body}</p>
      {children && <p className="mt-4 text-sm">{children}</p>}
    </div>
  );
}

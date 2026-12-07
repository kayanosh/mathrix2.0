"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";

interface Note {
  id: string;
  title: string;
  body: string | null;
  href: string | null;
  read: boolean;
  createdAt: string;
}

function ago(iso: string): string {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

/** The bell at the top of the site: new homework, reminders and school news. Shown to signed-in accounts. */
export default function NotificationBell() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const body = await fetch("/api/notifications", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    if (!body) return;
    setNotes(body.notifications ?? []);
    setUnread(body.unread ?? 0);
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load());
    // Look again every few minutes while the page is open.
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 180_000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  function markRead(ids: string[] | "all") {
    setNotes((list) => list.map((n) => (ids === "all" || ids.includes(n.id) ? { ...n, read: true } : n)));
    setUnread((count) => (ids === "all" ? 0 : Math.max(0, count - ids.filter((id) => notes.some((n) => n.id === id && !n.read)).length)));
    void fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ids === "all" ? { all: true } : { ids }),
    }).catch(() => undefined);
  }

  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative grid h-8 w-8 place-items-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800"
        aria-label={unread ? `Notifications: ${unread} new` : "Notifications"}
        aria-expanded={open}
      >
        <Bell size={17} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-80 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2.5">
            <p className="text-sm font-bold text-gray-900">Notifications</p>
            {unread > 0 && (
              <button type="button" onClick={() => markRead("all")} className="text-xs font-semibold text-indigo-600 hover:underline">
                Mark all read
              </button>
            )}
          </div>
          {notes.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-gray-500">Nothing yet. New homework will show here.</p>
          ) : (
            <ul className="max-h-96 divide-y divide-gray-100 overflow-y-auto">
              {notes.map((n) => {
                const inner = (
                  <>
                    <span className="flex items-start gap-2">
                      {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500" aria-label="New" />}
                      <span className={`text-sm ${n.read ? "text-gray-700" : "font-semibold text-gray-900"}`}>{n.title}</span>
                    </span>
                    {n.body && <span className="mt-0.5 block text-xs text-gray-500">{n.body}</span>}
                    <span className="mt-1 block text-[11px] text-gray-400">{ago(n.createdAt)}</span>
                  </>
                );
                return (
                  <li key={n.id}>
                    {n.href ? (
                      <Link
                        href={n.href}
                        onClick={() => {
                          if (!n.read) markRead([n.id]);
                          setOpen(false);
                        }}
                        className="block px-4 py-3 hover:bg-gray-50"
                      >
                        {inner}
                      </Link>
                    ) : (
                      <button type="button" onClick={() => !n.read && markRead([n.id])} className="block w-full px-4 py-3 text-left hover:bg-gray-50">
                        {inner}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <Link href="/homework" onClick={() => setOpen(false)} className="block border-t border-gray-100 px-4 py-2.5 text-center text-xs font-semibold text-indigo-600 hover:bg-gray-50">
            My homework
          </Link>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Shield } from "lucide-react";

/**
 * The way to the admin dashboard, shown only to the site's own admins.
 *
 * Hiding it is a courtesy, not the lock: the dashboard and its routes check
 * the caller is an admin on the server.
 */
export default function AdminLink({ className, onClick }: { className?: string; onClick?: () => void }) {
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    let live = true;
    fetch("/api/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((me) => live && setAdmin(me?.role === "admin"))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  if (!admin) return null;
  return (
    <Link
      href="/admin/dashboard"
      onClick={onClick}
      className={
        className ??
        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 transition-colors"
      }
    >
      <Shield size={14} /> Admin
    </Link>
  );
}

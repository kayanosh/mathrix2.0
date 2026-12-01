"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { UserCheck } from "lucide-react";

/**
 * The way to the page where teachers are approved. Shown to admins only.
 *
 * Hiding it is a courtesy, not the lock: the page and its route both check the
 * caller is an admin on the server.
 */
export default function AdminTeachersLink({ className }: { className?: string }) {
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    let live = true;
    fetch("/api/me")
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
      href="/admin/teachers"
      className={
        className ??
        "inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
      }
    >
      <UserCheck size={14} /> Approve teachers
    </Link>
  );
}

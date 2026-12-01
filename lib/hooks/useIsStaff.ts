"use client";

import { useEffect, useState } from "react";

/**
 * Whether the person looking is a teacher or other member of staff.
 *
 * For showing or hiding a teacher's controls (print, answer key) only. It is
 * never what keeps answers from a pupil: that is done on the server. Until the
 * answer comes back, and if it never does, the person is treated as a pupil.
 */
export function useIsStaff(): boolean {
  const [isStaff, setIsStaff] = useState(false);
  useEffect(() => {
    let live = true;
    fetch("/api/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((me) => live && setIsStaff(!!me?.isStaff))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return isStaff;
}

/**
 * Where someone goes once they have signed in, from what they said they are.
 *
 *   in a school whose licence is live   its KS2 pages, or the GCSE pages
 *   said "school", but in no school     /school, which says how to join or sign one up
 *   a student in no school              wherever they were (null)
 *
 * Browser only: it asks /api/me, which reads the session cookie.
 */
export type SignInAs = "school" | "student";

export async function placeAfterSignIn(as: SignInAs | null): Promise<string | null> {
  const me = await fetch("/api/me", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  const school = me?.school as { stage?: string; access?: boolean } | null | undefined;
  if (school?.access) return school.stage === "ks2" ? "/ks2" : "/gcse";
  if (as === "school" || school) return "/school";
  return null;
}

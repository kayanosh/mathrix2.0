/**
 * The live lessons: Mr Mathrix streams on YouTube, as an Unlisted stream, and
 * the stream is shown on /live to the Unlimited plan only.
 *
 * Unlisted: the stream is not on the channel, in search or in recommendations,
 * so only someone with its link can watch. The link is never sent to anyone
 * who may not watch (app/api/live/route.ts), and the table that holds it can
 * only be read with the service role (scripts/sql/live-streams.sql). Each day
 * is a new stream with a new link, so a link passed on works for one lesson.
 *
 * YouTube keeps the recording, so a past lesson can be watched again.
 */

export const LIVE_TIME_ZONE = "Europe/London";
/** How long after its start a stream counts as on now. A lesson is an hour; this leaves room for a late start. */
export const LIVE_WINDOW_MINUTES = 90;

/**
 * The video id from anything a YouTube link can look like: a live link
 * (youtube.com/live/ID), a watch link, a share link (youtu.be/ID), an embed
 * link, a Studio link, or the id alone. Null when it is not one.
 */
export function youtubeId(input: string): string | null {
  const text = String(input ?? "").trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(text)) return text;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\./, "");
  const fit = (id: string | null | undefined) => (id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null);
  if (host === "youtu.be") return fit(url.pathname.split("/")[1]);
  if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "studio.youtube.com") {
    const v = fit(url.searchParams.get("v"));
    if (v) return v;
    const [, first, second] = url.pathname.split("/");
    if (["live", "embed", "shorts", "v", "video"].includes(first)) return fit(second);
  }
  return null;
}

export type StreamState = "upcoming" | "live" | "recorded";

export function streamState(startsAt: string, now: Date): StreamState {
  const start = Date.parse(startsAt);
  const t = now.getTime();
  if (t < start) return "upcoming";
  if (t < start + LIVE_WINDOW_MINUTES * 60_000) return "live";
  return "recorded";
}

/** "Thursday 3 December, 6:00pm" in UK time. */
export function streamTimeLabel(startsAt: string): string {
  const d = new Date(startsAt);
  const day = new Intl.DateTimeFormat("en-GB", {
    timeZone: LIVE_TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: LIVE_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(d)
    .replace(/\s/g, "")
    .toLowerCase();
  return `${day}, ${time}`;
}

/** "in 2 hours 5 minutes" */
export function waitLabel(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60);
  const rest = m % 60;
  const hours = h ? `${h} hour${h === 1 ? "" : "s"}` : "";
  const mins = rest ? `${rest} minute${rest === 1 ? "" : "s"}` : "";
  return [hours, mins].filter(Boolean).join(" ") || "less than a minute";
}

export interface StreamRow {
  id: string;
  starts_at: string;
  topic: string;
  youtube_id: string;
}

/**
 * The stream to show at the top (on now, or the next one) and the recordings
 * below it, newest first.
 */
export function arrangeStreams<T extends { starts_at: string }>(rows: T[], now: Date): { current: T | null; recorded: T[] } {
  const sorted = [...rows].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const notOver = sorted.filter((r) => streamState(r.starts_at, now) !== "recorded");
  const recorded = sorted.filter((r) => streamState(r.starts_at, now) === "recorded").reverse();
  return { current: notOver[0] ?? null, recorded };
}

/** How many past lessons members can watch again. */
export const RECORDINGS_SHOWN = 10;

/** "20261211T180000Z": a time as calendars want it, in UTC. */
function calendarStamp(ms: number): string {
  return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** A lesson is an hour. */
const LESSON_MINUTES = 60;

/**
 * An .ics file for one lesson. It points to /live, never to the YouTube
 * stream: the stream's link is for members only, and a calendar entry gets
 * forwarded.
 */
export function lessonCalendarFile(lesson: { id: string; topic: string; startsAt: string }, origin: string): string {
  const start = Date.parse(lesson.startsAt);
  const watch = `${origin.replace(/\/$/, "")}/live`;
  // Commas, semicolons and backslashes are special in .ics text.
  const text = (s: string) => s.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mathrix//Live lessons//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:live-${lesson.id}@mathrix.co.uk`,
    `DTSTAMP:${calendarStamp(Date.now())}`,
    `DTSTART:${calendarStamp(start)}`,
    `DTEND:${calendarStamp(start + LESSON_MINUTES * 60_000)}`,
    `SUMMARY:${text(`Mathrix live lesson: ${lesson.topic}`)}`,
    `DESCRIPTION:${text(`Live with Mr Mathrix. Watch at ${watch}`)}`,
    `URL:${watch}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT15M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${text(`Live lesson in 15 minutes: ${lesson.topic}`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/** The same lesson as a Google Calendar "add event" link. */
export function lessonGoogleCalendarUrl(lesson: { topic: string; startsAt: string }, origin: string): string {
  const start = Date.parse(lesson.startsAt);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Mathrix live lesson: ${lesson.topic}`,
    dates: `${calendarStamp(start)}/${calendarStamp(start + LESSON_MINUTES * 60_000)}`,
    details: `Live with Mr Mathrix. Watch at ${origin.replace(/\/$/, "")}/live`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Watching on YouTube itself: the app on a phone, or when the player here won't play. */
export function youtubeWatchUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
}

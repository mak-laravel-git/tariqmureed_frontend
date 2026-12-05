import { formatMoment } from "@/lib/moment";
import { siteTimezone } from "@/lib/site-timezone";

// Match times are shown in the visitor's own time zone: use <MatchTime> for those.

/** "Friday, 27 November 2026" for a calendar date such as "2026-11-27", which belongs to no time zone. */
export function formatCalendarDate(date: string): string {
  return formatMoment(date, "longDate", "UTC");
}

/** "June 2026", from an ISO date. */
export function formatCalendarMonth(date: string): string {
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(date));
}

/** The day of a match as "12 Nov 2026" (UTC), or nothing when it is not known. */
export function formatMatchDay(iso: string): string {
  const day = new Date(iso);

  return Number.isNaN(day.getTime())
    ? ""
    : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(day);
}

/** "18 June 2026" in the site editorial timezone. */
export function formatPublishedDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: siteTimezone,
  }).format(new Date(iso));
}

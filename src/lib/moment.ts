/**
 * Dates and times of matches, written the same way on the server and in the browser. Without a time zone the
 * one of whoever runs the code is used: in the browser, the visitor's own.
 */

export type MomentStyle =
  /** "04:00" */
  | "time"
  /** "04:00 EST" */
  | "timeZone"
  /** "4:00 AM EST" */
  | "time12Zone"
  /** "Fri 27 Nov" */
  | "date"
  /** "Friday, 27 November 2026" */
  | "longDate"
  /** "27 November 2026" */
  | "dateLong"
  /** "Fri 04:00 EST" */
  | "dayTimeZone";

function parts(date: Date, options: Intl.DateTimeFormatOptions, timeZone?: string): Record<string, string> {
  return Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { ...options, timeZone })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
}

/**
 * The short names people know their zone by, keyed by its full English name. `Intl` only abbreviates the
 * American ones, and initials would mislead elsewhere ("PST" is not Pakistan's), so they are listed.
 */
const ZONE_ABBREVIATIONS: Record<string, string> = {
  "Eastern Standard Time": "EST",
  "Eastern Daylight Time": "EDT",
  "Central Standard Time": "CST",
  "Central Daylight Time": "CDT",
  "Mountain Standard Time": "MST",
  "Mountain Daylight Time": "MDT",
  "Pacific Standard Time": "PST",
  "Pacific Daylight Time": "PDT",
  "Atlantic Standard Time": "AST",
  "Atlantic Daylight Time": "ADT",
  "Greenwich Mean Time": "GMT",
  "Coordinated Universal Time": "UTC",
  "British Summer Time": "BST",
  "Irish Standard Time": "IST",
  "Central European Standard Time": "CET",
  "Central European Summer Time": "CEST",
  "Eastern European Standard Time": "EET",
  "Eastern European Summer Time": "EEST",
  "Bangladesh Standard Time": "BDT",
  "India Standard Time": "IST",
  "Pakistan Standard Time": "PKT",
  "Nepal Time": "NPT",
  "Afghanistan Time": "AFT",
  "Gulf Standard Time": "GST",
  "Arabian Standard Time": "AST",
  "South Africa Standard Time": "SAST",
  "Central Africa Time": "CAT",
  "East Africa Time": "EAT",
  "West Africa Standard Time": "WAT",
  "Australian Eastern Standard Time": "AEST",
  "Australian Eastern Daylight Time": "AEDT",
  "Australian Central Standard Time": "ACST",
  "Australian Central Daylight Time": "ACDT",
  "Australian Western Standard Time": "AWST",
  "New Zealand Standard Time": "NZST",
  "New Zealand Daylight Time": "NZDT",
  "Singapore Standard Time": "SGT",
  "Malaysia Time": "MYT",
  "Hong Kong Standard Time": "HKT",
  "China Standard Time": "CST",
  "Japan Standard Time": "JST",
};

/** "Eastern Standard Time", as the time zone is called at that moment. */
function zoneFullName(date: Date, timeZone?: string): string {
  return (
    new Intl.DateTimeFormat("en-US", { timeZoneName: "long", timeZone })
      .formatToParts(date)
      .find((part) => part.type === "timeZoneName")?.value ?? ""
  );
}

/** "EST", or the offset ("GMT+4:30") for a zone without a well-known short name. */
function zoneShortName(date: Date, timeZone?: string): string {
  return ZONE_ABBREVIATIONS[zoneFullName(date, timeZone)] ?? parts(date, { timeZoneName: "shortOffset" }, timeZone).timeZoneName;
}

/** "EST (Eastern Standard Time)". */
export function zoneLabel(iso: string, timeZone?: string): string {
  const date = new Date(iso);

  return `${zoneShortName(date, timeZone)} (${zoneFullName(date, timeZone)})`;
}

export function formatMoment(iso: string, style: MomentStyle, timeZone?: string): string {
  const date = new Date(iso);
  const clock = () => parts(date, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }, timeZone);
  const time = () => `${clock().hour}:${clock().minute}`;
  const zone = () => zoneShortName(date, timeZone);

  switch (style) {
    case "time":
      return time();
    case "timeZone":
      return `${time()} ${zone()}`;
    case "time12Zone": {
      const twelve = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone }).format(date);

      return `${twelve} ${zone()}`;
    }
    case "date": {
      const day = parts(date, { weekday: "short", day: "numeric", month: "short" }, timeZone);

      return `${day.weekday} ${day.day} ${day.month}`;
    }
    case "longDate": {
      const day = parts(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }, timeZone);

      return `${day.weekday}, ${day.day} ${day.month} ${day.year}`;
    }
    case "dateLong": {
      const day = parts(date, { day: "numeric", month: "long", year: "numeric" }, timeZone);

      return `${day.day} ${day.month} ${day.year}`;
    }
    case "dayTimeZone":
      return `${parts(date, { weekday: "short" }, timeZone).weekday} ${time()} ${zone()}`;
  }
}

/** "2026-11-27": the calendar day the moment falls on in the time zone. */
export function calendarDay(iso: string, timeZone: string): string {
  const day = parts(new Date(iso), { year: "numeric", month: "2-digit", day: "2-digit" }, timeZone);

  return `${day.year}-${day.month}-${day.day}`;
}

export function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: value });

    return true;
  } catch {
    return false;
  }
}

/** The cookie in which the browser tells the server the visitor's time zone. */
export const TIMEZONE_COOKIE = "tmn_tz";

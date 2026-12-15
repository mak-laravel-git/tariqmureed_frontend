"use client";

import { useSyncExternalStore } from "react";

import { siteTimezone } from "@/lib/site-timezone";

interface TimeAgoProps {
  /** ISO 8601 timestamp. */
  iso: string;
  className?: string;
}

const MINUTE = 60_000;
const HOUR = 60;

/** Absolute calendar date, e.g. "5 Dec 2026": in the visitor's time zone in the browser, the site's on the server. */
function absoluteLabel(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone,
  }).format(new Date(iso));
}

/**
 * Hybrid label: relative under 24 hours, absolute Bangladesh date afterwards.
 */
function hybridLabel(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / MINUTE);

  if (minutes < 2) {
    return "just now";
  }
  if (minutes < HOUR) {
    return `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / HOUR);
  if (hours < 24) {
    return `${hours}h ago`;
  }

  return absoluteLabel(iso);
}

function serverLabel(iso: string): string {
  return absoluteLabel(iso, siteTimezone);
}

function subscribe(onChange: () => void): () => void {
  const timer = setInterval(onChange, MINUTE);
  return () => clearInterval(timer);
}

/**
 * Hybrid timestamp that stays correct after the page was cached:
 * the server renders a stable absolute date; the browser upgrades recent
 * times to a live relative label ("4h ago") and older ones keep the absolute date.
 */
export function TimeAgo({ iso, className }: TimeAgoProps) {
  const label = useSyncExternalStore(
    subscribe,
    () => hybridLabel(iso),
    () => serverLabel(iso),
  );

  return (
    <time dateTime={iso} className={className} suppressHydrationWarning>
      {label}
    </time>
  );
}

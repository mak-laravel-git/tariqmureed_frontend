"use client";

import { useSyncExternalStore } from "react";

import { cn } from "@/lib/cn";
import { zoneLabel } from "@/lib/moment";

const subscribe = () => () => {};

/** "Times are shown in EST (Eastern Standard Time)": names the visitor's zone once the browser knows it. */
export function ZoneNote({ className }: { className?: string }) {
  const label = useSyncExternalStore(
    subscribe,
    () => zoneLabel(new Date().toISOString()),
    () => "",
  );

  // The line keeps its height while empty, so nothing below it moves.
  return <p className={cn("min-h-4 text-xs leading-4 text-muted", className)}>{label && `Times are shown in ${label}`}</p>;
}

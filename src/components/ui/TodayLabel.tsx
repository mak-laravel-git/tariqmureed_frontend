"use client";

import { useSyncExternalStore } from "react";

import { calendarDay } from "@/lib/moment";

const subscribe = () => () => {};

/**
 * "Today" or "Upcoming", judged on the visitor's own calendar. The server cannot know it, so it writes its own
 * guess (`serverToday`) and the browser corrects it.
 */
export function TodayLabel({ iso, serverToday }: { iso: string; serverToday: boolean }) {
  const today = useSyncExternalStore(
    subscribe,
    () => {
      const own = Intl.DateTimeFormat().resolvedOptions().timeZone;

      return calendarDay(iso, own) === calendarDay(new Date().toISOString(), own);
    },
    () => serverToday,
  );

  return <>{today ? "Today" : "Upcoming"}</>;
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { TIMEZONE_COOKIE } from "@/lib/moment";

/**
 * Tells the server the visitor's time zone through a cookie. Draws nothing.
 *
 * - Given `used`, the zone the server arranged this page by (pages that split matches into days), it also asks
 *   for the page again when that was not the visitor's own.
 * - Without `used` (the site layout) it only keeps the cookie current, so every page after the first is built
 *   for the visitor's zone straight away.
 */
export function TimezoneSync({ used }: { used?: string }) {
  const router = useRouter();

  useEffect(() => {
    const own = Intl.DateTimeFormat().resolvedOptions().timeZone;

    if (!own) {
      return;
    }

    const cookie = `${TIMEZONE_COOKIE}=${encodeURIComponent(own)}`;
    const told = document.cookie.split("; ").includes(cookie);

    if (!told) {
      document.cookie = `${cookie}; path=/; max-age=31536000; SameSite=Lax`;
    }

    // Already told: the server cannot use this zone, so asking again would never end.
    if (used !== undefined && own !== used && !told) {
      router.refresh();
    }
  }, [router, used]);

  return null;
}

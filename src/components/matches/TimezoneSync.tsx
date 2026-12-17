"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { TIMEZONE_COOKIE } from "@/lib/moment";

/** Pages already asked for again, so a zone the server cannot use is not asked for without end. */
const asked = new Set<string>();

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

    document.cookie = `${TIMEZONE_COOKIE}=${encodeURIComponent(own)}; path=/; max-age=31536000; SameSite=Lax`;

    // Not decided by whether the cookie was there already: the layout's copy writes it before this one runs.
    const page = window.location.pathname;

    if (used !== undefined && own !== used && !asked.has(page)) {
      asked.add(page);
      router.refresh();
    }
  }, [router, used]);

  return null;
}

"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** The name of the other website that sent the visitor, or "" when they came directly or moved within this one. */
function cameFrom(): string {
  try {
    const host = new URL(document.referrer).hostname;

    return host === window.location.hostname ? "" : host;
  } catch {
    return "";
  }
}

/**
 * Reports every page a visitor opens, for the admin's Analytics page. No cookie is set, nothing is stored in the
 * browser, and only the address of the page (without "?...") and the referring website's name are sent.
 */
export function PageViewTracker() {
  const pathname = usePathname();
  const reported = useRef<string | null>(null);

  useEffect(() => {
    if (reported.current === pathname) {
      return;
    }

    // The referrer describes how the visitor arrived, so it belongs to the first page only.
    const source = reported.current === null ? cameFrom() : "";
    reported.current = pathname;

    navigator.sendBeacon("/api/visits", new URLSearchParams({ path: pathname, source }));
  }, [pathname]);

  return null;
}

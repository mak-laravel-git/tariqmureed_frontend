"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";

/** How long an advertisement has to be at least half on screen before it counts as seen. */
const SEEN_AFTER_MS = 1000;

function report(ad: number, event: "view" | "click"): void {
  // A beacon is still delivered when the click is already leaving the page.
  navigator.sendBeacon("/api/ad-events", new URLSearchParams({ ad: String(ad), event }));
}

interface AdTrackerProps {
  /** The advertisement's ID in the admin dashboard. */
  adId: number;
  className?: string;
  children: ReactNode;
}

/**
 * Counts how often an advertisement is seen and clicked, for the admin's Ad Performance page. No cookie is set and
 * nothing about the visitor is sent. Clicks inside a Google AdSense frame cannot (and must not) be watched.
 */
export function AdTracker({ adId, className, children }: AdTrackerProps) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = box.current;

    if (!element) {
      return;
    }

    let timer: number | undefined;
    const onScreen = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(timer);

        // An empty box (an AdSense unit that has not been filled) takes no height, and nothing was seen.
        if (entry.isIntersecting && entry.intersectionRect.height > 0) {
          timer = window.setTimeout(() => {
            stop();
            report(adId, "view");
          }, SEEN_AFTER_MS);
        }
      },
      { threshold: 0.5 },
    );
    // When the box changes size (the picture or the AdSense unit arrives) it is looked at again.
    const resized = new ResizeObserver(() => {
      onScreen.unobserve(element);
      onScreen.observe(element);
    });

    function stop(): void {
      window.clearTimeout(timer);
      onScreen.disconnect();
      resized.disconnect();
    }

    resized.observe(element);

    return stop;
  }, [adId]);

  // The main and the middle button follow a link; the right button only opens the menu.
  const countClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.button <= 1 && (event.target as Element).closest("a")) {
      report(adId, "click");
    }
  };

  return (
    <div ref={box} className={className} onClick={countClick} onAuxClick={countClick}>
      {children}
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/** The boxes already sent to Google. */
const requested = new WeakSet<HTMLElement>();

interface AdSenseUnitProps {
  /** Publisher ID ("ca-pub-…") from the website settings. */
  clientId: string;
  /** Ad unit (slot) ID from the AdSense account. */
  slot: string;
  /** The shape Google should choose: a wide strip or a box. */
  format: "horizontal" | "rectangle";
}

/**
 * A Google AdSense display unit. The AdSense script is only loaded once the visitor allows advertising (see
 * GoogleTags), so until then this stays an empty box; the request is queued and answered when the script arrives.
 */
export function AdSenseUnit({ clientId, slot, format }: AdSenseUnitProps) {
  const unit = useRef<HTMLModElement>(null);

  useEffect(() => {
    const box = unit.current;

    // A box is asked for once. Google marks one only after its script has run, so the box itself is remembered:
    // an effect that runs twice for the same box (React checking in development, a page shown again) must not
    // queue a second request, which AdSense answers with "all 'ins' elements already have ads".
    if (!box || box.dataset.adsbygoogleStatus || requested.has(box)) {
      return;
    }

    requested.add(box);

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense refuses a second request for the same box; nothing to do.
    }
  }, []);

  return (
    <ins
      ref={unit}
      className="adsbygoogle block w-full"
      style={{ display: "block" }}
      data-ad-client={clientId}
      data-ad-slot={slot}
      data-ad-format={format}
      data-full-width-responsive="true"
    />
  );
}

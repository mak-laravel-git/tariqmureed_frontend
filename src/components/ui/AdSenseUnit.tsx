"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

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
    // A page the visitor comes back to runs this again: a box Google has already handled is not asked for twice.
    if (unit.current?.dataset.adsbygoogleStatus) {
      return;
    }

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

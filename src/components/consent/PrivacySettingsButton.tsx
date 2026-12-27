"use client";

import { getConsentMode, openConsentSettings } from "@/lib/consent";

type FundingChoices = { showRevocationMessage?: () => void };

/**
 * Reopens the visitor's cookie choices. With Google's own message in charge (consent mode "google" in Website Settings)
 * it asks Google's Funding Choices script to show its revocation message. When that script is not on the page (Google
 * only loads it where a message is published for the visitor), the site's own settings dialog opens instead, so the
 * link never does nothing.
 */
function openPrivacySettings(): void {
  if (getConsentMode() === "google") {
    const googlefc = (window as unknown as { googlefc?: FundingChoices }).googlefc;

    if (typeof googlefc?.showRevocationMessage === "function") {
      googlefc.showRevocationMessage();

      return;
    }
  }

  openConsentSettings();
}

export function PrivacySettingsButton({ className, children = "Privacy settings" }: { className?: string; children?: React.ReactNode }) {
  return (
    <button type="button" onClick={openPrivacySettings} className={className}>
      {children}
    </button>
  );
}

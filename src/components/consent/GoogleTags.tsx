"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";

import {
  CONSENT_UNKNOWN,
  parseConsent,
  readConsentCookie,
  removeOwnDomainGoogleCookies,
  subscribeToConsent,
} from "@/lib/consent";

type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

/** Defines `gtag()` the way Google's snippet does (it queues `arguments` objects, not arrays). */
function ensureGtag(): Gtag {
  const dataLayer = (window.dataLayer ??= []);

  window.gtag ??= function gtag() {
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  };

  return window.gtag;
}

/**
 * The European Economic Area, the UK and Switzerland: where Google's consent message asks the visitor. In "google"
 * mode only these places start as "denied"; elsewhere no message appears, so a denial there would never be lifted.
 */
const CONSENT_MESSAGE_REGIONS = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV",
  "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "GB", "CH",
];

function signal(allowed: boolean): "granted" | "denied" {
  return allowed ? "granted" : "denied";
}

/** The campaign labels a link can carry ("?utm_source=…"), and the names Analytics reads them by. */
const CAMPAIGN_LABELS = {
  utm_id: "campaign_id",
  utm_source: "campaign_source",
  utm_medium: "campaign_medium",
  utm_campaign: "campaign_name",
  utm_term: "campaign_term",
  utm_content: "campaign_content",
};

/**
 * How the visitor arrived, without which Analytics calls every visit "Direct": the other website's name with no page
 * or query ("https://www.google.com/"), and the campaign labels of the link, sent apart from the page address.
 * A label that looks like an email address is left out.
 */
function arrivalDetails(): Record<string, string> {
  const details: Record<string, string> = { page_referrer: "" };

  try {
    const from = new URL(document.referrer);

    if (from.host !== window.location.host) {
      details.page_referrer = `${from.protocol}//${from.host}/`;
    }
  } catch {
    // No referrer: the visitor came directly.
  }

  const query = new URLSearchParams(window.location.search);

  for (const [label, name] of Object.entries(CAMPAIGN_LABELS)) {
    const value = query.get(label);

    if (value && !value.includes("@")) {
      details[name] = value;
    }
  }

  return details;
}

function subscribeToNothing(): () => void {
  return () => {};
}

/**
 * Whether this is a real visit to the website: the page is opened on the website's own address, and not by an
 * automated browser. Anyone can read the Measurement ID in the page and send it fake visits, and bots that open the
 * site in a headless browser run the Analytics tag; keeping the tag from starting in those cases keeps the figures
 * closer to the truth. Without a known address (siteHost empty) only the automated browsers are turned away.
 */
function isRealVisit(siteHost: string): boolean {
  if (navigator.webdriver) {
    return false;
  }

  if (siteHost === "") {
    return true;
  }

  const bare = siteHost.toLowerCase().replace(/^www\./, "");
  const host = window.location.hostname.toLowerCase();

  return host === bare || host === `www.${bare}`;
}

interface GoogleTagsProps {
  /** GA4 Measurement ID ("G-…") from Website Settings; empty loads no analytics. */
  gaMeasurementId: string;
  /** AdSense publisher ID ("ca-pub-…") from Website Settings; empty loads no ads. */
  adsenseClientId: string;
  /** The website's own host name ("tmnsport.com"): Analytics only starts on it. Empty: any host. */
  siteHost: string;
  /**
   * "builtin": this site's own banner decides, and no Google script is requested until the visitor
   * has said yes to that category. "google": the Google-certified "Privacy & messaging" message from
   * the AdSense account decides; the tags then load straight away, in "denied" mode where that message asks.
   */
  mode: "builtin" | "google";
}

/** Loads Google Analytics and AdSense only for the categories the visitor has allowed. */
export function GoogleTags({ gaMeasurementId, adsenseClientId, siteHost, mode }: GoogleTagsProps) {
  const googleManaged = mode === "google";
  const pathname = usePathname();
  const raw = useSyncExternalStore(subscribeToConsent, readConsentCookie, () => CONSENT_UNKNOWN);
  const consent = useMemo(() => parseConsent(raw), [raw]);

  const analyticsAllowed = googleManaged || consent?.analytics === true;
  const advertisingAllowed = googleManaged || consent?.advertising === true;
  // False while the page is built on the server, and settled in the browser.
  const realVisit = useSyncExternalStore(subscribeToNothing, () => isRealVisit(siteHost), () => false);
  const loadAnalytics = gaMeasurementId !== "" && analyticsAllowed && realVisit;
  // Ad code reads the full page address, and on search pages that address holds what the visitor typed.
  const queryPage = pathname.startsWith("/search");
  const loadAdvertising = adsenseClientId !== "" && advertisingAllowed && !queryPage;

  // After a withdrawal the page reloads without the scripts; clear what they left on our own domain.
  useEffect(() => {
    if (!googleManaged && consent) {
      removeOwnDomainGoogleCookies(consent);
    }
  }, [consent, googleManaged]);

  const started = useRef({ consentMode: false, analytics: false });

  useEffect(() => {
    if (!loadAnalytics && !loadAdvertising) {
      return;
    }

    const gtag = ensureGtag();
    const adsGranted = !googleManaged && consent?.advertising === true;
    const analyticsGranted = !googleManaged && consent?.analytics === true;

    // Consent Mode: the default must be queued before any other Google command.
    if (!started.current.consentMode) {
      gtag("consent", "default", {
        analytics_storage: signal(analyticsGranted),
        ad_storage: signal(adsGranted),
        ad_user_data: signal(adsGranted),
        ad_personalization: signal(adsGranted),
        // Gives Google's message half a second to report the visitor's saved choice before tags act.
        ...(googleManaged ? { region: CONSENT_MESSAGE_REGIONS, wait_for_update: 500 } : {}),
      });
      gtag("set", "ads_data_redaction", true);
      started.current.consentMode = true;
    } else if (!googleManaged) {
      gtag("consent", "update", {
        analytics_storage: signal(analyticsGranted),
        ad_storage: signal(adsGranted),
        ad_user_data: signal(adsGranted),
        ad_personalization: signal(adsGranted),
      });
    }

    if (loadAnalytics && !started.current.analytics) {
      // "set" reaches every Google event, including the ones the Google tag sends by itself. Its own "config"
      // settings are ignored where the tag is set to ignore a page's configuration, so what matters is set here.
      gtag("set", {
        page_location: `${window.location.origin}${window.location.pathname}`,
        ...arrivalDetails(),
        allow_google_signals: adsGranted,
        allow_ad_personalization_signals: adsGranted,
      });
      gtag("js", new Date());
      gtag("config", gaMeasurementId, { send_page_view: false });
      started.current.analytics = true;
    }
  }, [consent, loadAnalytics, loadAdvertising, googleManaged, gaMeasurementId]);

  // The page last counted, and its title.
  const counted = useRef<{ path: string; title: string } | null>(null);

  // Page addresses carry origin + path only: query strings (search terms) stay out. The Google tag counts the page
  // it starts on by itself; every page opened after that, inside the website, is counted here.
  // (Counting of "browser history changes" is switched off in the Analytics stream, or each would count twice.)
  useEffect(() => {
    if (!loadAnalytics || !started.current.analytics) {
      return;
    }

    // The first page keeps what the effect above set, including how the visitor arrived.
    if (counted.current === null || counted.current.path === pathname) {
      counted.current ??= { path: pathname, title: document.title };
      return;
    }

    const gtag = ensureGtag();
    const address = `${window.location.origin}${pathname}`;

    gtag("set", { page_location: address, page_referrer: "" });

    const previous = counted.current.title;
    const waitingSince = Date.now();
    let sent = false;

    const send = () => {
      sent = true;
      window.clearInterval(timer);
      counted.current = { path: pathname, title: document.title };
      gtag("event", "page_view", { page_location: address, page_referrer: "", page_title: document.title });
    };

    // The new page's title arrives a moment after its address.
    const timer = window.setInterval(() => {
      if ((document.title !== "" && document.title !== previous) || Date.now() - waitingSince > 2000) {
        send();
      }
    }, 100);

    return () => {
      // Left before the title arrived: the visit still counts.
      if (!sent) {
        send();
      }
    };
  }, [loadAnalytics, pathname]);

  // The AdSense library, which also places Auto ads. Added as a plain tag because AdSense rejects the extra
  // attribute next/script puts on its tags. Declared after the consent effect, so the defaults are queued first.
  useEffect(() => {
    if (!loadAdvertising || document.getElementById("google-adsense-library")) {
      return;
    }

    const script = document.createElement("script");
    script.id = "google-adsense-library";
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsenseClientId)}`;
    script.async = true;
    script.crossOrigin = "anonymous";
    document.head.appendChild(script);
  }, [loadAdvertising, adsenseClientId]);

  return (
    <>
      {loadAnalytics && (
        <Script
          id="google-analytics-library"
          src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaMeasurementId)}`}
          strategy="afterInteractive"
        />
      )}
    </>
  );
}

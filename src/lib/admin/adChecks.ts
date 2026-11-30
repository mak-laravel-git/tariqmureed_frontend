import "server-only";

import type { PublicSettings, SeoData } from "@/lib/api/types";

import type { GoogleAdsOverview } from "./types";

/** One line of the "ready for Google ads" list. "info" is for facts that Google sets no fixed target for. */
export interface AdCheck {
  label: string;
  status: "pass" | "fail" | "info";
  detail: string;
  fix?: { href: string; label: string };
}

/** What a page of the live website answers, or null when it cannot be opened. */
async function read(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10_000) });

    return response.ok ? await response.text() : null;
  } catch {
    return null;
  }
}

/** Site states as AdSense names them, in the words its own screens use. */
export const siteStates: Record<string, string> = {
  READY: "Approved",
  GETTING_READY: "Getting ready",
  NEEDS_ATTENTION: "Needs attention",
  REQUIRES_REVIEW: "Review not requested",
};

/** The website's entry among the sites of the AdSense account ("www." makes no difference). */
export function ownSite(overview: GoogleAdsOverview, site: string) {
  const host = new URL(site).hostname.replace(/^www\./, "");

  return overview.google?.sites?.find((entry) => entry.domain.replace(/^www\./, "") === host) ?? null;
}

/**
 * What AdSense needs from the website, each checked now: the saved settings, the files and pages visitors and Google
 * actually receive, and (once connected) Google's own decision.
 */
export async function runAdChecks(site: string, settings: PublicSettings, seo: SeoData, overview: GoogleAdsOverview): Promise<AdCheck[]> {
  const publisher = /^ca-pub-\d+$/.test(settings.adsenseClientId) ? settings.adsenseClientId : "";
  const required = [
    { path: "/privacy-policy", name: "Privacy Policy" },
    { path: "/about-us", name: "About Us" },
    { path: "/contact-us", name: "Contact Us" },
  ];
  const [adsTxt, home, ...pages] = await Promise.all([
    read(`${site}/ads.txt`),
    read(`${site}/`),
    ...required.map((page) => read(`${site}${page.path}`)),
  ]);
  const missing = required.filter((_, index) => pages[index] === null).map((page) => page.name);
  const adsTxtNamesUs = publisher !== "" && adsTxt !== null && adsTxt.includes(publisher.replace(/^ca-/, ""));
  const verified = publisher !== "" && home !== null && home.includes("google-adsense-account") && home.includes(publisher);
  const settingsFix = { href: "/admin/settings", label: "Website Settings" };

  const checks: AdCheck[] = [
    {
      label: "AdSense publisher ID",
      status: publisher ? "pass" : "fail",
      detail: publisher ? `${publisher} is saved, so the website loads Google's ad code.` : "Without it the website loads no Google ads.",
      fix: publisher ? undefined : settingsFix,
    },
    {
      label: "ads.txt",
      status: adsTxtNamesUs ? "pass" : "fail",
      detail: adsTxtNamesUs
        ? `${site}/ads.txt names your publisher ID.`
        : adsTxt === null
          ? `${site}/ads.txt could not be opened.`
          : `${site}/ads.txt does not name your publisher ID.`,
    },
    {
      label: "Site verification tag",
      status: verified ? "pass" : "fail",
      detail: verified ? "The home page carries the tag AdSense looks for." : "The home page does not carry the AdSense account tag.",
    },
    {
      label: "Google ads in empty places",
      status: settings.adsenseDefaultSlot ? "pass" : "fail",
      detail: settings.adsenseDefaultSlot
        ? `Ad unit ${settings.adsenseDefaultSlot} fills every place without an ad of yours.`
        : "No ad unit is saved below, so places without an ad of yours stay empty.",
    },
    {
      label: "Sample ads",
      status: settings.showSampleAds ? "fail" : "pass",
      detail: settings.showSampleAds
        ? "Switched on below. Switch them off before asking AdSense to review the website."
        : "Switched off: visitors see no placeholder advertisements.",
    },
    {
      label: "Pages AdSense expects",
      status: missing.length === 0 ? "pass" : "fail",
      detail: missing.length === 0 ? "Privacy Policy, About Us and Contact Us open." : `Could not open: ${missing.join(", ")}.`,
      fix: missing.length === 0 ? undefined : { href: "/admin/pages", label: "Legal Pages" },
    },
    {
      label: "Contact email",
      status: settings.contactEmail ? "pass" : "fail",
      detail: settings.contactEmail ? `Visitors can write to ${settings.contactEmail}.` : "No contact email is shown to visitors.",
      fix: settings.contactEmail ? undefined : settingsFix,
    },
    {
      label: "Search engines",
      status: seo.settings.seoIndexing ? "pass" : "fail",
      detail: seo.settings.seoIndexing ? "The website may be listed by search engines." : "The website is closed to search engines.",
      fix: seo.settings.seoIndexing ? undefined : { href: "/admin/seo", label: "SEO" },
    },
    {
      label: "Cookie consent for Europe",
      status: settings.consentMode === "google" ? "pass" : "fail",
      detail:
        settings.consentMode === "google"
          ? "Google's consent message is in charge. It must stay published in AdSense under Privacy & messaging."
          : "Google asks for its certified consent message for visitors from Europe and the UK.",
      fix: settings.consentMode === "google" ? undefined : settingsFix,
    },
    {
      label: "Original stories",
      status: "info",
      detail: `${overview.website.content.published} published, ${overview.website.content.publishedRecently} of them in the last ${overview.website.days} days. AdSense judges how much original content the website has.`,
      fix: { href: "/admin/content", label: "Content" },
    },
  ];

  const entry = ownSite(overview, site);

  if (overview.google?.sites) {
    checks.unshift({
      label: "Approval by Google",
      status: entry?.state === "READY" ? "pass" : "fail",
      detail: entry
        ? `AdSense says: ${siteStates[entry.state] ?? entry.state}.`
        : "This website is not in the connected AdSense account yet. Add it under Sites in AdSense.",
    });

    if (entry) {
      checks.push({
        label: "Auto ads",
        status: entry.autoAds ? "pass" : "fail",
        detail: entry.autoAds
          ? "On: Google chooses where ads appear, with nothing to set up here."
          : "Off: only the AdSense units you place yourself show. Switch it on in AdSense under Ads.",
      });
    }
  }

  return checks;
}

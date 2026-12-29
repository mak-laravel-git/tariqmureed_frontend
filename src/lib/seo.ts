import "server-only";

import type { Metadata } from "next";

import { getSeo } from "@/lib/api/endpoints";
import type { SeoData } from "@/lib/api/types";

const FALLBACK_SITE_URL = "http://localhost:3000";

/** The website's public address: the SEO screen first, then SITE_URL, then localhost while developing. */
export function resolveSiteUrl(seo: SeoData): string {
  const address = seo.settings.seoSiteUrl || process.env.SITE_URL || FALLBACK_SITE_URL;

  try {
    return new URL(address.trim()).origin;
  } catch {
    return FALLBACK_SITE_URL;
  }
}

/** Picture shown when a page is shared and neither the page nor the SEO screen has one. */
const BUILT_IN_SHARE_IMAGE = "/images/brand/og-default.png";

/** Search keywords of the fixed pages. Google does not rank by this tag; other tools and search engines may read it. */
const PAGE_KEYWORDS: Record<string, string[]> = {
  "/": ["cricket", "live cricket scores", "cricket news", "cricket statistics", "cricket rankings", "match schedule"],
  "/news": ["cricket news", "latest cricket news", "cricket analysis", "cricket reports"],
  "/live-scores": ["live cricket scores", "live scorecard", "today cricket match", "ball by ball commentary"],
  "/schedule": ["cricket schedule", "upcoming cricket matches", "cricket fixtures", "match timings"],
  "/series": ["cricket series", "cricket tournaments", "points table", "cricket competitions"],
  "/teams": ["cricket teams", "national cricket teams", "domestic cricket clubs", "cricket squads"],
  "/players": ["cricket players", "player profiles", "player statistics", "cricketers"],
  "/rankings": ["ICC rankings", "cricket team rankings", "Test rankings", "ODI rankings", "T20I rankings"],
  "/stats": ["cricket statistics", "batting stats", "bowling stats", "cricket leaderboards"],
  "/records": ["cricket records", "batting records", "bowling records", "team records"],
  "/videos": ["cricket videos", "match highlights", "cricket interviews"],
  "/about-us": ["about TMN Sport", "cricket website", "cricket media"],
  "/contact-us": ["contact TMN Sport", "cricket newsroom contact", "advertise with TMN Sport"],
  "/privacy-policy": ["TMN Sport privacy policy", "data protection"],
  "/terms-of-use": ["TMN Sport terms of use"],
  "/cookie-preferences": ["TMN Sport cookies", "cookie preferences"],
};

/** A page's keywords: no blanks or repeats, always ending with the website's name. */
export function keywords(...words: (string | null | undefined)[]): string[] {
  return [...new Set([...words.map((word) => word?.trim() ?? ""), "TMN Sport"].filter(Boolean))];
}

/** The website's public address, read from the SEO screen (cached with the rest of the SEO data). */
export async function getSiteUrl(): Promise<string> {
  return resolveSiteUrl(await getSeo());
}

/** Makes "/images/a.jpg" a full address; addresses that already start with http are left alone. */
export function absoluteUrl(site: string, address: string): string {
  return address.startsWith("http") ? address : `${site}${address.startsWith("/") ? "" : "/"}${address}`;
}

/** A short sentence for the search result: spaces collapsed, cut at a word before 160 characters. */
export function summarize(text: string, limit = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();

  if (clean.length <= limit) {
    return clean;
  }

  const cut = clean.slice(0, limit - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), limit - 30))}…`;
}

/** The lengths search results and SEO tools show in full. */
const TITLE = { min: 30, max: 60 };
const DESCRIPTION = { min: 120, max: 160 };

/** Said at the end of a description that would otherwise be too short. */
const CLOSERS = ["Get cricket news, live scores, fixtures and statistics on TMN Sport.", "Follow more cricket on TMN Sport.", "Updated on TMN Sport."];

/**
 * The page title: the first of the wordings (longest first) that has a good length with the site's name, else one that
 * does without the name, else the last wording cut at a word.
 */
export function fitTitle(seo: SeoData, wordings: string[]): NonNullable<Metadata["title"]> {
  const template = seo.settings.seoTitleTemplate || "%s | TMN Sport";
  wordings = wordings.map((wording) => wording.replace(/\s+/g, " ").trim());
  const named = (wording: string): number => template.replace("%s", wording).length;
  const fits = (length: number): boolean => length >= TITLE.min && length <= TITLE.max;
  const withName = wordings.find((wording) => fits(named(wording)));

  if (withName) {
    return withName;
  }

  const alone = wordings.find((wording) => fits(wording.length));

  if (alone) {
    return { absolute: alone };
  }

  return wordings.find((wording) => named(wording) <= TITLE.max) ?? { absolute: summarize(wordings[wordings.length - 1], TITLE.max) };
}

/** A description of a good length: the sentences in order, as many as are needed and fit. */
export function fitDescription(...sentences: (string | null | undefined)[]): string {
  let text = "";

  for (const sentence of [...sentences, ...CLOSERS]) {
    if (text.length >= DESCRIPTION.min) {
      break;
    }

    const part = sentence?.replace(/\s+/g, " ").trim().replace(/[^.!?…]$/, "$&.");

    if (!part || text.includes(part)) {
      continue;
    }

    const longer = text ? `${text} ${part}` : part;

    // A sentence that would not fit is passed over for a shorter one.
    if (!text || longer.length <= DESCRIPTION.max) {
      text = longer;
    }
  }

  return summarize(text, DESCRIPTION.max);
}

/** What search engines may do with a page: nothing while the whole site is closed, and otherwise as the page says. */
export function robotsFor(seo: SeoData, noindex = false): NonNullable<Metadata["robots"]> {
  return { index: seo.settings.seoIndexing && !noindex, follow: seo.settings.seoIndexing };
}

/** The sections built from sports data (players, matches, tables...). Google AdSense may read such pages as low-value content. */
const DATA_SECTIONS = ["players", "teams", "matches", "series", "schedule", "rankings", "live-scores", "stats", "records"];

/** Whether an address belongs to one of the data sections ("/players", "/matches/ind-v-aus"...). */
export function isDataPage(path: string): boolean {
  return DATA_SECTIONS.includes(path.split("/")[1] ?? "");
}

/**
 * True while a data page must stay out of search: the pages still work for visitors, but are marked "noindex" and
 * left out of the sitemap until "Index data pages" is switched on in the admin SEO screen.
 */
export function isHeldBack(seo: SeoData, path: string): boolean {
  return isDataPage(path) && !seo.settings.seoIndexDataPages;
}

/** schema.org BreadcrumbList; the last crumb is the page itself. */
export function breadcrumbSchema(site: string, crumbs: { name: string; path: string }[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(site, crumb.path),
    })),
  };
}

/** Open Graph / X (Twitter) details every page shares; a page adds its own title, text and picture on top. */
export function sharingMetadata(
  seo: SeoData,
  page: { title: string; description?: string; image?: string; path?: string; type?: "website" | "article" },
): Pick<Metadata, "openGraph" | "twitter"> {
  const image = page.image || seo.settings.seoDefaultImage || BUILT_IN_SHARE_IMAGE;
  const handle = seo.settings.seoTwitterHandle ? `@${seo.settings.seoTwitterHandle.replace(/^@/, "")}` : undefined;

  return {
    openGraph: {
      type: page.type ?? "website",
      siteName: seo.settings.websiteName || "TMN Sport",
      locale: "en_US",
      title: page.title,
      description: page.description,
      url: page.path,
      images: image ? [image] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: page.title,
      description: page.description,
      images: image ? [image] : undefined,
      site: handle,
    },
  };
}

/**
 * Metadata of one team, player, series, match or video page: the page's own title and description, the canonical
 * address (without "?tab=...") and share previews. Closing the whole site to search is handled in the root layout.
 */
export async function profileMetadata(page: {
  path: string;
  title: string;
  /** Shorter wordings of the title, for names too long for the first one. */
  shorterTitles?: string[];
  description: string;
  /** Further sentences, used while the description is too short. */
  more?: string[];
  image?: string | null;
  /** True for a page with too little on it to be listed by search engines; its links are still followed. */
  noindex?: boolean;
  /** Search keywords; the title when none are given. */
  keywords?: string[];
}): Promise<Metadata> {
  const seo = await getSeo();
  const description = fitDescription(page.description, ...(page.more ?? []));

  return {
    title: fitTitle(seo, [page.title, ...(page.shorterTitles ?? [])]),
    description,
    keywords: keywords(...(page.keywords ?? [page.title]), "cricket"),
    alternates: { canonical: page.path },
    ...sharingMetadata(seo, { title: page.title, description, image: page.image || undefined, path: page.path }),
    robots: robotsFor(seo, page.noindex || isHeldBack(seo, page.path)),
  };
}

/**
 * Metadata of a fixed website page ("/news", "/live-scores"...): the text edited in the admin SEO screen wins,
 * the page's own title and description fill the gaps. Adds the canonical address, share previews and the
 * "do not index" switch.
 */
export async function pageMetadata(
  path: string,
  fallback: { title: string; description: string; noindex?: boolean },
): Promise<Metadata> {
  const seo = await getSeo();
  const page = seo.pages[path];
  const title = page?.title || fallback.title;
  const description = page?.description || fallback.description;

  return {
    title: path === "/" ? { absolute: title } : title,
    description,
    keywords: keywords(...(PAGE_KEYWORDS[path] ?? [title, "cricket"])),
    alternates: { canonical: path },
    ...sharingMetadata(seo, { title, description, image: page?.image, path }),
    robots: robotsFor(seo, page?.noindex || fallback.noindex || isHeldBack(seo, path)),
  };
}

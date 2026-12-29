import "server-only";

import { getLatestNews, getSeo, getSitemap } from "@/lib/api/endpoints";
import type { SeoData, SitemapData } from "@/lib/api/types";
import { isHeldBack, resolveSiteUrl } from "@/lib/seo";

type ChangeFrequency = "always" | "hourly" | "daily" | "weekly" | "monthly";

interface SitemapEntry {
  path: string;
  lastModified?: string;
  changeFrequency?: ChangeFrequency;
  priority?: number;
}

interface SitemapContext {
  site: string;
  seo: SeoData;
  data: SitemapData;
}

/** The sitemap files, as they are listed in /sitemap.xml and answered at their own addresses. */
export type SitemapName = "articles" | "news" | "players" | "teams" | "matches" | "series" | "videos" | "authors" | "pages";

const NAMES: SitemapName[] = ["articles", "news", "players", "teams", "matches", "series", "videos", "authors", "pages"];

/** The sitemaps built from sports data: empty, and left out of /sitemap.xml, while "Index data pages" is off in the admin SEO screen. */
const DATA_SITEMAPS: SitemapName[] = ["players", "teams", "matches", "series"];

/** Google News only reads stories of the last two days. */
const NEWS_WINDOW_MS = 48 * 60 * 60 * 1000;

/** The fixed pages, with how often each one changes. */
const PAGES: { path: string; changeFrequency: ChangeFrequency; priority: number }[] = [
  { path: "/", changeFrequency: "hourly", priority: 1 },
  { path: "/news", changeFrequency: "hourly", priority: 0.9 },
  { path: "/live-scores", changeFrequency: "always", priority: 0.9 },
  { path: "/schedule", changeFrequency: "daily", priority: 0.8 },
  { path: "/series", changeFrequency: "daily", priority: 0.7 },
  { path: "/teams", changeFrequency: "weekly", priority: 0.6 },
  { path: "/players", changeFrequency: "weekly", priority: 0.6 },
  { path: "/rankings", changeFrequency: "daily", priority: 0.6 },
  { path: "/stats", changeFrequency: "daily", priority: 0.6 },
  { path: "/records", changeFrequency: "weekly", priority: 0.5 },
  { path: "/videos", changeFrequency: "daily", priority: 0.6 },
  { path: "/about-us", changeFrequency: "monthly", priority: 0.4 },
  { path: "/contact-us", changeFrequency: "monthly", priority: 0.4 },
  { path: "/privacy-policy", changeFrequency: "monthly", priority: 0.3 },
  { path: "/terms-of-use", changeFrequency: "monthly", priority: 0.3 },
  { path: "/cookie-preferences", changeFrequency: "monthly", priority: 0.2 },
];

const XML_HEAD = '<?xml version="1.0" encoding="UTF-8"?>\n';

function escapeXml(text: string): string {
  return text.replace(/[<>&"']/g, (character) => `&#${character.charCodeAt(0)};`);
}

function tag(name: string, value: string | number | undefined): string {
  return value === undefined ? "" : `<${name}>${escapeXml(String(value))}</${name}>`;
}

/** Null while search engines are switched off in the admin SEO screen: every sitemap is then empty. */
async function context(): Promise<SitemapContext | null> {
  const [seo, data] = await Promise.all([getSeo(), getSitemap()]);

  return seo.settings.seoIndexing ? { site: resolveSiteUrl(seo), seo, data } : null;
}

function newest(dates: (string | null | undefined)[]): string | undefined {
  return dates.reduce<string | undefined>((latest, date) => (date && (!latest || date > latest) ? date : latest), undefined);
}

function profiles(prefix: string, slugs: string[], priority: number, changeFrequency: ChangeFrequency = "weekly"): SitemapEntry[] {
  return slugs.map((slug) => ({ path: `${prefix}/${slug}`, changeFrequency, priority }));
}

function pageEntries({ seo, data }: SitemapContext): SitemapEntry[] {
  // Home and the news list change whenever a story is published or edited.
  const newestStory = newest(data.articles.map((article) => article.updatedAt));
  const followsStories = new Set(["/", "/news"]);

  // The videos page asks not to be indexed while it has no video, so it stays out of the sitemap too.
  const noVideos = (data.videos ?? []).length === 0;

  return PAGES.filter((page) => !seo.pages[page.path]?.noindex && !isHeldBack(seo, page.path) && !(page.path === "/videos" && noVideos)).map((page) => ({
    ...page,
    ...(newestStory && followsStories.has(page.path) ? { lastModified: newestStory } : {}),
  }));
}

function entriesOf(name: Exclude<SitemapName, "news">, context: SitemapContext): SitemapEntry[] {
  const { data, seo } = context;

  if (DATA_SITEMAPS.includes(name) && !seo.settings.seoIndexDataPages) {
    return [];
  }

  switch (name) {
    case "articles":
      return data.articles.map((article) => ({
        path: `/news/${article.slug}`,
        lastModified: article.updatedAt,
        changeFrequency: "weekly",
        priority: 0.8,
      }));
    case "players":
      return profiles("/players", data.players, 0.5);
    case "teams":
      return profiles("/teams", data.teams, 0.5);
    case "matches":
      return profiles("/matches", data.matches, 0.5, "hourly");
    case "series":
      return profiles("/series", data.series, 0.6);
    case "videos":
      return profiles("/videos", data.videos ?? [], 0.5);
    case "authors":
      return profiles("/writers", data.writers, 0.4);
    case "pages":
      return pageEntries(context);
  }
}

function urlset(site: string, entries: SitemapEntry[]): string {
  const urls = entries
    .map(
      (entry) =>
        `<url>${tag("loc", `${site}${entry.path}`)}${tag("lastmod", entry.lastModified)}${tag("changefreq", entry.changeFrequency)}${tag("priority", entry.priority)}</url>`,
    )
    .join("\n");

  return `${XML_HEAD}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** Stories of the last 48 hours that may be indexed, in the format Google News reads. */
async function newsUrlset({ site, seo, data }: SitemapContext): Promise<string> {
  const indexable = new Set(data.articles.map((article) => article.slug));
  const publication = seo.settings.websiteName?.trim() || "TMN Sport";
  const since = Date.now() - NEWS_WINDOW_MS;
  const recent = (await getLatestNews(100))
    .filter((article) => indexable.has(article.slug) && Date.parse(article.publishedAt) >= since)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  const urls = recent
    .map(
      (article) =>
        `<url>${tag("loc", `${site}/news/${article.slug}`)}<news:news><news:publication>${tag("news:name", publication)}${tag("news:language", "en")}</news:publication>${tag("news:publication_date", new Date(article.publishedAt).toISOString())}${tag("news:title", article.title)}</news:news></url>`,
    )
    .join("\n");

  return `${XML_HEAD}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${urls}\n</urlset>\n`;
}

/** The XML of one sitemap file. Reads the same cached data as every other one, so each stays in step with the site. */
export async function sitemapXml(name: SitemapName): Promise<string> {
  const ready = await context();

  if (!ready) {
    return urlset("", []);
  }

  return name === "news" ? newsUrlset(ready) : urlset(ready.site, entriesOf(name, ready));
}

/** /sitemap.xml: the list of the sitemap files. */
export async function sitemapIndexXml(): Promise<string> {
  const ready = await context();

  if (!ready) {
    return urlset("", []);
  }

  const lastModified: Partial<Record<SitemapName, string | undefined>> = {
    articles: newest(ready.data.articles.map((article) => article.updatedAt)),
    news: newest(ready.data.articles.map((article) => article.publishedAt)),
  };

  const listed = NAMES.filter((name) => ready.seo.settings.seoIndexDataPages || !DATA_SITEMAPS.includes(name));

  const items = listed.map(
    (name) => `<sitemap>${tag("loc", `${ready.site}/${name}-sitemap.xml`)}${tag("lastmod", lastModified[name])}</sitemap>`,
  ).join("\n");

  return `${XML_HEAD}<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</sitemapindex>\n`;
}

/** The headers of every sitemap answer: crawlers and CDNs may keep it a little while. */
export function xmlResponse(xml: string, minutes = 30): Response {
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": `public, max-age=0, s-maxage=${minutes * 60}, stale-while-revalidate=3600`,
    },
  });
}
